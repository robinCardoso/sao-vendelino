import { SupabaseClient } from '@supabase/supabase-js'
import { getApiQuery, getApiRpc } from './helpers'

export interface ContaComSaldoPago {
  id: string
  nome: string
  tipo: string
  saldo_pago: number
  saldo_atual: number
  descricao: string | null
  ativa: boolean
  excluido: boolean
  created_at: string
  updated_at: string
}

/**
 * Buscar todas as contas com seus saldos baseados em transações pagas
 */
export async function getContasComSaldosPago(supabase: SupabaseClient) {
  const { data, error } = await getApiRpc<ContaComSaldoPago[]>(
    supabase,
    'get_contas_com_saldos_pago'
  )
  
  if (error) {
    console.error('Erro ao buscar contas com saldos pago:', error)
    return []
  }
  
  return data || []
}

/**
 * Calcular saldo de uma conta específica baseado em transações pagas
 */
export async function calcularSaldoContaPago(supabase: SupabaseClient, contaId: string) {
  const { data, error } = await getApiRpc<number>(
    supabase,
    'calcular_saldo_conta_pago',
    { p_conta_id: contaId }
  )
  
  if (error) {
    console.error('Erro ao calcular saldo pago da conta:', error)
    return 0
  }
  
  return data || 0
}