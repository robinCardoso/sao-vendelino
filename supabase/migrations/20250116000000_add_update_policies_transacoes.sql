-- Adicionar políticas RLS para UPDATE em transações e transferências

-- Política RLS para UPDATE em api.transacoes
DROP POLICY IF EXISTS "Usuários autenticados podem atualizar transações" ON api.transacoes;
CREATE POLICY "Usuários autenticados podem atualizar transações"
ON api.transacoes FOR UPDATE
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');

-- Política RLS para UPDATE em api.transferencias
DROP POLICY IF EXISTS "Usuários autenticados podem atualizar transferências" ON api.transferencias;
CREATE POLICY "Usuários autenticados podem atualizar transferências"
ON api.transferencias FOR UPDATE
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');

-- Política RLS para UPDATE em api.contas
DROP POLICY IF EXISTS "Tesoureiro e Presidente podem atualizar contas" ON api.contas;
CREATE POLICY "Tesoureiro e Presidente podem atualizar contas"
ON api.contas FOR UPDATE
USING (
  auth.role() = 'authenticated' AND
  EXISTS (
    SELECT 1 FROM api.user_profiles
    WHERE id = auth.uid() AND tipo_usuario IN ('tesoureiro', 'presidente')
  )
)
WITH CHECK (
  auth.role() = 'authenticated' AND
  EXISTS (
    SELECT 1 FROM api.user_profiles
    WHERE id = auth.uid() AND tipo_usuario IN ('tesoureiro', 'presidente')
  )
);

-- Política RLS para UPDATE em api.categorias
DROP POLICY IF EXISTS "Usuários autenticados podem atualizar categorias" ON api.categorias;
CREATE POLICY "Usuários autenticados podem atualizar categorias"
ON api.categorias FOR UPDATE
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');

