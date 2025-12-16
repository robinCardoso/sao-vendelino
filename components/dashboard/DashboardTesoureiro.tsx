import { formatCurrency } from '@/lib/utils/format'
import Card from '@/components/ui/card'
import Link from 'next/link'
import { Wallet, DollarSign, Clock, TrendingUp, FileText, ArrowLeftRight, Activity, Calendar } from 'lucide-react'

interface DashboardTesoureiroProps {
  contas: any[]
  transacoesPendentes: any[]
  transacoesRecentes: any[]
  saldoTotal: number
}

export function DashboardTesoureiro({
  contas,
  transacoesPendentes,
  transacoesRecentes,
  saldoTotal,
}: DashboardTesoureiroProps) {
  return (
    <>
      <div className="mb-4">
        <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
          💼 Tesoureiro
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">
                Contas Ativas
              </p>
              <p className="text-3xl font-bold text-primary-600">
                {contas.length}
              </p>
            </div>
            <Wallet className="text-primary-600" size={32} />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">
                Saldo Total
              </p>
              <p className="text-3xl font-bold text-green-600">
                {formatCurrency(saldoTotal)}
              </p>
            </div>
            <DollarSign className="text-green-600" size={32} />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">
                Pendentes
              </p>
              <p className="text-3xl font-bold text-yellow-600">
                {transacoesPendentes.length}
              </p>
            </div>
            <Clock className="text-yellow-600" size={32} />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">
                Transações
              </p>
              <p className="text-3xl font-bold text-blue-600">
                {transacoesRecentes?.length || 0}
              </p>
            </div>
            <TrendingUp className="text-blue-600" size={32} />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              Transações Pendentes de Aprovação
            </h2>
            <Link href="/transacoes?status=pendente">
              <button className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                Ver todas
              </button>
            </Link>
          </div>
          {transacoesPendentes && transacoesPendentes.length > 0 ? (
            <div className="space-y-3">
              {transacoesPendentes.slice(0, 5).map((transacao: any) => (
                <div
                  key={transacao.id}
                  className="flex justify-between items-center p-3 bg-yellow-50 rounded-lg border border-yellow-200"
                >
                  <div>
                    <p className="font-medium text-gray-900">
                      {transacao.descricao || 'Sem descrição'}
                    </p>
                    <p className="text-xs text-gray-500 capitalize">
                      {transacao.tipo} • {formatCurrency(Number(transacao.valor))}
                    </p>
                  </div>
                  <Link href={`/transacoes/${transacao.id}`}>
                    <button className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                      Aprovar
                    </button>
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>Nenhuma transação pendente.</p>
            </div>
          )}
        </Card>

        <Card>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              Ações Rápidas
            </h2>
          </div>
          <div className="space-y-3">
            <Link href="/transacoes/nova">
              <button className="w-full text-left p-3 bg-green-50 hover:bg-green-100 rounded-lg transition">
                <div className="flex items-center gap-3">
                  <TrendingUp size={20} className="text-green-600" />
                  <div>
                    <p className="font-medium text-gray-900">Nova Transação</p>
                    <p className="text-xs text-gray-500">Receita/Despesa</p>
                  </div>
                </div>
              </button>
            </Link>
            <Link href="/transferencias/nova">
              <button className="w-full text-left p-3 bg-blue-50 hover:bg-blue-100 rounded-lg transition">
                <div className="flex items-center gap-3">
                  <ArrowLeftRight size={20} className="text-blue-600" />
                  <div>
                    <p className="font-medium text-gray-900">Transferência</p>
                    <p className="text-xs text-gray-500">Entre contas</p>
                  </div>
                </div>
              </button>
            </Link>
            <Link href="/eventos">
              <button className="w-full text-left p-3 bg-orange-50 hover:bg-orange-100 rounded-lg transition">
                <div className="flex items-center gap-3">
                  <Calendar size={20} className="text-orange-600" />
                  <div>
                    <p className="font-medium text-gray-900">Eventos</p>
                    <p className="text-xs text-gray-500">Gerenciar eventos</p>
                  </div>
                </div>
              </button>
            </Link>
            <Link href="/movimentacoes">
              <button className="w-full text-left p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition">
                <div className="flex items-center gap-3">
                  <Activity size={20} className="text-gray-600" />
                  <div>
                    <p className="font-medium text-gray-900">Movimentações</p>
                    <p className="text-xs text-gray-500">Histórico completo</p>
                  </div>
                </div>
              </button>
            </Link>
            <Link href="/relatorios">
              <button className="w-full text-left p-3 bg-purple-50 hover:bg-purple-100 rounded-lg transition">
                <div className="flex items-center gap-3">
                  <FileText size={20} className="text-purple-600" />
                  <div>
                    <p className="font-medium text-gray-900">Relatórios</p>
                    <p className="text-xs text-gray-500">Análises</p>
                  </div>
                </div>
              </button>
            </Link>
          </div>
        </Card>
      </div>
    </>
  )
}

