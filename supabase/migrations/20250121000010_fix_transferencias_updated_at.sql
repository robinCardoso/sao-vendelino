-- Migration: Add updated_at column to transferencias table and fix approval function
-- This migration adds the missing updated_at column to transferencias table and fixes the approval function

-- Add updated_at column to transferencias table
ALTER TABLE api.transferencias 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Add trigger to automatically update updated_at column
DROP TRIGGER IF EXISTS trigger_update_transferencias_updated_at ON api.transferencias;
CREATE TRIGGER trigger_update_transferencias_updated_at
  BEFORE UPDATE ON api.transferencias
  FOR EACH ROW
  EXECUTE FUNCTION api.update_updated_at_column();

-- Fix the approve_transfer function to not reference excluido column (which doesn't exist)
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
  
  -- Note: For transfers, we don't auto-mark as paid since they represent movements between accounts
  
  RETURN v_transfer;
END;
$$;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION api.approve_transfer(UUID) TO authenticated;