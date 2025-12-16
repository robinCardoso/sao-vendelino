import { formatCurrency } from '@/lib/utils/format'
import Card from '@/components/ui/card'
import Link from 'next/link'
import { Clock, CheckCircle, FileText } from 'lucide-react'

interface DashboardConselhoProps {
  transacoesPendentes: any[]
  transferenciasPendentes: any[]
}

export function DashboardConselho({
  transacoesPendentes,
  transferenciasPendentes,
}: DashboardConselhoProps) {
  const totalPendentes = transacoesPendentes.length + transferenciasPendentes.length

  return (
    <>
      <div className="mb-4">
        <span className="inline-block px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
          👥 Conselho
        </span>
      </div>

      <div className="mb-6">
        <p className="text-gray-600">
          Como membro do conselho, você pode visualizar e aprovar transações e transferências.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">
                Transações Pendentes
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
                Transferências Pendentes
              </p>
              <p className="text-3xl font-bold text-orange-600">
                {transferenciasPendentes.length}
              </p>
            </div>
            <FileText className="text-orange-600" size={32} />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">
                Total Pendente
              </p>
              <p className="text-3xl font-bold text-red-600">
                {totalPendentes}
              </p>
            </div>
            <CheckCircle className="text-red-600" size={32} />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              Transações Pendentes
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
                <Link key={transacao.id} href={`/transacoes/${transacao.id}`}>
                  <div className="flex justify-between items-center p-3 bg-yellow-50 rounded-lg border border-yellow-200 hover:bg-yellow-100 transition cursor-pointer">
                    <div>
                      <p className="font-medium text-gray-900">
                        {transacao.descricao || 'Sem descrição'}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">
                        {transacao.tipo} • {formatCurrency(Number(transacao.valor))}
                      </p>
                    </div>
                    <span className="text-xs px-2 py-1 bg-yellow-200 text-yellow-800 rounded">
                      Pendente
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <CheckCircle size={48} className="mx-auto mb-2 text-green-500" />
              <p>Nenhuma transação pendente de aprovação.</p>
            </div>
          )}
        </Card>

        <Card>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              Transferências Pendentes
            </h2>
            <Link href="/transferencias?status=pendente">
              <button className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                Ver todas
              </button>
            </Link>
          </div>
          {transferenciasPendentes && transferenciasPendentes.length > 0 ? (
            <div className="space-y-3">
              {transferenciasPendentes.slice(0, 5).map((transferencia: any) => (
                <Link key={transferencia.id} href={`/transferencias/${transferencia.id}`}>
                  <div className="flex justify-between items-center p-3 bg-orange-50 rounded-lg border border-orange-200 hover:bg-orange-100 transition cursor-pointer">
                    <div>
                      <p className="font-medium text-gray-900">
                        {transferencia.descricao || 'Sem descrição'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatCurrency(Number(transferencia.valor))}
                      </p>
                    </div>
                    <span className="text-xs px-2 py-1 bg-orange-200 text-orange-800 rounded">
                      Pendente
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <CheckCircle size={48} className="mx-auto mb-2 text-green-500" />
              <p>Nenhuma transferência pendente de aprovação.</p>
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-6 bg-blue-50 border-blue-200">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0">
            <FileText className="text-blue-600" size={24} />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">
              Suas Permissões
            </h3>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>✅ Visualizar transações aprovadas</li>
              <li>✅ Aprovar/rejeitar transações</li>
              <li>✅ Aprovar/rejeitar transferências</li>
              <li>✅ Visualizar relatórios</li>
              <li>❌ Criar transações (apenas aprovar)</li>
              <li>❌ Gerenciar contas</li>
            </ul>
          </div>
        </div>
      </Card>
    </>
  )
}

