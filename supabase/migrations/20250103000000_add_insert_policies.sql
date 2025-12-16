-- Políticas RLS para INSERT (criação de registros)

-- Contas: Apenas presidente e tesoureiro podem criar contas
CREATE POLICY "Presidente e tesoureiro podem criar contas"
ON contas FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.tipo_usuario IN ('presidente', 'tesoureiro')
  )
);

-- Contas: Apenas presidente e tesoureiro podem atualizar contas
CREATE POLICY "Presidente e tesoureiro podem atualizar contas"
ON contas FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.tipo_usuario IN ('presidente', 'tesoureiro')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.tipo_usuario IN ('presidente', 'tesoureiro')
  )
);

-- Transações: Usuários autenticados podem criar transações
CREATE POLICY "Usuários autenticados podem criar transações"
ON transacoes FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

-- Transações: Usuários autenticados podem atualizar transações
CREATE POLICY "Usuários autenticados podem atualizar transações"
ON transacoes FOR UPDATE
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');

-- Transferências: Usuários autenticados podem criar transferências
CREATE POLICY "Usuários autenticados podem criar transferências"
ON transferencias FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

-- Transferências: Usuários autenticados podem atualizar transferências
CREATE POLICY "Usuários autenticados podem atualizar transferências"
ON transferencias FOR UPDATE
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');

-- Documentos: Usuários autenticados podem criar documentos
CREATE POLICY "Usuários autenticados podem criar documentos"
ON documentos FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

-- Documentos: Usuários autenticados podem atualizar documentos
CREATE POLICY "Usuários autenticados podem atualizar documentos"
ON documentos FOR UPDATE
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');

-- Notificações: Usuários podem criar suas próprias notificações
CREATE POLICY "Usuários podem criar suas próprias notificações"
ON notificacoes FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Notificações: Usuários podem atualizar suas próprias notificações
CREATE POLICY "Usuários podem atualizar suas próprias notificações"
ON notificacoes FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Fechamentos: Usuários autenticados podem criar fechamentos
CREATE POLICY "Usuários autenticados podem criar fechamentos"
ON fechamentos FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

-- Fechamentos: Usuários autenticados podem atualizar fechamentos
CREATE POLICY "Usuários autenticados podem atualizar fechamentos"
ON fechamentos FOR UPDATE
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');

-- User profiles: Usuários podem atualizar seus próprios perfis
CREATE POLICY "Usuários podem atualizar seus próprios perfis"
ON user_profiles FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

