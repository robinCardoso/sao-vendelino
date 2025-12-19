import { createClient } from '@/lib/supabase/server'
import { Evento, EventoStatus } from '@/types'

export async function getEventos(filters?: {
  status?: EventoStatus
  data_inicio?: string
  data_fim?: string
  limit?: number
}) {
  const supabase = await createClient()
  
  let query = supabase.schema('api')
    .from('eventos')
    .select('*')
    .eq('excluido', false)
    .order('data_evento', { ascending: false })
    .order('created_at', { ascending: false })

  if (filters?.status) {
    query = query.eq('status', filters.status)
  }

  if (filters?.data_inicio) {
    query = query.gte('data_evento', filters.data_inicio)
  }

  if (filters?.data_fim) {
    query = query.lte('data_evento', filters.data_fim)
  }

  if (filters?.limit) {
    query = query.limit(filters.limit)
  }

  const { data, error } = await query

  if (error) {
    throw error
  }

  // Calcular saldos para cada evento
  const eventosComSaldo = await Promise.all(
    (data || []).map(async (evento: any) => {
      const { data: saldoData } = await supabase
        .schema('api')
        .rpc('calcular_saldo_evento', { p_evento_id: evento.id })
        .single()

      const saldoResult = saldoData as { receitas_total?: number; despesas_total?: number; saldo?: number } | null

      return {
        ...evento,
        receitas_total: saldoResult?.receitas_total || 0,
        despesas_total: saldoResult?.despesas_total || 0,
        saldo: saldoResult?.saldo || 0,
      } as Evento
    })
  )

  return eventosComSaldo
}

export async function getEventoById(id: string) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .schema('api')
    .from('eventos')
    .select('*')
    .eq('id', id)
    .eq('excluido', false)
    .single()

  if (error) {
    throw error
  }

  if (!data) {
    return null
  }

  // Calcular saldo
  const { data: saldoData } = await supabase
    .schema('api')
    .rpc('calcular_saldo_evento', { p_evento_id: id })
    .single()

  const saldoResult = saldoData as { receitas_total?: number; despesas_total?: number; saldo?: number } | null

  return {
    ...data,
    receitas_total: saldoResult?.receitas_total || 0,
    despesas_total: saldoResult?.despesas_total || 0,
    saldo: saldoResult?.saldo || 0,
  } as Evento
}

export async function createEvento(evento: {
  nome: string
  data_evento: string
  descricao?: string
  status?: EventoStatus
}) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('Usuário não autenticado')
  }

  const { data, error } = await supabase
    .schema('api')
    .from('eventos')
    .insert({
      ...evento,
      created_by: user.id,
      status: evento.status || 'planejamento',
    })
    .select()
    .single()

  if (error) {
    throw error
  }

  return data as Evento
}

export async function updateEvento(
  id: string,
  updates: {
    nome?: string
    data_evento?: string
    descricao?: string
    status?: EventoStatus
  }
) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .schema('api')
    .from('eventos')
    .update(updates)
    .eq('id', id)
    .eq('excluido', false)
    .select()
    .single()

  if (error) {
    throw error
  }

  return data as Evento
}

export async function deleteEvento(id: string) {
  const supabase = await createClient()
  
  // Soft delete
  const { error } = await supabase
    .schema('api')
    .from('eventos')
    .update({
      excluido: true,
      deleted_at: new Date().toISOString()
    })
    .eq('id', id)

  if (error) {
    throw error
  }
}

export async function getTransacoesDoEvento(eventoId: string) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .schema('api')
    .from('transacoes')
    .select(`
      *,
      contas(nome, tipo)
    `)
    .eq('evento_id', eventoId)
    .eq('excluido', false)
    .order('data_transacao', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }

  return data || []
}

export async function getTransferenciasDoEvento(eventoId: string) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .schema('api')
    .from('transferencias')
    .select('*')
    .eq('evento_id', eventoId)
    .eq('excluido', false)
    .order('data_transferencia', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }

  return data || []
}

