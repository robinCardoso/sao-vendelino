-- Migration: Fix account balance double update issue
-- This migration ensures that account balances are only updated once when a transaction 
-- is both approved and marked as paid

-- Update the marcar_transacao_paga function to properly check if balance should be updated
CREATE OR REPLACE FUNCTION api.marcar_transacao_paga(
  p_transacao_id UUID,
  p_data_pagamento DATE,
  p_atualizar_data_vencimento BOOLEAN DEFAULT false
)
RETURNS api.transacoes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_transacao RECORD;
  v_result api.transacoes;
  v_user_id UUID;
  v_descricao TEXT;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  -- Buscar a transação
  SELECT * INTO v_transacao
  FROM api.transacoes
  WHERE id = p_transacao_id AND excluido = false;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transação não encontrada';
  END IF;
  
  -- Se já está pago, não fazer nada
  IF v_transacao.pago THEN
    RETURN v_transacao;
  END IF;
  
  -- Atualizar transação
  UPDATE api.transacoes
  SET pago = true,
      data_pagamento = p_data_pagamento,
      data_vencimento = CASE 
        WHEN p_atualizar_data_vencimento THEN p_data_pagamento 
        ELSE data_vencimento 
      END
  WHERE id = p_transacao_id
  RETURNING * INTO v_result;
  
  -- Log the payment action in movimentacoes
  v_descricao := format(
    '%s de %s marcada como %s', 
    CASE WHEN v_result.tipo = 'receita' THEN 'Receita' ELSE 'Despesa' END,
    v_result.valor::text,
    CASE WHEN v_result.tipo = 'receita' THEN 'recebida' ELSE 'paga' END
  );
  
  PERFORM api.criar_movimentacao(
    v_user_id,
    'pagar',  -- New action type for payment
    'transacao',
    v_result.id,
    v_descricao,
    row_to_json(v_transacao)::jsonb,
    row_to_json(v_result)::jsonb
  );
  
  -- Atualizar saldo da conta quando marcar como pago
  -- SOMENTE se a transação NÃO ESTÁ APROVADA
  -- Se já estiver aprovada, o trigger já atualizou o saldo
  IF v_result.status != 'aprovado' THEN
    IF v_result.tipo = 'receita' THEN
      UPDATE api.contas
      SET saldo_atual = saldo_atual + v_result.valor
      WHERE id = v_result.conta_id;
    ELSIF v_result.tipo = 'despesa' THEN
      UPDATE api.contas
      SET saldo_atual = saldo_atual - v_result.valor
      WHERE id = v_result.conta_id;
    END IF;
  END IF;
  
  RETURN v_result;
END;
$$;

-- Update the estornar_transacao function to properly check if balance should be updated
CREATE OR REPLACE FUNCTION api.estornar_transacao(
  p_transacao_id UUID
)
RETURNS api.transacoes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_transacao RECORD;
  v_result api.transacoes;
  v_user_id UUID;
  v_descricao TEXT;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  -- Buscar a transação
  SELECT * INTO v_transacao
  FROM api.transacoes
  WHERE id = p_transacao_id AND excluido = false;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transação não encontrada';
  END IF;
  
  -- Se não está pago, não fazer nada
  IF NOT v_transacao.pago THEN
    RETURN v_transacao;
  END IF;
  
  -- Atualizar transação
  UPDATE api.transacoes
  SET pago = false,
      data_pagamento = NULL
  WHERE id = p_transacao_id
  RETURNING * INTO v_result;
  
  -- Log the reversal action in movimentacoes
  v_descricao := format(
    '%s de %s estornada', 
    CASE WHEN v_result.tipo = 'receita' THEN 'Receita' ELSE 'Despesa' END,
    v_result.valor::text
  );
  
  PERFORM api.criar_movimentacao(
    v_user_id,
    'estornar',
    'transacao',
    v_result.id,
    v_descricao,
    row_to_json(v_transacao)::jsonb,
    row_to_json(v_result)::jsonb
  );
  
  -- Atualizar saldo da conta quando estornar pagamento
  -- SOMENTE se a transação NÃO ESTÁ APROVADA
  -- Se já estiver aprovada, o trigger vai lidar com o saldo quando for rejeitada
  IF v_result.status != 'aprovado' THEN
    IF v_result.tipo = 'receita' THEN
      UPDATE api.contas
      SET saldo_atual = saldo_atual - v_result.valor
      WHERE id = v_result.conta_id;
    ELSIF v_result.tipo = 'despesa' THEN
      UPDATE api.contas
      SET saldo_atual = saldo_atual + v_result.valor
      WHERE id = v_result.conta_id;
    END IF;
  END IF;
  
  RETURN v_result;
END;
$$;

-- Update the approve_transaction function to avoid double balance updates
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

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION api.marcar_transacao_paga(UUID, DATE, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION api.estornar_transacao(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION api.approve_transaction(UUID) TO authenticated;