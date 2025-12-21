'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Card from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils/format'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { BarChart3, PieChart, TrendingUp, TrendingDown, Calendar, Filter, ChevronDown } from 'lucide-react'

interface DadosGrafico {
  periodo: string
  receitas: number
  despesas: number
  saldo: number
}

interface CategoriaDados {
  nome: string
  valor: number
  percentual: number
  cor: string
}

export default function GraficosReport() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [dadosGrafico, setDadosGrafico] = useState<DadosGrafico[]>([])
  const [receitasPorCategoria, setReceitasPorCategoria] = useState<CategoriaDados[]>([])
  const [despesasPorCategoria, setDespesasPorCategoria] = useState<CategoriaDados[]>([])
  const [dataInicio, setDataInicio] = useState<string>(() => {
    const date = new Date()
    date.setMonth(date.getMonth() - 3)
    return date.toISOString().split('T')[0]
  })
  const [dataFim, setDataFim] = useState<string>(() => new Date().toISOString().split('T')[0])
  const [showFilters, setShowFilters] = useState(false)
  const [activeSection, setActiveSection] = useState<'evolucao' | 'receitas' | 'despesas'>('evolucao')

  // Cores para os gráficos
  const coresCategorias = [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
    '#06B6D4', '#84CC16', '#F97316', '#EC4899', '#6366F1'
  ]

  // Carregar dados
  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      
      try {
        // Carregar transações pagas/recebidas
        const { data: transacoes, error } = await supabase
          .schema('api')
          .from('transacoes')
          .select('data_transacao, tipo, valor, categoria')
          .eq('pago', true)
          .eq('excluido', false)
          .gte('data_transacao', dataInicio)
          .lte('data_transacao', dataFim)
          .order('data_transacao')
        
        if (error) throw error
        
        // Processar dados para gráfico de linha (evolução mensal)
        const dadosMensais: Record<string, { receitas: number, despesas: number }> = {}
        
        transacoes?.forEach((t: any) => {
          const data = new Date(t.data_transacao)
          const periodoKey = format(data, "MM/yyyy", { locale: ptBR })
          
          if (!dadosMensais[periodoKey]) {
            dadosMensais[periodoKey] = { receitas: 0, despesas: 0 }
          }
          
          if (t.tipo === 'receita') {
            dadosMensais[periodoKey].receitas += parseFloat(t.valor)
          } else if (t.tipo === 'despesa') {
            dadosMensais[periodoKey].despesas += parseFloat(t.valor)
          }
        })
        
        // Converter para array ordenado
        const dadosGraficoArray = Object.entries(dadosMensais)
          .map(([periodo, valores]) => ({
            periodo,
            receitas: valores.receitas,
            despesas: valores.despesas,
            saldo: valores.receitas - valores.despesas
          }))
          .sort((a, b) => {
            const [mesA, anoA] = a.periodo.split('/')
            const [mesB, anoB] = b.periodo.split('/')
            return new Date(`${anoA}-${mesA}-01`).getTime() - new Date(`${anoB}-${mesB}-01`).getTime()
          })
        
        setDadosGrafico(dadosGraficoArray)
        
        // Processar dados para gráfico de pizza (por categoria)
        const receitasCategorias: Record<string, number> = {}
        const despesasCategorias: Record<string, number> = {}
        let totalReceitas = 0
        let totalDespesas = 0
        
        transacoes?.forEach((t: any) => {
          const categoria = t.categoria || 'Sem categoria'
          const valor = parseFloat(t.valor)
          
          if (t.tipo === 'receita') {
            receitasCategorias[categoria] = (receitasCategorias[categoria] || 0) + valor
            totalReceitas += valor
          } else if (t.tipo === 'despesa') {
            despesasCategorias[categoria] = (despesasCategorias[categoria] || 0) + valor
            totalDespesas += valor
          }
        })
        
        // Converter para arrays com percentuais
        const receitasArray = Object.entries(receitasCategorias)
          .map(([nome, valor], index) => ({
            nome,
            valor,
            percentual: totalReceitas > 0 ? (valor / totalReceitas) * 100 : 0,
            cor: coresCategorias[index % coresCategorias.length]
          }))
          .sort((a, b) => b.valor - a.valor)
        
        const despesasArray = Object.entries(despesasCategorias)
          .map(([nome, valor], index) => ({
            nome,
            valor,
            percentual: totalDespesas > 0 ? (valor / totalDespesas) * 100 : 0,
            cor: coresCategorias[index % coresCategorias.length]
          }))
          .sort((a, b) => b.valor - a.valor)
        
        setReceitasPorCategoria(receitasArray)
        setDespesasPorCategoria(despesasArray)
      } catch (err) {
        console.error('Erro ao carregar dados:', err)
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [dataInicio, dataFim])

  // Função para renderizar gráfico de barras responsivo
  const renderResponsiveBarChart = () => {
    if (dadosGrafico.length === 0) return null
    
    // Encontrar valores máximos para escala
    const maxReceitas = Math.max(...dadosGrafico.map(d => d.receitas), 0)
    const maxDespesas = Math.max(...dadosGrafico.map(d => d.despesas), 0)
    const maxValue = Math.max(maxReceitas, maxDespesas)
    
    return (
      <div className="space-y-4">
        {dadosGrafico.map((dado, index) => (
          <div key={index} className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-medium text-xs text-gray-900">{dado.periodo}</span>
              <span className="text-xs">
                Saldo: <span className={dado.saldo >= 0 ? 'text-green-600' : 'text-red-600'}>
                  {formatCurrency(dado.saldo)}
                </span>
              </span>
            </div>
            <div className="flex items-end gap-1 h-12">
              <div className="flex flex-col items-center flex-1">
                <span className="text-[9px] text-green-600 font-medium truncate max-w-full">
                  {formatCurrency(dado.receitas)}
                </span>
                <div 
                  className="bg-green-500 rounded-t w-full" 
                  style={{ 
                    height: `${maxValue > 0 ? Math.max((dado.receitas / maxValue) * 40, 2) : 2}px`
                  }}
                />
              </div>
              <div className="flex flex-col items-center flex-1">
                <span className="text-[9px] text-red-600 font-medium truncate max-w-full">
                  {formatCurrency(dado.despesas)}
                </span>
                <div 
                  className="bg-red-500 rounded-t w-full" 
                  style={{ 
                    height: `${maxValue > 0 ? Math.max((dado.despesas / maxValue) * 40, 2) : 2}px`
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  // Função para renderizar lista de categorias responsiva
  const renderCategoryList = (categorias: CategoriaDados[]) => {
    if (categorias.length === 0) {
      return (
        <div className="text-center py-6">
          <p className="text-xs text-gray-500">Nenhum dado disponível</p>
        </div>
      )
    }
    
    // Limitar a 5 categorias principais para mobile, 10 para desktop
    const maxItems = typeof window !== 'undefined' && window.innerWidth < 768 ? 5 : 10
    const topCategorias = categorias.slice(0, maxItems)
    
    return (
      <div className="space-y-3">
        {topCategorias.map((categoria, index) => (
          <div key={index} className="flex items-center gap-3">
            <div 
              className="w-3 h-3 rounded-full flex-shrink-0" 
              style={{ backgroundColor: categoria.cor }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-gray-900 truncate">
                {categoria.nome}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-medium text-gray-900">
                {formatCurrency(categoria.valor)}
              </p>
              <p className="text-[9px] text-gray-500">
                {categoria.percentual.toFixed(1)}%
              </p>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="container mx-auto px-2 py-2">
        {/* Header */}
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 className="text-purple-600" size={20} />
          <h1 className="text-lg font-bold text-gray-900">Gráficos e Análises</h1>
        </div>

        {/* Navegação por abas responsiva */}
        <div className="flex bg-white rounded-lg p-1 mb-4">
          <button
            onClick={() => setActiveSection('evolucao')}
            className={`flex-1 py-2 px-1 text-[10px] font-medium rounded transition-colors ${
              activeSection === 'evolucao'
                ? 'bg-purple-100 text-purple-700'
                : 'text-gray-500'
            }`}
          >
            Evolução
          </button>
          <button
            onClick={() => setActiveSection('receitas')}
            className={`flex-1 py-2 px-1 text-[10px] font-medium rounded transition-colors ${
              activeSection === 'receitas'
                ? 'bg-green-100 text-green-700'
                : 'text-gray-500'
            }`}
          >
            Receitas
          </button>
          <button
            onClick={() => setActiveSection('despesas')}
            className={`flex-1 py-2 px-1 text-[10px] font-medium rounded transition-colors ${
              activeSection === 'despesas'
                ? 'bg-red-100 text-red-700'
                : 'text-gray-500'
            }`}
          >
            Despesas
          </button>
        </div>

        {/* Filtros colapsáveis */}
        <div className="mb-4">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center justify-between w-full p-3 bg-white rounded-lg"
          >
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Filtros</span>
            </div>
            <ChevronDown 
              size={16} 
              className={`text-gray-500 transition-transform ${showFilters ? 'rotate-180' : ''}`} 
            />
          </button>
          
          {showFilters && (
            <Card className="p-3 mt-2">
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Data Início
                  </label>
                  <input
                    type="date"
                    value={dataInicio}
                    onChange={(e) => setDataInicio(e.target.value)}
                    className="w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Data Fim
                  </label>
                  <input
                    type="date"
                    value={dataFim}
                    onChange={(e) => setDataFim(e.target.value)}
                    className="w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                
                <button
                  onClick={() => {}}
                  className="w-full px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 text-xs font-medium"
                >
                  Aplicar Filtros
                </button>
              </div>
            </Card>
          )}
        </div>

        {/* Conteúdo principal */}
        <Card className="p-3">
          {loading ? (
            <div className="flex justify-center items-center h-40">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
            </div>
          ) : activeSection === 'evolucao' ? (
            <>
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="text-green-600" size={16} />
                <h2 className="text-sm font-semibold text-gray-900">Evolução Financeira</h2>
              </div>
              
              {dadosGrafico.length === 0 ? (
                <div className="text-center py-6">
                  <p className="text-xs text-gray-500">
                    Nenhum dado encontrado para o período selecionado
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex gap-3 text-[9px]">
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 bg-green-500 rounded"></div>
                      <span>Receitas</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 bg-red-500 rounded"></div>
                      <span>Despesas</span>
                    </div>
                  </div>
                  {renderResponsiveBarChart()}
                </div>
              )}
            </>
          ) : activeSection === 'receitas' ? (
            <>
              <div className="flex items-center gap-2 mb-3">
                <PieChart className="text-green-600" size={16} />
                <h2 className="text-sm font-semibold text-gray-900">Principais Receitas</h2>
              </div>
              
              {renderCategoryList(receitasPorCategoria)}
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 mb-3">
                <PieChart className="text-red-600" size={16} />
                <h2 className="text-sm font-semibold text-gray-900">Principais Despesas</h2>
              </div>
              
              {renderCategoryList(despesasPorCategoria)}
            </>
          )}
        </Card>
      </div>
    </div>
  )
}