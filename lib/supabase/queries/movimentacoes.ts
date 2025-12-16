import { createClient } from '@/lib/supabase/server'
import { Movimentacao, MovimentacaoTipoAcao, MovimentacaoEntidadeTipo } from '@/types'

export async function getMovimentacoes(filters?: {
  tipo_acao?: MovimentacaoTipoAcao
  entidade_tipo?: MovimentacaoEntidadeTipo
  user_id?: string
  limit?: number
  offset?: number
  data_inicio?: string
  data_fim?: string
}) {
  const supabase = await createClient()
  
  let query = supabase.schema('api')
    .from('movimentacoes')
    .select(`
      *,
      user_profiles(
        id,
        nome
      )
    `)
    .eq('excluido', false) // Apenas movimentações não excluídas
    .order('created_at', { ascending: false })

  if (filters?.tipo_acao) {
    query = query.eq('tipo_acao', filters.tipo_acao)
  }

  if (filters?.entidade_tipo) {
    query = query.eq('entidade_tipo', filters.entidade_tipo)
  }

  if (filters?.user_id) {
    query = query.eq('user_id', filters.user_id)
  }

  if (filters?.data_inicio) {
    query = query.gte('created_at', filters.data_inicio)
  }

  if (filters?.data_fim) {
    query = query.lte('created_at', filters.data_fim)
  }

  if (filters?.limit) {
    query = query.limit(filters.limit)
  }

  if (filters?.offset) {
    query = query.range(filters.offset, filters.offset + (filters.limit || 50) - 1)
  }

  const { data, error } = await query

  if (error) {
    throw error
  }

  // Transformar dados para incluir informações do usuário
  return (data || []).map((item: any) => ({
    ...item,
    user: item.user_profiles ? {
      nome: item.user_profiles.nome,
    } : undefined
  })) as Movimentacao[]
}

export async function getMovimentacaoById(id: string) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .schema('api')
    .from('movimentacoes')
    .select(`
      *,
      user_profiles(
        id,
        nome
      )
    `)
    .eq('id', id)
    .eq('excluido', false) // Apenas movimentações não excluídas
    .single()

  if (error) {
    throw error
  }

  if (!data) {
    return null
  }

  return {
    ...data,
    user: data.user_profiles ? {
      nome: data.user_profiles.nome,
    } : undefined
  } as Movimentacao
}

export async function getMovimentacoesStats() {
  const supabase = await createClient()
  
  // Buscar estatísticas gerais
  const [totalResult, porTipoAcaoResult, porEntidadeResult] = await Promise.all([
    supabase.schema('api')
      .from('movimentacoes')
      .select('id', { count: 'exact', head: true })
      .eq('excluido', false),
    supabase.schema('api')
      .from('movimentacoes')
      .select('tipo_acao')
      .eq('excluido', false),
    supabase.schema('api')
      .from('movimentacoes')
      .select('entidade_tipo')
      .eq('excluido', false),
  ])

  const total = totalResult.count || 0
  
  // Contar por tipo de ação
  const porTipoAcao: Record<string, number> = {}
  porTipoAcaoResult.data?.forEach((item: any) => {
    porTipoAcao[item.tipo_acao] = (porTipoAcao[item.tipo_acao] || 0) + 1
  })

  // Contar por tipo de entidade
  const porEntidade: Record<string, number> = {}
  porEntidadeResult.data?.forEach((item: any) => {
    porEntidade[item.entidade_tipo] = (porEntidade[item.entidade_tipo] || 0) + 1
  })

  return {
    total,
    porTipoAcao,
    porEntidade,
  }
}

