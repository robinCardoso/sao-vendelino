-- Atualizar tabela documentos para suportar tipos de documento específicos
-- Tipos: ata, alvara, seguro, contrato, outros

-- Adicionar coluna tipo_documento se não existir
ALTER TABLE api.documentos 
ADD COLUMN IF NOT EXISTS tipo_documento TEXT;

-- Atualizar documentos existentes que têm categoria mas não tipo_documento
-- Se categoria existir, usar como tipo_documento
UPDATE api.documentos 
SET tipo_documento = categoria 
WHERE tipo_documento IS NULL AND categoria IS NOT NULL;

-- Para documentos sem categoria, definir como 'outros'
UPDATE api.documentos 
SET tipo_documento = 'outros' 
WHERE tipo_documento IS NULL;

-- Adicionar comentário
COMMENT ON COLUMN api.documentos.tipo_documento IS 'Tipo do documento: ata, alvara, seguro, contrato, outros';

-- Criar índice para melhorar performance de filtros
CREATE INDEX IF NOT EXISTS idx_documentos_tipo_documento ON api.documentos(tipo_documento) WHERE excluido = false;

-- Atualizar políticas RLS para documentos (se necessário)
-- Verificar se já existem políticas de UPDATE e DELETE
DO $$
BEGIN
  -- Política de UPDATE
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'api' 
    AND tablename = 'documentos' 
    AND policyname = 'Usuários autenticados podem atualizar documentos'
  ) THEN
    CREATE POLICY "Usuários autenticados podem atualizar documentos"
    ON api.documentos FOR UPDATE
    USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');
  END IF;

  -- Política de DELETE (soft delete)
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'api' 
    AND tablename = 'documentos' 
    AND policyname = 'Usuários autenticados podem excluir documentos'
  ) THEN
    CREATE POLICY "Usuários autenticados podem excluir documentos"
    ON api.documentos FOR UPDATE
    USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');
  END IF;
END $$;

