-- Criar função RPC para buscar perfil do usuário
-- Isso contorna o problema do PostgREST com a tabela user_profiles
-- A função deve estar no schema public, mas será exposta via API

CREATE OR REPLACE FUNCTION public.get_user_profile()
RETURNS TABLE (
  id UUID,
  nome TEXT,
  tipo_usuario user_role,
  ativo BOOLEAN,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    up.id,
    up.nome,
    up.tipo_usuario,
    up.ativo,
    up.created_at,
    up.updated_at
  FROM public.user_profiles up
  WHERE up.id = auth.uid();
END;
$$;

-- Garantir que a função está acessível
GRANT EXECUTE ON FUNCTION public.get_user_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_profile() TO anon;
GRANT EXECUTE ON FUNCTION public.get_user_profile() TO service_role;

-- Comentário
COMMENT ON FUNCTION public.get_user_profile() IS 'Retorna o perfil do usuário autenticado atual. Usa SECURITY DEFINER para garantir acesso mesmo com RLS.';

