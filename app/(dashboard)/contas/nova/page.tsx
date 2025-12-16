'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Input from '@/components/ui/input'
import Select from '@/components/ui/select'
import Button from '@/components/ui/button'
import Card from '@/components/ui/card'
import { ContaTipo } from '@/types'
import { hasPermission, UserRole } from '@/lib/auth/permissions'
import { getUserRoleClient } from '@/lib/supabase/queries/user-client'

export default function NovaContaPage() {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [userRole, setUserRole] = useState<UserRole | null>(null)
  const [checkingPermission, setCheckingPermission] = useState(true)

  const [formData, setFormData] = useState({
    nome: '',
    tipo: 'comunidade' as ContaTipo,
    descricao: '',
  })

  const tipoOptions = [
    { value: 'comunidade', label: 'Comunidade' },
    { value: 'igreja', label: 'Igreja' },
    { value: 'evento', label: 'Evento' },
    { value: 'projeto', label: 'Projeto' },
  ]

  useEffect(() => {
    const checkUserPermission = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      // Usar função helper que acessa corretamente via schema api
      const role = await getUserRoleClient()
      if (role) {
        setUserRole(role)
      }
      setCheckingPermission(false)
    }

    checkUserPermission()
  }, [router])

  const canCreateAccount = userRole && hasPermission(userRole, 'manageAccounts')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      // Usar função RPC no schema api (PostgREST só aceita schema api)
      const { data: insertData, error: insertError } = await supabase
        .schema('api')
        .rpc('create_conta', {
        p_nome: formData.nome,
        p_tipo: formData.tipo,
        p_descricao: formData.descricao || null,
        p_saldo_atual: 0,
        p_ativa: true,
      })

      if (insertError) {
        console.error('Erro ao criar conta:', insertError)
        setError(insertError.message || 'Erro ao criar conta. Verifique as políticas RLS.')
        setLoading(false)
        return
      }

      // RPC retorna array, pegar primeiro elemento
      const conta = Array.isArray(insertData) ? insertData[0] : insertData
      
      if (!conta) {
        setError('Conta criada mas não foi possível confirmar. Tente novamente.')
        setLoading(false)
        return
      }

      router.push('/contas')
      router.refresh()
    } catch (err) {
      setError('Erro ao criar conta. Tente novamente.')
      setLoading(false)
    }
  }

  if (checkingPermission) {
    return (
      <div className="container mx-auto p-4 max-w-2xl">
        <Card>
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Verificando permissões...</p>
          </div>
        </Card>
      </div>
    )
  }

  if (!canCreateAccount) {
    return (
      <div className="container mx-auto p-4 max-w-2xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Nova Conta</h1>
        </div>

        <Card>
          <div className="text-center py-8">
            <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-6 py-4 rounded-lg mb-6">
              <h2 className="font-semibold text-lg mb-2">Permissão Insuficiente</h2>
              <p className="text-sm">
                Apenas <strong>Presidente</strong> e <strong>Tesoureiro</strong> podem criar contas.
              </p>
              <p className="text-sm mt-2">
                Seu tipo de usuário atual: <strong className="capitalize">{userRole || 'Não identificado'}</strong>
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={() => router.back()}
            >
              Voltar
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Nova Conta</h1>
        <p className="text-gray-600 mt-1">Crie uma nova conta financeira</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <Input
            label="Nome da Conta"
            placeholder="Ex: Comunidade São Vendelino"
            value={formData.nome}
            onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
            required
          />

          <Select
            label="Tipo de Conta"
            options={tipoOptions}
            value={formData.tipo}
            onChange={(e) =>
              setFormData({ ...formData, tipo: e.target.value as ContaTipo })
            }
            required
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Descrição (opcional)
            </label>
            <textarea
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition resize-none"
              rows={4}
              placeholder="Descrição da conta..."
              value={formData.descricao}
              onChange={(e) =>
                setFormData({ ...formData, descricao: e.target.value })
              }
            />
          </div>

          <div className="flex gap-4 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Criando...' : 'Criar Conta'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

