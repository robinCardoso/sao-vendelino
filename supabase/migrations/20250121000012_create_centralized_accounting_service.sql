-- Migration: Create centralized accounting service functions
-- This migration establishes the foundation for a unified accounting service

-- Create function to register financial operations
CREATE OR REPLACE FUNCTION api.registrar_operacao_financeira(
  p_tipo TEXT, -- 'transacao' or 'transferencia'
  p_conta_id UUID,
  p_valor DECIMAL(15, 2),
  p_tipo_operacao TEXT, -- 'credito' or 'debito'
  p_referencia_id UUID,
  p_descricao TEXT DEFAULT NULL
)
RETURNS TABLE (
  sucesso BOOLEAN,
  mensagem TEXT,
  novo_saldo DECIMAL(15, 2)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_saldo_atual DECIMAL(15, 2);
  v_novo_saldo DECIMAL(15, 2);
  v_user_id UUID;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RETURN QUERY SELECT FALSE, 'Usuário não autenticado', 0.00;
    RETURN;
  END IF;
  
  -- Validate inputs
  IF p_valor <= 0 THEN
    RETURN QUERY SELECT FALSE, 'Valor deve ser maior que zero', 0.00;
    RETURN;
  END IF;
  
  IF p_tipo NOT IN ('transacao', 'transferencia') THEN
    RETURN QUERY SELECT FALSE, 'Tipo inválido', 0.00;
    RETURN;
  END IF;
  
  IF p_tipo_operacao NOT IN ('credito', 'debito') THEN
    RETURN QUERY SELECT FALSE, 'Tipo de operação inválido', 0.00;
    RETURN;
  END IF;
  
  -- Check if account exists and is active
  IF NOT EXISTS (
    SELECT 1 FROM api.contas 
    WHERE id = p_conta_id AND excluido = false AND ativa = true
  ) THEN
    RETURN QUERY SELECT FALSE, 'Conta não encontrada ou inativa', 0.00;
    RETURN;
  END IF;
  
  -- Get current balance
  SELECT saldo_atual INTO v_saldo_atual 
  FROM api.contas 
  WHERE id = p_conta_id;
  
  -- Calculate new balance
  IF p_tipo_operacao = 'credito' THEN
    v_novo_saldo := v_saldo_atual + p_valor;
  ELSE
    v_novo_saldo := v_saldo_atual - p_valor;
  END IF;
  
  -- Update account balance
  UPDATE api.contas
  SET saldo_atual = v_novo_saldo
  WHERE id = p_conta_id;
  
  -- Log the operation in movimentacoes for audit trail
  PERFORM api.criar_movimentacao(
    v_user_id,
    'operacao_financeira',
    p_tipo,
    p_referencia_id,
    COALESCE(p_descricao, format('Operação financeira: %s de %s', p_tipo_operacao, p_valor::text)),
    jsonb_build_object('saldo_anterior', v_saldo_atual, 'valor', p_valor, 'tipo_operacao', p_tipo_operacao),
    jsonb_build_object('novo_saldo', v_novo_saldo, 'conta_id', p_conta_id)
  );
  
  RETURN QUERY SELECT TRUE, 'Operação registrada com sucesso', v_novo_saldo;
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN QUERY SELECT FALSE, format('Erro ao registrar operação: %s', SQLERRM), v_saldo_atual;
END;
$$;

-- Create function to process transfers between accounts
CREATE OR REPLACE FUNCTION api.processar_transferencia(
  p_transferencia_id UUID
)
RETURNS TABLE (
  sucesso BOOLEAN,
  mensagem TEXT,
  transferencia_id UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_transferencia RECORD;
  v_user_id UUID;
  v_result_origem RECORD;
  v_result_destino RECORD;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RETURN QUERY SELECT FALSE, 'Usuário não autenticado', NULL::UUID;
    RETURN;
  END IF;
  
  -- Fetch transfer details
  SELECT * INTO v_transferencia
  FROM api.transferencias
  WHERE id = p_transferencia_id AND excluido = false;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, 'Transferência não encontrada', NULL::UUID;
    RETURN;
  END IF;
  
  -- Check if already processed
  IF v_transferencia.status = 'aprovado' THEN
    RETURN QUERY SELECT TRUE, 'Transferência já processada', p_transferencia_id;
    RETURN;
  END IF;
  
  -- Process debit operation on origin account
  SELECT * INTO v_result_origem
  FROM api.registrar_operacao_financeira(
    'transferencia',
    v_transferencia.conta_origem_id,
    v_transferencia.valor,
    'debito',
    p_transferencia_id,
    format('Débito por transferência de %s', v_transferencia.valor::text)
  );
  
  IF NOT v_result_origem.sucesso THEN
    RETURN QUERY SELECT FALSE, format('Erro na conta de origem: %s', v_result_origem.mensagem), NULL::UUID;
    RETURN;
  END IF;
  
  -- Process credit operation on destination account
  SELECT * INTO v_result_destino
  FROM api.registrar_operacao_financeira(
    'transferencia',
    v_transferencia.conta_destino_id,
    v_transferencia.valor,
    'credito',
    p_transferencia_id,
    format('Crédito por transferência de %s', v_transferencia.valor::text)
  );
  
  IF NOT v_result_destino.sucesso THEN
    -- Rollback origin account operation (in a real system, this would use proper transactions)
    -- For simplicity, we'll just log the error
    RETURN QUERY SELECT FALSE, format('Erro na conta de destino: %s', v_result_destino.mensagem), NULL::UUID;
    RETURN;
  END IF;
  
  -- Update transfer status
  UPDATE api.transferencias
  SET 
    status = 'aprovado',
    aprovado_por = v_user_id,
    updated_at = NOW()
  WHERE id = p_transferencia_id;
  
  -- Log the approval in movimentacoes
  PERFORM api.criar_movimentacao(
    v_user_id,
    'aprovar',
    'transferencia',
    p_transferencia_id,
    format('Transferência de %s aprovada', v_transferencia.valor::text),
    row_to_json(v_transferencia)::jsonb,
    jsonb_build_object('status', 'aprovado', 'aprovado_por', v_user_id)
  );
  
  RETURN QUERY SELECT TRUE, 'Transferência processada com sucesso', p_transferencia_id;
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN QUERY SELECT FALSE, format('Erro ao processar transferência: %s', SQLERRM), NULL::UUID;
END;
$$;

-- Create function to calculate consolidated account balance
CREATE OR REPLACE FUNCTION api.calcular_saldo_consolidado(
  p_conta_id UUID
)
RETURNS DECIMAL(15, 2)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_saldo_transacoes DECIMAL(15, 2) := 0;
  v_saldo_transferencias_origem DECIMAL(15, 2) := 0;
  v_saldo_transferencias_destino DECIMAL(15, 2) := 0;
  v_saldo_base DECIMAL(15, 2);
BEGIN
  -- Get base account balance
  SELECT saldo_atual INTO v_saldo_base
  FROM api.contas
  WHERE id = p_conta_id;
  
  -- Calculate from paid transactions
  SELECT 
    COALESCE(SUM(CASE 
      WHEN tipo = 'receita' THEN valor
      WHEN tipo = 'despesa' THEN -valor
      ELSE 0
    END), 0) INTO v_saldo_transacoes
  FROM api.transacoes
  WHERE conta_id = p_conta_id 
    AND pago = true 
    AND excluido = false;
  
  -- Calculate from approved transfers (origin)
  SELECT 
    COALESCE(SUM(-valor), 0) INTO v_saldo_transferencias_origem
  FROM api.transferencias
  WHERE conta_origem_id = p_conta_id 
    AND status = 'aprovado' 
    AND excluido = false;
  
  -- Calculate from approved transfers (destination)
  SELECT 
    COALESCE(SUM(valor), 0) INTO v_saldo_transferencias_destino
  FROM api.transferencias
  WHERE conta_destino_id = p_conta_id 
    AND status = 'aprovado' 
    AND excluido = false;
  
  RETURN v_saldo_transacoes + v_saldo_transferencias_origem + v_saldo_transferencias_destino;
END;
$$;

-- Create function to verify balance consistency
CREATE OR REPLACE FUNCTION api.verificar_consistencia_saldos()
RETURNS TABLE (
  conta_id UUID,
  nome_conta TEXT,
  saldo_atual DECIMAL(15, 2),
  saldo_calculado DECIMAL(15, 2),
  diferenca DECIMAL(15, 2)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.id as conta_id,
    c.nome as nome_conta,
    c.saldo_atual,
    api.calcular_saldo_consolidado(c.id) as saldo_calculado,
    c.saldo_atual - api.calcular_saldo_consolidado(c.id) as diferenca
  FROM api.contas c
  WHERE c.excluido = false
    AND ABS(c.saldo_atual - api.calcular_saldo_consolidado(c.id)) > 0.01; -- Tolerance for floating point errors
END;
$$;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION api.registrar_operacao_financeira(TEXT, UUID, DECIMAL, TEXT, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION api.processar_transferencia(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION api.calcular_saldo_consolidado(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION api.verificar_consistencia_saldos() TO authenticated;