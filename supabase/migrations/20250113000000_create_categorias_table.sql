-- Criar tabela de categorias para transações
-- Permite gerenciar categorias com cores personalizadas

CREATE TABLE IF NOT EXISTS api.categorias (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL UNIQUE,
  cor TEXT NOT NULL DEFAULT '#3B82F6', -- Cor padrão azul
  descricao TEXT,
  ativa BOOLEAN DEFAULT true,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_categorias_nome ON api.categorias(nome);
CREATE INDEX IF NOT EXISTS idx_categorias_ativa ON api.categorias(ativa);
CREATE INDEX IF NOT EXISTS idx_categorias_created_by ON api.categorias(created_by);

-- Habilitar RLS
ALTER TABLE api.categorias ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
-- Todos os usuários autenticados podem ver categorias ativas
CREATE POLICY "Usuários autenticados podem ver categorias"
ON api.categorias FOR SELECT
USING (auth.role() = 'authenticated' AND ativa = true);

-- Todos os usuários autenticados podem criar categorias
CREATE POLICY "Usuários autenticados podem criar categorias"
ON api.categorias FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

-- Usuários podem atualizar suas próprias categorias
CREATE POLICY "Usuários podem atualizar suas próprias categorias"
ON api.categorias FOR UPDATE
USING (auth.uid() = created_by)
WITH CHECK (auth.uid() = created_by);

-- Usuários podem deletar suas próprias categorias
CREATE POLICY "Usuários podem deletar suas próprias categorias"
ON api.categorias FOR DELETE
USING (auth.uid() = created_by);

-- Trigger para atualizar updated_at
CREATE TRIGGER update_categorias_updated_at
  BEFORE UPDATE ON api.categorias
  FOR EACH ROW
  EXECUTE FUNCTION api.update_updated_at_column();

-- Inserir algumas categorias padrão
INSERT INTO api.categorias (nome, cor, descricao, created_by)
SELECT 
  categoria.nome,
  categoria.cor,
  categoria.descricao,
  (SELECT id FROM auth.users LIMIT 1) -- Usar primeiro usuário disponível
FROM (VALUES
  ('Alimentação', '#EF4444', 'Gastos com alimentação'),
  ('Material', '#10B981', 'Compras de materiais'),
  ('Transporte', '#3B82F6', 'Gastos com transporte'),
  ('Eventos', '#8B5CF6', 'Gastos relacionados a eventos'),
  ('Obras', '#F59E0B', 'Gastos com obras e reformas'),
  ('Doações', '#EC4899', 'Doações recebidas'),
  ('Dízimos', '#06B6D4', 'Dízimos recebidos'),
  ('Outros', '#6B7280', 'Outras categorias')
) AS categoria(nome, cor, descricao)
WHERE NOT EXISTS (
  SELECT 1 FROM api.categorias WHERE api.categorias.nome = categoria.nome
);

-- Garantir permissões
GRANT SELECT, INSERT, UPDATE, DELETE ON api.categorias TO authenticated;

-- Comentários
COMMENT ON TABLE api.categorias IS 'Tabela de categorias para transações. Permite organizar transações por categoria com cores personalizadas.';
COMMENT ON COLUMN api.categorias.cor IS 'Cor em formato hexadecimal (ex: #3B82F6) para exibição visual da categoria.';

