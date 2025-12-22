-- Migration: Create approval functions for transactions and transfers
-- This migration adds functions to approve/reject transactions and transfers with proper configuration handling

-- Function to approve a transaction
CREATE OR REPLACE FUNCTION api.approve_transaction(
  p_transaction_id UUID
)
RETURNS api.transacoes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_transaction api.transacoes;
  v_user_id UUID;
  v_config RECORD;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;
  
  -- Get approval configuration
  SELECT * INTO v_config FROM api.get_org_approval_config();
  
  -- Update transaction status to approved
  UPDATE api.transacoes
  SET 
    status = 'aprovado',
    aprovado_por = v_user_id,
    updated_at = NOW()
  WHERE id = p_transaction_id AND excluido = false
  RETURNING * INTO v_transaction;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transação não encontrada ou já excluída';
  END IF;
  
  -- If auto-mark as paid is enabled, mark as paid automatically
  IF v_config.auto_mark_paid_on_approval THEN
    -- Call the payment marking function with today's date
    PERFORM api.marcar_transacao_paga(p_transaction_id, CURRENT_DATE, false);
    
    -- Refresh the transaction record
    SELECT * INTO v_transaction FROM api.transacoes WHERE id = p_transaction_id;
  END IF;
  
  RETURN v_transaction;
END;
$$;

-- Function to reject a transaction
CREATE OR REPLACE FUNCTION api.reject_transaction(
  p_transaction_id UUID
)
RETURNS api.transacoes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_transaction api.transacoes;
  v_user_id UUID;
  v_old_status TEXT;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;
  
  -- Store the old status before updating
  SELECT status INTO v_old_status
  FROM api.transacoes
  WHERE id = p_transaction_id AND excluido = false;
  
  -- Update transaction status to rejected
  UPDATE api.transacoes
  SET 
    status = 'rejeitado',
    aprovado_por = v_user_id,
    updated_at = NOW()
  WHERE id = p_transaction_id AND excluido = false
  RETURNING * INTO v_transaction;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transação não encontrada ou já excluída';
  END IF;
  
  -- If the transaction was previously approved, reverse the balance update
  IF v_old_status = 'aprovado' THEN
    IF v_transaction.tipo = 'receita' THEN
      UPDATE api.contas
      SET saldo_atual = saldo_atual - v_transaction.valor
      WHERE id = v_transaction.conta_id;
    ELSIF v_transaction.tipo = 'despesa' THEN
      UPDATE api.contas
      SET saldo_atual = saldo_atual + v_transaction.valor
      WHERE id = v_transaction.conta_id;
    END IF;
  END IF;
  
  RETURN v_transaction;
END;
$$;

-- Function to approve a transfer
CREATE OR REPLACE FUNCTION api.approve_transfer(
  p_transfer_id UUID
)
RETURNS api.transferencias
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_transfer api.transferencias;
  v_user_id UUID;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;
  
  -- Update transfer status to approved
  UPDATE api.transferencias
  SET 
    status = 'aprovado',
    aprovado_por = v_user_id,
    updated_at = NOW()
  WHERE id = p_transfer_id AND excluido = false
  RETURNING * INTO v_transfer;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transferência não encontrada ou já excluída';
  END IF;
  
  RETURN v_transfer;
END;
$$;

-- Function to reject a transfer
CREATE OR REPLACE FUNCTION api.reject_transfer(
  p_transfer_id UUID
)
RETURNS api.transferencias
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_transfer api.transferencias;
  v_user_id UUID;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;
  
  -- Update transfer status to rejected
  UPDATE api.transferencias
  SET 
    status = 'rejeitado',
    aprovado_por = v_user_id,
    updated_at = NOW()
  WHERE id = p_transfer_id AND excluido = false
  RETURNING * INTO v_transfer;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transferência não encontrada ou já excluída';
  END IF;
  
  RETURN v_transfer;
END;
$$;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION api.approve_transaction(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION api.reject_transaction(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION api.approve_transfer(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION api.reject_transfer(UUID) TO authenticated;