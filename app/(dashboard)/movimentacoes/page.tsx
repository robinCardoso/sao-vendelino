'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Card from '@/components/ui/card'
import Button from '@/components/ui/button'
import Select from '@/components/ui/select'
import { Movimentacao, MovimentacaoTipoAcao, MovimentacaoEntidadeTipo } from '@/types'
import { formatDateBR, formatTimeBR } from '@/lib/utils/format'
import { 
  Plus, 
  Edit2, 
  Trash2, 
  CheckCircle, 
  XCircle, 
  Wallet, 
  Receipt, 
  ArrowLeftRight, 
  Tag,
  FileText,
  Calendar,
  User,
  Filter,
  RefreshCw
} from 'lucide-react'

const tipoAcaoOptions = [
  { value: '', label: 'Todas as ações' },
  { value: 'criar', label: 'Criar' },
  { value: 'atualizar', label: 'Atualizar' },
  { value: 'excluir', label: 'Excluir' },
  { value: 'aprovar', label: 'Aprovar' },
  { value: 'rejeitar', label: 'Rejeitar' },
]

const entidadeTipoOptions = [
  { value: '', label: 'Todas as entidades' },
  { value: 'conta', label: 'Contas' },
  { value: 'transacao', label: 'Transações' },
  { value: 'transferencia', label: 'Transferências' },
  { value: 'categoria', label: 'Categorias' },
  { value: 'documento', label: 'Documentos' },
  { value: 'fechamento', label: 'Fechamentos' },
  { value: 'evento', label: 'Eventos' },
]

const getAcaoIcon = (tipo: MovimentacaoTipoAcao) => {
  switch (tipo) {
    case 'criar':
      return <Plus size={16} className="text-green-600" />
    case 'atualizar':
      return <Edit2 size={16} className="text-blue-600" />
    case 'excluir':
      return <Trash2 size={16} className="text-red-600" />
    case 'aprovar':
      return <CheckCircle size={16} className="text-green-600" />
    case 'rejeitar':
      return <XCircle size={16} className="text-red-600" />
    default:
      return null
  }
}

const getEntidadeIcon = (tipo: MovimentacaoEntidadeTipo) => {
  switch (tipo) {
    case 'conta':
      return <Wallet size={16} />
    case 'transacao':
      return <Receipt size={16} />
    case 'transferencia':
      return <ArrowLeftRight size={16} />
    case 'categoria':
      return <Tag size={16} />
    case 'documento':
      return <FileText size={16} />
    case 'fechamento':
      return <Calendar size={16} />
    case 'evento':
      return <Calendar size={16} />
    default:
      return null
  }
}

const getAcaoLabel = (tipo: MovimentacaoTipoAcao) => {
  const labels: Record<MovimentacaoTipoAcao, string> = {
    criar: 'Criado',
    atualizar: 'Atualizado',
    excluir: 'Excluído',
    aprovar: 'Aprovado',
    rejeitar: 'Rejeitado',
  }
  return labels[tipo] || tipo
}

const getEntidadeLabel = (tipo: MovimentacaoEntidadeTipo) => {
  const labels: Record<MovimentacaoEntidadeTipo, string> = {
    conta: 'Conta',
    transacao: 'Transação',
    transferencia: 'Transferência',
    categoria: 'Categoria',
    documento: 'Documento',
    fechamento: 'Fechamento',
    evento: 'Evento',
  }
  return labels[tipo] || tipo
}

export default function MovimentacoesPage() {
  const supabase = createClient()
  const [movimentacoes, setMovimentacoes] = useState<Movimentacao[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    tipo_acao: '' as MovimentacaoTipoAcao | '',
    entidade_tipo: '' as MovimentacaoEntidadeTipo | '',
  })
  const [page, setPage] = useState(1)
  const itemsPerPage = 20

  useEffect(() => {
    loadMovimentacoes()
  }, [filters, page])

  const loadMovimentacoes = async () => {
    setLoading(true)
    try {
      // Buscar movimentações diretamente
      let query = supabase.schema('api')
        .from('movimentacoes')
        .select('*')
        .eq('excluido', false)
        .order('created_at', { ascending: false })
        .range((page - 1) * itemsPerPage, page * itemsPerPage - 1)

      if (filters.tipo_acao) {
        query = query.eq('tipo_acao', filters.tipo_acao)
      }

      if (filters.entidade_tipo) {
        query = query.eq('entidade_tipo', filters.entidade_tipo)
      }

      const { data, error } = await query

      if (error) {
        console.error('Erro ao carregar movimentações:', error)
        return
      }

      // Buscar nomes dos usuários separadamente se necessário
      const userIds = new Set((data || []).map((item: any) => item.user_id).filter(Boolean))
      
      let userProfilesMap = new Map()
      if (userIds.size > 0) {
        const { data: profiles } = await supabase
          .schema('api')
          .from('user_profiles')
          .select('id, nome')
          .in('id', Array.from(userIds))
        
        profiles?.forEach((profile: any) => {
          userProfilesMap.set(profile.id, profile)
        })
      }

      setMovimentacoes((data || []).map((item: any) => {
        const profile = userProfilesMap.get(item.user_id)
        return {
          ...item,
          user: profile ? {
            nome: profile.nome,
          } : undefined
        }
      }) as Movimentacao[])
    } catch (err) {
      console.error('Erro inesperado:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPage(1) // Resetar para primeira página ao filtrar
  }

  const clearFilters = () => {
    setFilters({ tipo_acao: '', entidade_tipo: '' })
    setPage(1)
  }

  if (loading && movimentacoes.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 pb-20">
        <div className="container mx-auto px-3 py-2">
          <div className="text-center py-6">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mx-auto mb-3"></div>
            <p className="text-sm text-gray-600">Carregando movimentações...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="container mx-auto px-3 py-2">
        {/* Header */}
        <div className="mb-3">
          <h1 className="text-lg font-bold text-gray-900 mb-0.5">Movimentações</h1>
          <p className="text-xs text-gray-500">
            Histórico completo de todas as ações no sistema
          </p>
        </div>

        {/* Filtros */}
        <Card className="mb-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1">
              <Select
                label="Tipo de Ação"
                options={tipoAcaoOptions}
                value={filters.tipo_acao}
                onChange={(e) => handleFilterChange('tipo_acao', e.target.value)}
              />
            </div>
            <div className="flex-1">
              <Select
                label="Tipo de Entidade"
                options={entidadeTipoOptions}
                value={filters.entidade_tipo}
                onChange={(e) => handleFilterChange('entidade_tipo', e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button
                variant="secondary"
                onClick={clearFilters}
                className="w-full sm:w-auto"
              >
                Limpar
              </Button>
            </div>
          </div>
        </Card>

        {/* Lista de Movimentações */}
        {movimentacoes.length === 0 ? (
          <Card className="text-center py-6">
            <p className="text-xs text-gray-500 mb-3">Nenhuma movimentação encontrada</p>
            <Button
              variant="secondary"
              size="sm"
              onClick={loadMovimentacoes}
              className="flex items-center gap-1.5 mx-auto"
            >
              <RefreshCw size={16} />
              Recarregar
            </Button>
          </Card>
        ) : (
          <div className="space-y-1.5">
            {movimentacoes.map((mov) => (
              <Card key={mov.id}>
                <div className="flex items-start gap-2">
                  {/* Ícone da ação */}
                  <div className="flex-shrink-0 mt-0.5">
                    {getAcaoIcon(mov.tipo_acao)}
                  </div>

                  {/* Conteúdo */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-0.5">
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-medium text-gray-900 line-clamp-2">
                          {mov.descricao}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-gray-500">
                            {getEntidadeIcon(mov.entidade_tipo)}
                            {getEntidadeLabel(mov.entidade_tipo)}
                          </span>
                          <span className="text-[10px] text-gray-400">•</span>
                          <span className="text-[10px] text-gray-500">
                            {getAcaoLabel(mov.tipo_acao)}
                          </span>
                          {mov.user?.nome && (
                            <>
                              <span className="text-[10px] text-gray-400">•</span>
                              <span className="inline-flex items-center gap-1 text-[10px] text-gray-500">
                                <User size={10} />
                                {mov.user.nome}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Data e hora */}
                    <div className="flex items-center gap-1.5 mt-1 text-[10px] text-gray-400">
                      <Calendar size={10} />
                      <span>{formatDateBR(mov.created_at)}</span>
                      <span>•</span>
                      <span>{formatTimeBR(mov.created_at)}</span>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Paginação */}
        {movimentacoes.length > 0 && (
          <div className="flex justify-center items-center gap-3 mt-4">
            <Button
              variant="secondary"
              onClick={() => setPage(prev => Math.max(1, prev - 1))}
              disabled={page === 1 || loading}
            >
              Anterior
            </Button>
            <span className="text-xs text-gray-600">
              Página {page}
            </span>
            <Button
              variant="secondary"
              onClick={() => setPage(prev => prev + 1)}
              disabled={movimentacoes.length < itemsPerPage || loading}
            >
              Próxima
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

