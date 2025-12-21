-- Migration: Update create_transacao function signature to remove status parameter
-- This migration updates the create_transacao function to remove the status parameter 
-- since the status is now determined by the approval configuration

-- Drop the old function with status parameter
DROP FUNCTION IF EXISTS api.create_transacao(UUID, transacao_tipo, DECIMAL, TEXT, TEXT, DATE, status_enum, UUID);

-- Create the new function without status parameter
CREATE OR REPLACE FUNCTION api.create_transacao(
  p_conta_id UUID,
  p_tipo public.transacao_tipo,
  p_valor DECIMAL(15, 2),
  p_descricao TEXT DEFAULT NULL,
  p_categoria TEXT DEFAULT NULL,
  p_data_transacao DATE DEFAULT CURRENT_DATE,
  p_evento_id UUID DEFAULT NULL
)
RETURNS SETOF api.transacoes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_transacao api.transacoes;
  v_config RECORD;
  v_status public.status_enum;
  v_user_id UUID;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;
  
  -- Get approval configuration
  SELECT * INTO v_config FROM api.get_org_approval_config();
  
  -- Determine initial status based on configuration
  IF v_config.require_approval THEN
    v_status := 'pendente';
  ELSE
    v_status := 'aprovado';
  END IF;
  
  -- Insert transaction with determined status
  INSERT INTO api.transacoes (
    conta_id, tipo, valor, descricao, categoria, 
    data_transacao, status, created_by, evento_id
  )
  VALUES (
    p_conta_id, p_tipo, p_valor, p_descricao, p_categoria,
    p_data_transacao, v_status, v_user_id, p_evento_id
  )
  RETURNING * INTO v_transacao;
  
  -- If auto-mark as paid is enabled and this is an approved transaction, mark as paid
  IF v_config.auto_mark_paid_on_approval AND v_status = 'aprovado' THEN
    -- Call the payment marking function with today's date
    PERFORM api.marcar_transacao_paga(v_transacao.id, CURRENT_DATE, false);
    
    -- Refresh the transaction record
    SELECT * INTO v_transacao FROM api.transacoes WHERE id = v_transacao.id;
  END IF;
  
  RETURN NEXT v_transacao;
END;
$$;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION api.create_transacao(UUID, transacao_tipo, DECIMAL, TEXT, TEXT, DATE, UUID) TO authenticated;