-- Adicionar soft delete (exclusão lógica) em todas as tabelas
-- Isso permite "excluir" registros sem perder dados históricos

-- Adicionar colunas de soft delete em todas as tabelas principais
ALTER TABLE api.contas 
ADD COLUMN IF NOT EXISTS excluido BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE api.transacoes 
ADD COLUMN IF NOT EXISTS excluido BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE api.transferencias 
ADD COLUMN IF NOT EXISTS excluido BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE api.documentos 
ADD COLUMN IF NOT EXISTS excluido BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE api.notificacoes 
ADD COLUMN IF NOT EXISTS excluido BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE api.fechamentos 
ADD COLUMN IF NOT EXISTS excluido BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE api.categorias 
ADD COLUMN IF NOT EXISTS excluido BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

-- Criar índices para melhorar performance das queries que filtram por excluido
CREATE INDEX IF NOT EXISTS idx_contas_excluido ON api.contas(excluido) WHERE excluido = false;
CREATE INDEX IF NOT EXISTS idx_transacoes_excluido ON api.transacoes(excluido) WHERE excluido = false;
CREATE INDEX IF NOT EXISTS idx_transferencias_excluido ON api.transferencias(excluido) WHERE excluido = false;
CREATE INDEX IF NOT EXISTS idx_documentos_excluido ON api.documentos(excluido) WHERE excluido = false;
CREATE INDEX IF NOT EXISTS idx_notificacoes_excluido ON api.notificacoes(excluido) WHERE excluido = false;
CREATE INDEX IF NOT EXISTS idx_fechamentos_excluido ON api.fechamentos(excluido) WHERE excluido = false;
CREATE INDEX IF NOT EXISTS idx_categorias_excluido ON api.categorias(excluido) WHERE excluido = false;

-- Função helper para soft delete genérico
CREATE OR REPLACE FUNCTION api.soft_delete_record(
  p_table_name TEXT,
  p_record_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_sql TEXT;
BEGIN
  -- Construir query dinâmica para fazer soft delete
  v_sql := format(
    'UPDATE api.%I SET excluido = true, deleted_at = NOW() WHERE id = $1',
    p_table_name
  );
  
  EXECUTE v_sql USING p_record_id;
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$;

-- Função helper para restaurar registro (undo soft delete)
CREATE OR REPLACE FUNCTION api.restore_record(
  p_table_name TEXT,
  p_record_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_sql TEXT;
BEGIN
  -- Construir query dinâmica para restaurar
  v_sql := format(
    'UPDATE api.%I SET excluido = false, deleted_at = NULL WHERE id = $1',
    p_table_name
  );
  
  EXECUTE v_sql USING p_record_id;
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$;

-- Atualizar políticas RLS para considerar apenas registros não excluídos
-- As políticas existentes já filtram por autenticação, agora precisamos garantir
-- que apenas registros não excluídos sejam retornados

-- Comentários
COMMENT ON COLUMN api.contas.excluido IS 'Indica se a conta foi excluída logicamente (soft delete)';
COMMENT ON COLUMN api.contas.deleted_at IS 'Data e hora da exclusão lógica';
COMMENT ON COLUMN api.transacoes.excluido IS 'Indica se a transação foi excluída logicamente (soft delete)';
COMMENT ON COLUMN api.transacoes.deleted_at IS 'Data e hora da exclusão lógica';
COMMENT ON COLUMN api.transferencias.excluido IS 'Indica se a transferência foi excluída logicamente (soft delete)';
COMMENT ON COLUMN api.transferencias.deleted_at IS 'Data e hora da exclusão lógica';
COMMENT ON COLUMN api.documentos.excluido IS 'Indica se o documento foi excluído logicamente (soft delete)';
COMMENT ON COLUMN api.documentos.deleted_at IS 'Data e hora da exclusão lógica';
COMMENT ON COLUMN api.notificacoes.excluido IS 'Indica se a notificação foi excluída logicamente (soft delete)';
COMMENT ON COLUMN api.notificacoes.deleted_at IS 'Data e hora da exclusão lógica';
COMMENT ON COLUMN api.fechamentos.excluido IS 'Indica se o fechamento foi excluído logicamente (soft delete)';
COMMENT ON COLUMN api.fechamentos.deleted_at IS 'Data e hora da exclusão lógica';
COMMENT ON COLUMN api.categorias.excluido IS 'Indica se a categoria foi excluída logicamente (soft delete)';
COMMENT ON COLUMN api.categorias.deleted_at IS 'Data e hora da exclusão lógica';

COMMENT ON FUNCTION api.soft_delete_record IS 'Função genérica para fazer soft delete em qualquer tabela do schema api';
COMMENT ON FUNCTION api.restore_record IS 'Função genérica para restaurar um registro excluído logicamente';

-- Garantir permissões
GRANT EXECUTE ON FUNCTION api.soft_delete_record TO authenticated;
GRANT EXECUTE ON FUNCTION api.restore_record TO authenticated;

