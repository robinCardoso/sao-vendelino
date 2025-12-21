-- Migration: Recalculate all account balances to ensure consistency
-- This migration ensures all account balances are correctly calculated based on paid transactions only

-- Create a standalone function to recalculate all account balances
DO $$
DECLARE
  v_conta RECORD;
  v_saldo DECIMAL(15, 2);
  v_receitas DECIMAL(15, 2);
  v_despesas DECIMAL(15, 2);
BEGIN
  -- Loop through all active accounts
  FOR v_conta IN 
    SELECT id FROM api.contas WHERE excluido = false
  LOOP
    -- Calculate paid receitas (income)
    SELECT COALESCE(SUM(valor), 0) INTO v_receitas
    FROM api.transacoes
    WHERE conta_id = v_conta.id
      AND tipo = 'receita'
      AND pago = true
      AND excluido = false;

    -- Calculate paid despesas (expenses)
    SELECT COALESCE(SUM(valor), 0) INTO v_despesas
    FROM api.transacoes
    WHERE conta_id = v_conta.id
      AND tipo = 'despesa'
      AND pago = true
      AND excluido = false;

    -- Calculate net balance
    v_saldo := v_receitas - v_despesas;
    
    -- Update the account balance
    UPDATE api.contas
    SET saldo_atual = v_saldo
    WHERE id = v_conta.id;
    
    -- Output for debugging
    RAISE NOTICE 'Conta % atualizada com saldo %', v_conta.id, v_saldo;
  END LOOP;
END $$;