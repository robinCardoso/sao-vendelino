import { createClient } from '@/lib/supabase/server'
import { Transferencia, StatusEnum } from '@/types'
import { SupabaseClient } from '@supabase/supabase-js'
import { getApiQuery, getApiRpc } from './helpers'
import { processarTransferencia } from './contabilidade'

export async function getTransferencias(filters?: {
  conta_origem_id?: string
  conta_destino_id?: string
  status?: StatusEnum
  limit?: number
}) {
  const supabase = await createClient()
  
  // Buscar transferências e depois buscar contas separadamente
  // Tentar primeiro com schema api
  let query = supabase.schema('api').from('transferencias')
    .select('*')
    .eq('excluido', false) // Apenas registros não excluídos
    .order('data_transferencia', { ascending: false })
    .order('created_at', { ascending: false })

  if (filters?.conta_origem_id) {
    query = query.eq('conta_origem_id', filters.conta_origem_id)
  }

  if (filters?.conta_destino_id) {
    query = query.eq('conta_destino_id', filters.conta_destino_id)
  }

  if (filters?.status) {
    query = query.eq('status', filters.status)
  }

  if (filters?.limit) {
    query = query.limit(filters.limit)
  }

  const { data, error } = await query

  if (error) {
    throw error
  }

  if (!data) {
    return []
  }

  // Buscar informações das contas
  const contaIds = new Set<string>()
  data.forEach((t: any) => {
    if (t.conta_origem_id) contaIds.add(t.conta_origem_id)
    if (t.conta_destino_id) contaIds.add(t.conta_destino_id)
  })

  const { data: contas } = await supabase
    .schema('api')
    .from('contas')
    .select('id, nome, tipo')
    .in('id', Array.from(contaIds))
    .eq('excluido', false) // Apenas contas não excluídas

  const contasMap = new Map((contas || []).map((c: any) => [c.id, c]))

  return data.map((t: any) => ({
    ...t,
    conta_origem: contasMap.get(t.conta_origem_id) || null,
    conta_destino: contasMap.get(t.conta_destino_id) || null,
  })) as (Transferencia & { 
    conta_origem: { nome: string; tipo: string } | null
    conta_destino: { nome: string; tipo: string } | null
  })[]
}

/**
 * Buscar transferência por ID
 */
export async function getTransferenciaById(id: string) {
  const supabase = getApiQuery()
  
  const { data, error } = await supabase
    .schema('api')
    .from('transferencias')
    .select(`
      *,
      conta_origem:contas!transferencias_conta_origem_id_fkey (nome, saldo_atual),
      conta_destino:contas!transferencias_conta_destino_id_fkey (nome, saldo_atual)
    `)
    .eq('id', id)
    .eq('excluido', false)
    .single()
  
  if (error) {
    console.error('Erro ao buscar transferência:', error)
    return null
  }
  
  return data
}

/**
 * Aprovar transferência usando o serviço centralizado
 */
export async function approveTransfer(supabase: SupabaseClient, transferenciaId: string) {
  try {
    // Usar o serviço centralizado para processar a transferência
    const result = await processarTransferencia(supabase, transferenciaId)
    return result
  } catch (error) {
    console.error('Erro ao aprovar transferência:', error)
    throw error
  }
}

/**
 * Rejeitar transferência
 */
export async function rejectTransfer(supabase: SupabaseClient, transferenciaId: string) {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      throw new Error('Usuário não autenticado')
    }

    const { data, error } = await getApiRpc(
      supabase,
      'reject_transfer',
      { p_transfer_id: transferenciaId }
    )

    if (error) {
      throw new Error(`Erro ao rejeitar transferência: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error('Erro ao rejeitar transferência:', error)
    throw error
  }
}

/**
 * Criar nova transferência
 */
export async function createTransferencia(supabase: SupabaseClient, transferencia: any) {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      throw new Error('Usuário não autenticado')
    }

    const { data, error } = await getApiRpc(
      supabase,
      'create_transferencia',
      {
        p_conta_origem_id: transferencia.conta_origem_id,
        p_conta_destino_id: transferencia.conta_destino_id,
        p_valor: transferencia.valor,
        p_descricao: transferencia.descricao,
        p_data_transferencia: transferencia.data_transferencia,
        p_status: 'pendente'
      }
    )

    if (error) {
      throw new Error(`Erro ao criar transferência: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error('Erro ao criar transferência:', error)
    throw error
  }
}

export async function updateTransferenciaStatus(
  id: string,
  status: StatusEnum,
  aprovado_por?: string
) {
  const supabase = await createClient()
  
  const updateData: any = { status }
  
  if (status === 'aprovado' && aprovado_por) {
    updateData.aprovado_por = aprovado_por
  }

  const { data, error } = await supabase
    .schema('api')
    .from('transferencias')
    .update(updateData)
    .eq('id', id)
    .eq('excluido', false) // Apenas atualizar registros não excluídos
    .select()
    .single()

  if (error) {
    throw error
  }

  // Nota: A atualização de saldos será feita no componente TransferenciaActions
  // para garantir validação de saldo antes de aprovar

  return data as Transferencia
}

export async function deleteTransferencia(id: string) {
  const supabase = await createClient()
  
  // Soft delete: marcar como excluído em vez de deletar
  const { error } = await supabase
    .schema('api')
    .from('transferencias')
    .update({
      excluido: true,
      deleted_at: new Date().toISOString()
    })
    .eq('id', id)

  if (error) {
    throw error
  }
}

