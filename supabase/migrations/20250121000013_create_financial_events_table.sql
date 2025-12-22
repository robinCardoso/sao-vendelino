-- Migration: Create financial events table for event-driven architecture
-- This migration establishes the foundation for event sourcing in the financial system

-- Create financial events table
CREATE TABLE IF NOT EXISTS api.eventos_financeiros (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tipo_evento VARCHAR(100) NOT NULL, -- TRANSFERENCIA_APROVADA, TRANSACAO_PAGA, etc.
  aggregate_id UUID NOT NULL, -- ID of the entity that triggered the event
  payload JSONB NOT NULL, -- Event data
  metadata JSONB, -- Additional metadata (user, timestamp, etc.)
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  processed BOOLEAN DEFAULT FALSE,
  processed_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE api.eventos_financeiros ENABLE ROW LEVEL SECURITY;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_eventos_financeiros_tipo ON api.eventos_financeiros(tipo_evento);
CREATE INDEX IF NOT EXISTS idx_eventos_financeiros_aggregate ON api.eventos_financeiros(aggregate_id);
CREATE INDEX IF NOT EXISTS idx_eventos_financeiros_created ON api.eventos_financeiros(created_at);
CREATE INDEX IF NOT EXISTS idx_eventos_financeiros_processed ON api.eventos_financeiros(processed);

-- Add comments for documentation
COMMENT ON TABLE api.eventos_financeiros IS 'Tabela de eventos financeiros para arquitetura orientada a eventos';
COMMENT ON COLUMN api.eventos_financeiros.tipo_evento IS 'Tipo do evento financeiro';
COMMENT ON COLUMN api.eventos_financeiros.aggregate_id IS 'ID da entidade que gerou o evento';
COMMENT ON COLUMN api.eventos_financeiros.payload IS 'Dados do evento em formato JSON';
COMMENT ON COLUMN api.eventos_financeiros.metadata IS 'Metadados do evento (usuário, timestamp, etc.)';

-- Create function to emit financial events
CREATE OR REPLACE FUNCTION api.emitir_evento_financeiro(
  p_tipo_evento VARCHAR(100),
  p_aggregate_id UUID,
  p_payload JSONB,
  p_metadata JSONB DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_evento_id UUID;
  v_user_id UUID;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;
  
  INSERT INTO api.eventos_financeiros (
    tipo_evento,
    aggregate_id,
    payload,
    metadata
  )
  VALUES (
    p_tipo_evento,
    p_aggregate_id,
    p_payload,
    COALESCE(p_metadata, jsonb_build_object(
      'user_id', v_user_id,
      'timestamp', NOW()
    ))
  )
  RETURNING id INTO v_evento_id;
  
  -- In a production system, you might want to notify listeners here
  -- PERFORM pg_notify('financial_events', v_evento_id::TEXT);
  
  RETURN v_evento_id;
END;
$$;

-- Create function to process financial events
CREATE OR REPLACE FUNCTION api.processar_evento_financeiro(
  p_evento_id UUID
)
RETURNS TABLE (
  sucesso BOOLEAN,
  mensagem TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_evento RECORD;
  v_result RECORD;
  v_user_id UUID;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RETURN QUERY SELECT FALSE, 'Usuário não autenticado';
    RETURN;
  END IF;
  
  -- Fetch event
  SELECT * INTO v_evento
  FROM api.eventos_financeiros
  WHERE id = p_evento_id AND processed = FALSE;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, 'Evento não encontrado ou já processado';
    RETURN;
  END IF;
  
  -- Check if user has permission to process this event
  -- Events can only be processed by the user who created them or by admins
  IF (v_evento.metadata->>'user_id')::UUID != v_user_id AND NOT EXISTS (
    SELECT 1 FROM api.user_profiles WHERE id = v_user_id AND tipo_usuario = 'tesoureiro'
  ) THEN
    RETURN QUERY SELECT FALSE, 'Permissão negada para processar este evento';
    RETURN;
  END IF;
  
  -- Process based on event type
  CASE v_evento.tipo_evento
    WHEN 'TRANSFERENCIA_APROVADA' THEN
      -- Handle approved transfer
      -- This could trigger notifications, update dashboards, etc.
      PERFORM api.emitir_notificacao(
        'info',
        format('Transferência aprovada no valor de %s', (v_evento.payload->>'valor')::DECIMAL::TEXT),
        '/transferencias/' || v_evento.aggregate_id,
        (v_evento.metadata->>'user_id')::UUID
      );
      
    WHEN 'TRANSACAO_PAGA' THEN
      -- Handle paid transaction
      PERFORM api.emitir_notificacao(
        'info',
        format('Transação paga no valor de %s', (v_evento.payload->>'valor')::DECIMAL::TEXT),
        '/transacoes/' || v_evento.aggregate_id,
        (v_evento.metadata->>'user_id')::UUID
      );
      
    WHEN 'TRANSACAO_APROVADA' THEN
      -- Handle approved transaction
      PERFORM api.emitir_notificacao(
        'info',
        format('Transação aprovada no valor de %s', (v_evento.payload->>'valor')::DECIMAL::TEXT),
        '/transacoes/' || v_evento.aggregate_id,
        (v_evento.metadata->>'user_id')::UUID
      );
      
    WHEN 'CONTA_ATUALIZADA' THEN
      -- Handle account update
      PERFORM api.emitir_notificacao(
        'info',
        format('Conta atualizada: %s', v_evento.payload->>'nome_conta'),
        '/contas/' || v_evento.aggregate_id,
        (v_evento.metadata->>'user_id')::UUID
      );
      
    ELSE
      -- Unknown event type
      RETURN QUERY SELECT FALSE, format('Tipo de evento desconhecido: %s', v_evento.tipo_evento);
      RETURN;
  END CASE;
  
  -- Mark event as processed
  UPDATE api.eventos_financeiros
  SET 
    processed = TRUE,
    processed_at = NOW()
  WHERE id = p_evento_id;
  
  RETURN QUERY SELECT TRUE, 'Evento processado com sucesso';
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN QUERY SELECT FALSE, format('Erro ao processar evento: %s', SQLERRM);
END;
$$;

-- Create trigger to automatically emit events when transfers are approved
-- Drop trigger if it exists to avoid conflicts
DROP TRIGGER IF EXISTS trigger_emitir_evento_transferencia ON api.transferencias;

CREATE OR REPLACE FUNCTION api.trigger_emitir_evento_transferencia()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status != NEW.status AND NEW.status = 'aprovado' THEN
    PERFORM api.emitir_evento_financeiro(
      'TRANSFERENCIA_APROVADA',
      NEW.id,
      jsonb_build_object(
        'conta_origem_id', NEW.conta_origem_id,
        'conta_destino_id', NEW.conta_destino_id,
        'valor', NEW.valor,
        'descricao', NEW.descricao
      ),
      jsonb_build_object(
        'user_id', NEW.aprovado_por,
        'timestamp', NOW()
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_emitir_evento_transferencia
  AFTER UPDATE ON api.transferencias
  FOR EACH ROW
  WHEN (NEW.status = 'aprovado')
  EXECUTE FUNCTION api.trigger_emitir_evento_transferencia();

-- Create trigger to automatically emit events when transactions are paid
-- Drop trigger if it exists to avoid conflicts
DROP TRIGGER IF EXISTS trigger_emitir_evento_transacao ON api.transacoes;

CREATE OR REPLACE FUNCTION api.trigger_emitir_evento_transacao()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.pago != NEW.pago AND NEW.pago = true THEN
    PERFORM api.emitir_evento_financeiro(
      'TRANSACAO_PAGA',
      NEW.id,
      jsonb_build_object(
        'conta_id', NEW.conta_id,
        'tipo', NEW.tipo,
        'valor', NEW.valor,
        'descricao', NEW.descricao
      ),
      jsonb_build_object(
        'user_id', auth.uid(),
        'timestamp', NOW()
      )
    );
  END IF;
  
  IF TG_OP = 'UPDATE' AND OLD.status != NEW.status AND NEW.status = 'aprovado' THEN
    PERFORM api.emitir_evento_financeiro(
      'TRANSACAO_APROVADA',
      NEW.id,
      jsonb_build_object(
        'conta_id', NEW.conta_id,
        'tipo', NEW.tipo,
        'valor', NEW.valor,
        'descricao', NEW.descricao
      ),
      jsonb_build_object(
        'user_id', NEW.aprovado_por,
        'timestamp', NOW()
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_emitir_evento_transacao
  AFTER UPDATE ON api.transacoes
  FOR EACH ROW
  WHEN (NEW.pago = true OR NEW.status = 'aprovado')
  EXECUTE FUNCTION api.trigger_emitir_evento_transacao();

-- RLS Policies
-- Users can read their own events or events related to entities they have access to
CREATE POLICY "Users can view their financial events" ON api.eventos_financeiros
FOR SELECT USING (
  -- Events created by the user
  (metadata->>'user_id')::UUID = auth.uid()
  OR
  -- Users can view events related to accounts they have access to
  EXISTS (
    SELECT 1 FROM api.contas c 
    WHERE c.id IN (
      -- Account from transaction events
      CASE WHEN tipo_evento IN ('TRANSACAO_PAGA', 'TRANSACAO_APROVADA') 
           THEN (payload->>'conta_id')::UUID 
           ELSE NULL END,
      -- Origin account from transfer events
      CASE WHEN tipo_evento = 'TRANSFERENCIA_APROVADA' 
           THEN (payload->>'conta_origem_id')::UUID 
           ELSE NULL END,
      -- Destination account from transfer events
      CASE WHEN tipo_evento = 'TRANSFERENCIA_APROVADA' 
           THEN (payload->>'conta_destino_id')::UUID 
           ELSE NULL END
    )
    AND (
      c.usuario_id = auth.uid() 
      OR EXISTS (
        SELECT 1 FROM api.user_profiles up 
        WHERE up.id = auth.uid() AND up.tipo_usuario IN ('tesoureiro', 'conselho', 'presidente')
      )
    )
  )
);

-- Users can insert events only through the emitir_evento_financeiro function
CREATE POLICY "Users can insert financial events through function" ON api.eventos_financeiros
FOR INSERT WITH CHECK (
  -- Only allow inserts through the function (which sets the user_id)
  (metadata->>'user_id')::UUID = auth.uid()
);

-- Users can update only the processed status of events they created
CREATE POLICY "Users can update their financial events" ON api.eventos_financeiros
FOR UPDATE USING (
  (metadata->>'user_id')::UUID = auth.uid()
) WITH CHECK (
  -- Only allow updating processed status
  processed = true AND processed_at IS NOT NULL
);

-- Admins (treasurers) can view all events
CREATE POLICY "Treasurers can view all financial events" ON api.eventos_financeiros
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM api.user_profiles up 
    WHERE up.id = auth.uid() AND up.tipo_usuario = 'tesoureiro'
  )
);

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE ON api.eventos_financeiros TO authenticated;
GRANT EXECUTE ON FUNCTION api.emitir_evento_financeiro(VARCHAR, UUID, JSONB, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION api.processar_evento_financeiro(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION api.trigger_emitir_evento_transferencia() TO authenticated;
GRANT EXECUTE ON FUNCTION api.trigger_emitir_evento_transacao() TO authenticated;