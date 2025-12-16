-- Atualizar função create_transacao para aceitar evento_id

DROP FUNCTION IF EXISTS api.create_transacao(UUID, transacao_tipo, DECIMAL, TEXT, TEXT, DATE, status_enum);

CREATE OR REPLACE FUNCTION api.create_transacao(
  p_conta_id UUID,
  p_tipo transacao_tipo,
  p_valor DECIMAL(15, 2),
  p_descricao TEXT DEFAULT NULL,
  p_categoria TEXT DEFAULT NULL,
  p_data_transacao DATE DEFAULT CURRENT_DATE,
  p_status status_enum DEFAULT 'pendente',
  p_evento_id UUID DEFAULT NULL
)
RETURNS SETOF api.transacoes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_result api.transacoes;
BEGIN
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;
  
  INSERT INTO api.transacoes (
    conta_id, tipo, valor, descricao, categoria, 
    data_transacao, status, created_by, evento_id
  )
  VALUES (
    p_conta_id, p_tipo, p_valor, p_descricao, p_categoria,
    p_data_transacao, p_status, v_user_id, p_evento_id
  )
  RETURNING * INTO v_result;
  
  RETURN QUERY SELECT * FROM api.transacoes WHERE id = v_result.id;
END;
$$;

-- Atualizar função create_transferencia para aceitar evento_id

DROP FUNCTION IF EXISTS api.create_transferencia(UUID, UUID, DECIMAL, TEXT, DATE, status_enum);

CREATE OR REPLACE FUNCTION api.create_transferencia(
  p_conta_origem_id UUID,
  p_conta_destino_id UUID,
  p_valor DECIMAL(15, 2),
  p_descricao TEXT DEFAULT NULL,
  p_data_transferencia DATE DEFAULT CURRENT_DATE,
  p_status status_enum DEFAULT 'pendente',
  p_evento_id UUID DEFAULT NULL
)
RETURNS SETOF api.transferencias
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_result api.transferencias;
BEGIN
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;
  
  IF p_conta_origem_id = p_conta_destino_id THEN
    RAISE EXCEPTION 'Conta de origem e destino não podem ser iguais';
  END IF;
  
  INSERT INTO api.transferencias (
    conta_origem_id, conta_destino_id, valor, descricao,
    data_transferencia, status, created_by, evento_id
  )
  VALUES (
    p_conta_origem_id, p_conta_destino_id, p_valor, p_descricao,
    p_data_transferencia, p_status, v_user_id, p_evento_id
  )
  RETURNING * INTO v_result;
  
  RETURN QUERY SELECT * FROM api.transferencias WHERE id = v_result.id;
END;
$$;

