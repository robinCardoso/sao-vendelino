import { createClient } from '@/lib/supabase/server'
import { Transacao, StatusEnum } from '@/types'

export async function getTransacoes(filters?: {
  conta_id?: string
  tipo?: 'receita' | 'despesa' | 'transferencia'
  status?: StatusEnum
  limit?: number
}) {
  const supabase = await createClient()
  
  // Tentar primeiro com schema api
  let query = supabase.schema('api').from('transacoes')
    .select(`
      *,
      contas(nome, tipo)
    `)
    .eq('excluido', false) // Apenas registros não excluídos
    .order('data_transacao', { ascending: false })
    .order('created_at', { ascending: false })

  if (filters?.conta_id) {
    query = query.eq('conta_id', filters.conta_id)
  }

  if (filters?.tipo) {
    query = query.eq('tipo', filters.tipo)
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

  return data as (Transacao & { contas: { nome: string; tipo: string } | null } | null)[]
}

export async function getTransacaoById(id: string) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .schema('api')
    .from('transacoes')
    .select(`
      *,
      contas(nome, tipo)
    `)
    .eq('id', id)
    .eq('excluido', false) // Apenas registros não excluídos
    .single()

  if (error) {
    throw error
  }

  return data as (Transacao & { contas: { nome: string; tipo: string } | null }) | null
}

export async function createTransacao(transacao: {
  conta_id: string
  tipo: 'receita' | 'despesa'
  valor: number
  descricao?: string
  categoria?: string
  data_transacao: string
  status?: StatusEnum
}) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('Usuário não autenticado')
  }

  const { data, error } = await supabase
    .schema('api')
    .rpc('create_transacao', {
      p_conta_id: transacao.conta_id,
      p_tipo: transacao.tipo,
      p_valor: transacao.valor,
      p_descricao: transacao.descricao || null,
      p_categoria: transacao.categoria || null,
      p_data_transacao: transacao.data_transacao,
      p_status: transacao.status || 'pendente'
    })
    .single()

  if (error) {
    throw error
  }

  return data as Transacao
}

export async function updateTransacaoStatus(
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
    .from('transacoes')
    .update(updateData)
    .eq('id', id)
    .eq('excluido', false) // Apenas atualizar registros não excluídos
    .select()
    .single()

  if (error) {
    throw error
  }

  return data as Transacao
}

export async function deleteTransacao(id: string) {
  const supabase = await createClient()
  
  // Soft delete: marcar como excluído em vez de deletar
  const { error } = await supabase
    .schema('api')
    .from('transacoes')
    .update({
      excluido: true,
      deleted_at: new Date().toISOString()
    })
    .eq('id', id)

  if (error) {
    throw error
  }
}

