import { SupabaseClient } from '@supabase/supabase-js'
import { getApiQuery, getApiRpc } from './helpers'

/**
 * Serviço centralizado para operações financeiras
 * Garante consistência entre transações e transferências
 */

export interface OperacaoFinanceira {
  tipo: 'transacao' | 'transferencia'
  conta_id: string
  valor: number
  tipo_operacao: 'credito' | 'debito'
  referencia_id: string
  descricao?: string
}

/**
 * Registrar uma operação financeira e atualizar saldos
 */
export async function registrarOperacaoFinanceira(
  supabase: SupabaseClient,
  operacao: OperacaoFinanceira
) {
  try {
    // Verificar se o usuário tem acesso à conta
    const { data: conta, error: contaError } = await supabase
      .schema('api')
      .from('contas')
      .select('id, nome, usuario_id')
      .eq('id', operacao.conta_id)
      .eq('excluido', false)
      .single()

    if (contaError || !conta) {
      throw new Error('Conta não encontrada ou acesso negado')
    }

    // Verificar permissões do usuário
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      throw new Error('Usuário não autenticado')
    }

    // Usuários podem acessar suas próprias contas ou usuários com papéis especiais
    const { data: perfil } = await supabase
      .schema('api')
      .from('user_profiles')
      .select('tipo_usuario')
      .eq('id', user.id)
      .single()

    const temPermissao = conta.usuario_id === user.id || 
      (perfil && ['tesoureiro', 'conselho', 'presidente'].includes(perfil.tipo_usuario))

    if (!temPermissao) {
      throw new Error('Permissão negada para operar nesta conta')
    }

    // Chamar função RPC centralizada
    const { data, error } = await getApiRpc(
      supabase,
      'registrar_operacao_financeira',
      {
        p_tipo: operacao.tipo,
        p_conta_id: operacao.conta_id,
        p_valor: operacao.valor,
        p_tipo_operacao: operacao.tipo_operacao,
        p_referencia_id: operacao.referencia_id,
        p_descricao: operacao.descricao
      }
    )

    if (error) {
      throw new Error(`Erro ao registrar operação financeira: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error('Erro no serviço de contabilidade:', error)
    throw error
  }
}

/**
 * Processar transferência entre contas
 */
export async function processarTransferencia(
  supabase: SupabaseClient,
  transferenciaId: string
) {
  try {
    // Verificar se o usuário tem acesso à transferência
    const { data: transferencia, error: transfError } = await supabase
      .schema('api')
      .from('transferencias')
      .select(`
        id,
        conta_origem_id,
        conta_destino_id,
        contas_origem:contas!transferencias_conta_origem_id_fkey(usuario_id),
        contas_destino:contas!transferencias_conta_destino_id_fkey(usuario_id)
      `)
      .eq('id', transferenciaId)
      .eq('excluido', false)
      .single()

    if (transfError || !transferencia) {
      throw new Error('Transferência não encontrada ou acesso negado')
    }

    // Verificar permissões do usuário
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      throw new Error('Usuário não autenticado')
    }

    // Usuários podem acessar transferências de suas próprias contas ou usuários com papéis especiais
    const { data: perfil } = await supabase
      .schema('api')
      .from('user_profiles')
      .select('tipo_usuario')
      .eq('id', user.id)
      .single()

    const temPermissao = 
      transferencia.contas_origem.usuario_id === user.id ||
      transferencia.contas_destino.usuario_id === user.id ||
      (perfil && ['tesoureiro', 'conselho', 'presidente'].includes(perfil.tipo_usuario))

    if (!temPermissao) {
      throw new Error('Permissão negada para processar esta transferência')
    }

    // Chamar função RPC para processar transferência
    const { data, error } = await getApiRpc(
      supabase,
      'processar_transferencia',
      {
        p_transferencia_id: transferenciaId
      }
    )

    if (error) {
      throw new Error(`Erro ao processar transferência: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error('Erro ao processar transferência:', error)
    throw error
  }
}

/**
 * Calcular saldo consolidado de uma conta
 */
export async function calcularSaldoConsolidado(
  supabase: SupabaseClient,
  contaId: string
) {
  try {
    // Verificar se o usuário tem acesso à conta
    const { data: conta, error: contaError } = await supabase
      .schema('api')
      .from('contas')
      .select('id, nome, usuario_id')
      .eq('id', contaId)
      .eq('excluido', false)
      .single()

    if (contaError || !conta) {
      throw new Error('Conta não encontrada ou acesso negado')
    }

    // Verificar permissões do usuário
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      throw new Error('Usuário não autenticado')
    }

    // Usuários podem acessar suas próprias contas ou usuários com papéis especiais
    const { data: perfil } = await supabase
      .schema('api')
      .from('user_profiles')
      .select('tipo_usuario')
      .eq('id', user.id)
      .single()

    const temPermissao = conta.usuario_id === user.id || 
      (perfil && ['tesoureiro', 'conselho', 'presidente'].includes(perfil.tipo_usuario))

    if (!temPermissao) {
      throw new Error('Permissão negada para acessar esta conta')
    }

    const { data, error } = await getApiRpc<number>(
      supabase,
      'calcular_saldo_consolidado',
      { p_conta_id: contaId }
    )

    if (error) {
      throw new Error(`Erro ao calcular saldo consolidado: ${error.message}`)
    }

    return data || 0
  } catch (error) {
    console.error('Erro ao calcular saldo consolidado:', error)
    return 0
  }
}

/**
 * Verificar consistência de saldos
 */
export async function verificarConsistenciaSaldos(
  supabase: SupabaseClient
) {
  try {
    // Apenas usuários com papéis especiais podem verificar consistência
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
      throw new Error(`Erro ao verificar consistência: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error('Erro ao verificar consistência de saldos:', error)
    return []
  }
}