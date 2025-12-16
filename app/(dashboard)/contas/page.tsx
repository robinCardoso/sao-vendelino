import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { ContaCard } from '@/components/financeiro/ContaCard'
import Card from '@/components/ui/card'
import { getCurrentUserProfile } from '@/lib/supabase/queries/user'
import { hasPermission } from '@/lib/auth/permissions'

export default async function ContasPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Verificar permissão para criar contas
  const profile = await getCurrentUserProfile()
  const canCreateAccount = profile && hasPermission(profile.tipo_usuario, 'manageAccounts')

  // Buscar contas - tentar primeiro com schema api
  let query = supabase.schema('api').from('contas').select('*')
  const { data: contas, error } = await query
    .eq('ativa', true)
    .eq('excluido', false) // Apenas contas não excluídas
    .order('nome')

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Contas</h1>
        {canCreateAccount ? (
          <Link href="/contas/nova">
            <button className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition">
              <Plus size={20} />
              Nova Conta
            </button>
          </Link>
        ) : (
          <div className="text-sm text-gray-500">
            Apenas Presidente e Tesoureiro podem criar contas
          </div>
        )}
      </div>

      {error && (
        <Card className="mb-4 border-red-200 bg-red-50">
          <p className="text-red-700">Erro ao carregar contas: {error.message}</p>
        </Card>
      )}

      {contas && contas.length === 0 ? (
        <Card className="text-center py-12">
          <p className="text-gray-600 mb-4">Nenhuma conta cadastrada ainda.</p>
          {canCreateAccount ? (
            <Link href="/contas/nova">
              <button className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-lg transition">
                Criar Primeira Conta
              </button>
            </Link>
          ) : (
            <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg inline-block">
              <p className="text-sm">
                Apenas <strong>Presidente</strong> e <strong>Tesoureiro</strong> podem criar contas.
              </p>
            </div>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {contas?.map((conta) => (
            <ContaCard key={conta.id} conta={conta} />
          ))}
        </div>
      )}
    </div>
  )
}

