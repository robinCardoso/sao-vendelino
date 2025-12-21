import { formatCurrency } from '@/lib/utils/format'
import Card from '@/components/ui/card'
import Link from 'next/link'
import { Wallet, DollarSign, Clock, TrendingUp, FileText, ArrowLeftRight, Activity, Calendar, FolderOpen } from 'lucide-react'

interface ContaComSaldoPago {
  id: string
  nome: string
  tipo: string
  saldo_pago: number
  saldo_atual: number
  descricao: string | null
  ativa: boolean
  excluido: boolean
  created_at: string
  updated_at: string
}

interface DashboardTesoureiroProps {
  contas: ContaComSaldoPago[]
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
      <div className="mb-2">
        <span className="inline-block px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-[10px] font-medium">
          💼 Tesoureiro
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 mb-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-medium text-gray-500 mb-0.5">
                Contas Ativas
              </p>
              <p className="text-xl font-bold text-primary-600">
                {contas.length}
              </p>
            </div>
            <Wallet className="text-primary-600" size={20} />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-medium text-gray-500 mb-0.5">
                Saldo Total
              </p>
              <p className="text-xl font-bold text-green-600">
                {formatCurrency(saldoTotal)}
              </p>
            </div>
            <DollarSign className="text-green-600" size={20} />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-medium text-gray-500 mb-0.5">
                Pendentes
              </p>
              <p className="text-xl font-bold text-yellow-600">
                {transacoesPendentes.length}
              </p>
            </div>
            <Clock className="text-yellow-600" size={20} />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-medium text-gray-500 mb-0.5">
                Transações
              </p>
              <p className="text-xl font-bold text-blue-600">
                {transacoesRecentes?.length || 0}
              </p>
            </div>
            <TrendingUp className="text-blue-600" size={20} />
          </div>
        </Card>
      </div>

      {/* Exibir saldos individuais das contas */}
      {contas && contas.length > 0 && (
        <Card className="mb-4">
          <h2 className="text-base font-bold text-gray-900 mb-2">
            Saldos das Contas (Apenas Movimentações Pagas/Recebidas)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {contas.map((conta) => (
              <div 
                key={conta.id} 
                className="p-2 bg-gray-50 rounded-lg border border-gray-200"
              >
                <div className="flex justify-between items-start">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-xs text-gray-900 truncate">
                      {conta.nome}
                    </p>
                    <p className="text-[10px] text-gray-500 capitalize">
                      {conta.tipo}
                    </p>
                  </div>
                  <div className="text-right ml-2">
                    <p className="text-xs font-bold text-green-600">
                      {formatCurrency(Number(conta.saldo_pago))}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <Card className="lg:col-span-2">
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-base font-bold text-gray-900">
              Transações Pendentes de Aprovação
            </h2>
            <Link href="/transacoes?status=pendente">
              <button className="text-primary-600 hover:text-primary-700 text-xs font-medium">
                Ver todas
              </button>
            </Link>
          </div>          {transacoesPendentes && transacoesPendentes.length > 0 ? (
            <div className="space-y-2">
              {transacoesPendentes.slice(0, 5).map((transacao: any) => (
                <div
                  key={transacao.id}
                  className="flex justify-between items-center p-2 bg-yellow-50 rounded-lg border border-yellow-200"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-xs text-gray-900 truncate">
                      {transacao.descricao || 'Sem descrição'}
                    </p>
                    <p className="text-[10px] text-gray-500 capitalize">
                      {transacao.tipo} • {formatCurrency(Number(transacao.valor))}
                    </p>
                  </div>
                  <Link href={`/transacoes/${transacao.id}`} className="flex-shrink-0 ml-2">
                    <button className="text-primary-600 hover:text-primary-700 text-[10px] font-medium">
                      Aprovar
                    </button>
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4 text-gray-500">
              <p className="text-xs">Nenhuma transação pendente.</p>
            </div>
          )}
        </Card>

        <Card>
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-base font-bold text-gray-900">
              Ações Rápidas
            </h2>
          </div>
          <div className="space-y-2">
            <Link href="/transacoes/nova">
              <button className="w-full text-left p-2 bg-green-50 hover:bg-green-100 rounded-lg transition">
                <div className="flex items-center gap-2">
                  <TrendingUp size={16} className="text-green-600 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-xs text-gray-900">Nova Transação</p>
                    <p className="text-[10px] text-gray-500">Receita/Despesa</p>
                  </div>
                </div>
              </button>
            </Link>
            <Link href="/transferencias/nova">
              <button className="w-full text-left p-2 bg-blue-50 hover:bg-blue-100 rounded-lg transition">
                <div className="flex items-center gap-2">
                  <ArrowLeftRight size={16} className="text-blue-600 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-xs text-gray-900">Transferência</p>
                    <p className="text-[10px] text-gray-500">Entre contas</p>
                  </div>
                </div>
              </button>
            </Link>
            <Link href="/eventos">
              <button className="w-full text-left p-2 bg-orange-50 hover:bg-orange-100 rounded-lg transition">
                <div className="flex items-center gap-2">
                  <Calendar size={16} className="text-orange-600 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-xs text-gray-900">Eventos</p>
                    <p className="text-[10px] text-gray-500">Gerenciar eventos</p>
                  </div>
                </div>
              </button>
            </Link>
            <Link href="/movimentacoes">
              <button className="w-full text-left p-2 bg-gray-50 hover:bg-gray-100 rounded-lg transition">
                <div className="flex items-center gap-2">
                  <Activity size={16} className="text-gray-600 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-xs text-gray-900">Movimentações</p>
                    <p className="text-[10px] text-gray-500">Histórico completo</p>
                  </div>
                </div>
              </button>
            </Link>
            <Link href="/documentos">
              <button className="w-full text-left p-2 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition">
                <div className="flex items-center gap-2">
                  <FolderOpen size={16} className="text-indigo-600 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-xs text-gray-900">Documentos</p>
                    <p className="text-[10px] text-gray-500">Atas, alvarás, contratos</p>
                  </div>
                </div>
              </button>
            </Link>
            <Link href="/relatorios">
              <button className="w-full text-left p-2 bg-purple-50 hover:bg-purple-100 rounded-lg transition">
                <div className="flex items-center gap-2">
                  <FileText size={16} className="text-purple-600 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-xs text-gray-900">Relatórios</p>
                    <p className="text-[10px] text-gray-500">Análises</p>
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

