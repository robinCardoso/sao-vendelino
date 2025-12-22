-- Migration: Create consolidated reporting functions
-- This migration establishes reliable reporting mechanisms based on integrated financial data

-- Create function to get consolidated account balances
CREATE OR REPLACE FUNCTION api.get_saldos_consolidados()
RETURNS TABLE (
  conta_id UUID,
  nome_conta TEXT,
  tipo_conta TEXT,
  saldo_atual DECIMAL(15, 2),
  saldo_consolidado DECIMAL(15, 2),
  diferenca DECIMAL(15, 2)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.id as conta_id,
    c.nome as nome_conta,
    c.tipo as tipo_conta,
    c.saldo_atual,
    api.calcular_saldo_consolidado(c.id) as saldo_consolidado,
    c.saldo_atual - api.calcular_saldo_consolidado(c.id) as diferenca
  FROM api.contas c
  WHERE c.excluido = false AND c.ativa = true
    AND (
      -- Users can see their own accounts
      c.usuario_id = auth.uid()
      OR
      -- Treasurers, council members, and presidents can see all accounts
      EXISTS (
        SELECT 1 FROM api.user_profiles up 
        WHERE up.id = auth.uid() AND up.tipo_usuario IN ('tesoureiro', 'conselho', 'presidente')
      )
    )
  ORDER BY c.nome;
END;
$$;

-- Create function to get transaction summary by account and period
CREATE OR REPLACE FUNCTION api.get_resumo_transacoes_por_conta(
  p_data_inicio DATE,
  p_data_fim DATE,
  p_conta_id UUID DEFAULT NULL
)
RETURNS TABLE (
  conta_id UUID,
  nome_conta TEXT,
  tipo_conta TEXT,
  total_receitas DECIMAL(15, 2),
  total_despesas DECIMAL(15, 2),
  saldo_periodo DECIMAL(15, 2),
  qtd_transacoes BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.id as conta_id,
    c.nome as nome_conta,
    c.tipo as tipo_conta,
    COALESCE(SUM(CASE WHEN t.tipo = 'receita' THEN t.valor ELSE 0 END), 0) as total_receitas,
    COALESCE(SUM(CASE WHEN t.tipo = 'despesa' THEN t.valor ELSE 0 END), 0) as total_despesas,
    COALESCE(SUM(CASE 
      WHEN t.tipo = 'receita' THEN t.valor 
      WHEN t.tipo = 'despesa' THEN -t.valor 
      ELSE 0 
    END), 0) as saldo_periodo,
    COUNT(t.id) as qtd_transacoes
  FROM api.contas c
  LEFT JOIN api.transacoes t ON c.id = t.conta_id 
    AND t.data_transacao BETWEEN p_data_inicio AND p_data_fim
    AND t.pago = true 
    AND t.excluido = false
  WHERE c.excluido = false 
    AND c.ativa = true
    AND (p_conta_id IS NULL OR c.id = p_conta_id)
    AND (
      -- Users can see their own accounts
      c.usuario_id = auth.uid()
      OR
      -- Treasurers, council members, and presidents can see all accounts
      EXISTS (
        SELECT 1 FROM api.user_profiles up 
        WHERE up.id = auth.uid() AND up.tipo_usuario IN ('tesoureiro', 'conselho', 'presidente')
      )
    )
  GROUP BY c.id, c.nome, c.tipo
  ORDER BY c.nome;
END;
$$;

-- Create function to get transfer summary by account and period
CREATE OR REPLACE FUNCTION api.get_resumo_transferencias_por_conta(
  p_data_inicio DATE,
  p_data_fim DATE,
  p_conta_id UUID DEFAULT NULL
)
RETURNS TABLE (
  conta_id UUID,
  nome_conta TEXT,
  tipo_conta TEXT,
  total_enviadas DECIMAL(15, 2),
  total_recebidas DECIMAL(15, 2),
  saldo_transferencias DECIMAL(15, 2),
  qtd_transferencias BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
BEGIN
  RETURN QUERY
  WITH transferencias_conta AS (
    -- Transferências de saída
    SELECT 
      t.conta_origem_id as conta_id,
      t.valor,
      t.data_transferencia,
      'saida' as tipo_movimento
    FROM api.transferencias t
    WHERE t.data_transferencia BETWEEN p_data_inicio AND p_data_fim
      AND t.status = 'aprovado'
      AND t.excluido = false
      AND (p_conta_id IS NULL OR t.conta_origem_id = p_conta_id)
      AND EXISTS (
        SELECT 1 FROM api.contas c 
        WHERE c.id = t.conta_origem_id 
        AND (
          c.usuario_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM api.user_profiles up 
            WHERE up.id = auth.uid() AND up.tipo_usuario IN ('tesoureiro', 'conselho', 'presidente')
          )
        )
      )
    
    UNION ALL
    
    -- Transferências de entrada
    SELECT 
      t.conta_destino_id as conta_id,
      t.valor,
      t.data_transferencia,
      'entrada' as tipo_movimento
    FROM api.transferencias t
    WHERE t.data_transferencia BETWEEN p_data_inicio AND p_data_fim
      AND t.status = 'aprovado'
      AND t.excluido = false
      AND (p_conta_id IS NULL OR t.conta_destino_id = p_conta_id)
      AND EXISTS (
        SELECT 1 FROM api.contas c 
        WHERE c.id = t.conta_destino_id 
        AND (
          c.usuario_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM api.user_profiles up 
            WHERE up.id = auth.uid() AND up.tipo_usuario IN ('tesoureiro', 'conselho', 'presidente')
          )
        )
      )
  )
  SELECT 
    c.id as conta_id,
    c.nome as nome_conta,
    c.tipo as tipo_conta,
    COALESCE(SUM(CASE WHEN tc.tipo_movimento = 'saida' THEN tc.valor ELSE 0 END), 0) as total_enviadas,
    COALESCE(SUM(CASE WHEN tc.tipo_movimento = 'entrada' THEN tc.valor ELSE 0 END), 0) as total_recebidas,
    COALESCE(SUM(CASE 
      WHEN tc.tipo_movimento = 'entrada' THEN tc.valor 
      WHEN tc.tipo_movimento = 'saida' THEN -tc.valor 
      ELSE 0 
    END), 0) as saldo_transferencias,
    COUNT(tc.*) as qtd_transferencias
  FROM api.contas c
  LEFT JOIN transferencias_conta tc ON c.id = tc.conta_id
  WHERE c.excluido = false 
    AND c.ativa = true
    AND (p_conta_id IS NULL OR c.id = p_conta_id)
    AND (
      -- Users can see their own accounts
      c.usuario_id = auth.uid()
      OR
      -- Treasurers, council members, and presidents can see all accounts
      EXISTS (
        SELECT 1 FROM api.user_profiles up 
        WHERE up.id = auth.uid() AND up.tipo_usuario IN ('tesoureiro', 'conselho', 'presidente')
      )
    )
  GROUP BY c.id, c.nome, c.tipo
  ORDER BY c.nome;
END;
$$;

-- Create function to get consolidated financial report
CREATE OR REPLACE FUNCTION api.get_relatorio_financeiro_consolidado(
  p_data_inicio DATE,
  p_data_fim DATE,
  p_conta_id UUID DEFAULT NULL
)
RETURNS TABLE (
  conta_id UUID,
  nome_conta TEXT,
  tipo_conta TEXT,
  saldo_inicial DECIMAL(15, 2),
  total_receitas DECIMAL(15, 2),
  total_despesas DECIMAL(15, 2),
  total_transferencias_enviadas DECIMAL(15, 2),
  total_transferencias_recebidas DECIMAL(15, 2),
  saldo_final DECIMAL(15, 2),
  saldo_consolidado DECIMAL(15, 2)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = api, public, pg_temp
AS $$
BEGIN
  RETURN QUERY
  WITH saldos_anteriores AS (
    SELECT 
      c.id as conta_id,
      COALESCE(SUM(CASE 
        WHEN t.tipo = 'receita' THEN t.valor 
        WHEN t.tipo = 'despesa' THEN -t.valor 
        ELSE 0 
      END), 0) as saldo_anterior
    FROM api.contas c
    LEFT JOIN api.transacoes t ON c.id = t.conta_id 
      AND t.data_transacao < p_data_inicio
      AND t.pago = true 
      AND t.excluido = false
    LEFT JOIN api.transferencias tr_saida ON c.id = tr_saida.conta_origem_id 
      AND tr_saida.data_transferencia < p_data_inicio
      AND tr_saida.status = 'aprovado'
      AND tr_saida.excluido = false
    LEFT JOIN api.transferencias tr_entrada ON c.id = tr_entrada.conta_destino_id 
      AND tr_entrada.data_transferencia < p_data_inicio
      AND tr_entrada.status = 'aprovado'
      AND tr_entrada.excluido = false
    WHERE c.excluido = false 
      AND c.ativa = true
      AND (p_conta_id IS NULL OR c.id = p_conta_id)
      AND (
        -- Users can see their own accounts
        c.usuario_id = auth.uid()
        OR
        -- Treasurers, council members, and presidents can see all accounts
        EXISTS (
          SELECT 1 FROM api.user_profiles up 
          WHERE up.id = auth.uid() AND up.tipo_usuario IN ('tesoureiro', 'conselho', 'presidente')
        )
      )
    GROUP BY c.id
  ),
  periodo_atual AS (
    SELECT 
      c.id as conta_id,
      COALESCE(SUM(CASE WHEN t.tipo = 'receita' THEN t.valor ELSE 0 END), 0) as total_receitas,
      COALESCE(SUM(CASE WHEN t.tipo = 'despesa' THEN t.valor ELSE 0 END), 0) as total_despesas,
      COALESCE(SUM(CASE 
        WHEN tr_saida.conta_origem_id IS NOT NULL THEN tr_saida.valor 
        ELSE 0 
      END), 0) as total_transferencias_enviadas,
      COALESCE(SUM(CASE 
        WHEN tr_entrada.conta_destino_id IS NOT NULL THEN tr_entrada.valor 
        ELSE 0 
      END), 0) as total_transferencias_recebidas
    FROM api.contas c
    LEFT JOIN api.transacoes t ON c.id = t.conta_id 
      AND t.data_transacao BETWEEN p_data_inicio AND p_data_fim
      AND t.pago = true 
      AND t.excluido = false
    LEFT JOIN api.transferencias tr_saida ON c.id = tr_saida.conta_origem_id 
      AND tr_saida.data_transferencia BETWEEN p_data_inicio AND p_data_fim
      AND tr_saida.status = 'aprovado'
      AND tr_saida.excluido = false
    LEFT JOIN api.transferencias tr_entrada ON c.id = tr_entrada.conta_destino_id 
      AND tr_entrada.data_transferencia BETWEEN p_data_inicio AND p_data_fim
      AND tr_entrada.status = 'aprovado'
      AND tr_entrada.excluido = false
    WHERE c.excluido = false 
      AND c.ativa = true
      AND (p_conta_id IS NULL OR c.id = p_conta_id)
      AND (
        -- Users can see their own accounts
        c.usuario_id = auth.uid()
        OR
        -- Treasurers, council members, and presidents can see all accounts
        EXISTS (
          SELECT 1 FROM api.user_profiles up 
          WHERE up.id = auth.uid() AND up.tipo_usuario IN ('tesoureiro', 'conselho', 'presidente')
        )
      )
    GROUP BY c.id
  )
  SELECT 
    c.id as conta_id,
    c.nome as nome_conta,
    c.tipo as tipo_conta,
    COALESCE(sa.saldo_anterior, 0) as saldo_inicial,
    COALESCE(pa.total_receitas, 0) as total_receitas,
    COALESCE(pa.total_despesas, 0) as total_despesas,
    COALESCE(pa.total_transferencias_enviadas, 0) as total_transferencias_enviadas,
    COALESCE(pa.total_transferencias_recebidas, 0) as total_transferencias_recebidas,
    COALESCE(sa.saldo_anterior, 0) + 
      COALESCE(pa.total_receitas, 0) - 
      COALESCE(pa.total_despesas, 0) + 
      COALESCE(pa.total_transferencias_recebidas, 0) - 
      COALESCE(pa.total_transferencias_enviadas, 0) as saldo_final,
    api.calcular_saldo_consolidado(c.id) as saldo_consolidado
  FROM api.contas c
  LEFT JOIN saldos_anteriores sa ON c.id = sa.conta_id
  LEFT JOIN periodo_atual pa ON c.id = pa.conta_id
  WHERE c.excluido = false 
    AND c.ativa = true
    AND (p_conta_id IS NULL OR c.id = p_conta_id)
    AND (
      -- Users can see their own accounts
      c.usuario_id = auth.uid()
      OR
      -- Treasurers, council members, and presidents can see all accounts
      EXISTS (
        SELECT 1 FROM api.user_profiles up 
        WHERE up.id = auth.uid() AND up.tipo_usuario IN ('tesoureiro', 'conselho', 'presidente')
      )
    )
  ORDER BY c.nome;
END;
$$;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION api.get_saldos_consolidados() TO authenticated;
GRANT EXECUTE ON FUNCTION api.get_resumo_transacoes_por_conta(DATE, DATE, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION api.get_resumo_transferencias_por_conta(DATE, DATE, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION api.get_relatorio_financeiro_consolidado(DATE, DATE, UUID) TO authenticated;