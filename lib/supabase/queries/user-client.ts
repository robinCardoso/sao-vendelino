'use client'

import { createClient } from '@/lib/supabase/client'
import { UserRole } from '@/types'

/**
 * Busca o perfil do usuário atual (client-side)
 * Usa a view no schema api para garantir acesso correto
 */
export async function getCurrentUserProfileClient() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return null
  }

  // Tentar primeiro com a view no schema api (solução que funcionou)
  const { data: apiData, error: apiError } = await supabase
    .schema('api')
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single()
  
  if (!apiError && apiData) {
    return apiData
  }
  
  // Fallback: tentar com RPC function no schema api
  const { data: rpcData, error: rpcError } = await supabase
    .schema('api')
    .rpc('get_user_profile')
  
  if (!rpcError && rpcData && rpcData.length > 0) {
    return rpcData[0]
  }
  
  // Último fallback: tentar query direta no public
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error) {
    console.error('Erro ao buscar perfil do usuário:', error)
    return null
  }

  return data
}

/**
 * Busca apenas o tipo de usuário (client-side)
 */
export async function getUserRoleClient(): Promise<UserRole | null> {
  const profile = await getCurrentUserProfileClient()
  return (profile?.tipo_usuario as UserRole) || null
}

