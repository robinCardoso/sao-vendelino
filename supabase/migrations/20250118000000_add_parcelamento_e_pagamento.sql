-- Migração: Adicionar campos de parcelamento e pagamento/recebimento
-- Esta migração adiciona suporte para:
-- 1. Parcelamento de transações (dividir em múltiplas parcelas)
-- 2. Marcar como pago/recebido
-- 3. Data de vencimento e data de pagamento
-- 4. Relacionamento entre parcelas

-- Adicionar novos campos na tabela transacoes
ALTER TABLE api.transacoes
ADD COLUMN IF NOT EXISTS data_vencimento DATE,
ADD COLUMN IF NOT EXISTS data_pagamento DATE,
ADD COLUMN IF NOT EXISTS pago BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS parcela_numero INTEGER,
ADD COLUMN IF NOT EXISTS parcela_total INTEGER,
ADD COLUMN IF NOT EXISTS transacao_pai_id UUID REFERENCES api.transacoes(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS valor_original DECIMAL(15, 2);

-- Comentários para documentação
COMMENT ON COLUMN api.transacoes.data_vencimento IS 'Data programada para pagamento/recebimento';
COMMENT ON COLUMN api.transacoes.data_pagamento IS 'Data em que foi efetivamente pago/recebido';
COMMENT ON COLUMN api.transacoes.pago IS 'Indica se a transação foi paga/recebida';
COMMENT ON COLUMN api.transacoes.parcela_numero IS 'Número da parcela (1, 2, 3, etc.)';
COMMENT ON COLUMN api.transacoes.parcela_total IS 'Total de parcelas';
COMMENT ON COLUMN api.transacoes.transacao_pai_id IS 'Referência à transação original que gerou as parcelas (NULL se não for parcela)';
COMMENT ON COLUMN api.transacoes.valor_original IS 'Valor original antes de dividir em parcelas';

-- Criar índices para melhorar performance
CREATE INDEX IF NOT EXISTS idx_transacoes_data_vencimento ON api.transacoes(data_vencimento);
CREATE INDEX IF NOT EXISTS idx_transacoes_pago ON api.transacoes(pago);
CREATE INDEX IF NOT EXISTS idx_transacoes_parcela_numero ON api.transacoes(parcela_numero);
CREATE INDEX IF NOT EXISTS idx_transacoes_transacao_pai_id ON api.transacoes(transacao_pai_id);

-- Função para validar se uma transação pode ser excluída
CREATE OR REPLACE FUNCTION api.pode_excluir_transacao(p_transacao_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_pago BOOLEAN;
BEGIN
  SELECT pago INTO v_pago
  FROM api.transacoes
  WHERE id = p_transacao_id AND excluido = false;
  
  -- Se não encontrou a transação, retorna false
  IF v_pago IS NULL THEN
    RETURN false;
  END IF;
  
  -- Se está pago, não pode excluir sem estornar
  RETURN NOT v_pago;
END;
$$;

-- Função para estornar uma transação (marcar como não pago)
CREATE OR REPLACE FUNCTION api.estornar_transacao(p_transacao_id UUID)
RETURNS api.transacoes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_transacao RECORD;
BEGIN
  -- Buscar a transação
  SELECT * INTO v_transacao
  FROM api.transacoes
  WHERE id = p_transacao_id AND excluido = false;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transação não encontrada';
  END IF;
  
  IF NOT v_transacao.pago THEN
    RAISE EXCEPTION 'Transação não está marcada como paga';
  END IF;
  
  -- Estornar: marcar como não pago e limpar data de pagamento
  UPDATE api.transacoes
  SET pago = false,
      data_pagamento = NULL
  WHERE id = p_transacao_id
  RETURNING * INTO v_transacao;
  
  -- Se estava aprovada, reverter o saldo da conta
  IF v_transacao.status = 'aprovado' THEN
    IF v_transacao.tipo = 'receita' THEN
      UPDATE api.contas
      SET saldo_atual = saldo_atual - v_transacao.valor
      WHERE id = v_transacao.conta_id;
    ELSIF v_transacao.tipo = 'despesa' THEN
      UPDATE api.contas
      SET saldo_atual = saldo_atual + v_transacao.valor
      WHERE id = v_transacao.conta_id;
    END IF;
  END IF;
  
  RETURN v_transacao;
END;
$$;

-- Função para marcar transação como paga/recebida
CREATE OR REPLACE FUNCTION api.marcar_transacao_paga(
  p_transacao_id UUID,
  p_data_pagamento DATE,
  p_atualizar_data_vencimento BOOLEAN DEFAULT false
)
RETURNS api.transacoes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_transacao RECORD;
  v_result api.transacoes;
BEGIN
  -- Buscar a transação
  SELECT * INTO v_transacao
  FROM api.transacoes
  WHERE id = p_transacao_id AND excluido = false;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transação não encontrada';
  END IF;
  
  -- Se já está pago, não fazer nada
  IF v_transacao.pago THEN
    RETURN v_transacao;
  END IF;
  
  -- Atualizar transação
  UPDATE api.transacoes
  SET pago = true,
      data_pagamento = p_data_pagamento,
      data_vencimento = CASE 
        WHEN p_atualizar_data_vencimento THEN p_data_pagamento 
        ELSE data_vencimento 
      END
  WHERE id = p_transacao_id
  RETURNING * INTO v_result;
  
  -- Atualizar saldo da conta quando marcar como pago
  -- (independente do status de aprovação, pois o pagamento é um evento separado)
  IF v_result.tipo = 'receita' THEN
    UPDATE api.contas
    SET saldo_atual = saldo_atual + v_result.valor
    WHERE id = v_result.conta_id;
  ELSIF v_result.tipo = 'despesa' THEN
    UPDATE api.contas
    SET saldo_atual = saldo_atual - v_result.valor
    WHERE id = v_result.conta_id;
  END IF;
  
  RETURN v_result;
END;
$$;

-- Função para criar parcelas de uma transação
CREATE OR REPLACE FUNCTION api.criar_parcelas(
  p_conta_id UUID,
  p_tipo transacao_tipo,
  p_valor_total DECIMAL(15, 2),
  p_descricao TEXT,
  p_categoria TEXT,
  p_data_inicio DATE,
  p_numero_parcelas INTEGER,
  p_created_by UUID,
  p_valores_parcelas DECIMAL(15, 2)[] DEFAULT NULL
)
RETURNS SETOF api.transacoes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_parcela api.transacoes;
  v_valor_parcela DECIMAL(15, 2);
  v_data_vencimento DATE;
  v_transacao_pai_id UUID;
  v_soma_valores DECIMAL(15, 2) := 0;
  i INTEGER;
BEGIN
  -- Validar número de parcelas
  IF p_numero_parcelas < 1 OR p_numero_parcelas > 240 THEN
    RAISE EXCEPTION 'Número de parcelas deve estar entre 1 e 240';
  END IF;
  
  -- Se valores personalizados foram fornecidos, validar
  IF p_valores_parcelas IS NOT NULL THEN
    IF array_length(p_valores_parcelas, 1) != p_numero_parcelas THEN
      RAISE EXCEPTION 'Número de valores não corresponde ao número de parcelas';
    END IF;
    
    -- Calcular soma dos valores
    FOREACH v_valor_parcela IN ARRAY p_valores_parcelas
    LOOP
      v_soma_valores := v_soma_valores + v_valor_parcela;
    END LOOP;
    
    -- Validar se a soma não ultrapassa o valor total
    IF v_soma_valores > p_valor_total THEN
      RAISE EXCEPTION 'Soma dos valores das parcelas (%) excede o valor total (%)', v_soma_valores, p_valor_total;
    END IF;
  END IF;
  
  -- Criar transação pai (se não existir)
  -- A transação pai serve como referência para o grupo de parcelas
  INSERT INTO api.transacoes (
    conta_id,
    tipo,
    valor,
    descricao,
    categoria,
    data_transacao,
    data_vencimento,
    valor_original,
    parcela_numero,
    parcela_total,
    status,
    created_by
  )
  VALUES (
    p_conta_id,
    p_tipo,
    p_valor_total,
    p_descricao,
    p_categoria,
    p_data_inicio,
    p_data_inicio,
    p_valor_total,
    0, -- 0 indica que é a transação pai
    p_numero_parcelas,
    'pendente',
    p_created_by
  )
  RETURNING id INTO v_transacao_pai_id;
  
  -- Criar as parcelas
  FOR i IN 1..p_numero_parcelas LOOP
    -- Calcular valor da parcela
    IF p_valores_parcelas IS NOT NULL THEN
      v_valor_parcela := p_valores_parcelas[i];
    ELSE
      -- Dividir igualmente (última parcela pode ter diferença)
      IF i = p_numero_parcelas THEN
        -- Última parcela: pegar o que sobrar
        v_valor_parcela := p_valor_total - (p_valor_total / p_numero_parcelas * (p_numero_parcelas - 1));
      ELSE
        v_valor_parcela := p_valor_total / p_numero_parcelas;
      END IF;
    END IF;
    
    -- Validar limites de valor da parcela
    IF v_valor_parcela < 1.00 THEN
      RAISE EXCEPTION 'O valor mínimo de cada parcela é R$ 1,00. Parcela % tem valor de R$ %', i, v_valor_parcela;
    END IF;
    
    IF v_valor_parcela > 500000.00 THEN
      RAISE EXCEPTION 'O valor máximo de cada parcela é R$ 500.000,00. Parcela % tem valor de R$ %', i, v_valor_parcela;
    END IF;
    
    -- Calcular data de vencimento (meses a partir da data inicial)
    v_data_vencimento := p_data_inicio + (INTERVAL '1 month' * (i - 1));
    
    -- Criar parcela
    INSERT INTO api.transacoes (
      conta_id,
      tipo,
      valor,
      descricao,
      categoria,
      data_transacao,
      data_vencimento,
      valor_original,
      parcela_numero,
      parcela_total,
      transacao_pai_id,
      status,
      created_by
    )
    VALUES (
      p_conta_id,
      p_tipo,
      v_valor_parcela,
      p_descricao || ' - Parcela ' || i || '/' || p_numero_parcelas,
      p_categoria,
      p_data_inicio,
      v_data_vencimento,
      p_valor_total,
      i,
      p_numero_parcelas,
      v_transacao_pai_id,
      'pendente',
      p_created_by
    )
    RETURNING * INTO v_parcela;
    
    RETURN NEXT v_parcela;
  END LOOP;
  
  RETURN;
END;
$$;

-- Função para atualizar valor de uma parcela e recalcular as próximas
CREATE OR REPLACE FUNCTION api.atualizar_parcela_e_recalcular(
  p_parcela_id UUID,
  p_novo_valor DECIMAL(15, 2)
)
RETURNS SETOF api.transacoes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_parcela RECORD;
  v_parcelas RECORD;
  v_valor_total DECIMAL(15, 2);
  v_valor_ja_usado DECIMAL(15, 2) := 0;
  v_valor_restante DECIMAL(15, 2);
  v_numero_parcelas_restantes INTEGER;
  v_valor_por_parcela DECIMAL(15, 2);
  v_valor_calculado DECIMAL(15, 2);
BEGIN
  -- Buscar a parcela
  SELECT * INTO v_parcela
  FROM api.transacoes
  WHERE id = p_parcela_id AND excluido = false;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Parcela não encontrada';
  END IF;
  
  IF v_parcela.transacao_pai_id IS NULL THEN
    RAISE EXCEPTION 'Esta transação não é uma parcela';
  END IF;
  
  -- Buscar valor total original
  SELECT valor_original INTO v_valor_total
  FROM api.transacoes
  WHERE id = v_parcela.transacao_pai_id;
  
  -- Calcular valores já usados (parcelas anteriores e a atual)
  SELECT COALESCE(SUM(valor), 0) INTO v_valor_ja_usado
  FROM api.transacoes
  WHERE transacao_pai_id = v_parcela.transacao_pai_id
    AND parcela_numero < v_parcela.parcela_numero
    AND excluido = false;
  
  -- Validar valor mínimo
  IF p_novo_valor < 1.00 THEN
    RAISE EXCEPTION 'O valor mínimo de cada parcela é R$ 1,00';
  END IF;
  
  -- Validar valor máximo
  IF p_novo_valor > 500000.00 THEN
    RAISE EXCEPTION 'O valor máximo de cada parcela é R$ 500.000,00';
  END IF;
  
  -- Validar se o novo valor não ultrapassa o total
  IF v_valor_ja_usado + p_novo_valor > v_valor_total THEN
    RAISE EXCEPTION 'O valor da parcela ultrapassa o valor total disponível. Valor máximo: %', 
      (v_valor_total - v_valor_ja_usado);
  END IF;
  
  -- Atualizar a parcela
  UPDATE api.transacoes
  SET valor = p_novo_valor
  WHERE id = p_parcela_id
  RETURNING * INTO v_parcela;
  
  RETURN NEXT v_parcela;
  
  -- Recalcular parcelas seguintes
  v_valor_ja_usado := v_valor_ja_usado + p_novo_valor;
  v_valor_restante := v_valor_total - v_valor_ja_usado;
  v_numero_parcelas_restantes := v_parcela.parcela_total - v_parcela.parcela_numero;
  
  IF v_numero_parcelas_restantes > 0 THEN
    v_valor_por_parcela := v_valor_restante / v_numero_parcelas_restantes;
    
    -- Atualizar parcelas seguintes
    FOR v_parcelas IN 
      SELECT * FROM api.transacoes
      WHERE transacao_pai_id = v_parcela.transacao_pai_id
        AND parcela_numero > v_parcela.parcela_numero
        AND excluido = false
        ORDER BY parcela_numero
    LOOP
      -- Última parcela pega o que sobrar
      IF v_parcelas.parcela_numero = v_parcela.parcela_total THEN
        v_valor_calculado := v_valor_restante - (v_valor_por_parcela * (v_numero_parcelas_restantes - 1));
      ELSE
        v_valor_calculado := v_valor_por_parcela;
      END IF;
      
      -- Validar limites
      IF v_valor_calculado < 1.00 THEN
        RAISE EXCEPTION 'Ao recalcular, a parcela % ficaria com valor menor que R$ 1,00. Ajuste o valor da parcela atual.', 
          v_parcelas.parcela_numero;
      END IF;
      
      IF v_valor_calculado > 500000.00 THEN
        RAISE EXCEPTION 'Ao recalcular, a parcela % ficaria com valor maior que R$ 500.000,00. Ajuste o valor da parcela atual.', 
          v_parcelas.parcela_numero;
      END IF;
      
      UPDATE api.transacoes
      SET valor = v_valor_calculado
      WHERE id = v_parcelas.id
      RETURNING * INTO v_parcelas;
      
      RETURN NEXT v_parcelas;
    END LOOP;
  END IF;
  
  RETURN;
END;
$$;

-- Conceder permissões
GRANT EXECUTE ON FUNCTION api.pode_excluir_transacao(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION api.estornar_transacao(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION api.marcar_transacao_paga(UUID, DATE, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION api.criar_parcelas(UUID, transacao_tipo, DECIMAL, TEXT, TEXT, DATE, INTEGER, UUID, DECIMAL[]) TO authenticated;
GRANT EXECUTE ON FUNCTION api.atualizar_parcela_e_recalcular(UUID, DECIMAL) TO authenticated;

