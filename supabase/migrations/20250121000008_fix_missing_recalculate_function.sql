-- Migration: Fix missing recalculate function issue
-- This migration recreates the necessary functions to fix account balances properly

-- Recreate the function to recalculate a single account's balance
CREATE OR REPLACE FUNCTION api.recalcular_saldo_conta(p_conta_id UUID)
RETURNS DECIMAL(15, 2)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_saldo DECIMAL(15, 2) := 0;
  v_receitas DECIMAL(15, 2) := 0;
  v_despesas DECIMAL(15, 2) := 0;
BEGIN
  -- Calculate paid receitas (income)
  SELECT COALESCE(SUM(valor), 0) INTO v_receitas
  FROM api.transacoes
  WHERE conta_id = p_conta_id
    AND tipo = 'receita'
    AND pago = true
    AND excluido = false;

  -- Calculate paid despesas (expenses)
  SELECT COALESCE(SUM(valor), 0) INTO v_despesas
  FROM api.transacoes
  WHERE conta_id = p_conta_id
    AND tipo = 'despesa'
    AND pago = true
    AND excluido = false;

  -- Calculate net balance
  v_saldo := v_receitas - v_despesas;
  
  -- Update the account balance
  UPDATE api.contas
  SET saldo_atual = v_saldo
  WHERE id = p_conta_id;
  
  RETURN v_saldo;
END;
$$;

-- Recreate the function to recalculate all accounts' balances
CREATE OR REPLACE FUNCTION api.recalcular_saldos_todas_contas()
RETURNS TABLE (
  conta_id UUID,
  novo_saldo DECIMAL(15, 2)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_conta RECORD;
  v_novo_saldo DECIMAL(15, 2);
BEGIN
  -- Loop through all active accounts
  FOR v_conta IN 
    SELECT id FROM api.contas WHERE excluido = false
  LOOP
    -- Recalculate balance for this account
    v_novo_saldo := api.recalcular_saldo_conta(v_conta.id);
    
    -- Return the result
    conta_id := v_conta.id;
    novo_saldo := v_novo_saldo;
    RETURN NEXT;
  END LOOP;
END;
$$;

-- Execute the recalculation for all accounts
SELECT * FROM api.recalcular_saldos_todas_contas();

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION api.recalcular_saldo_conta(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION api.recalcular_saldos_todas_contas() TO authenticated;