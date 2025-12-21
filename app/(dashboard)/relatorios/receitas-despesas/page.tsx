'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Card from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils/format'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { TrendingUp, TrendingDown, Calendar, Filter } from 'lucide-react'

interface TransacaoResumo {
  data: string
  tipo: 'receita' | 'despesa'
  valor: number
  categoria?: string
  descricao?: string
}

interface ResumoPorPeriodo {
  periodo: string
  receitas: number
  despesas: number
  saldo: number
}

export default function ReceitasDespesasReport() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [transacoes, setTransacoes] = useState<TransacaoResumo[]>([])
  const [resumoPorPeriodo, setResumoPorPeriodo] = useState<ResumoPorPeriodo[]>([])
  const [filtroConta, setFiltroConta] = useState<string>('')
  const [filtroPeriodo, setFiltroPeriodo] = useState<string>('mensal')
  const [contas, setContas] = useState<any[]>([])
  const [dataInicio, setDataInicio] = useState<string>(() => {
    const date = new Date()
    date.setMonth(date.getMonth() - 3)
    return date.toISOString().split('T')[0]
  })
  const [dataFim, setDataFim] = useState<string>(() => new Date().toISOString().split('T')[0])

  // Carregar contas
  useEffect(() => {
    const loadContas = async () => {
      const { data, error } = await supabase
        .schema('api')
        .from('contas')
        .select('id, nome')
        .eq('ativa', true)
        .eq('excluido', false)
      
      if (!error && data) {
        setContas(data)
      }
    }
    
    loadContas()
  }, [])

  // Carregar dados
  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      
      try {
        // Construir query base
        let query = supabase
          .schema('api')
          .from('transacoes')
          .select('data_transacao, tipo, valor, categoria, descricao, conta_id')
          .eq('pago', true) // Apenas transações pagas/recebidas
          .eq('excluido', false)
          .gte('data_transacao', dataInicio)
          .lte('data_transacao', dataFim)
          .order('data_transacao', { ascending: false })
        
        // Aplicar filtro de conta se selecionado
        if (filtroConta) {
          query = query.eq('conta_id', filtroConta)
        }
        
        const { data, error } = await query
        
        if (error) throw error
        
        // Processar dados para transações
        const transacoesFormatadas = (data || []).map((t: any) => ({
          data: t.data_transacao,
          tipo: t.tipo,
          valor: parseFloat(t.valor),
          categoria: t.categoria,
          descricao: t.descricao
        }))
        
        setTransacoes(transacoesFormatadas)
        
        // Processar dados para resumo por período
        const resumo: Record<string, { receitas: number, despesas: number }> = {}
        
        transacoesFormatadas.forEach(t => {
          // Formatar período baseado no filtro
          let periodoKey: string
          const dataTransacao = new Date(t.data)
          
          if (filtroPeriodo === 'diario') {
            periodoKey = format(dataTransacao, "dd/MM/yyyy", { locale: ptBR })
          } else if (filtroPeriodo === 'semanal') {
            // Primeiro dia da semana
            const inicioSemana = new Date(dataTransacao)
            inicioSemana.setDate(dataTransacao.getDate() - dataTransacao.getDay())
            periodoKey = format(inicioSemana, "dd/MM/yyyy", { locale: ptBR })
          } else {
            // Mensal (padrão)
            periodoKey = format(dataTransacao, "MM/yyyy", { locale: ptBR })
          }
          
          if (!resumo[periodoKey]) {
            resumo[periodoKey] = { receitas: 0, despesas: 0 }
          }
          
          if (t.tipo === 'receita') {
            resumo[periodoKey].receitas += t.valor
          } else if (t.tipo === 'despesa') {
            resumo[periodoKey].despesas += t.valor
          }
        })
        
        // Converter para array ordenado
        const resumoArray = Object.entries(resumo)
          .map(([periodo, valores]) => ({
            periodo,
            receitas: valores.receitas,
            despesas: valores.despesas,
            saldo: valores.receitas - valores.despesas
          }))
          .sort((a, b) => {
            // Ordenar por período (mais recente primeiro)
            const [diaA, mesA, anoA] = a.periodo.split('/')
            const [diaB, mesB, anoB] = b.periodo.split('/')
            
            if (filtroPeriodo === 'diario') {
              return new Date(`${anoB}-${mesB}-${diaB}`).getTime() - new Date(`${anoA}-${mesA}-${diaA}`).getTime()
            } else if (filtroPeriodo === 'semanal') {
              return new Date(`${anoB}-${mesB}-${diaB}`).getTime() - new Date(`${anoA}-${mesA}-${diaA}`).getTime()
            } else {
              return new Date(`${anoB}-${mesB}-01`).getTime() - new Date(`${anoA}-${mesA}-01`).getTime()
            }
          })
        
        setResumoPorPeriodo(resumoArray)
      } catch (err) {
        console.error('Erro ao carregar dados:', err)
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [filtroConta, filtroPeriodo, dataInicio, dataFim])

  // Calcular totais
  const totalReceitas = transacoes
    .filter(t => t.tipo === 'receita')
    .reduce((sum, t) => sum + t.valor, 0)
  
  const totalDespesas = transacoes
    .filter(t => t.tipo === 'despesa')
    .reduce((sum, t) => sum + t.valor, 0)
  
  const saldoTotal = totalReceitas - totalDespesas

  return (
    <div className="container mx-auto px-3 py-2">
      <div className="flex items-center gap-2 mb-3">
        <TrendingUp className="text-green-600" size={20} />
        <h1 className="text-lg font-bold text-gray-900">Receitas e Despesas</h1>
      </div>

      {/* Filtros */}
      <Card className="p-3 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <Filter size={16} className="text-gray-500" />
          <h2 className="text-sm font-semibold text-gray-700">Filtros</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Data Início
            </label>
            <input
              type="date"
              value={dataInicio}
              onChange={(e) => setDataInicio(e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white py-1.5 px-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500"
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
              className="w-full rounded-md border border-gray-300 bg-white py-1.5 px-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Conta
            </label>
            <select
              value={filtroConta}
              onChange={(e) => setFiltroConta(e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white py-1.5 px-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Todas as contas</option>
              {contas.map(conta => (
                <option key={conta.id} value={conta.id}>{conta.nome}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Período
            </label>
            <select
              value={filtroPeriodo}
              onChange={(e) => setFiltroPeriodo(e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white py-1.5 px-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="diario">Diário</option>
              <option value="semanal">Semanal</option>
              <option value="mensal">Mensal</option>
            </select>
          </div>
          
          <div className="flex items-end">
            <button
              onClick={() => {}}
              className="w-full px-3 py-1.5 bg-primary-600 text-white rounded-md hover:bg-primary-700 text-xs font-medium"
            >
              Aplicar
            </button>
          </div>
        </div>
      </Card>

      {/* Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <Card className="p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 mb-1">Receitas</p>
              <p className="text-lg font-bold text-green-600">
                {formatCurrency(totalReceitas)}
              </p>
            </div>
            <TrendingUp className="text-green-600" size={20} />
          </div>
        </Card>
        
        <Card className="p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 mb-1">Despesas</p>
              <p className="text-lg font-bold text-red-600">
                {formatCurrency(totalDespesas)}
              </p>
            </div>
            <TrendingDown className="text-red-600" size={20} />
          </div>
        </Card>
        
        <Card className="p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 mb-1">Saldo</p>
              <p className={`text-lg font-bold ${saldoTotal >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(saldoTotal)}
              </p>
            </div>
            <div className={`p-1.5 rounded-full ${saldoTotal >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
              <Calendar className={saldoTotal >= 0 ? 'text-green-600' : 'text-red-600'} size={16} />
            </div>
          </div>
        </Card>
      </div>

      {/* Resumo por período */}
      <Card className="p-3 mb-4">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">
          Resumo por Período
        </h2>
        
        {loading ? (
          <div className="flex justify-center items-center h-24">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
          </div>
        ) : resumoPorPeriodo.length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-4">
            Nenhum dado encontrado para o período selecionado
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 font-medium text-gray-700">Período</th>
                  <th className="text-right py-2 font-medium text-gray-700">Receitas</th>
                  <th className="text-right py-2 font-medium text-gray-700">Despesas</th>
                  <th className="text-right py-2 font-medium text-gray-700">Saldo</th>
                </tr>
              </thead>
              <tbody>
                {resumoPorPeriodo.map((item, index) => (
                  <tr key={index} className="border-b border-gray-100 last:border-0">
                    <td className="py-2">{item.periodo}</td>
                    <td className="py-2 text-right text-green-600 font-medium">
                      {formatCurrency(item.receitas)}
                    </td>
                    <td className="py-2 text-right text-red-600 font-medium">
                      {formatCurrency(item.despesas)}
                    </td>
                    <td className={`py-2 text-right font-medium ${item.saldo >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(item.saldo)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Lista de transações */}
      <Card className="p-3">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">
          Transações Detalhadas
        </h2>
        
        {loading ? (
          <div className="flex justify-center items-center h-24">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
          </div>
        ) : transacoes.length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-4">
            Nenhuma transação encontrada para o período selecionado
          </p>
        ) : (
          <div className="space-y-2">
            {transacoes.map((transacao, index) => (
              <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <div>
                  <p className="text-xs font-medium text-gray-900">
                    {transacao.descricao || 'Sem descrição'}
                  </p>
                  <p className="text-[10px] text-gray-500">
                    {format(new Date(transacao.data), "dd/MM/yyyy", { locale: ptBR })}
                    {transacao.categoria && ` • ${transacao.categoria}`}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`text-xs font-bold ${transacao.tipo === 'receita' ? 'text-green-600' : 'text-red-600'}`}>
                    {transacao.tipo === 'receita' ? '+' : '-'}
                    {formatCurrency(transacao.valor)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}