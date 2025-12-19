import { SupabaseClient } from '@supabase/supabase-js'

/**
 * Helper para garantir que todas as queries usem o schema api
 * Como o PostgREST só aceita o schema api, centralizamos isso aqui
 */
export function getApiQuery<T = any>(
  supabase: SupabaseClient,
  tableName: string
) {
  return supabase.schema('api').from(tableName) as any
}

/**
 * Helper para chamadas RPC no schema api
 */
export function getApiRpc<T = any>(
  supabase: SupabaseClient,
  functionName: string,
  params?: Record<string, any>
) {
  return supabase.schema('api').rpc(functionName, params || {}) as any
}
