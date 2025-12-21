import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import { formatCurrency, formatDateBR } from '@/lib/utils/format'
import Card from '@/components/ui/card'
import Button from '@/components/ui/button'
import Link from 'next/link'
import { Edit, ArrowLeft } from 'lucide-react'

interface PageProps {
  params: {
    id: string
  }
}

export default async function ContaDetalhesPage({ params }: PageProps) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Buscar conta
  const { data: conta, error } = await supabase
    .schema('api')
    .from('contas')
    .select('*')
    .eq('id', params.id)
    .eq('excluido', false) // Apenas contas não excluídas
    .single()

  if (error || !conta) {
    notFound()
  }

  // Buscar transações recentes - apenas transações pagas/recebidas
  const { data: transacoes } = await supabase
    .schema('api')
    .from('transacoes')
    .select('*')
    .eq('conta_id', params.id)
    .eq('pago', true) // Apenas transações pagas/recebidas
    .eq('excluido', false) // Apenas transações não excluídas
    .order('created_at', { ascending: false })
    .limit(10)

  return (
    <div className="container mx-auto px-3 py-2">
      <div className="mb-3">
        <Link
          href="/contas"
          className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-2 text-sm"
        >
          <ArrowLeft size={16} className="mr-1.5" />
          Voltar para Contas
        </Link>
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-lg font-bold text-gray-900">{conta.nome}</h1>
            <p className="text-xs text-gray-600 capitalize mt-0.5">{conta.tipo}</p>
          </div>
          <Link href={`/contas/${params.id}/editar`}>
            <Button variant="outline" size="sm" className="text-xs">
              <Edit size={14} className="mr-1.5" />
              Editar
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 mb-3">
        <Card>
          <h3 className="text-[10px] font-medium text-gray-500 mb-1">Saldo Atual (Apenas Transações Pagas/Recebidas)</h3>
          <p className="text-xl font-bold text-green-600">
            {formatCurrency(Number(conta.saldo_atual))}
          </p>
        </Card>

        <Card>
          <h3 className="text-[10px] font-medium text-gray-500 mb-1">Status</h3>
          <span
            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-medium ${
              conta.ativa
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-800'
            }`}
          >
            {conta.ativa ? 'Ativa' : 'Inativa'}
          </span>
        </Card>

        <Card>
          <h3 className="text-[10px] font-medium text-gray-500 mb-1">
            Criada em
          </h3>
          <p className="text-xs font-semibold text-gray-900">
            {formatDateBR(conta.created_at)}
          </p>
        </Card>
      </div>

      {conta.descricao && (
        <Card className="mb-6">
          <h3 className="text-xs font-medium text-gray-500 mb-2">Descrição</h3>
          <p className="text-xs text-gray-900">{conta.descricao}</p>
        </Card>
      )}

      <Card>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-base font-bold text-gray-900">
            Transações Pagas/Recebidas
          </h2>
          <Link href={`/transacoes?conta=${params.id}`}>
            <Button variant="outline" size="sm" className="text-xs">
              Ver Todas
            </Button>
          </Link>
        </div>

        {transacoes && transacoes.length > 0 ? (
          <div className="space-y-3">
            {transacoes.map((transacao) => (
              <div
                key={transacao.id}
                className="flex justify-between items-center p-4 bg-gray-50 rounded-lg"
              >
                <div>
                  <p className="font-medium text-xs text-gray-900">
                    {transacao.descricao || 'Sem descrição'}
                  </p>
                  <p className="text-[10px] text-gray-500">
                    {formatDateBR(transacao.data_transacao)} •{' '}
                    <span className="capitalize">{transacao.tipo}</span>
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`text-xs font-bold ${
                      transacao.tipo === 'receita'
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}
                  >
                    {transacao.tipo === 'receita' ? '+' : '-'}
                    {formatCurrency(Number(transacao.valor))}
                  </p>
                  <span
                    className={`text-[10px] px-2 py-1 rounded ${
                      transacao.status === 'aprovado'
                        ? 'bg-green-100 text-green-800'
                        : transacao.status === 'pendente'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {transacao.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <p className="text-xs">Nenhuma transação paga/recebida registrada ainda.</p>
            <Link href="/transacoes/nova" className="text-primary-600 hover:underline mt-2 inline-block text-xs">
              Criar primeira transação
            </Link>
          </div>
        )}
      </Card>
    </div>
  )
}