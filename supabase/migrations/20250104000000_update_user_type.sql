-- Script para atualizar tipo de usuário facilmente
-- Use este script após criar o usuário via convite do Supabase

-- Exemplo: Atualizar usuário para tesoureiro pelo email
-- Substitua 'email@exemplo.com' pelo email do usuário

UPDATE public.user_profiles
SET 
  tipo_usuario = 'tesoureiro',
  nome = COALESCE(nome, (SELECT email FROM auth.users WHERE id = user_profiles.id))
WHERE id = (
  SELECT id FROM auth.users WHERE email = 'email@exemplo.com'
);

-- Ou atualizar pelo ID do usuário diretamente:
-- UPDATE public.user_profiles
-- SET tipo_usuario = 'tesoureiro'
-- WHERE id = 'uuid-do-usuario-aqui';

-- Verificar o resultado:
-- SELECT 
--   u.email,
--   up.tipo_usuario,
--   up.nome
-- FROM auth.users u
-- JOIN public.user_profiles up ON u.id = up.id
-- WHERE u.email = 'email@exemplo.com';

