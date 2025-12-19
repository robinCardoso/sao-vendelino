import { createClient } from '@/lib/supabase/server'
import { Documento, DocumentoTipo } from '@/types'

export async function getDocumentos(filters?: {
  tipo_documento?: DocumentoTipo
  limit?: number
}) {
  const supabase = await createClient()
  
  let query = supabase.schema('api')
    .from('documentos')
    .select('*')
    .eq('excluido', false)
    .order('created_at', { ascending: false })

  if (filters?.tipo_documento) {
    query = query.eq('tipo_documento', filters.tipo_documento)
  }

  if (filters?.limit) {
    query = query.limit(filters.limit)
  }

  const { data, error } = await query

  if (error) {
    throw error
  }

  return (data || []) as Documento[]
}

export async function getDocumentoById(id: string) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .schema('api')
    .from('documentos')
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

  return data as Documento
}

export async function createDocumento(documento: {
  nome: string
  tipo: 'pdf' | 'imagem'
  tipo_documento: DocumentoTipo
  arquivo_url: string
  categoria?: string
  conta_id?: string
  transacao_id?: string
  tamanho?: number
  mime_type?: string
}) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('Usuário não autenticado')
  }

  const { data, error } = await supabase
    .schema('api')
    .from('documentos')
    .insert({
      ...documento,
      uploaded_by: user.id,
    })
    .select()
    .single()

  if (error) {
    throw error
  }

  return data as Documento
}

export async function updateDocumento(
  id: string,
  updates: {
    nome?: string
    tipo_documento?: DocumentoTipo
    categoria?: string
  }
) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .schema('api')
    .from('documentos')
    .update(updates)
    .eq('id', id)
    .eq('excluido', false)
    .select()
    .single()

  if (error) {
    throw error
  }

  return data as Documento
}

export async function deleteDocumento(id: string) {
  const supabase = await createClient()
  
  // Soft delete
  const { error } = await supabase
    .schema('api')
    .from('documentos')
    .update({
      excluido: true,
      deleted_at: new Date().toISOString()
    })
    .eq('id', id)

  if (error) {
    throw error
  }
}

export async function getTiposDocumento() {
  // Retorna os tipos de documento disponíveis
  return [
    { value: 'ata', label: 'Ata' },
    { value: 'alvara', label: 'Alvará' },
    { value: 'seguro', label: 'Seguro' },
    { value: 'contrato', label: 'Contrato' },
    { value: 'outros', label: 'Outros' },
  ] as const
}

