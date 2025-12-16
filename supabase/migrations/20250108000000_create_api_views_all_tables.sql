-- Criar views no schema api para todas as tabelas principais
-- Isso resolve o problema do PostgREST que só aceita o schema api

-- Garantir que o schema api existe
CREATE SCHEMA IF NOT EXISTS api;

-- View para contas
CREATE OR REPLACE VIEW api.contas AS
SELECT 
  id,
  nome,
  tipo,
  saldo_atual,
  descricao,
  ativa,
  created_at,
  updated_at
FROM public.contas;

-- View para transacoes
CREATE OR REPLACE VIEW api.transacoes AS
SELECT 
  id,
  conta_id,
  tipo,
  valor,
  descricao,
  categoria,
  data_transacao,
  transferencia_id,
  aprovado_por,
  status,
  created_by,
  created_at
FROM public.transacoes;

-- View para transferencias
CREATE OR REPLACE VIEW api.transferencias AS
SELECT 
  id,
  conta_origem_id,
  conta_destino_id,
  valor,
  descricao,
  data_transferencia,
  aprovado_por,
  status,
  created_by,
  created_at
FROM public.transferencias;

-- View para documentos
CREATE OR REPLACE VIEW api.documentos AS
SELECT 
  id,
  nome,
  tipo,
  arquivo_url,
  categoria,
  conta_id,
  transacao_id,
  tamanho,
  mime_type,
  uploaded_by,
  created_at
FROM public.documentos;

-- View para notificacoes
CREATE OR REPLACE VIEW api.notificacoes AS
SELECT 
  id,
  user_id,
  tipo,
  titulo,
  mensagem,
  lida,
  link,
  created_at
FROM public.notificacoes;

-- View para fechamentos
CREATE OR REPLACE VIEW api.fechamentos AS
SELECT 
  id,
  conta_id,
  mes,
  ano,
  saldo_inicial,
  saldo_final,
  receitas_total,
  despesas_total,
  documento_url,
  aprovado_por,
  created_at
FROM public.fechamentos;

-- Garantir permissões para todas as views
GRANT SELECT ON api.contas TO authenticated;
GRANT SELECT ON api.contas TO anon;
GRANT SELECT ON api.transacoes TO authenticated;
GRANT SELECT ON api.transacoes TO anon;
GRANT SELECT ON api.transferencias TO authenticated;
GRANT SELECT ON api.transferencias TO anon;
GRANT SELECT ON api.documentos TO authenticated;
GRANT SELECT ON api.documentos TO anon;
GRANT SELECT ON api.notificacoes TO authenticated;
GRANT SELECT ON api.notificacoes TO anon;
GRANT SELECT ON api.fechamentos TO authenticated;
GRANT SELECT ON api.fechamentos TO anon;

-- Comentários
COMMENT ON VIEW api.contas IS 'View que expõe contas do schema public para o schema api, permitindo acesso via PostgREST.';
COMMENT ON VIEW api.transacoes IS 'View que expõe transacoes do schema public para o schema api, permitindo acesso via PostgREST.';
COMMENT ON VIEW api.transferencias IS 'View que expõe transferencias do schema public para o schema api, permitindo acesso via PostgREST.';
COMMENT ON VIEW api.documentos IS 'View que expõe documentos do schema public para o schema api, permitindo acesso via PostgREST.';
COMMENT ON VIEW api.notificacoes IS 'View que expõe notificacoes do schema public para o schema api, permitindo acesso via PostgREST.';
COMMENT ON VIEW api.fechamentos IS 'View que expõe fechamentos do schema public para o schema api, permitindo acesso via PostgREST.';

