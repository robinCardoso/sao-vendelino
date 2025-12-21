import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getTransacaoById } from '@/lib/supabase/queries/transacoes'
import { TransacaoActions } from '@/components/financeiro/TransacaoActions'
import { TransacaoDeleteButton } from '@/components/financeiro/TransacaoDeleteButton'
import MarcarComoPagoButton from '@/components/financeiro/MarcarComoPagoButton'
import Card from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils/format'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { getCurrentUserProfile } from '@/lib/supabase/queries/user'
import { getApprovalConfigServer } from '@/lib/supabase/queries/approval-config-server'

export default async function TransacaoDetalhesPage({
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

  // Buscar transação
  let transacao
  try {
    transacao = await getTransacaoById(params.id)
    if (!transacao) {
      redirect('/transacoes')
    }
  } catch (error) {
    console.error('Erro ao carregar transação:', error)
    redirect('/transacoes')
  }

  // Buscar configuração de aprovação
  const approvalConfig = await getApprovalConfigServer()

  // TypeScript agora sabe que transacao não é null aqui
  if (!transacao) {
    redirect('/transacoes')
  }

  const isReceita = transacao.tipo === 'receita'
  const isDespesa = transacao.tipo === 'despesa'
  const isPendente = transacao.status === 'pendente'
  const isAprovado = transacao.status === 'aprovado'
  const isRejeitado = transacao.status === 'rejeitado'

  const tipoColors = {
    receita: 'text-green-600',
    despesa: 'text-red-600',
    transferencia: 'text-blue-600',
  }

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
      <div className="container mx-auto px-2 py-4 sm:px-4 sm:py-6">
        <div className="space-y-4">
          <Card>
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <div className="flex-1 min-w-0">
                  <h1 className="text-xl font-bold text-gray-900 mb-2 sm:text-2xl truncate">
                    {transacao.descricao || 'Sem descrição'}
                  </h1>
                  {transacao.contas && (
                    <p className="text-sm text-gray-500 truncate">
                      Conta: {transacao.contas.nome}
                    </p>
                  )}
                </div>
                <span
                  className={`text-xs px-2 py-1 rounded font-medium ${statusColors[transacao.status]} sm:px-3 sm:py-1 ml-2 flex-shrink-0 whitespace-nowrap`}
                >
                  {isPendente && 'Pendente'}
                  {isAprovado && 'Aprovado'}
                  {isRejeitado && 'Rejeitado'}
                </span>
              </div>

              {/* Approval Configuration Info */}
              {approvalConfig && (
                <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                  <div className="flex items-start">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-blue-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-blue-800">Fluxo de Aprovação</h3>
                      <div className="mt-2 text-sm text-blue-700">
                        <p>
                          {approvalConfig.require_approval 
                            ? 'Esta transação requer aprovação antes de ser processada.' 
                            : 'Transações são criadas diretamente como aprovadas.'}
                        </p>
                        {approvalConfig.auto_mark_paid_on_approval && (
                          <p className="mt-1">
                            Transações aprovadas são automaticamente marcadas como pagas/recebidas.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="border-t pt-4">
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <p className="text-xs text-gray-500 sm:text-sm">Tipo</p>
                    <p className={`font-semibold capitalize text-sm ${tipoColors[transacao.tipo]} sm:text-base`}>
                      {transacao.tipo}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 sm:text-sm">Valor</p>
                    <p className={`text-lg font-bold ${tipoColors[transacao.tipo]} sm:text-xl`}>
                      {isReceita ? '+' : isDespesa ? '-' : ''}
                      {formatCurrency(Number(transacao.valor))}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 sm:text-sm">Data</p>
                    <p className="font-medium text-sm sm:text-base">
                      {format(new Date(transacao.data_transacao), "dd 'de' MMM 'de' yyyy", {
                        locale: ptBR,
                      })}
                    </p>
                  </div>
                  {transacao.categoria && (
                    <div>
                      <p className="text-xs text-gray-500 sm:text-sm">Categoria</p>
                      <p className="font-medium text-sm sm:text-base">{transacao.categoria}</p>
                    </div>
                  )}
                </div>
              </div>

              {transacao.descricao && (
                <div className="border-t pt-4">
                  <p className="text-xs text-gray-500 mb-1 sm:text-sm">Descrição</p>
                  <p className="text-gray-900 text-sm sm:text-base">{transacao.descricao}</p>
                </div>
              )}

              <div className="border-t pt-4">
                <p className="text-xs text-gray-400 sm:text-sm">
                  Criada em:{' '}
                  {format(new Date(transacao.created_at), "dd/MM/yyyy 'às' HH:mm", {
                    locale: ptBR,
                  })}
                </p>
              </div>
            </div>
          </Card>

          {canApprove && isPendente && (
            <TransacaoActions transacaoId={transacao.id} />
          )}

          {(transacao.tipo === 'receita' || transacao.tipo === 'despesa') && (
            <MarcarComoPagoButton
              transacaoId={transacao.id}
              dataVencimento={transacao.data_vencimento}
              pago={transacao.pago}
              tipo={transacao.tipo}
            />
          )}

          <TransacaoDeleteButton
            transacaoId={transacao.id}
            transacaoPaiId={transacao.transacao_pai_id}
            parcelaNumero={transacao.parcela_numero}
            parcelaTotal={transacao.parcela_total}
            pago={transacao.pago}
          />
        </div>
      </div>
    </div>
  )
}

