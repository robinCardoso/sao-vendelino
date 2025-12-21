'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getCurrentUserProfileClient } from '@/lib/supabase/queries/user-client'
import Card from '@/components/ui/card'
import Input from '@/components/ui/input'
import Button from '@/components/ui/button'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Tag, Activity, Calendar, Shield } from 'lucide-react'
import { usePermissions } from '@/lib/auth/use-permissions'

export default function PerfilPage() {
  const router = useRouter()
  const supabase = createClient()
  const { hasPermission } = usePermissions()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [user, setUser] = useState<{ id: string; email: string | undefined } | null>(null)
  const [userProfile, setUserProfile] = useState<{
    id: string
    nome: string | null
    tipo_usuario: string
    ativo: boolean
  } | null>(null)
  const [nome, setNome] = useState('')

  useEffect(() => {
    const loadUserData = async () => {
      try {
        const { data: { user: authUser } } = await supabase.auth.getUser()
        
        if (!authUser) {
          router.push('/login')
          return
        }

        setUser({ id: authUser.id, email: authUser.email })

        const profile = await getCurrentUserProfileClient()
        if (profile) {
          setUserProfile(profile)
          setNome(profile.nome || '')
        }
      } catch (err) {
        console.error('Erro ao carregar dados do usuário:', err)
        setError('Erro ao carregar dados do perfil')
      } finally {
        setLoading(false)
      }
    }

    loadUserData()
  }, [router, supabase])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(false)

    try {
      if (!user) {
        setError('Usuário não autenticado')
        setSaving(false)
        return
      }

      // Atualizar perfil no schema api
      const { data: updatedData, error: updateError } = await supabase
        .schema('api')
        .from('user_profiles')
        .update({ nome: nome.trim() || null })
        .eq('id', user.id)
        .select()
        .single()

      if (updateError) {
        console.error('Erro ao atualizar perfil:', updateError)
        setError(updateError.message || 'Erro ao salvar nome')
        setSaving(false)
        return
      }

      // Atualizar estado local com os dados retornados
      if (updatedData) {
        setUserProfile(updatedData)
        setNome(updatedData.nome || '')
      } else if (userProfile) {
        setUserProfile({ ...userProfile, nome: nome.trim() || null })
      }

      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      console.error('Erro inesperado:', err)
      setError('Erro ao salvar. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Perfil</h1>
        <Card>
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Carregando perfil...</p>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Meu Perfil</h1>
      
      <div className="space-y-4">
        <Card>
          <form onSubmit={handleSave} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
                Nome atualizado com sucesso!
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <p className="text-gray-900 bg-gray-50 px-4 py-2 rounded border border-gray-200">
                {user?.email || 'Não disponível'}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                O email não pode ser alterado aqui
              </p>
            </div>

            {userProfile ? (
              <>
                <div>
                  <Input
                    label="Nome"
                    type="text"
                    placeholder="Seu nome completo"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    disabled={saving}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Este nome será exibido no sistema
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tipo de Usuário
                  </label>
                  <p className="text-gray-900 bg-gray-50 px-4 py-2 rounded border border-gray-200 capitalize">
                    {userProfile.tipo_usuario}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    O tipo de usuário só pode ser alterado por um administrador
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Status
                  </label>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                        userProfile.ativo
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {userProfile.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t space-y-4">
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={saving || nome.trim() === (userProfile.nome || '')}
                    className="w-full sm:w-auto"
                  >
                    {saving ? 'Salvando...' : 'Salvar Alterações'}
                  </Button>

                  {/* Links de Configurações */}
                  <div className="pt-4 border-t">
                    <h3 className="text-sm font-medium text-gray-700 mb-3">Configurações</h3>
                    <div className="space-y-2">
                      <Link href="/categorias">
                        <div className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition cursor-pointer">
                          <div className="p-2 bg-primary-100 rounded-lg">
                            <Tag size={20} className="text-primary-600" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">Gerenciar Categorias</p>
                            <p className="text-xs text-gray-500">Organize as categorias de transações</p>
                          </div>
                        </div>
                      </Link>
                      <Link href="/eventos">
                        <div className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition cursor-pointer">
                          <div className="p-2 bg-orange-100 rounded-lg">
                            <Calendar size={20} className="text-orange-600" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">Eventos</p>
                            <p className="text-xs text-gray-500">Gerenciar eventos e acompanhar saldos</p>
                          </div>
                        </div>
                      </Link>
                      <Link href="/movimentacoes">
                        <div className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition cursor-pointer">
                          <div className="p-2 bg-gray-100 rounded-lg">
                            <Activity size={20} className="text-gray-600" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">Movimentações</p>
                            <p className="text-xs text-gray-500">Histórico completo de ações no sistema</p>
                          </div>
                        </div>
                      </Link>
                      {hasPermission('manageSettings') && (
                        <Link href="/configuracoes/aprovacao">
                          <div className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition cursor-pointer">
                            <div className="p-2 bg-blue-100 rounded-lg">
                              <Shield size={20} className="text-blue-600" />
                            </div>
                            <div className="flex-1">
                              <p className="text-sm font-medium text-gray-900">Aprovação</p>
                              <p className="text-xs text-gray-500">Configurar fluxo de aprovação de transações</p>
                            </div>
                          </div>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded">
                <p className="font-medium mb-2">⚠️ Perfil não encontrado</p>
                <p className="text-sm">
                  Seu perfil não existe na tabela <code>user_profiles</code>.
                  Entre em contato com o administrador do sistema.
                </p>
              </div>
            )}
          </form>
        </Card>
      </div>
    </div>
  )
}
