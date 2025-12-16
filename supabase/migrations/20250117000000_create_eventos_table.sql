-- Criar tabela de eventos
-- Eventos são entidades temporárias que agrupam transações e transferências
-- Quando concluído, o evento deve ter saldo zerado (receitas = despesas)

CREATE TABLE IF NOT EXISTS api.eventos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL,
  data_evento DATE NOT NULL,
  descricao TEXT,
  status TEXT NOT NULL DEFAULT 'planejamento', -- 'planejamento', 'em_andamento', 'concluido', 'cancelado'
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  excluido BOOLEAN DEFAULT false,
  deleted_at TIMESTAMP WITH TIME ZONE
);

-- Adicionar evento_id em transacoes
ALTER TABLE api.transacoes 
ADD COLUMN IF NOT EXISTS evento_id UUID REFERENCES api.eventos(id) ON DELETE SET NULL;

-- Adicionar evento_id em transferencias
ALTER TABLE api.transferencias 
ADD COLUMN IF NOT EXISTS evento_id UUID REFERENCES api.eventos(id) ON DELETE SET NULL;

-- Índices
CREATE INDEX IF NOT EXISTS idx_eventos_data ON api.eventos(data_evento);
CREATE INDEX IF NOT EXISTS idx_eventos_status ON api.eventos(status);
CREATE INDEX IF NOT EXISTS idx_eventos_created_by ON api.eventos(created_by);
CREATE INDEX IF NOT EXISTS idx_eventos_excluido ON api.eventos(excluido) WHERE excluido = false;
CREATE INDEX IF NOT EXISTS idx_transacoes_evento ON api.transacoes(evento_id);
CREATE INDEX IF NOT EXISTS idx_transferencias_evento ON api.transferencias(evento_id);

-- Habilitar RLS
ALTER TABLE api.eventos ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para eventos
DROP POLICY IF EXISTS "Usuários autenticados podem ver eventos" ON api.eventos;
CREATE POLICY "Usuários autenticados podem ver eventos"
ON api.eventos FOR SELECT
USING (auth.role() = 'authenticated' AND excluido = false);

DROP POLICY IF EXISTS "Usuários autenticados podem criar eventos" ON api.eventos;
CREATE POLICY "Usuários autenticados podem criar eventos"
ON api.eventos FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Usuários autenticados podem atualizar eventos" ON api.eventos;
CREATE POLICY "Usuários autenticados podem atualizar eventos"
ON api.eventos FOR UPDATE
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');

-- Trigger para atualizar updated_at
CREATE TRIGGER update_eventos_updated_at
  BEFORE UPDATE ON api.eventos
  FOR EACH ROW
  EXECUTE FUNCTION api.update_updated_at_column();

-- Função para calcular saldo do evento
CREATE OR REPLACE FUNCTION api.calcular_saldo_evento(p_evento_id UUID)
RETURNS TABLE (
  receitas_total DECIMAL(15, 2),
  despesas_total DECIMAL(15, 2),
  saldo DECIMAL(15, 2)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_receitas DECIMAL(15, 2) := 0;
  v_despesas DECIMAL(15, 2) := 0;
BEGIN
  -- Calcular receitas (transações do tipo receita aprovadas)
  SELECT COALESCE(SUM(valor), 0) INTO v_receitas
  FROM api.transacoes
  WHERE evento_id = p_evento_id
    AND tipo = 'receita'
    AND status = 'aprovado'
    AND excluido = false;

  -- Calcular despesas (transações do tipo despesa aprovadas)
  SELECT COALESCE(SUM(valor), 0) INTO v_despesas
  FROM api.transacoes
  WHERE evento_id = p_evento_id
    AND tipo = 'despesa'
    AND status = 'aprovado'
    AND excluido = false;

  -- Retornar resultados
  RETURN QUERY SELECT 
    v_receitas,
    v_despesas,
    (v_receitas - v_despesas) AS saldo;
END;
$$;

-- Trigger para log de movimentações em eventos
CREATE OR REPLACE FUNCTION api.log_movimentacao_eventos()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_descricao TEXT;
BEGIN
  v_user_id := COALESCE(NEW.created_by, auth.uid());
  
  IF TG_OP = 'INSERT' THEN
    v_descricao := format('Evento "%s" criado', NEW.nome);
    PERFORM api.criar_movimentacao(
      v_user_id,
      'criar',
      'evento',
      NEW.id,
      v_descricao,
      NULL,
      row_to_json(NEW)::jsonb
    );
    RETURN NEW;
    
  ELSIF TG_OP = 'UPDATE' THEN
    -- Log de exclusão
    IF OLD.excluido IS DISTINCT FROM NEW.excluido AND NEW.excluido = true THEN
      v_descricao := format('Evento "%s" excluído', OLD.nome);
      PERFORM api.criar_movimentacao(
        v_user_id,
        'excluir',
        'evento',
        NEW.id,
        v_descricao,
        row_to_json(OLD)::jsonb,
        row_to_json(NEW)::jsonb
      );
    -- Log de atualização
    ELSIF OLD.nome IS DISTINCT FROM NEW.nome OR 
          OLD.data_evento IS DISTINCT FROM NEW.data_evento OR 
          OLD.status IS DISTINCT FROM NEW.status THEN
      v_descricao := format('Evento "%s" atualizado', NEW.nome);
      PERFORM api.criar_movimentacao(
        v_user_id,
        'atualizar',
        'evento',
        NEW.id,
        v_descricao,
        row_to_json(OLD)::jsonb,
        row_to_json(NEW)::jsonb
      );
    END IF;
    RETURN NEW;
  END IF;
  
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trigger_log_movimentacao_eventos ON api.eventos;
CREATE TRIGGER trigger_log_movimentacao_eventos
  AFTER INSERT OR UPDATE ON api.eventos
  FOR EACH ROW
  EXECUTE FUNCTION api.log_movimentacao_eventos();

-- Garantir permissões
GRANT SELECT, INSERT, UPDATE, DELETE ON api.eventos TO authenticated;
GRANT EXECUTE ON FUNCTION api.calcular_saldo_evento TO authenticated;

-- Comentários
COMMENT ON TABLE api.eventos IS 'Eventos são entidades temporárias que agrupam transações e transferências. Quando concluído, o saldo deve ser zerado.';
COMMENT ON COLUMN api.eventos.status IS 'Status do evento: planejamento, em_andamento, concluido, cancelado';
COMMENT ON COLUMN api.transacoes.evento_id IS 'ID do evento relacionado (opcional)';
COMMENT ON COLUMN api.transferencias.evento_id IS 'ID do evento relacionado (opcional)';
COMMENT ON FUNCTION api.calcular_saldo_evento IS 'Calcula o saldo de um evento (receitas - despesas)';

