-- Corrigir funções RPC para evitar erro 406 do PostgREST
-- O problema é que o PostgREST só aceita funções no schema api
-- Vamos criar funções wrapper no schema api que chamam as funções do public

-- Recriar função create_conta no schema public (mantém a original)
CREATE OR REPLACE FUNCTION public.create_conta(
  p_nome TEXT,
  p_tipo conta_tipo,
  p_descricao TEXT DEFAULT NULL,
  p_saldo_atual DECIMAL(15, 2) DEFAULT 0.00,
  p_ativa BOOLEAN DEFAULT true
)
RETURNS SETOF public.contas
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_result public.contas;
BEGIN
  INSERT INTO public.contas (nome, tipo, descricao, saldo_atual, ativa)
  VALUES (p_nome, p_tipo, p_descricao, p_saldo_atual, p_ativa)
  RETURNING * INTO v_result;
  
  RETURN QUERY SELECT * FROM public.contas WHERE id = v_result.id;
END;
$$;

-- Criar função wrapper no schema api que chama a função do public
CREATE OR REPLACE FUNCTION api.create_conta(
  p_nome TEXT,
  p_tipo conta_tipo,
  p_descricao TEXT DEFAULT NULL,
  p_saldo_atual DECIMAL(15, 2) DEFAULT 0.00,
  p_ativa BOOLEAN DEFAULT true
)
RETURNS SETOF api.contas
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, api, pg_temp
AS $$
BEGIN
  RETURN QUERY 
  SELECT * FROM api.contas 
  WHERE id IN (
    SELECT id FROM public.create_conta(p_nome, p_tipo, p_descricao, p_saldo_atual, p_ativa)
  );
END;
$$;

-- Recriar função create_transacao no schema public
CREATE OR REPLACE FUNCTION public.create_transacao(
  p_conta_id UUID,
  p_tipo transacao_tipo,
  p_valor DECIMAL(15, 2),
  p_descricao TEXT DEFAULT NULL,
  p_categoria TEXT DEFAULT NULL,
  p_data_transacao DATE DEFAULT CURRENT_DATE,
  p_status status_enum DEFAULT 'pendente'
)
RETURNS SETOF public.transacoes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_result public.transacoes;
BEGIN
  -- Obter ID do usuário atual
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;
  
  INSERT INTO public.transacoes (
    conta_id, tipo, valor, descricao, categoria, 
    data_transacao, status, created_by
  )
  VALUES (
    p_conta_id, p_tipo, p_valor, p_descricao, p_categoria,
    p_data_transacao, p_status, v_user_id
  )
  RETURNING * INTO v_result;
  
  RETURN QUERY SELECT * FROM public.transacoes WHERE id = v_result.id;
END;
$$;

-- Criar função wrapper no schema api para create_transacao
CREATE OR REPLACE FUNCTION api.create_transacao(
  p_conta_id UUID,
  p_tipo transacao_tipo,
  p_valor DECIMAL(15, 2),
  p_descricao TEXT DEFAULT NULL,
  p_categoria TEXT DEFAULT NULL,
  p_data_transacao DATE DEFAULT CURRENT_DATE,
  p_status status_enum DEFAULT 'pendente'
)
RETURNS SETOF api.transacoes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, api, pg_temp
AS $$
BEGIN
  RETURN QUERY 
  SELECT * FROM api.transacoes 
  WHERE id IN (
    SELECT id FROM public.create_transacao(
      p_conta_id, p_tipo, p_valor, p_descricao, 
      p_categoria, p_data_transacao, p_status
    )
  );
END;
$$;

-- Recriar função create_transferencia no schema public
CREATE OR REPLACE FUNCTION public.create_transferencia(
  p_conta_origem_id UUID,
  p_conta_destino_id UUID,
  p_valor DECIMAL(15, 2),
  p_descricao TEXT DEFAULT NULL,
  p_data_transferencia DATE DEFAULT CURRENT_DATE,
  p_status status_enum DEFAULT 'pendente'
)
RETURNS SETOF public.transferencias
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_result public.transferencias;
BEGIN
  -- Obter ID do usuário atual
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;
  
  -- Validar que as contas são diferentes
  IF p_conta_origem_id = p_conta_destino_id THEN
    RAISE EXCEPTION 'Conta de origem e destino não podem ser iguais';
  END IF;
  
  INSERT INTO public.transferencias (
    conta_origem_id, conta_destino_id, valor, descricao,
    data_transferencia, status, created_by
  )
  VALUES (
    p_conta_origem_id, p_conta_destino_id, p_valor, p_descricao,
    p_data_transferencia, p_status, v_user_id
  )
  RETURNING * INTO v_result;
  
  RETURN QUERY SELECT * FROM public.transferencias WHERE id = v_result.id;
END;
$$;

-- Criar função wrapper no schema api para create_transferencia
CREATE OR REPLACE FUNCTION api.create_transferencia(
  p_conta_origem_id UUID,
  p_conta_destino_id UUID,
  p_valor DECIMAL(15, 2),
  p_descricao TEXT DEFAULT NULL,
  p_data_transferencia DATE DEFAULT CURRENT_DATE,
  p_status status_enum DEFAULT 'pendente'
)
RETURNS SETOF api.transferencias
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, api, pg_temp
AS $$
BEGIN
  RETURN QUERY 
  SELECT * FROM api.transferencias 
  WHERE id IN (
    SELECT id FROM public.create_transferencia(
      p_conta_origem_id, p_conta_destino_id, p_valor, 
      p_descricao, p_data_transferencia, p_status
    )
  );
END;
$$;

-- Garantir permissões para funções do public
GRANT EXECUTE ON FUNCTION public.create_conta TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_transacao TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_transferencia TO authenticated;

-- Criar função wrapper no schema api para get_user_profile
CREATE OR REPLACE FUNCTION api.get_user_profile()
RETURNS SETOF api.user_profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, api, pg_temp
AS $$
BEGIN
  RETURN QUERY 
  SELECT * FROM api.user_profiles 
  WHERE id = auth.uid();
END;
$$;

-- Garantir permissões para funções do public
GRANT EXECUTE ON FUNCTION public.create_conta TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_transacao TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_transferencia TO authenticated;

-- Garantir permissões para funções do api
GRANT EXECUTE ON FUNCTION api.create_conta TO authenticated;
GRANT EXECUTE ON FUNCTION api.create_transacao TO authenticated;
GRANT EXECUTE ON FUNCTION api.create_transferencia TO authenticated;
GRANT EXECUTE ON FUNCTION api.get_user_profile TO authenticated;

-- Comentários
COMMENT ON FUNCTION api.create_conta IS 'Wrapper no schema api que chama public.create_conta. Necessário porque PostgREST só aceita schema api.';
COMMENT ON FUNCTION api.create_transacao IS 'Wrapper no schema api que chama public.create_transacao. Necessário porque PostgREST só aceita schema api.';
COMMENT ON FUNCTION api.create_transferencia IS 'Wrapper no schema api que chama public.create_transferencia. Necessário porque PostgREST só aceita schema api.';
COMMENT ON FUNCTION api.get_user_profile IS 'Wrapper no schema api que busca perfil do usuário. Necessário porque PostgREST só aceita schema api.';
