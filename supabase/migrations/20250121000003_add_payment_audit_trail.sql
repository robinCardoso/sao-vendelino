-- Migration: Add audit trail for payment actions
-- This migration updates the marcar_transacao_paga function to log payment actions in the movimentacoes table

-- Update the marcar_transacao_paga function to include audit trail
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
  v_user_id UUID;
  v_descricao TEXT;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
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
  
  -- Log the payment action in movimentacoes
  v_descricao := format(
    '%s de %s marcada como %s', 
    CASE WHEN v_result.tipo = 'receita' THEN 'Receita' ELSE 'Despesa' END,
    v_result.valor::text,
    CASE WHEN v_result.tipo = 'receita' THEN 'recebida' ELSE 'paga' END
  );
  
  PERFORM api.criar_movimentacao(
    v_user_id,
    'pagar',  -- New action type for payment
    'transacao',
    v_result.id,
    v_descricao,
    row_to_json(v_transacao)::jsonb,
    row_to_json(v_result)::jsonb
  );
  
  -- Atualizar saldo da conta quando marcar como pago
  -- Somente se a transação não estiver aprovada (para evitar duplicação)
  -- Se já estiver aprovada, o trigger já atualizou o saldo
  IF v_result.status != 'aprovado' THEN
    IF v_result.tipo = 'receita' THEN
      UPDATE api.contas
      SET saldo_atual = saldo_atual + v_result.valor
      WHERE id = v_result.conta_id;
    ELSIF v_result.tipo = 'despesa' THEN
      UPDATE api.contas
      SET saldo_atual = saldo_atual - v_result.valor
      WHERE id = v_result.conta_id;
    END IF;
  END IF;  
  RETURN v_result;
END;
$$;

-- Also create a function to reverse payment (estornar)
CREATE OR REPLACE FUNCTION api.estornar_transacao(
  p_transacao_id UUID
)
RETURNS api.transacoes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_transacao RECORD;
  v_result api.transacoes;
  v_user_id UUID;
  v_descricao TEXT;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  -- Buscar a transação
  SELECT * INTO v_transacao
  FROM api.transacoes
  WHERE id = p_transacao_id AND excluido = false;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transação não encontrada';
  END IF;
  
  -- Se não está pago, não fazer nada
  IF NOT v_transacao.pago THEN
    RETURN v_transacao;
  END IF;
  
  -- Atualizar transação
  UPDATE api.transacoes
  SET pago = false,
      data_pagamento = NULL
  WHERE id = p_transacao_id
  RETURNING * INTO v_result;
  
  -- Log the reversal action in movimentacoes
  v_descricao := format(
    '%s de %s estornada (%s revertida)', 
    CASE WHEN v_result.tipo = 'receita' THEN 'Receita' ELSE 'Despesa' END,
    v_result.valor::text,
    CASE WHEN v_result.tipo = 'receita' THEN 'recebimento' ELSE 'pagamento' END
  );
  
  PERFORM api.criar_movimentacao(
    v_user_id,
    'estornar',  -- New action type for reversal
    'transacao',
    v_result.id,
    v_descricao,
    row_to_json(v_transacao)::jsonb,
    row_to_json(v_result)::jsonb
  );
  
  -- Reverter o saldo da conta
  -- Somente se a transação não estiver aprovada (para evitar duplicação)
  -- Se já estiver aprovada, o trigger já atualizou o saldo
  IF v_result.status != 'aprovado' THEN
    IF v_result.tipo = 'receita' THEN
      UPDATE api.contas
      SET saldo_atual = saldo_atual - v_result.valor
      WHERE id = v_result.conta_id;
    ELSIF v_result.tipo = 'despesa' THEN
      UPDATE api.contas
      SET saldo_atual = saldo_atual + v_result.valor
      WHERE id = v_result.conta_id;
    END IF;
  END IF;
  
  RETURN v_result;
END;$$;

-- Update the movimentacoes table to include the new action types
-- We don't need to modify the table structure since tipo_acao is TEXT
-- But we should add comments for the new action types
COMMENT ON COLUMN api.movimentacoes.tipo_acao IS 'Tipo de ação: criar, atualizar, excluir, aprovar, rejeitar, pagar, estornar';

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION api.marcar_transacao_paga(UUID, DATE, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION api.estornar_transacao(UUID) TO authenticated;