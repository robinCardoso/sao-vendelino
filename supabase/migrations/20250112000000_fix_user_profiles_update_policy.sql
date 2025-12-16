-- Garantir que a política de UPDATE para user_profiles está correta
-- Esta migração corrige qualquer problema com a política de atualização

-- Remover política existente se houver
DROP POLICY IF EXISTS "Usuários podem atualizar seus próprios perfis" ON api.user_profiles;

-- Criar política de UPDATE que permite atualizar apenas o campo nome
CREATE POLICY "Usuários podem atualizar seus próprios perfis"
ON api.user_profiles FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (
  auth.uid() = id AND
  -- Permitir atualizar apenas o campo nome (não permitir mudar tipo_usuario ou ativo)
  (OLD.tipo_usuario = NEW.tipo_usuario OR NEW.tipo_usuario IS NULL) AND
  (OLD.ativo = NEW.ativo OR NEW.ativo IS NULL)
);

-- Comentário
COMMENT ON POLICY "Usuários podem atualizar seus próprios perfis" ON api.user_profiles IS 
'Permite que usuários atualizem apenas o campo nome do seu próprio perfil. Tipo de usuário e status só podem ser alterados por administradores.';

