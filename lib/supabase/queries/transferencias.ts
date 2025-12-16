import { createClient } from '@/lib/supabase/server'
import { Transferencia, StatusEnum } from '@/types'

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

export async function getTransferenciaById(id: string) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .schema('api')
    .from('transferencias')
    .select('*')
    .eq('id', id)
    .eq('excluido', false) // Apenas registros não excluídos
    .single()

  if (error) {
    throw error
  }

  if (!data) {
    return null
  }

  // Buscar informações das contas
  const { data: contaOrigem } = await supabase
    .schema('api')
    .from('contas')
    .select('id, nome, tipo, saldo_atual')
    .eq('id', data.conta_origem_id)
    .eq('excluido', false) // Apenas contas não excluídas
    .single()

  const { data: contaDestino } = await supabase
    .schema('api')
    .from('contas')
    .select('id, nome, tipo, saldo_atual')
    .eq('id', data.conta_destino_id)
    .eq('excluido', false) // Apenas contas não excluídas
    .single()

  return {
    ...data,
    conta_origem: contaOrigem || null,
    conta_destino: contaDestino || null,
  } as Transferencia & { 
    conta_origem: { nome: string; tipo: string; saldo_atual: number } | null
    conta_destino: { nome: string; tipo: string; saldo_atual: number } | null
  }
}

export async function createTransferencia(transferencia: {
  conta_origem_id: string
  conta_destino_id: string
  valor: number
  descricao?: string
  data_transferencia: string
  status?: StatusEnum
}) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('Usuário não autenticado')
  }

  // Validar saldo suficiente
  const { data: contaOrigem } = await supabase
    .schema('api')
    .from('contas')
    .select('saldo_atual')
    .eq('id', transferencia.conta_origem_id)
    .eq('excluido', false) // Apenas contas não excluídas
    .single()

  if (!contaOrigem || Number(contaOrigem.saldo_atual) < transferencia.valor) {
    throw new Error('Saldo insuficiente na conta de origem')
  }

  const { data, error } = await supabase
    .schema('api')
    .rpc('create_transferencia', {
      p_conta_origem_id: transferencia.conta_origem_id,
      p_conta_destino_id: transferencia.conta_destino_id,
      p_valor: transferencia.valor,
      p_descricao: transferencia.descricao || null,
      p_data_transferencia: transferencia.data_transferencia,
      p_status: transferencia.status || 'pendente'
    })
    .single()

  if (error) {
    throw error
  }

  return data as Transferencia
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

