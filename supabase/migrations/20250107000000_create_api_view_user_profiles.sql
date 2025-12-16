-- Criar view no schema api que aponta para public.user_profiles
-- Isso resolve o problema do PostgREST que só aceita o schema api

-- Criar schema api se não existir
CREATE SCHEMA IF NOT EXISTS api;

-- Criar view no schema api
CREATE OR REPLACE VIEW api.user_profiles AS
SELECT 
  id,
  nome,
  tipo_usuario,
  ativo,
  created_at,
  updated_at
FROM public.user_profiles;

-- Habilitar RLS na view (se necessário)
-- Nota: Views não suportam RLS diretamente, então precisamos usar a política da tabela base

-- Garantir permissões
GRANT SELECT ON api.user_profiles TO authenticated;
GRANT SELECT ON api.user_profiles TO anon;

-- Comentário
COMMENT ON VIEW api.user_profiles IS 'View que expõe user_profiles do schema public para o schema api, permitindo acesso via PostgREST.';

