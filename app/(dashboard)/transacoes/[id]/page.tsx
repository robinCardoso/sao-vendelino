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
      <div className="container mx-auto px-4 py-6">
        <div className="max-w-2xl mx-auto space-y-4">
          <Card>
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 mb-2">
                    {transacao.descricao || 'Sem descrição'}
                  </h1>
                  {transacao.contas && (
                    <p className="text-sm text-gray-500">
                      Conta: {transacao.contas.nome}
                    </p>
                  )}
                </div>
                <span
                  className={`text-xs px-3 py-1 rounded font-medium ${statusColors[transacao.status]}`}
                >
                  {isPendente && 'Pendente'}
                  {isAprovado && 'Aprovado'}
                  {isRejeitado && 'Rejeitado'}
                </span>
              </div>

              <div className="border-t pt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Tipo</p>
                    <p className={`font-semibold capitalize ${tipoColors[transacao.tipo]}`}>
                      {transacao.tipo}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Valor</p>
                    <p className={`text-xl font-bold ${tipoColors[transacao.tipo]}`}>
                      {isReceita ? '+' : isDespesa ? '-' : ''}
                      {formatCurrency(Number(transacao.valor))}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Data</p>
                    <p className="font-medium">
                      {format(new Date(transacao.data_transacao), "dd 'de' MMM 'de' yyyy", {
                        locale: ptBR,
                      })}
                    </p>
                  </div>
                  {transacao.categoria && (
                    <div>
                      <p className="text-sm text-gray-500">Categoria</p>
                      <p className="font-medium">{transacao.categoria}</p>
                    </div>
                  )}
                </div>
              </div>

              {transacao.descricao && (
                <div className="border-t pt-4">
                  <p className="text-sm text-gray-500 mb-1">Descrição</p>
                  <p className="text-gray-900">{transacao.descricao}</p>
                </div>
              )}

              <div className="border-t pt-4">
                <p className="text-xs text-gray-400">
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

