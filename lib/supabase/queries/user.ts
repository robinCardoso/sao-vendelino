import { createClient } from '@/lib/supabase/server'
import { UserRole } from '@/types'

export async function getUserProfile(userId: string) {
  const supabase = await createClient()
  
  // Tentar primeiro com a view no schema api (solução que funcionou)
  const { data: apiData, error: apiError } = await supabase
    .schema('api')
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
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
    .eq('id', userId)
    .single()

  if (error) {
    console.error('Erro ao buscar perfil do usuário:', error)
    return null
  }

  return data
}

export async function getCurrentUserProfile() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return null
  }

  return getUserProfile(user.id)
}

