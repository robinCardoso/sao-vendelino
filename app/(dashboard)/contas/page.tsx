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
    <div className="container mx-auto px-3 py-2">
      <div className="flex justify-between items-center mb-3">
        <h1 className="text-lg font-bold text-gray-900">Contas</h1>
        {canCreateAccount ? (
          <Link href="/contas/nova">
            <button className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition text-sm">
              <Plus size={18} />
              Nova Conta
            </button>
          </Link>
        ) : (
          <div className="text-xs text-gray-500">
            Apenas Presidente e Tesoureiro podem criar contas
          </div>
        )}
      </div>

      {error && (
        <Card className="mb-3 border-red-200 bg-red-50">
          <p className="text-xs text-red-700">Erro ao carregar contas: {error.message}</p>
        </Card>
      )}

      {contas && contas.length === 0 ? (
        <Card className="text-center py-6">
          <p className="text-xs text-gray-600 mb-3">Nenhuma conta cadastrada ainda.</p>
          {canCreateAccount ? (
            <Link href="/contas/nova">
              <button className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-lg transition text-sm">
                Criar Primeira Conta
              </button>
            </Link>
          ) : (
            <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg inline-block">
              <p className="text-xs">
                Apenas <strong>Presidente</strong> e <strong>Tesoureiro</strong> podem criar contas.
              </p>
            </div>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
          {contas?.map((conta) => (
            <ContaCard key={conta.id} conta={conta} />
          ))}
        </div>
      )}
    </div>
  )
}

