-- Configurar Storage e políticas RLS para documentos
-- Este arquivo deve ser executado após criar o bucket 'documentos' no Supabase Storage

-- Criar bucket 'documentos' se não existir (via SQL não é possível, mas documentamos aqui)
-- No Supabase Dashboard: Storage > Create bucket > Name: 'documentos', Public: false

-- Políticas RLS para o bucket 'documentos'
-- Permitir que usuários autenticados façam upload
CREATE POLICY "Usuários autenticados podem fazer upload de documentos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'documentos' AND
  auth.role() = 'authenticated'
);

-- Permitir que usuários autenticados leiam documentos
CREATE POLICY "Usuários autenticados podem ler documentos"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'documentos' AND
  auth.role() = 'authenticated'
);

-- Permitir que usuários autenticados atualizem seus próprios documentos
-- (opcional - se quiser permitir edição de arquivos)
CREATE POLICY "Usuários autenticados podem atualizar documentos"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'documentos' AND
  auth.role() = 'authenticated'
)
WITH CHECK (
  bucket_id = 'documentos' AND
  auth.role() = 'authenticated'
);

-- Permitir que usuários autenticados excluam documentos
CREATE POLICY "Usuários autenticados podem excluir documentos"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'documentos' AND
  auth.role() = 'authenticated'
);

-- Comentários
COMMENT ON POLICY "Usuários autenticados podem fazer upload de documentos" ON storage.objects IS 'Permite que usuários autenticados façam upload de documentos no bucket documentos';
COMMENT ON POLICY "Usuários autenticados podem ler documentos" ON storage.objects IS 'Permite que usuários autenticados leiam documentos do bucket documentos';
COMMENT ON POLICY "Usuários autenticados podem atualizar documentos" ON storage.objects IS 'Permite que usuários autenticados atualizem documentos no bucket documentos';
COMMENT ON POLICY "Usuários autenticados podem excluir documentos" ON storage.objects IS 'Permite que usuários autenticados excluam documentos do bucket documentos';

