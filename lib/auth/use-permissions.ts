'use client'

import { useState, useEffect, useCallback } from 'react'
import { getCurrentUserProfileClient } from '@/lib/supabase/queries/user-client'
import { UserRole, hasPermission, permissions } from './permissions'

/**
 * Hook personalizado para gerenciar permissões do usuário
 */
export function usePermissions() {
  const [user, setUser] = useState<any>(null)
  const [role, setRole] = useState<UserRole | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const profile = await getCurrentUserProfileClient()
        setUser(profile)
        setRole(profile?.tipo_usuario as UserRole || null)
      } catch (error) {
        console.error('Error fetching user profile:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchUser()
  }, [])

  const checkPermission = useCallback((
    permission: keyof typeof permissions.presidente
  ): boolean => {
    if (!role) return false
    return hasPermission(role, permission)
  }, [role])

  return {
    user,
    role,
    loading,
    hasPermission: checkPermission
  }
}