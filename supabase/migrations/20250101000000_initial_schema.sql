-- Criar extensões
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enum para tipo de usuário
CREATE TYPE user_role AS ENUM ('presidente', 'tesoureiro', 'conselho');

-- Enum para tipo de conta
CREATE TYPE conta_tipo AS ENUM ('comunidade', 'igreja', 'evento', 'projeto');

-- Enum para tipo de transação
CREATE TYPE transacao_tipo AS ENUM ('receita', 'despesa', 'transferencia');

-- Enum para status
CREATE TYPE status_enum AS ENUM ('pendente', 'aprovado', 'rejeitado');

-- Tabela de contas
CREATE TABLE contas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL,
  tipo conta_tipo NOT NULL,
  saldo_atual DECIMAL(15, 2) DEFAULT 0.00,
  descricao TEXT,
  ativa BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de transações
CREATE TABLE transacoes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conta_id UUID NOT NULL REFERENCES contas(id) ON DELETE CASCADE,
  tipo transacao_tipo NOT NULL,
  valor DECIMAL(15, 2) NOT NULL,
  descricao TEXT,
  categoria TEXT,
  data_transacao DATE NOT NULL DEFAULT CURRENT_DATE,
  transferencia_id UUID,
  aprovado_por UUID REFERENCES auth.users(id),
  status status_enum DEFAULT 'pendente',
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de transferências
CREATE TABLE transferencias (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conta_origem_id UUID NOT NULL REFERENCES contas(id),
  conta_destino_id UUID NOT NULL REFERENCES contas(id),
  valor DECIMAL(15, 2) NOT NULL,
  descricao TEXT,
  data_transferencia DATE NOT NULL DEFAULT CURRENT_DATE,
  aprovado_por UUID REFERENCES auth.users(id),
  status status_enum DEFAULT 'pendente',
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CHECK (conta_origem_id != conta_destino_id)
);

-- Adicionar foreign key para transferencia_id
ALTER TABLE transacoes
ADD CONSTRAINT fk_transferencia
FOREIGN KEY (transferencia_id) REFERENCES transferencias(id) ON DELETE SET NULL;

-- Tabela de documentos
CREATE TABLE documentos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL,
  tipo TEXT NOT NULL, -- 'pdf', 'imagem'
  arquivo_url TEXT NOT NULL,
  categoria TEXT, -- 'evento', 'obra', 'conta', etc
  conta_id UUID REFERENCES contas(id),
  transacao_id UUID REFERENCES transacoes(id),
  tamanho BIGINT,
  mime_type TEXT,
  uploaded_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de notificações
CREATE TABLE notificacoes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL, -- 'transacao', 'transferencia', 'aprovacao', 'sistema'
  titulo TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  lida BOOLEAN DEFAULT false,
  link TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de fechamentos
CREATE TABLE fechamentos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conta_id UUID NOT NULL REFERENCES contas(id),
  mes INTEGER NOT NULL,
  ano INTEGER NOT NULL,
  saldo_inicial DECIMAL(15, 2) NOT NULL,
  saldo_final DECIMAL(15, 2) NOT NULL,
  receitas_total DECIMAL(15, 2) DEFAULT 0.00,
  despesas_total DECIMAL(15, 2) DEFAULT 0.00,
  documento_url TEXT,
  aprovado_por UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(conta_id, mes, ano)
);

-- Tabela de perfil de usuário (estende auth.users)
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT,
  tipo_usuario user_role DEFAULT 'conselho',
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Trigger para atualizar saldo ao criar transação aprovada
CREATE OR REPLACE FUNCTION atualizar_saldo_conta()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'aprovado' THEN
    IF NEW.tipo = 'receita' THEN
      UPDATE contas
      SET saldo_atual = saldo_atual + NEW.valor,
          updated_at = NOW()
      WHERE id = NEW.conta_id;
    ELSIF NEW.tipo = 'despesa' THEN
      UPDATE contas
      SET saldo_atual = saldo_atual - NEW.valor,
          updated_at = NOW()
      WHERE id = NEW.conta_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_atualizar_saldo
AFTER INSERT OR UPDATE ON transacoes
FOR EACH ROW
WHEN (NEW.status = 'aprovado')
EXECUTE FUNCTION atualizar_saldo_conta();

-- Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_contas_updated_at
BEFORE UPDATE ON contas
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_profiles_updated_at
BEFORE UPDATE ON user_profiles
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Índices para performance
CREATE INDEX idx_transacoes_conta_id ON transacoes(conta_id);
CREATE INDEX idx_transacoes_data ON transacoes(data_transacao);
CREATE INDEX idx_transacoes_status ON transacoes(status);
CREATE INDEX idx_transacoes_created_by ON transacoes(created_by);
CREATE INDEX idx_contas_tipo ON contas(tipo);
CREATE INDEX idx_contas_ativa ON contas(ativa);
CREATE INDEX idx_transferencias_origem ON transferencias(conta_origem_id);
CREATE INDEX idx_transferencias_destino ON transferencias(conta_destino_id);
CREATE INDEX idx_transferencias_status ON transferencias(status);
CREATE INDEX idx_documentos_conta ON documentos(conta_id);
CREATE INDEX idx_documentos_transacao ON documentos(transacao_id);
CREATE INDEX idx_notificacoes_user ON notificacoes(user_id);
CREATE INDEX idx_notificacoes_lida ON notificacoes(lida);
CREATE INDEX idx_fechamentos_conta ON fechamentos(conta_id);
CREATE INDEX idx_fechamentos_mes_ano ON fechamentos(conta_id, mes, ano);

-- RLS (Row Level Security) - Habilitar
ALTER TABLE contas ENABLE ROW LEVEL SECURITY;
ALTER TABLE transacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE transferencias ENABLE ROW LEVEL SECURITY;
ALTER TABLE documentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE notificacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE fechamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Políticas RLS básicas (serão expandidas conforme necessário)
-- Contas: Todos os usuários autenticados podem ver
CREATE POLICY "Usuários autenticados podem ver contas"
ON contas FOR SELECT
USING (auth.role() = 'authenticated');

-- Transações: Usuários autenticados podem ver
CREATE POLICY "Usuários autenticados podem ver transações"
ON transacoes FOR SELECT
USING (auth.role() = 'authenticated');

-- Transferências: Usuários autenticados podem ver
CREATE POLICY "Usuários autenticados podem ver transferências"
ON transferencias FOR SELECT
USING (auth.role() = 'authenticated');

-- Documentos: Usuários autenticados podem ver
CREATE POLICY "Usuários autenticados podem ver documentos"
ON documentos FOR SELECT
USING (auth.role() = 'authenticated');

-- Notificações: Usuários só veem suas próprias notificações
CREATE POLICY "Usuários veem apenas suas notificações"
ON notificacoes FOR SELECT
USING (auth.uid() = user_id);

-- Fechamentos: Usuários autenticados podem ver
CREATE POLICY "Usuários autenticados podem ver fechamentos"
ON fechamentos FOR SELECT
USING (auth.role() = 'authenticated');

-- User profiles: Usuários podem ver seus próprios perfis
CREATE POLICY "Usuários veem seus próprios perfis"
ON user_profiles FOR SELECT
USING (auth.uid() = id);

