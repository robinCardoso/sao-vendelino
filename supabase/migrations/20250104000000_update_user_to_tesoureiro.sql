-- Script para atualizar um usuário específico para tesoureiro
-- 
-- INSTRUÇÕES:
-- 1. Substitua 'EMAIL_DO_USUARIO@exemplo.com' pelo email do usuário que você quer atualizar
-- 2. Execute este script no SQL Editor do Supabase
-- 3. Ou use a interface Table Editor para editar diretamente

-- Opção 1: Atualizar por email (mais fácil)
UPDATE public.user_profiles
SET 
  tipo_usuario = 'tesoureiro',
  updated_at = NOW()
WHERE id = (
  SELECT id FROM auth.users WHERE email = 'EMAIL_DO_USUARIO@exemplo.com'
);

-- Opção 2: Atualizar por ID (se você já souber o ID)
-- UPDATE public.user_profiles
-- SET 
--   tipo_usuario = 'tesoureiro',
--   updated_at = NOW()
-- WHERE id = 'UUID_DO_USUARIO_AQUI';

-- Verificar se foi atualizado
SELECT 
  u.email,
  up.nome,
  up.tipo_usuario,
  up.ativo
FROM auth.users u
JOIN public.user_profiles up ON u.id = up.id
WHERE u.email = 'EMAIL_DO_USUARIO@exemplo.com';

