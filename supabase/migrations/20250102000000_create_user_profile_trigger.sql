-- Trigger para criar perfil de usuário automaticamente quando um usuário é criado
-- Este trigger garante que todos os usuários tenham um perfil na tabela user_profiles

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (id, nome, tipo_usuario, ativo)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', NEW.email),
    'conselho', -- Todos os novos usuários começam como conselho
    true
  )
  ON CONFLICT (id) DO NOTHING; -- Evita erro se o perfil já existir
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger que executa após inserção de novo usuário em auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Comentário explicativo
COMMENT ON FUNCTION public.handle_new_user() IS 
'Cria automaticamente um perfil de usuário na tabela user_profiles quando um novo usuário é criado no auth.users. Todos os usuários começam com tipo_usuario = conselho.';

