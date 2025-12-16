-- Criar tabela de movimentações (log de auditoria)
-- Registra todas as ações realizadas no sistema

CREATE TABLE IF NOT EXISTS api.movimentacoes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  tipo_acao TEXT NOT NULL, -- 'criar', 'atualizar', 'excluir', 'aprovar', 'rejeitar'
  entidade_tipo TEXT NOT NULL, -- 'conta', 'transacao', 'transferencia', 'categoria', 'documento', 'fechamento', 'evento'
  entidade_id UUID,
  descricao TEXT NOT NULL, -- Descrição legível da ação
  dados_anteriores JSONB, -- Dados antes da alteração (para UPDATE)
  dados_novos JSONB, -- Dados após a alteração
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Adicionar soft delete também para movimentações (ANTES dos índices)
ALTER TABLE api.movimentacoes 
ADD COLUMN IF NOT EXISTS excluido BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

-- Índices para melhorar performance
CREATE INDEX IF NOT EXISTS idx_movimentacoes_user ON api.movimentacoes(user_id);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_tipo_acao ON api.movimentacoes(tipo_acao);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_entidade ON api.movimentacoes(entidade_tipo, entidade_id);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_created_at ON api.movimentacoes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_excluido ON api.movimentacoes(excluido) WHERE excluido = false;

-- Habilitar RLS
ALTER TABLE api.movimentacoes ENABLE ROW LEVEL SECURITY;

-- Política RLS: Usuários autenticados podem ver todas as movimentações
DROP POLICY IF EXISTS "Usuários autenticados podem ver movimentações" ON api.movimentacoes;
CREATE POLICY "Usuários autenticados podem ver movimentações"
ON api.movimentacoes FOR SELECT
USING (auth.role() = 'authenticated' AND excluido = false);

-- Política RLS: Sistema pode criar movimentações (via triggers)
DROP POLICY IF EXISTS "Sistema pode criar movimentações" ON api.movimentacoes;
CREATE POLICY "Sistema pode criar movimentações"
ON api.movimentacoes FOR INSERT
WITH CHECK (true); -- Permite inserção via triggers

-- Função helper para criar movimentação
CREATE OR REPLACE FUNCTION api.criar_movimentacao(
  p_user_id UUID,
  p_tipo_acao TEXT,
  p_entidade_tipo TEXT,
  p_entidade_id UUID,
  p_descricao TEXT,
  p_dados_anteriores JSONB DEFAULT NULL,
  p_dados_novos JSONB DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_movimentacao_id UUID;
BEGIN
  INSERT INTO api.movimentacoes (
    user_id,
    tipo_acao,
    entidade_tipo,
    entidade_id,
    descricao,
    dados_anteriores,
    dados_novos
  )
  VALUES (
    p_user_id,
    p_tipo_acao,
    p_entidade_tipo,
    p_entidade_id,
    p_descricao,
    p_dados_anteriores,
    p_dados_novos
  )
  RETURNING id INTO v_movimentacao_id;
  
  RETURN v_movimentacao_id;
END;
$$;

-- Trigger para contas
CREATE OR REPLACE FUNCTION api.log_movimentacao_contas()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_descricao TEXT;
BEGIN
  v_user_id := auth.uid();
  
  IF TG_OP = 'INSERT' THEN
    v_descricao := format('Conta "%s" criada', NEW.nome);
    PERFORM api.criar_movimentacao(
      v_user_id,
      'criar',
      'conta',
      NEW.id,
      v_descricao,
      NULL,
      row_to_json(NEW)::jsonb
    );
    RETURN NEW;
    
  ELSIF TG_OP = 'UPDATE' THEN
    -- Ignorar atualizações de updated_at e excluido
    IF OLD.excluido IS DISTINCT FROM NEW.excluido THEN
      IF NEW.excluido = true THEN
        v_descricao := format('Conta "%s" excluída', OLD.nome);
        PERFORM api.criar_movimentacao(
          v_user_id,
          'excluir',
          'conta',
          NEW.id,
          v_descricao,
          row_to_json(OLD)::jsonb,
          row_to_json(NEW)::jsonb
        );
      END IF;
    ELSIF OLD.updated_at IS DISTINCT FROM NEW.updated_at AND 
          (OLD.nome IS DISTINCT FROM NEW.nome OR 
           OLD.tipo IS DISTINCT FROM NEW.tipo OR 
           OLD.descricao IS DISTINCT FROM NEW.descricao OR 
           OLD.ativa IS DISTINCT FROM NEW.ativa) THEN
      v_descricao := format('Conta "%s" atualizada', NEW.nome);
      PERFORM api.criar_movimentacao(
        v_user_id,
        'atualizar',
        'conta',
        NEW.id,
        v_descricao,
        row_to_json(OLD)::jsonb,
        row_to_json(NEW)::jsonb
      );
    END IF;
    RETURN NEW;
  END IF;
  
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trigger_log_movimentacao_contas ON api.contas;
CREATE TRIGGER trigger_log_movimentacao_contas
  AFTER INSERT OR UPDATE ON api.contas
  FOR EACH ROW
  EXECUTE FUNCTION api.log_movimentacao_contas();

-- Trigger para transações
CREATE OR REPLACE FUNCTION api.log_movimentacao_transacoes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_descricao TEXT;
  v_tipo_texto TEXT;
BEGIN
  v_user_id := COALESCE(NEW.created_by, auth.uid());
  
  IF TG_OP = 'INSERT' THEN
    v_tipo_texto := CASE WHEN NEW.tipo = 'receita' THEN 'Receita' ELSE 'Despesa' END;
    v_descricao := format('%s de %s lançada', v_tipo_texto, NEW.valor::text);
    PERFORM api.criar_movimentacao(
      v_user_id,
      'criar',
      'transacao',
      NEW.id,
      v_descricao,
      NULL,
      row_to_json(NEW)::jsonb
    );
    RETURN NEW;
    
  ELSIF TG_OP = 'UPDATE' THEN
    -- Log de exclusão
    IF OLD.excluido IS DISTINCT FROM NEW.excluido AND NEW.excluido = true THEN
      v_tipo_texto := CASE WHEN OLD.tipo = 'receita' THEN 'Receita' ELSE 'Despesa' END;
      v_descricao := format('%s de %s excluída', v_tipo_texto, OLD.valor::text);
      PERFORM api.criar_movimentacao(
        v_user_id,
        'excluir',
        'transacao',
        NEW.id,
        v_descricao,
        row_to_json(OLD)::jsonb,
        row_to_json(NEW)::jsonb
      );
    -- Log de aprovação/rejeição
    ELSIF OLD.status IS DISTINCT FROM NEW.status THEN
      IF NEW.status = 'aprovado' THEN
        v_tipo_texto := CASE WHEN NEW.tipo = 'receita' THEN 'Receita' ELSE 'Despesa' END;
        v_descricao := format('%s de %s aprovada', v_tipo_texto, NEW.valor::text);
        PERFORM api.criar_movimentacao(
          COALESCE(NEW.aprovado_por, v_user_id),
          'aprovar',
          'transacao',
          NEW.id,
          v_descricao,
          row_to_json(OLD)::jsonb,
          row_to_json(NEW)::jsonb
        );
      ELSIF NEW.status = 'rejeitado' THEN
        v_tipo_texto := CASE WHEN NEW.tipo = 'receita' THEN 'Receita' ELSE 'Despesa' END;
        v_descricao := format('%s de %s rejeitada', v_tipo_texto, NEW.valor::text);
        PERFORM api.criar_movimentacao(
          COALESCE(NEW.aprovado_por, v_user_id),
          'rejeitar',
          'transacao',
          NEW.id,
          v_descricao,
          row_to_json(OLD)::jsonb,
          row_to_json(NEW)::jsonb
        );
      END IF;
    END IF;
    RETURN NEW;
  END IF;
  
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trigger_log_movimentacao_transacoes ON api.transacoes;
CREATE TRIGGER trigger_log_movimentacao_transacoes
  AFTER INSERT OR UPDATE ON api.transacoes
  FOR EACH ROW
  EXECUTE FUNCTION api.log_movimentacao_transacoes();

-- Trigger para transferências
CREATE OR REPLACE FUNCTION api.log_movimentacao_transferencias()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_descricao TEXT;
BEGIN
  v_user_id := COALESCE(NEW.created_by, auth.uid());
  
  IF TG_OP = 'INSERT' THEN
    v_descricao := format('Transferência de %s criada', NEW.valor::text);
    PERFORM api.criar_movimentacao(
      v_user_id,
      'criar',
      'transferencia',
      NEW.id,
      v_descricao,
      NULL,
      row_to_json(NEW)::jsonb
    );
    RETURN NEW;
    
  ELSIF TG_OP = 'UPDATE' THEN
    -- Log de exclusão
    IF OLD.excluido IS DISTINCT FROM NEW.excluido AND NEW.excluido = true THEN
      v_descricao := format('Transferência de %s excluída', OLD.valor::text);
      PERFORM api.criar_movimentacao(
        v_user_id,
        'excluir',
        'transferencia',
        NEW.id,
        v_descricao,
        row_to_json(OLD)::jsonb,
        row_to_json(NEW)::jsonb
      );
    -- Log de aprovação/rejeição
    ELSIF OLD.status IS DISTINCT FROM NEW.status THEN
      IF NEW.status = 'aprovado' THEN
        v_descricao := format('Transferência de %s aprovada', NEW.valor::text);
        PERFORM api.criar_movimentacao(
          COALESCE(NEW.aprovado_por, v_user_id),
          'aprovar',
          'transferencia',
          NEW.id,
          v_descricao,
          row_to_json(OLD)::jsonb,
          row_to_json(NEW)::jsonb
        );
      ELSIF NEW.status = 'rejeitado' THEN
        v_descricao := format('Transferência de %s rejeitada', NEW.valor::text);
        PERFORM api.criar_movimentacao(
          COALESCE(NEW.aprovado_por, v_user_id),
          'rejeitar',
          'transferencia',
          NEW.id,
          v_descricao,
          row_to_json(OLD)::jsonb,
          row_to_json(NEW)::jsonb
        );
      END IF;
    END IF;
    RETURN NEW;
  END IF;
  
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trigger_log_movimentacao_transferencias ON api.transferencias;
CREATE TRIGGER trigger_log_movimentacao_transferencias
  AFTER INSERT OR UPDATE ON api.transferencias
  FOR EACH ROW
  EXECUTE FUNCTION api.log_movimentacao_transferencias();

-- Trigger para categorias
CREATE OR REPLACE FUNCTION api.log_movimentacao_categorias()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_descricao TEXT;
BEGIN
  v_user_id := COALESCE(NEW.created_by, auth.uid());
  
  IF TG_OP = 'INSERT' THEN
    v_descricao := format('Categoria "%s" criada', NEW.nome);
    PERFORM api.criar_movimentacao(
      v_user_id,
      'criar',
      'categoria',
      NEW.id,
      v_descricao,
      NULL,
      row_to_json(NEW)::jsonb
    );
    RETURN NEW;
    
  ELSIF TG_OP = 'UPDATE' THEN
    -- Log de exclusão
    IF OLD.excluido IS DISTINCT FROM NEW.excluido AND NEW.excluido = true THEN
      v_descricao := format('Categoria "%s" excluída', OLD.nome);
      PERFORM api.criar_movimentacao(
        v_user_id,
        'excluir',
        'categoria',
        NEW.id,
        v_descricao,
        row_to_json(OLD)::jsonb,
        row_to_json(NEW)::jsonb
      );
    -- Log de atualização
    ELSIF OLD.nome IS DISTINCT FROM NEW.nome OR 
          OLD.cor IS DISTINCT FROM NEW.cor OR 
          OLD.descricao IS DISTINCT FROM NEW.descricao THEN
      v_descricao := format('Categoria "%s" atualizada', NEW.nome);
      PERFORM api.criar_movimentacao(
        v_user_id,
        'atualizar',
        'categoria',
        NEW.id,
        v_descricao,
        row_to_json(OLD)::jsonb,
        row_to_json(NEW)::jsonb
      );
    END IF;
    RETURN NEW;
  END IF;
  
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trigger_log_movimentacao_categorias ON api.categorias;
CREATE TRIGGER trigger_log_movimentacao_categorias
  AFTER INSERT OR UPDATE ON api.categorias
  FOR EACH ROW
  EXECUTE FUNCTION api.log_movimentacao_categorias();

-- Garantir permissões
GRANT SELECT ON api.movimentacoes TO authenticated;
GRANT EXECUTE ON FUNCTION api.criar_movimentacao TO authenticated;

-- Comentários
COMMENT ON TABLE api.movimentacoes IS 'Log de auditoria de todas as ações realizadas no sistema';
COMMENT ON COLUMN api.movimentacoes.tipo_acao IS 'Tipo de ação: criar, atualizar, excluir, aprovar, rejeitar';
COMMENT ON COLUMN api.movimentacoes.entidade_tipo IS 'Tipo de entidade: conta, transacao, transferencia, categoria, documento, fechamento';
COMMENT ON COLUMN api.movimentacoes.dados_anteriores IS 'Dados antes da alteração (JSON)';
COMMENT ON COLUMN api.movimentacoes.dados_novos IS 'Dados após a alteração (JSON)';

