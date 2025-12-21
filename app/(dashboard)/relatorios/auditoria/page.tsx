'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Card from '@/components/ui/card'
import { FileText, Calendar, User, Database } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface Movimentacao {
  id: string
  user_id: string
  tipo_acao: string
  entidade_tipo: string
  entidade_id: string
  descricao: string
  dados_anteriores: any
  dados_novos: any
  created_at: string
  user_profiles?: {
    nome: string
  }
}

export default function AuditoriaPage() {
  const supabase = createClient()
  const [movimentacoes, setMovimentacoes] = useState<Movimentacao[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filtroTipoAcao, setFiltroTipoAcao] = useState<string>('')

  const loadMovimentacoes = async () => {
    setLoading(true)
    setError(null)
    
    try {
      let query = supabase
        .schema('api')
        .from('movimentacoes')
        .select(`
          *,
          user_profiles(nome)
        `)
        .eq('excluido', false)
        .order('created_at', { ascending: false })
        .limit(50)
      
      // Aplicar filtro de tipo de ação se selecionado
      if (filtroTipoAcao) {
        query = query.eq('tipo_acao', filtroTipoAcao)
      }
      
      const { data, error: fetchError } = await query
      
      if (fetchError) throw fetchError
      
      setMovimentacoes(data || [])
    } catch (err) {
      console.error('Erro ao carregar movimentações:', err)
      setError('Erro ao carregar histórico de auditoria')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMovimentacoes()
  }, [filtroTipoAcao])

  const getActionColor = (tipoAcao: string) => {
    switch (tipoAcao) {
      case 'criar': return 'bg-green-100 text-green-800'
      case 'atualizar': return 'bg-blue-100 text-blue-800'
      case 'excluir': return 'bg-red-100 text-red-800'
      case 'aprovar': return 'bg-purple-100 text-purple-800'
      case 'rejeitar': return 'bg-orange-100 text-orange-800'
      case 'pagar': return 'bg-teal-100 text-teal-800'
      case 'estornar': return 'bg-yellow-100 text-yellow-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getEntityTypeLabel = (entidadeTipo: string) => {
    switch (entidadeTipo) {
      case 'conta': return 'Conta'
      case 'transacao': return 'Transação'
      case 'transferencia': return 'Transferência'
      case 'categoria': return 'Categoria'
      default: return entidadeTipo
    }
  }

  return (
    <div className="container mx-auto p-4 pb-20">
      <div className="flex items-center gap-2 mb-6">
        <Database className="text-primary-600" size={24} />
        <h1 className="text-2xl font-bold text-gray-900">Auditoria</h1>
      </div>

      <Card className="p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Filtrar por tipo de ação
            </label>
            <select
              value={filtroTipoAcao}
              onChange={(e) => setFiltroTipoAcao(e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Todos os tipos</option>
              <option value="criar">Criação</option>
              <option value="atualizar">Atualização</option>
              <option value="excluir">Exclusão</option>
              <option value="aprovar">Aprovação</option>
              <option value="rejeitar">Rejeição</option>
              <option value="pagar">Pagamento/Recebimento</option>
              <option value="estornar">Estorno</option>
            </select>
          </div>
          
          <div className="flex items-end">
            <button
              onClick={loadMovimentacoes}
              className="w-full sm:w-auto px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 text-sm font-medium"
            >
              Atualizar
            </button>
          </div>
        </div>
      </Card>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : movimentacoes.length === 0 ? (
        <Card className="p-8 text-center">
          <FileText className="mx-auto text-gray-400 mb-4" size={48} />
          <h2 className="text-lg font-semibold text-gray-900 mb-2">
            Nenhuma movimentação encontrada
          </h2>
          <p className="text-gray-500">
            Não há registros de auditoria para os filtros selecionados.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {movimentacoes.map((mov) => (
            <Card key={mov.id} className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className={`px-2 py-1 rounded-full text-xs font-medium ${getActionColor(mov.tipo_acao)}`}>
                  {mov.tipo_acao.charAt(0).toUpperCase() + mov.tipo_acao.slice(1)}
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {mov.descricao}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <User size={12} />
                      {mov.user_profiles?.nome || 'Usuário desconhecido'}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Calendar size={12} />
                      {format(new Date(mov.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                    </span>
                    <span>•</span>
                    <span>{getEntityTypeLabel(mov.entidade_tipo)}</span>
                  </div>
                </div>
              </div>
              
              {/* Mostrar detalhes das alterações se for uma atualização */}
              {(mov.tipo_acao === 'atualizar' || mov.tipo_acao === 'aprovar' || mov.tipo_acao === 'rejeitar' || mov.tipo_acao === 'pagar' || mov.tipo_acao === 'estornar') && mov.dados_anteriores && mov.dados_novos && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <h4 className="font-medium text-gray-700 mb-1">Antes</h4>
                      <pre className="bg-gray-50 p-2 rounded text-[10px] overflow-x-auto">
                        {JSON.stringify(mov.dados_anteriores, null, 2)}
                      </pre>
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-700 mb-1">Depois</h4>
                      <pre className="bg-gray-50 p-2 rounded text-[10px] overflow-x-auto">
                        {JSON.stringify(mov.dados_novos, null, 2)}
                      </pre>
                    </div>
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}