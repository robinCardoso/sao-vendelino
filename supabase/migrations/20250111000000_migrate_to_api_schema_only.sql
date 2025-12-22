-- Migração completa: Mover tudo para o schema API e eliminar duplicação
-- Esta migração simplifica a arquitetura usando apenas o schema api

-- 1. Garantir que o schema api existe
CREATE SCHEMA IF NOT EXISTS api;

-- 2. Mover todas as tabelas do public para api
-- Nota: Não podemos usar ALTER TABLE para mover entre schemas diretamente
-- Vamos criar as tabelas no api e migrar os dados

-- Criar tabelas no schema api
-- Recriar tabela contas com coluna created_by
CREATE TABLE IF NOT EXISTS api.contas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL,
  tipo conta_tipo NOT NULL,
  saldo_atual DECIMAL(15, 2) DEFAULT 0.00,
  descricao TEXT,
  ativa BOOLEAN DEFAULT true,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_contas_created_by ON api.contas(created_by);

CREATE TABLE IF NOT EXISTS api.transacoes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conta_id UUID NOT NULL,
  tipo transacao_tipo NOT NULL,
  valor DECIMAL(15, 2) NOT NULL,
  descricao TEXT,
  categoria TEXT,
  data_transacao DATE NOT NULL DEFAULT CURRENT_DATE,
  transferencia_id UUID,
  aprovado_por UUID REFERENCES auth.users(id),
  status status_enum DEFAULT 'pendente',
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT fk_transacoes_conta FOREIGN KEY (conta_id) REFERENCES api.contas(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS api.transferencias (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conta_origem_id UUID NOT NULL,
  conta_destino_id UUID NOT NULL,
  valor DECIMAL(15, 2) NOT NULL,
  descricao TEXT,
  data_transferencia DATE NOT NULL DEFAULT CURRENT_DATE,
  aprovado_por UUID REFERENCES auth.users(id),
  status status_enum DEFAULT 'pendente',
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT fk_transferencias_origem FOREIGN KEY (conta_origem_id) REFERENCES api.contas(id),
  CONSTRAINT fk_transferencias_destino FOREIGN KEY (conta_destino_id) REFERENCES api.contas(id),
  CONSTRAINT check_contas_diferentes CHECK (conta_origem_id != conta_destino_id)
);

CREATE TABLE IF NOT EXISTS api.documentos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL,
  tipo TEXT NOT NULL,
  arquivo_url TEXT NOT NULL,
  categoria TEXT,
  conta_id UUID REFERENCES api.contas(id),
  transacao_id UUID REFERENCES api.transacoes(id),
  tamanho BIGINT,
  mime_type TEXT,
  uploaded_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS api.notificacoes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL,
  titulo TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  lida BOOLEAN DEFAULT false,
  link TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS api.fechamentos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conta_id UUID NOT NULL REFERENCES api.contas(id),
  mes INTEGER NOT NULL,
  ano INTEGER NOT NULL,
  saldo_inicial DECIMAL(15, 2) NOT NULL,
  saldo_final DECIMAL(15, 2) NOT NULL,
  receitas_total DECIMAL(15, 2) DEFAULT 0.00,
  despesas_total DECIMAL(15, 2) DEFAULT 0.00,
  documento_url TEXT,
  aprovado_por UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT unique_fechamento UNIQUE(conta_id, mes, ano)
);

CREATE TABLE IF NOT EXISTS api.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT,
  tipo_usuario user_role DEFAULT 'conselho',
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Adicionar foreign key para transferencia_id em transacoes (se não existir)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'fk_transferencia' 
    AND conrelid = 'api.transacoes'::regclass
  ) THEN
    ALTER TABLE api.transacoes
    ADD CONSTRAINT fk_transferencia FOREIGN KEY (transferencia_id) REFERENCES api.transferencias(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Migrar dados do public para api (se existirem)
-- Verificar se as tabelas existem no public antes de migrar
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'contas') THEN
    INSERT INTO api.contas SELECT * FROM public.contas ON CONFLICT (id) DO NOTHING;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'transacoes') THEN
    INSERT INTO api.transacoes SELECT * FROM public.transacoes ON CONFLICT (id) DO NOTHING;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'transferencias') THEN
    INSERT INTO api.transferencias SELECT * FROM public.transferencias ON CONFLICT (id) DO NOTHING;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'documentos') THEN
    INSERT INTO api.documentos SELECT * FROM public.documentos ON CONFLICT (id) DO NOTHING;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'notificacoes') THEN
    INSERT INTO api.notificacoes SELECT * FROM public.notificacoes ON CONFLICT (id) DO NOTHING;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'fechamentos') THEN
    INSERT INTO api.fechamentos SELECT * FROM public.fechamentos ON CONFLICT (id) DO NOTHING;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_profiles') THEN
    INSERT INTO api.user_profiles SELECT * FROM public.user_profiles ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;

-- Criar índices no schema api
CREATE INDEX IF NOT EXISTS idx_transacoes_conta ON api.transacoes(conta_id);
CREATE INDEX IF NOT EXISTS idx_transacoes_data ON api.transacoes(data_transacao);
CREATE INDEX IF NOT EXISTS idx_transacoes_status ON api.transacoes(status);
CREATE INDEX IF NOT EXISTS idx_transferencias_origem ON api.transferencias(conta_origem_id);
CREATE INDEX IF NOT EXISTS idx_transferencias_destino ON api.transferencias(conta_destino_id);
CREATE INDEX IF NOT EXISTS idx_transferencias_status ON api.transferencias(status);
CREATE INDEX IF NOT EXISTS idx_documentos_conta ON api.documentos(conta_id);
CREATE INDEX IF NOT EXISTS idx_documentos_transacao ON api.documentos(transacao_id);
CREATE INDEX IF NOT EXISTS idx_notificacoes_user ON api.notificacoes(user_id);
CREATE INDEX IF NOT EXISTS idx_notificacoes_lida ON api.notificacoes(lida);
CREATE INDEX IF NOT EXISTS idx_fechamentos_conta ON api.fechamentos(conta_id);
CREATE INDEX IF NOT EXISTS idx_fechamentos_mes_ano ON api.fechamentos(conta_id, mes, ano);

-- Habilitar RLS nas tabelas do api
ALTER TABLE api.contas ENABLE ROW LEVEL SECURITY;
ALTER TABLE api.transacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE api.transferencias ENABLE ROW LEVEL SECURITY;
ALTER TABLE api.documentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE api.notificacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE api.fechamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE api.user_profiles ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para api.contas
DROP POLICY IF EXISTS "Usuários autenticados podem ver contas" ON api.contas;
CREATE POLICY "Usuários autenticados podem ver contas"
ON api.contas FOR SELECT
USING (
  -- Users can see their own accounts or all accounts if they are treasurers/presidents/council
  created_by = auth.uid() 
  OR EXISTS (
    SELECT 1 FROM api.user_profiles 
    WHERE id = auth.uid() AND tipo_usuario IN ('tesoureiro', 'presidente', 'conselho')
  )
);

DROP POLICY IF EXISTS "Tesoureiro e Presidente podem criar contas" ON api.contas;
CREATE POLICY "Tesoureiro e Presidente podem criar contas"
ON api.contas FOR INSERT
WITH CHECK (
  auth.role() = 'authenticated' AND
  EXISTS (
    SELECT 1 FROM api.user_profiles
    WHERE id = auth.uid() AND tipo_usuario IN ('tesoureiro', 'presidente')
  )
);

DROP POLICY IF EXISTS "Proprietários e Tesoureiro podem atualizar contas" ON api.contas;
CREATE POLICY "Proprietários e Tesoureiro podem atualizar contas"
ON api.contas FOR UPDATE
USING (
  created_by = auth.uid() 
  OR EXISTS (
    SELECT 1 FROM api.user_profiles
    WHERE id = auth.uid() AND tipo_usuario IN ('tesoureiro', 'presidente')
  )
);

-- Políticas RLS para api.transacoes
DROP POLICY IF EXISTS "Usuários autenticados podem ver transações" ON api.transacoes;
CREATE POLICY "Usuários autenticados podem ver transações"
ON api.transacoes FOR SELECT
USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Usuários autenticados podem criar transações" ON api.transacoes;
CREATE POLICY "Usuários autenticados podem criar transações"
ON api.transacoes FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

-- Políticas RLS para api.transferencias
DROP POLICY IF EXISTS "Usuários autenticados podem ver transferências" ON api.transferencias;
CREATE POLICY "Usuários autenticados podem ver transferências"
ON api.transferencias FOR SELECT
USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Usuários autenticados podem criar transferências" ON api.transferencias;
CREATE POLICY "Usuários autenticados podem criar transferências"
ON api.transferencias FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

-- Políticas RLS para api.documentos
DROP POLICY IF EXISTS "Usuários autenticados podem ver documentos" ON api.documentos;
CREATE POLICY "Usuários autenticados podem ver documentos"
ON api.documentos FOR SELECT
USING (auth.role() = 'authenticated');

-- Políticas RLS para api.notificacoes
DROP POLICY IF EXISTS "Usuários veem apenas suas notificações" ON api.notificacoes;
CREATE POLICY "Usuários veem apenas suas notificações"
ON api.notificacoes FOR SELECT
USING (auth.uid() = user_id);

-- Políticas RLS para api.fechamentos
DROP POLICY IF EXISTS "Usuários autenticados podem ver fechamentos" ON api.fechamentos;
CREATE POLICY "Usuários autenticados podem ver fechamentos"
ON api.fechamentos FOR SELECT
USING (auth.role() = 'authenticated');

-- Políticas RLS para api.user_profiles
DROP POLICY IF EXISTS "Usuários veem seus próprios perfis" ON api.user_profiles;
CREATE POLICY "Usuários veem seus próprios perfis"
ON api.user_profiles FOR SELECT
USING (auth.uid() = id);

DROP POLICY IF EXISTS "Usuários podem atualizar seus próprios perfis" ON api.user_profiles;
CREATE POLICY "Usuários podem atualizar seus próprios perfis"
ON api.user_profiles FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Recriar funções RPC diretamente no schema api (sem wrappers)
-- IMPORTANTE: Remover triggers primeiro, depois as funções
-- Remover triggers que dependem das funções
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS update_contas_updated_at ON api.contas;
DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON api.user_profiles;
DROP TRIGGER IF EXISTS trigger_atualizar_saldo ON api.transacoes;

-- Agora podemos remover as funções
-- Remover do schema api
DROP FUNCTION IF EXISTS api.create_conta(TEXT, conta_tipo, TEXT, DECIMAL, BOOLEAN);
DROP FUNCTION IF EXISTS api.create_transacao(UUID, transacao_tipo, DECIMAL, TEXT, TEXT, DATE, status_enum);
DROP FUNCTION IF EXISTS api.create_transferencia(UUID, UUID, DECIMAL, TEXT, DATE, status_enum);
DROP FUNCTION IF EXISTS api.get_user_profile();
DROP FUNCTION IF EXISTS api.handle_new_user();
DROP FUNCTION IF EXISTS api.update_updated_at_column();
DROP FUNCTION IF EXISTS api.atualizar_saldo_conta();

-- Remover do schema public (se existirem)
DROP FUNCTION IF EXISTS public.create_conta(TEXT, conta_tipo, TEXT, DECIMAL, BOOLEAN);
DROP FUNCTION IF EXISTS public.create_transacao(UUID, transacao_tipo, DECIMAL, TEXT, TEXT, DATE, status_enum);
DROP FUNCTION IF EXISTS public.create_transferencia(UUID, UUID, DECIMAL, TEXT, DATE, status_enum);
DROP FUNCTION IF EXISTS public.get_user_profile();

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
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_result api.contas;
BEGIN
  INSERT INTO api.contas (nome, tipo, descricao, saldo_atual, ativa)
  VALUES (p_nome, p_tipo, p_descricao, p_saldo_atual, p_ativa)
  RETURNING * INTO v_result;
  
  RETURN QUERY SELECT * FROM api.contas WHERE id = v_result.id;
END;
$$;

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
    data_transacao, status, created_by
  )
  VALUES (
    p_conta_id, p_tipo, p_valor, p_descricao, p_categoria,
    p_data_transacao, p_status, v_user_id
  )
  RETURNING * INTO v_result;
  
  RETURN QUERY SELECT * FROM api.transacoes WHERE id = v_result.id;
END;
$$;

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
    data_transferencia, status, created_by
  )
  VALUES (
    p_conta_origem_id, p_conta_destino_id, p_valor, p_descricao,
    p_data_transferencia, p_status, v_user_id
  )
  RETURNING * INTO v_result;
  
  RETURN QUERY SELECT * FROM api.transferencias WHERE id = v_result.id;
END;
$$;

CREATE OR REPLACE FUNCTION api.get_user_profile()
RETURNS SETOF api.user_profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
BEGIN
  RETURN QUERY 
  SELECT * FROM api.user_profiles 
  WHERE id = auth.uid();
END;
$$;

-- Recriar trigger para criar perfil automaticamente
-- (Triggers já foram removidos acima)
CREATE OR REPLACE FUNCTION api.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
BEGIN
  INSERT INTO api.user_profiles (id, tipo_usuario)
  VALUES (NEW.id, 'conselho')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Trigger já foi removido acima, apenas criar novamente
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION api.handle_new_user();

-- Recriar trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION api.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_contas_updated_at
  BEFORE UPDATE ON api.contas
  FOR EACH ROW
  EXECUTE FUNCTION api.update_updated_at_column();

CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON api.user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION api.update_updated_at_column();

-- Recriar trigger para atualizar saldo
CREATE OR REPLACE FUNCTION api.atualizar_saldo_conta()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
BEGIN
  IF NEW.status = 'aprovado' THEN
    IF NEW.tipo = 'receita' THEN
      UPDATE api.contas
      SET saldo_atual = saldo_atual + NEW.valor
      WHERE id = NEW.conta_id;
    ELSIF NEW.tipo = 'despesa' THEN
      UPDATE api.contas
      SET saldo_atual = saldo_atual - NEW.valor
      WHERE id = NEW.conta_id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_atualizar_saldo ON api.transacoes;
CREATE TRIGGER trigger_atualizar_saldo
  AFTER INSERT OR UPDATE OF status ON api.transacoes
  FOR EACH ROW
  WHEN (NEW.status = 'aprovado')
  EXECUTE FUNCTION api.atualizar_saldo_conta();

-- Garantir permissões
GRANT USAGE ON SCHEMA api TO authenticated;
GRANT USAGE ON SCHEMA api TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON api.contas TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON api.transacoes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON api.transferencias TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON api.documentos TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON api.notificacoes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON api.fechamentos TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON api.user_profiles TO authenticated;

GRANT EXECUTE ON FUNCTION api.create_conta TO authenticated;
GRANT EXECUTE ON FUNCTION api.create_transacao TO authenticated;
GRANT EXECUTE ON FUNCTION api.create_transferencia TO authenticated;
GRANT EXECUTE ON FUNCTION api.get_user_profile TO authenticated;

-- Comentários
COMMENT ON SCHEMA api IS 'Schema principal da aplicação. Todas as tabelas e funções estão aqui para simplificar a arquitetura.';
COMMENT ON TABLE api.contas IS 'Tabela de contas financeiras. Agora no schema api.';
COMMENT ON TABLE api.transacoes IS 'Tabela de transações financeiras. Agora no schema api.';
COMMENT ON TABLE api.transferencias IS 'Tabela de transferências entre contas. Agora no schema api.';

