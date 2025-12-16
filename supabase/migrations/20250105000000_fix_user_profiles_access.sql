-- Garantir que a tabela user_profiles está no schema public e acessível
-- Este script verifica e corrige problemas de acesso à tabela

-- Verificar se a tabela existe no schema public
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'user_profiles'
  ) THEN
    RAISE EXCEPTION 'Tabela user_profiles não encontrada no schema public';
  END IF;
END $$;

-- Garantir que o schema public está no search_path
ALTER DATABASE postgres SET search_path TO public, extensions;

-- Verificar e recriar a política RLS se necessário
DROP POLICY IF EXISTS "Usuários veem seus próprios perfis" ON public.user_profiles;

CREATE POLICY "Usuários veem seus próprios perfis"
ON public.user_profiles FOR SELECT
USING (auth.uid() = id);

-- Garantir que RLS está habilitado
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Comentário para documentação
COMMENT ON TABLE public.user_profiles IS 'Perfis de usuários do sistema. Acessível via API do Supabase.';

