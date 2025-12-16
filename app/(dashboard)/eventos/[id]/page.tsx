import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import { getEventoById, getTransacoesDoEvento, getTransferenciasDoEvento } from '@/lib/supabase/queries/eventos'
import { formatCurrency, formatDateBR } from '@/lib/utils/format'
import Card from '@/components/ui/card'
import Button from '@/components/ui/button'
import Link from 'next/link'
import { ArrowLeft, Calendar, TrendingUp, TrendingDown, DollarSign, Plus, Edit } from 'lucide-react'
import { TransacaoCard } from '@/components/financeiro/TransacaoCard'
import { TransferenciaCard } from '@/components/financeiro/TransferenciaCard'

interface PageProps {
  params: {
    id: string
  }
}

export default async function EventoDetalhesPage({ params }: PageProps) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Buscar evento
  const evento = await getEventoById(params.id)
  if (!evento) {
    notFound()
  }

  // Buscar transações e transferências do evento
  const [transacoes, transferencias] = await Promise.all([
    getTransacoesDoEvento(params.id),
    getTransferenciasDoEvento(params.id),
  ])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'planejamento':
        return 'bg-blue-100 text-blue-800'
      case 'em_andamento':
        return 'bg-yellow-100 text-yellow-800'
      case 'concluido':
        return 'bg-green-100 text-green-800'
      case 'cancelado':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'planejamento':
        return 'Planejamento'
      case 'em_andamento':
        return 'Em Andamento'
      case 'concluido':
        return 'Concluído'
      case 'cancelado':
        return 'Cancelado'
      default:
        return status
    }
  }

  const saldoZerado = Math.abs(evento.saldo || 0) < 0.01

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="container mx-auto px-4 py-4">
        <div className="mb-6">
          <Link
            href="/eventos"
            className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-4"
          >
            <ArrowLeft size={20} className="mr-2" />
            Voltar para Eventos
          </Link>
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{evento.nome}</h1>
              <div className="flex items-center gap-3 mt-2">
                <div className="flex items-center gap-1 text-sm text-gray-500">
                  <Calendar size={16} />
                  <span>{formatDateBR(evento.data_evento)}</span>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(evento.status)}`}>
                  {getStatusLabel(evento.status)}
                </span>
              </div>
            </div>
            <Link href={`/eventos/${params.id}/editar`}>
              <Button variant="outline" className="flex items-center gap-2">
                <Edit size={18} />
                Editar
              </Button>
            </Link>
          </div>
        </div>

        {evento.descricao && (
          <Card className="mb-4">
            <p className="text-gray-700">{evento.descricao}</p>
          </Card>
        )}

        {/* Resumo Financeiro */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-100 rounded-lg">
                <TrendingUp className="text-green-600" size={24} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Receitas</p>
                <p className="text-xl font-bold text-green-600">
                  {formatCurrency(evento.receitas_total || 0)}
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-3">
              <div className="p-3 bg-red-100 rounded-lg">
                <TrendingDown className="text-red-600" size={24} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Despesas</p>
                <p className="text-xl font-bold text-red-600">
                  {formatCurrency(evento.despesas_total || 0)}
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-lg ${saldoZerado ? 'bg-green-100' : 'bg-yellow-100'}`}>
                <DollarSign className={saldoZerado ? 'text-green-600' : 'text-yellow-600'} size={24} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Saldo</p>
                <p className={`text-xl font-bold ${
                  saldoZerado ? 'text-green-600' : (evento.saldo || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {formatCurrency(evento.saldo || 0)}
                </p>
              </div>
            </div>
          </Card>

          <Card className={saldoZerado ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'}>
            <div className="text-center">
              <p className="text-sm text-gray-600 mb-1">Status</p>
              <p className={`text-lg font-bold ${saldoZerado ? 'text-green-700' : 'text-yellow-700'}`}>
                {saldoZerado ? '✓ Zerado' : '⚠ Desbalanceado'}
              </p>
              {!saldoZerado && (
                <p className="text-xs text-yellow-600 mt-1">
                  {evento.saldo && evento.saldo > 0 ? 'Faltam despesas' : 'Faltam receitas'}
                </p>
              )}
            </div>
          </Card>
        </div>

        {/* Ações Rápidas */}
        <Card className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Ações Rápidas</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Link href={`/transacoes/nova?tipo=receita&evento=${params.id}`}>
              <Button variant="primary" className="w-full flex items-center justify-center gap-2">
                <Plus size={18} />
                Nova Receita
              </Button>
            </Link>
            <Link href={`/transacoes/nova?tipo=despesa&evento=${params.id}`}>
              <Button variant="secondary" className="w-full flex items-center justify-center gap-2">
                <Plus size={18} />
                Nova Despesa
              </Button>
            </Link>
            <Link href={`/transferencias/nova?evento=${params.id}`}>
              <Button variant="outline" className="w-full flex items-center justify-center gap-2">
                <Plus size={18} />
                Nova Transferência
              </Button>
            </Link>
          </div>
        </Card>

        {/* Transações */}
        <Card className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Transações</h2>
            <span className="text-sm text-gray-500">{transacoes.length} registros</span>
          </div>
          {transacoes.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>Nenhuma transação registrada para este evento.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {transacoes.map((transacao: any) => (
                <TransacaoCard
                  key={transacao.id}
                  transacao={transacao}
                  showConta={true}
                />
              ))}
            </div>
          )}
        </Card>

        {/* Transferências */}
        <Card>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Transferências</h2>
            <span className="text-sm text-gray-500">{transferencias.length} registros</span>
          </div>
          {transferencias.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>Nenhuma transferência registrada para este evento.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {transferencias.map((transferencia: any) => (
                <TransferenciaCard
                  key={transferencia.id}
                  transferencia={transferencia}
                />
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

