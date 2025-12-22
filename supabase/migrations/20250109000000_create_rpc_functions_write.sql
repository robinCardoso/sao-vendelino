-- Criar funções RPC para operações de escrita (INSERT/UPDATE/DELETE)
-- Isso resolve o problema do PostgREST que só aceita schema api para leitura

-- Garantir que o schema api existe
CREATE SCHEMA IF NOT EXISTS api;

-- Função para criar conta
CREATE OR REPLACE FUNCTION public.create_conta(
  p_nome TEXT,
  p_tipo conta_tipo,
  p_descricao TEXT DEFAULT NULL,
  p_saldo_atual DECIMAL(15, 2) DEFAULT 0.00,
  p_ativa BOOLEAN DEFAULT true
)
RETURNS TABLE (
  id UUID,
  nome TEXT,
  tipo conta_tipo,
  saldo_atual DECIMAL(15, 2),
  descricao TEXT,
  ativa BOOLEAN,
  created_by UUID,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_result public.contas;
  v_user_id UUID;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;
  
  INSERT INTO public.contas (nome, tipo, descricao, saldo_atual, ativa, created_by)
  VALUES (p_nome, p_tipo, p_descricao, p_saldo_atual, p_ativa, v_user_id)
  RETURNING * INTO v_result;
  
  RETURN QUERY SELECT * FROM public.contas WHERE id = v_result.id;
END;
$$;

-- Função para atualizar conta
CREATE OR REPLACE FUNCTION public.update_conta(
  p_id UUID,
  p_nome TEXT DEFAULT NULL,
  p_tipo conta_tipo DEFAULT NULL,
  p_descricao TEXT DEFAULT NULL,
  p_ativa BOOLEAN DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  nome TEXT,
  tipo conta_tipo,
  saldo_atual DECIMAL(15, 2),
  descricao TEXT,
  ativa BOOLEAN,
  created_by UUID,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_result public.contas;
BEGIN
  UPDATE public.contas
  SET 
    nome = COALESCE(p_nome, nome),
    tipo = COALESCE(p_tipo, tipo),
    descricao = COALESCE(p_descricao, descricao),
    ativa = COALESCE(p_ativa, ativa),
    updated_at = NOW()
  WHERE id = p_id
  RETURNING * INTO v_result;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conta não encontrada';
  END IF;
  
  RETURN QUERY SELECT * FROM public.contas WHERE id = v_result.id;
END;
$$;

-- Função para excluir conta (soft delete)
CREATE OR REPLACE FUNCTION public.delete_conta(p_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE public.contas
  SET excluido = true, updated_at = NOW()
  WHERE id = p_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conta não encontrada';
  END IF;
  
  RETURN true;
END;
$$;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION public.create_conta TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_conta TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_conta TO authenticated;

COMMENT ON FUNCTION public.create_conta IS 'Cria uma nova conta. Usa SECURITY DEFINER para garantir acesso mesmo com RLS.';
COMMENT ON FUNCTION public.update_conta IS 'Atualiza uma conta existente. Usa SECURITY DEFINER para garantir acesso mesmo com RLS.';
COMMENT ON FUNCTION public.delete_conta IS 'Exclui (soft delete) uma conta existente. Usa SECURITY DEFINER para garantir acesso mesmo com RLS.';

-- Função para criar transação
CREATE OR REPLACE FUNCTION public.create_transacao(
  p_conta_id UUID,
  p_tipo transacao_tipo,
  p_valor DECIMAL(15, 2),
  p_descricao TEXT DEFAULT NULL,
  p_categoria TEXT DEFAULT NULL,
  p_data_transacao DATE DEFAULT CURRENT_DATE,
  p_status status_enum DEFAULT 'pendente'
)
RETURNS TABLE (
  id UUID,
  conta_id UUID,
  tipo transacao_tipo,
  valor DECIMAL(15, 2),
  descricao TEXT,
  categoria TEXT,
  data_transacao DATE,
  transferencia_id UUID,
  aprovado_por UUID,
  status status_enum,
  created_by UUID,
  created_at TIMESTAMPTZ
)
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

-- Função para criar transferência
CREATE OR REPLACE FUNCTION public.create_transferencia(
  p_conta_origem_id UUID,
  p_conta_destino_id UUID,
  p_valor DECIMAL(15, 2),
  p_descricao TEXT DEFAULT NULL,
  p_data_transferencia DATE DEFAULT CURRENT_DATE,
  p_status status_enum DEFAULT 'pendente'
)
RETURNS TABLE (
  id UUID,
  conta_origem_id UUID,
  conta_destino_id UUID,
  valor DECIMAL(15, 2),
  descricao TEXT,
  data_transferencia DATE,
  aprovado_por UUID,
  status status_enum,
  created_by UUID,
  created_at TIMESTAMPTZ
)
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

-- Garantir permissões
GRANT EXECUTE ON FUNCTION public.create_conta TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_conta TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_transacao TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_transferencia TO authenticated;

-- Comentários
COMMENT ON FUNCTION public.create_conta IS 'Cria uma nova conta. Usa SECURITY DEFINER para garantir acesso mesmo com RLS.';
COMMENT ON FUNCTION public.update_conta IS 'Atualiza uma conta existente. Usa SECURITY DEFINER para garantir acesso mesmo com RLS.';
COMMENT ON FUNCTION public.create_transacao IS 'Cria uma nova transação. Usa SECURITY DEFINER para garantir acesso mesmo com RLS.';
COMMENT ON FUNCTION public.create_transferencia IS 'Cria uma nova transferência. Usa SECURITY DEFINER para garantir acesso mesmo com RLS.';

