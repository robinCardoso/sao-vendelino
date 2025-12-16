import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { TransferenciaCard } from '@/components/financeiro/TransferenciaCard'
import Button from '@/components/ui/button'
import Link from 'next/link'
import { getTransferencias } from '@/lib/supabase/queries/transferencias'
import { getCurrentUserProfile } from '@/lib/supabase/queries/user'
import { hasPermission } from '@/lib/auth/permissions'

export default async function TransferenciasPage({
  searchParams,
}: {
  searchParams?: { status?: string }
}) {
  const supabase = await createClient()
  
  // Verificar autenticação
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login')
  }

  // Verificar permissão
  const profile = await getCurrentUserProfile()
  const canCreateTransfer = profile && hasPermission(profile.tipo_usuario, 'createTransfer')

  // Buscar transferências
  let transferencias: Awaited<ReturnType<typeof getTransferencias>> = []
  try {
    const filters: any = { limit: 50 }
    if (searchParams?.status) {
      filters.status = searchParams.status as 'pendente' | 'aprovado' | 'rejeitado'
    }
    const result = await getTransferencias(filters)
    transferencias = result || []
  } catch (error) {
    console.error('Erro ao carregar transferências:', error)
    transferencias = []
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="container mx-auto px-4 py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Transferências</h1>
            <p className="text-sm text-gray-500 mt-1">
              Gerencie transferências entre contas
            </p>
          </div>
          {canCreateTransfer && (
            <Link href="/transferencias/nova">
              <Button variant="primary" size="sm">
                + Nova Transferência
              </Button>
            </Link>
          )}
        </div>

        {/* Filtros */}
        <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
          <Link href="/transferencias">
            <button
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                !searchParams?.status
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Todas
            </button>
          </Link>
          <Link href="/transferencias?status=pendente">
            <button
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                searchParams?.status === 'pendente'
                  ? 'bg-yellow-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Pendentes
            </button>
          </Link>
          <Link href="/transferencias?status=aprovado">
            <button
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                searchParams?.status === 'aprovado'
                  ? 'bg-green-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Aprovadas
            </button>
          </Link>
        </div>

        {transferencias.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 mb-4">Nenhuma transferência encontrada</p>
            {canCreateTransfer && (
              <Link href="/transferencias/nova">
                <Button variant="primary">Criar Primeira Transferência</Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {transferencias.map((transferencia) => (
              transferencia && (
                <TransferenciaCard
                  key={transferencia.id}
                  transferencia={transferencia}
                />
              )
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
