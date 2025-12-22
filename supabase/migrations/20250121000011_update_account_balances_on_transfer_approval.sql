-- Migration: Update account balances when transfer is approved
-- This migration adds functionality to update account balances when a transfer is approved

-- Create function to update account balances when transfer is approved
CREATE OR REPLACE FUNCTION api.atualizar_saldos_transferencia()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
BEGIN
  -- Only process when status changes to 'aprovado'
  IF TG_OP = 'UPDATE' AND NEW.status = 'aprovado' THEN
    -- Decrease balance of origin account
    -- Only updates if account exists, is active, and not deleted
    UPDATE api.contas
    SET saldo_atual = saldo_atual - NEW.valor
    WHERE id = NEW.conta_origem_id AND excluido = false AND ativa = true;
    
    -- Increase balance of destination account
    -- Only updates if account exists, is active, and not deleted
    UPDATE api.contas
    SET saldo_atual = saldo_atual + NEW.valor
    WHERE id = NEW.conta_destino_id AND excluido = false AND ativa = true;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger to update account balances when transfer is approved
-- This trigger fires after any update to transferencias table
-- but only executes the function when status is set to 'aprovado'
DROP TRIGGER IF EXISTS trigger_atualizar_saldos_transferencia ON api.transferencias;
CREATE TRIGGER trigger_atualizar_saldos_transferencia
  AFTER UPDATE ON api.transferencias
  FOR EACH ROW
  WHEN (NEW.status = 'aprovado')
  EXECUTE FUNCTION api.atualizar_saldos_transferencia();

-- Update the approve_transfer function to properly handle account balance updates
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
  v_config RECORD;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;
  
  -- Get approval configuration
  SELECT * INTO v_config FROM api.get_org_approval_config();
  
  -- Update transfer status to approved
  UPDATE api.transferencias
  SET 
    status = 'aprovado',
    aprovado_por = v_user_id,
    updated_at = NOW()
  WHERE id = p_transfer_id
  RETURNING * INTO v_transfer;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transferência não encontrada';
  END IF;
  
  -- Note: Account balances are updated by the trigger when status changes to 'aprovado'
  
  RETURN v_transfer;
END;
$$;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION api.atualizar_saldos_transferencia() TO authenticated;
GRANT EXECUTE ON FUNCTION api.approve_transfer(UUID) TO authenticated;