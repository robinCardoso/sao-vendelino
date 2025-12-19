import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getEventos } from '@/lib/supabase/queries/eventos'
import { formatCurrency, formatDateBR } from '@/lib/utils/format'
import Card from '@/components/ui/card'
import Button from '@/components/ui/button'
import Link from 'next/link'
import { Plus, Calendar, TrendingUp, TrendingDown, DollarSign } from 'lucide-react'
import { Evento } from '@/types'

export default async function EventosPage() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login')
  }

  // Buscar eventos
  let eventos: Evento[] = []
  try {
    eventos = await getEventos()
  } catch (error) {
    console.error('Erro ao carregar eventos:', error)
  }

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

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="container mx-auto px-3 py-2">
        {/* Header */}
        <div className="mb-3">
          <div className="flex justify-between items-start mb-1.5">
            <div>
              <h1 className="text-base font-bold text-gray-900 mb-0.5">Eventos</h1>
              <p className="text-[10px] text-gray-500">
                Gerencie eventos e acompanhe receitas e despesas
              </p>
            </div>
            <Link href="/eventos/novo">
              <Button variant="primary" size="sm" className="flex items-center gap-1.5 text-xs">
                <Plus size={14} />
                <span className="hidden sm:inline">Novo Evento</span>
              </Button>
            </Link>
          </div>
        </div>

        {eventos.length === 0 ? (
          <Card className="text-center py-6">
            <Calendar size={28} className="mx-auto mb-2 text-gray-400" />
            <p className="text-xs text-gray-500 mb-3">Nenhum evento cadastrado</p>
            <Link href="/eventos/novo">
              <Button variant="primary" size="sm">
                Criar Primeiro Evento
              </Button>
            </Link>
          </Card>
        ) : (
          <div className="space-y-2">
            {eventos.map((evento) => (
              <Link key={evento.id} href={`/eventos/${evento.id}`}>
                <Card className="cursor-pointer hover:shadow-lg transition-all active:scale-[0.98]">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-gray-900 mb-0.5 truncate">
                        {evento.nome}
                      </h3>
                      <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
                        <Calendar size={12} />
                        <span>{formatDateBR(evento.data_evento)}</span>
                      </div>
                    </div>
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium flex-shrink-0 ml-2 ${getStatusColor(evento.status)}`}>
                      {getStatusLabel(evento.status)}
                    </span>
                    </div>

                    {evento.descricao && (
                      <p className="text-[10px] text-gray-600 mb-2 line-clamp-2">
                        {evento.descricao}
                      </p>
                    )}

                    {/* Resumo Financeiro */}
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t">
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 text-green-600 mb-0.5">
                          <TrendingUp size={12} />
                          <span className="text-[10px] font-medium">Receitas</span>
                        </div>
                        <p className="text-[10px] font-bold text-green-600">
                          {formatCurrency(evento.receitas_total || 0)}
                        </p>
                      </div>
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 text-red-600 mb-0.5">
                          <TrendingDown size={12} />
                          <span className="text-[10px] font-medium">Despesas</span>
                        </div>
                        <p className="text-[10px] font-bold text-red-600">
                          {formatCurrency(evento.despesas_total || 0)}
                        </p>
                      </div>
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 text-gray-600 mb-0.5">
                          <DollarSign size={12} />
                          <span className="text-[10px] font-medium">Saldo</span>
                        </div>
                        <p className={`text-[10px] font-bold ${
                          (evento.saldo || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {formatCurrency(evento.saldo || 0)}
                        </p>
                      </div>
                    </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

