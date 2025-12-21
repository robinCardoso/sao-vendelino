-- Migration: Add function to calculate account balance based on paid transactions
-- This function calculates the real-time balance considering only paid/received transactions

-- Create function to calculate account balance based on paid status
CREATE OR REPLACE FUNCTION api.calcular_saldo_conta_pago(p_conta_id UUID)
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
  
  RETURN v_saldo;
END;
$$;

-- Create function to get all accounts with their paid balances
CREATE OR REPLACE FUNCTION api.get_contas_com_saldos_pago()
RETURNS TABLE (
  id UUID,
  nome TEXT,
  tipo conta_tipo,
  saldo_pago DECIMAL(15, 2),
  saldo_atual DECIMAL(15, 2),
  descricao TEXT,
  ativa BOOLEAN,
  excluido BOOLEAN,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.id,
    c.nome,
    c.tipo,
    api.calcular_saldo_conta_pago(c.id) as saldo_pago,
    c.saldo_atual,
    c.descricao,
    c.ativa,
    c.excluido,
    c.created_at,
    c.updated_at
  FROM api.contas c
  WHERE c.excluido = false
  ORDER BY c.nome;
END;
$$;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION api.calcular_saldo_conta_pago(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION api.get_contas_com_saldos_pago() TO authenticated;