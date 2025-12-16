import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getTransferenciaById } from '@/lib/supabase/queries/transferencias'
import { TransferenciaActions } from '@/components/financeiro/TransferenciaActions'
import Card from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils/format'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { getCurrentUserProfile } from '@/lib/supabase/queries/user'
import { hasPermission } from '@/lib/auth/permissions'

export default async function TransferenciaDetalhesPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = await createClient()
  
  // Verificar autenticação
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login')
  }

  // Buscar perfil do usuário
  const profile = await getCurrentUserProfile()
  if (!profile) {
    redirect('/login')
  }

  // Buscar transferência
  let transferencia
  try {
    transferencia = await getTransferenciaById(params.id)
  } catch (error) {
    console.error('Erro ao carregar transferência:', error)
    redirect('/transferencias')
  }

  if (!transferencia) {
    redirect('/transferencias')
  }

  const isPendente = transferencia.status === 'pendente'
  const isAprovado = transferencia.status === 'aprovado'
  const isRejeitado = transferencia.status === 'rejeitado'

  const statusColors = {
    pendente: 'bg-yellow-100 text-yellow-800',
    aprovado: 'bg-green-100 text-green-800',
    rejeitado: 'bg-red-100 text-red-800',
  }

  const canApprove = 
    profile.tipo_usuario === 'presidente' || 
    profile.tipo_usuario === 'tesoureiro' ||
    (profile.tipo_usuario === 'conselho' && isPendente)

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="container mx-auto px-4 py-6">
        <div className="max-w-2xl mx-auto space-y-4">
          <Card>
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 mb-2">
                    {transferencia.descricao || 'Transferência sem descrição'}
                  </h1>
                </div>
                <span
                  className={`text-xs px-3 py-1 rounded font-medium ${statusColors[transferencia.status]}`}
                >
                  {isPendente && 'Pendente'}
                  {isAprovado && 'Aprovado'}
                  {isRejeitado && 'Rejeitado'}
                </span>
              </div>

              <div className="border-t pt-4">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-red-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-500 mb-1">Conta de Origem</p>
                      <p className="font-semibold text-red-700">
                        {transferencia.conta_origem?.nome || 'N/A'}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Saldo: {formatCurrency(Number(transferencia.conta_origem?.saldo_atual || 0))}
                      </p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-500 mb-1">Conta de Destino</p>
                      <p className="font-semibold text-green-700">
                        {transferencia.conta_destino?.nome || 'N/A'}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Saldo: {formatCurrency(Number(transferencia.conta_destino?.saldo_atual || 0))}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Valor</p>
                      <p className="text-2xl font-bold text-blue-600">
                        {formatCurrency(Number(transferencia.valor))}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Data</p>
                      <p className="font-medium">
                        {format(new Date(transferencia.data_transferencia), "dd 'de' MMM 'de' yyyy", {
                          locale: ptBR,
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {transferencia.descricao && (
                <div className="border-t pt-4">
                  <p className="text-sm text-gray-500 mb-1">Descrição</p>
                  <p className="text-gray-900">{transferencia.descricao}</p>
                </div>
              )}

              <div className="border-t pt-4">
                <p className="text-xs text-gray-400">
                  Criada em:{' '}
                  {format(new Date(transferencia.created_at), "dd/MM/yyyy 'às' HH:mm", {
                    locale: ptBR,
                  })}
                </p>
              </div>
            </div>
          </Card>

          {canApprove && isPendente && (
            <TransferenciaActions transferenciaId={transferencia.id} />
          )}
        </div>
      </div>
    </div>
  )
}

