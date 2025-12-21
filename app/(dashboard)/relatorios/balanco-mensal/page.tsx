'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Card from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils/format'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Calendar, Filter, TrendingUp, TrendingDown, CheckCircle, Clock, DollarSign } from 'lucide-react'

interface Transacao {
  id: string
  tipo: 'receita' | 'despesa'
  valor: number
  descricao?: string
  categoria?: string
  data_transacao: string
  pago: boolean
  conta_nome: string
}

interface ResumoFinanceiro {
  receitas_pagas: number
  receitas_pendentes: number
  despesas_pagas: number
  despesas_pendentes: number
  saldo_previsto: number
  saldo_real: number
}

export default function BalancoMensalReport() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [transacoes, setTransacoes] = useState<Transacao[]>([])
  const [contas, setContas] = useState<any[]>([])
  const [resumo, setResumo] = useState<ResumoFinanceiro>({
    receitas_pagas: 0,
    receitas_pendentes: 0,
    despesas_pagas: 0,
    despesas_pendentes: 0,
    saldo_previsto: 0,
    saldo_real: 0
  })
  
  // Obter mês e ano atual
  const hoje = new Date()
  const [ano, setAno] = useState(String(hoje.getFullYear()))
  const [mes, setMes] = useState(String(hoje.getMonth() + 1).padStart(2, '0'))
  const [contaId, setContaId] = useState<string>('')

  // Gerar lista de anos (últimos 5 anos até próximo ano)
  const anos = []
  const anoAtual = hoje.getFullYear()
  for (let i = anoAtual - 2; i <= anoAtual + 1; i++) {
    anos.push({ value: String(i), label: String(i) })
  }

  // Meses
  const meses = [
    { value: '01', label: 'Janeiro' },
    { value: '02', label: 'Fevereiro' },
    { value: '03', label: 'Março' },
    { value: '04', label: 'Abril' },
    { value: '05', label: 'Maio' },
    { value: '06', label: 'Junho' },
    { value: '07', label: 'Julho' },
    { value: '08', label: 'Agosto' },
    { value: '09', label: 'Setembro' },
    { value: '10', label: 'Outubro' },
    { value: '11', label: 'Novembro' },
    { value: '12', label: 'Dezembro' }
  ]

  // Carregar contas
  useEffect(() => {
    const loadContas = async () => {
      const { data, error } = await supabase
        .schema('api')
        .from('contas')
        .select('id, nome')
        .eq('ativa', true)
        .eq('excluido', false)
        .order('nome')
      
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
        // Construir datas para filtro
        const dataInicio = `${ano}-${mes}-01`
        const ultimoDia = new Date(parseInt(ano), parseInt(mes), 0).getDate()
        const dataFim = `${ano}-${mes}-${String(ultimoDia).padStart(2, '0')}`
        
        // Carregar transações
        let query = supabase
          .schema('api')
          .from('transacoes')
          .select(`
            id,
            tipo,
            valor,
            descricao,
            categoria,
            data_transacao,
            pago,
            conta_id,
            contas(nome)
          `)
          .eq('excluido', false)
          .gte('data_transacao', dataInicio)
          .lte('data_transacao', dataFim)
        
        // Aplicar filtro de conta se selecionado
        if (contaId) {
          query = query.eq('conta_id', contaId)
        }
        
        const { data: transacoesData, error } = await query
        
        if (error) throw error
        
        // Formatar transações
        const transacoesFormatadas = (transacoesData || []).map((t: any) => ({
          id: t.id,
          tipo: t.tipo,
          valor: parseFloat(t.valor),
          descricao: t.descricao,
          categoria: t.categoria,
          data_transacao: t.data_transacao,
          pago: t.pago,
          conta_nome: t.contas?.nome || 'Conta não identificada'
        }))
        
        setTransacoes(transacoesFormatadas)
        
        // Calcular resumo financeiro
        let receitasPagas = 0
        let receitasPendentes = 0
        let despesasPagas = 0
        let despesasPendentes = 0
        
        transacoesFormatadas.forEach(t => {
          if (t.tipo === 'receita') {
            if (t.pago) {
              receitasPagas += t.valor
            } else {
              receitasPendentes += t.valor
            }
          } else if (t.tipo === 'despesa') {
            if (t.pago) {
              despesasPagas += t.valor
            } else {
              despesasPendentes += t.valor
            }
          }
        })
        
        const saldoPrevisto = (receitasPagas + receitasPendentes) - (despesasPagas + despesasPendentes)
        const saldoReal = receitasPagas - despesasPagas
        
        setResumo({
          receitas_pagas: receitasPagas,
          receitas_pendentes: receitasPendentes,
          despesas_pagas: despesasPagas,
          despesas_pendentes: despesasPendentes,
          saldo_previsto: saldoPrevisto,
          saldo_real: saldoReal
        })
      } catch (err) {
        console.error('Erro ao carregar dados:', err)
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [ano, mes, contaId])

  // Filtrar transações por tipo e status
  const transacoesReceitasPendentes = transacoes.filter(t => t.tipo === 'receita' && !t.pago)
  const transacoesDespesasPendentes = transacoes.filter(t => t.tipo === 'despesa' && !t.pago)
  const transacoesReceitasPagas = transacoes.filter(t => t.tipo === 'receita' && t.pago)
  const transacoesDespesasPagas = transacoes.filter(t => t.tipo === 'despesa' && t.pago)

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="container mx-auto px-2 py-2">
        <div className="flex items-center gap-2 mb-3">
          <DollarSign className="text-blue-600" size={20} />
          <h1 className="text-lg font-bold text-gray-900">Balanço Mensal</h1>
        </div>

        {/* Filtros */}
        <Card className="p-3 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Filter size={16} className="text-gray-500" />
            <h2 className="text-sm font-semibold text-gray-700">Filtros</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Ano
              </label>
              <select
                value={ano}
                onChange={(e) => setAno(e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {anos.map(anoOption => (
                  <option key={anoOption.value} value={anoOption.value}>
                    {anoOption.label}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Mês
              </label>
              <select
                value={mes}
                onChange={(e) => setMes(e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {meses.map(mesOption => (
                  <option key={mesOption.value} value={mesOption.value}>
                    {mesOption.label}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Conta
              </label>
              <select
                value={contaId}
                onChange={(e) => setContaId(e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Todas as contas</option>
                {contas.map(conta => (
                  <option key={conta.id} value={conta.id}>{conta.nome}</option>
                ))}
              </select>
            </div>
          </div>
        </Card>

        {/* Resumo Financeiro */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 mb-4">
          <Card className="p-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-green-100 rounded-full">
                <CheckCircle className="text-green-600" size={14} />
              </div>
              <div>
                <p className="text-[10px] text-gray-500">Receitas Pagas</p>
                <p className="text-sm font-bold text-green-600">
                  {formatCurrency(resumo.receitas_pagas)}
                </p>
              </div>
            </div>
          </Card>
          
          <Card className="p-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-yellow-100 rounded-full">
                <Clock className="text-yellow-600" size={14} />
              </div>
              <div>
                <p className="text-[10px] text-gray-500">Receitas Pendentes</p>
                <p className="text-sm font-bold text-yellow-600">
                  {formatCurrency(resumo.receitas_pendentes)}
                </p>
              </div>
            </div>
          </Card>
          
          <Card className="p-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-green-100 rounded-full">
                <CheckCircle className="text-green-600" size={14} />
              </div>
              <div>
                <p className="text-[10px] text-gray-500">Despesas Pagas</p>
                <p className="text-sm font-bold text-green-600">
                  {formatCurrency(resumo.despesas_pagas)}
                </p>
              </div>
            </div>
          </Card>
          
          <Card className="p-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-yellow-100 rounded-full">
                <Clock className="text-yellow-600" size={14} />
              </div>
              <div>
                <p className="text-[10px] text-gray-500">Despesas Pendentes</p>
                <p className="text-sm font-bold text-yellow-600">
                  {formatCurrency(resumo.despesas_pendentes)}
                </p>
              </div>
            </div>
          </Card>
          
          <Card className="p-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-blue-100 rounded-full">
                <TrendingUp className="text-blue-600" size={14} />
              </div>
              <div>
                <p className="text-[10px] text-gray-500">Balanço Previsto</p>
                <p className={`text-sm font-bold ${resumo.saldo_previsto >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(resumo.saldo_previsto)}
                </p>
              </div>
            </div>
          </Card>
          
          <Card className="p-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-purple-100 rounded-full">
                <TrendingDown className="text-purple-600" size={14} />
              </div>
              <div>
                <p className="text-[10px] text-gray-500">Balanço Real</p>
                <p className={`text-sm font-bold ${resumo.saldo_real >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(resumo.saldo_real)}
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Seções de Transações */}
        <div className="space-y-4">
          {/* Receitas Pendentes */}
          <Card className="p-3">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="text-yellow-600" size={16} />
              <h2 className="text-sm font-semibold text-gray-900">Receitas Pendentes</h2>
              <span className="text-[10px] bg-yellow-100 text-yellow-800 px-1.5 py-0.5 rounded-full">
                {transacoesReceitasPendentes.length}
              </span>
            </div>
            
            {loading ? (
              <div className="flex justify-center items-center h-16">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600"></div>
              </div>
            ) : transacoesReceitasPendentes.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-2">
                Nenhuma receita pendente
              </p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {transacoesReceitasPendentes.map(transacao => (
                  <div key={transacao.id} className="flex justify-between items-center p-2 bg-yellow-50 rounded">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-gray-900 truncate">
                        {transacao.descricao || 'Sem descrição'}
                      </p>
                      <p className="text-[10px] text-gray-500">
                        {transacao.conta_nome}
                        {transacao.categoria && ` • ${transacao.categoria}`}
                      </p>
                    </div>
                    <div className="text-right ml-2">
                      <p className="text-xs font-bold text-yellow-600">
                        {formatCurrency(transacao.valor)}
                      </p>
                      <p className="text-[10px] text-gray-500">
                        {format(new Date(transacao.data_transacao), "dd/MM", { locale: ptBR })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Despesas Pendentes */}
          <Card className="p-3">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="text-yellow-600" size={16} />
              <h2 className="text-sm font-semibold text-gray-900">Despesas Pendentes</h2>
              <span className="text-[10px] bg-yellow-100 text-yellow-800 px-1.5 py-0.5 rounded-full">
                {transacoesDespesasPendentes.length}
              </span>
            </div>
            
            {loading ? (
              <div className="flex justify-center items-center h-16">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600"></div>
              </div>
            ) : transacoesDespesasPendentes.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-2">
                Nenhuma despesa pendente
              </p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {transacoesDespesasPendentes.map(transacao => (
                  <div key={transacao.id} className="flex justify-between items-center p-2 bg-yellow-50 rounded">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-gray-900 truncate">
                        {transacao.descricao || 'Sem descrição'}
                      </p>
                      <p className="text-[10px] text-gray-500">
                        {transacao.conta_nome}
                        {transacao.categoria && ` • ${transacao.categoria}`}
                      </p>
                    </div>
                    <div className="text-right ml-2">
                      <p className="text-xs font-bold text-yellow-600">
                        {formatCurrency(transacao.valor)}
                      </p>
                      <p className="text-[10px] text-gray-500">
                        {format(new Date(transacao.data_transacao), "dd/MM", { locale: ptBR })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Receitas Pagas */}
          <Card className="p-3">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle className="text-green-600" size={16} />
              <h2 className="text-sm font-semibold text-gray-900">Receitas Pagas</h2>
              <span className="text-[10px] bg-green-100 text-green-800 px-1.5 py-0.5 rounded-full">
                {transacoesReceitasPagas.length}
              </span>
            </div>
            
            {loading ? (
              <div className="flex justify-center items-center h-16">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600"></div>
              </div>
            ) : transacoesReceitasPagas.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-2">
                Nenhuma receita paga
              </p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {transacoesReceitasPagas.map(transacao => (
                  <div key={transacao.id} className="flex justify-between items-center p-2 bg-green-50 rounded">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-gray-900 truncate">
                        {transacao.descricao || 'Sem descrição'}
                      </p>
                      <p className="text-[10px] text-gray-500">
                        {transacao.conta_nome}
                        {transacao.categoria && ` • ${transacao.categoria}`}
                      </p>
                    </div>
                    <div className="text-right ml-2">
                      <p className="text-xs font-bold text-green-600">
                        {formatCurrency(transacao.valor)}
                      </p>
                      <p className="text-[10px] text-gray-500">
                        {format(new Date(transacao.data_transacao), "dd/MM", { locale: ptBR })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Despesas Pagas */}
          <Card className="p-3">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle className="text-green-600" size={16} />
              <h2 className="text-sm font-semibold text-gray-900">Despesas Pagas</h2>
              <span className="text-[10px] bg-green-100 text-green-800 px-1.5 py-0.5 rounded-full">
                {transacoesDespesasPagas.length}
              </span>
            </div>
            
            {loading ? (
              <div className="flex justify-center items-center h-16">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600"></div>
              </div>
            ) : transacoesDespesasPagas.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-2">
                Nenhuma despesa paga
              </p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {transacoesDespesasPagas.map(transacao => (
                  <div key={transacao.id} className="flex justify-between items-center p-2 bg-green-50 rounded">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-gray-900 truncate">
                        {transacao.descricao || 'Sem descrição'}
                      </p>
                      <p className="text-[10px] text-gray-500">
                        {transacao.conta_nome}
                        {transacao.categoria && ` • ${transacao.categoria}`}
                      </p>
                    </div>
                    <div className="text-right ml-2">
                      <p className="text-xs font-bold text-green-600">
                        {formatCurrency(transacao.valor)}
                      </p>
                      <p className="text-[10px] text-gray-500">
                        {format(new Date(transacao.data_transacao), "dd/MM", { locale: ptBR })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}