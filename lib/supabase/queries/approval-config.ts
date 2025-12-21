'use client'

import { createClient } from '@/lib/supabase/client'

export interface ApprovalConfig {
  require_approval: boolean
  auto_mark_paid_on_approval: boolean
  allow_direct_payment: boolean
  default_status: 'pendente' | 'aprovado' | 'rejeitado'
}

/**
 * Fetch the organization's approval configuration
 */
export async function getApprovalConfig(): Promise<ApprovalConfig | null> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .schema('api')
      .rpc('get_org_approval_config')
    
    if (error) {
      console.error('Error fetching approval config:', error)
      return null
    }
    
    return data as ApprovalConfig
  } catch (error) {
    console.error('Unexpected error fetching approval config:', error)
    return null
  }
}