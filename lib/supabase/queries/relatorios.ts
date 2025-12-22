import { SupabaseClient } from '@supabase/supabase-js'
import { getApiQuery, getApiRpc } from './helpers'

/**
 * Serviços para geração de relatórios financeiros consolidados
 */

/**
 * Obter saldos consolidados de todas as contas
 */
export async function getSaldosConsolidados(supabase: SupabaseClient) {
  try {
    // Verificar permissões do usuário
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      throw new Error('Usuário não autenticado')
    }

    const { data: perfil } = await supabase
      .schema('api')
      .from('user_profiles')
      .select('tipo_usuario')
      .eq('id', user.id)
      .single()

    if (!perfil || !['tesoureiro', 'conselho', 'presidente'].includes(perfil.tipo_usuario)) {
      throw new Error('Permissão negada para acessar relatórios financeiros')
    }

    const { data, error } = await getApiRpc(
      supabase,
      'get_saldos_consolidados'
    )

    if (error) {
      throw new Error(`Erro ao buscar saldos consolidados: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error('Erro ao obter saldos consolidados:', error)
    return []
  }
}

/**
 * Obter resumo de transações por conta e período
 */
export async function getResumoTransacoesPorConta(
  supabase: SupabaseClient,
  dataInicio: string,
  dataFim: string,
  contaId?: string
) {
  try {
    // Verificar permissões do usuário
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      throw new Error('Usuário não autenticado')
    }

    const { data: perfil } = await supabase
      .schema('api')
      .from('user_profiles')
      .select('tipo_usuario')
      .eq('id', user.id)
      .single()

    if (!perfil || !['tesoureiro', 'conselho', 'presidente'].includes(perfil.tipo_usuario)) {
      throw new Error('Permissão negada para acessar relatórios financeiros')
    }

    // Se foi especificada uma conta, verificar se o usuário tem acesso a ela
    if (contaId) {
      const { data: conta, error: contaError } = await supabase
        .schema('api')
        .from('contas')
        .select('id, usuario_id')
        .eq('id', contaId)
        .eq('excluido', false)
        .single()

      if (contaError || !conta) {
        throw new Error('Conta não encontrada')
      }

      const temPermissao = conta.usuario_id === user.id || 
        (perfil && ['tesoureiro', 'conselho', 'presidente'].includes(perfil.tipo_usuario))

      if (!temPermissao) {
        throw new Error('Permissão negada para acessar esta conta')
      }
    }

    const { data, error } = await getApiRpc(
      supabase,
      'get_resumo_transacoes_por_conta',
      {
        p_data_inicio: dataInicio,
        p_data_fim: dataFim,
        p_conta_id: contaId || null
      }
    )

    if (error) {
      throw new Error(`Erro ao buscar resumo de transações: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error('Erro ao obter resumo de transações:', error)
    return []
  }
}

/**
 * Obter resumo de transferências por conta e período
 */
export async function getResumoTransferenciasPorConta(
  supabase: SupabaseClient,
  dataInicio: string,
  dataFim: string,
  contaId?: string
) {
  try {
    // Verificar permissões do usuário
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      throw new Error('Usuário não autenticado')
    }

    const { data: perfil } = await supabase
      .schema('api')
      .from('user_profiles')
      .select('tipo_usuario')
      .eq('id', user.id)
      .single()

    if (!perfil || !['tesoureiro', 'conselho', 'presidente'].includes(perfil.tipo_usuario)) {
      throw new Error('Permissão negada para acessar relatórios financeiros')
    }

    // Se foi especificada uma conta, verificar se o usuário tem acesso a ela
    if (contaId) {
      const { data: conta, error: contaError } = await supabase
        .schema('api')
        .from('contas')
        .select('id, usuario_id')
        .eq('id', contaId)
        .eq('excluido', false)
        .single()

      if (contaError || !conta) {
        throw new Error('Conta não encontrada')
      }

      const temPermissao = conta.usuario_id === user.id || 
        (perfil && ['tesoureiro', 'conselho', 'presidente'].includes(perfil.tipo_usuario))

      if (!temPermissao) {
        throw new Error('Permissão negada para acessar esta conta')
      }
    }

    const { data, error } = await getApiRpc(
      supabase,
      'get_resumo_transferencias_por_conta',
      {
        p_data_inicio: dataInicio,
        p_data_fim: dataFim,
        p_conta_id: contaId || null
      }
    )

    if (error) {
      throw new Error(`Erro ao buscar resumo de transferências: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error('Erro ao obter resumo de transferências:', error)
    return []
  }
}

/**
 * Obter relatório financeiro consolidado
 */
export async function getRelatorioFinanceiroConsolidado(
  supabase: SupabaseClient,
  dataInicio: string,
  dataFim: string,
  contaId?: string
) {
  try {
    // Verificar permissões do usuário
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      throw new Error('Usuário não autenticado')
    }

    const { data: perfil } = await supabase
      .schema('api')
      .from('user_profiles')
      .select('tipo_usuario')
      .eq('id', user.id)
      .single()

    if (!perfil || !['tesoureiro', 'conselho', 'presidente'].includes(perfil.tipo_usuario)) {
      throw new Error('Permissão negada para acessar relatórios financeiros')
    }

    // Se foi especificada uma conta, verificar se o usuário tem acesso a ela
    if (contaId) {
      const { data: conta, error: contaError } = await supabase
        .schema('api')
        .from('contas')
        .select('id, usuario_id')
        .eq('id', contaId)
        .eq('excluido', false)
        .single()

      if (contaError || !conta) {
        throw new Error('Conta não encontrada')
      }

      const temPermissao = conta.usuario_id === user.id || 
        (perfil && ['tesoureiro', 'conselho', 'presidente'].includes(perfil.tipo_usuario))

      if (!temPermissao) {
        throw new Error('Permissão negada para acessar esta conta')
      }
    }

    const { data, error } = await getApiRpc(
      supabase,
      'get_relatorio_financeiro_consolidado',
      {
        p_data_inicio: dataInicio,
        p_data_fim: dataFim,
        p_conta_id: contaId || null
      }
    )

    if (error) {
      throw new Error(`Erro ao buscar relatório financeiro consolidado: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error('Erro ao obter relatório financeiro consolidado:', error)
    return []
  }
}

/**
 * Verificar consistência de saldos
 */
export async function verificarConsistenciaSaldos(supabase: SupabaseClient) {
  try {
    // Verificar permissões do usuário
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      throw new Error('Usuário não autenticado')
    }

    const { data: perfil } = await supabase
      .schema('api')
      .from('user_profiles')
      .select('tipo_usuario')
      .eq('id', user.id)
      .single()

    if (!perfil || !['tesoureiro', 'conselho', 'presidente'].includes(perfil.tipo_usuario)) {
      throw new Error('Permissão negada para verificar consistência de saldos')
    }

    const { data, error } = await getApiRpc(
      supabase,
      'verificar_consistencia_saldos'
    )

    if (error) {
      throw new Error(`Erro ao verificar consistência de saldos: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error('Erro ao verificar consistência de saldos:', error)
    return []
  }
}