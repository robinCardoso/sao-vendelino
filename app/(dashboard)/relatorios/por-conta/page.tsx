'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Card from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils/format'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { DollarSign, Calendar, Filter } from 'lucide-react'

interface TransacaoConta {
  id: string
  data_transacao: string
  tipo: 'receita' | 'despesa' | 'transferencia'
  valor: number
  descricao?: string
  categoria?: string
  conta_nome: string
  conta_tipo: string
}

interface ResumoConta {
  id: string
  nome: string
  tipo: string
  saldo_pago: number
  total_receitas: number
  total_despesas: number
  qtd_transacoes: number
}

export default function PorContaReport() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [transacoes, setTransacoes] = useState<TransacaoConta[]>([])
  const [resumoContas, setResumoContas] = useState<ResumoConta[]>([])
  const [filtroConta, setFiltroConta] = useState<string>('')
  const [filtroTipo, setFiltroTipo] = useState<string>('')
  const [dataInicio, setDataInicio] = useState<string>(() => {
    const date = new Date()
    date.setMonth(date.getMonth() - 3)
    return date.toISOString().split('T')[0]
  })
  const [dataFim, setDataFim] = useState<string>(() => new Date().toISOString().split('T')[0])

  // Carregar dados
  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      
      try {
        // Carregar transações com informações da conta
        let transacoesQuery = supabase
          .schema('api')
          .from('transacoes')
          .select(`
            id,
            data_transacao,
            tipo,
            valor,
            descricao,
            categoria,
            conta_id,
            contas(nome, tipo)
          `)
          .eq('pago', true) // Apenas transações pagas/recebidas
          .eq('excluido', false)
          .gte('data_transacao', dataInicio)
          .lte('data_transacao', dataFim)
          .order('data_transacao', { ascending: false })
        
        // Aplicar filtros
        if (filtroConta) {
          transacoesQuery = transacoesQuery.eq('conta_id', filtroConta)
        }
        
        if (filtroTipo) {
          transacoesQuery = transacoesQuery.eq('tipo', filtroTipo)
        }
        
        const { data: transacoesData, error: transacoesError } = await transacoesQuery
        
        if (transacoesError) throw transacoesError
        
        // Formatar transações
        const transacoesFormatadas = (transacoesData || []).map((t: any) => ({
          id: t.id,
          data_transacao: t.data_transacao,
          tipo: t.tipo,
          valor: parseFloat(t.valor),
          descricao: t.descricao,
          categoria: t.categoria,
          conta_nome: t.contas?.nome || 'Conta não identificada',
          conta_tipo: t.contas?.tipo || ''
        }))
        
        setTransacoes(transacoesFormatadas)
        
        // Calcular resumo por conta
        const resumo: Record<string, ResumoConta> = {}
        
        transacoesFormatadas.forEach(t => {
          const contaId = t.conta_id
          
          if (!resumo[contaId]) {
            resumo[contaId] = {
              id: contaId,
              nome: t.conta_nome,
              tipo: t.conta_tipo,
              saldo_pago: 0,
              total_receitas: 0,
              total_despesas: 0,
              qtd_transacoes: 0
            }
          }
          
          resumo[contaId].qtd_transacoes += 1
          
          if (t.tipo === 'receita') {
            resumo[contaId].total_receitas += t.valor
            resumo[contaId].saldo_pago += t.valor
          } else if (t.tipo === 'despesa') {
            resumo[contaId].total_despesas += t.valor
            resumo[contaId].saldo_pago -= t.valor
          }
        })
        
        // Converter para array
        const resumoArray = Object.values(resumo)
          .sort((a, b) => a.nome.localeCompare(b.nome))
        
        setResumoContas(resumoArray)
      } catch (err) {
        console.error('Erro ao carregar dados:', err)
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [filtroConta, filtroTipo, dataInicio, dataFim])

  return (
    <div className="container mx-auto px-3 py-2">
      <div className="flex items-center gap-2 mb-3">
        <DollarSign className="text-blue-600" size={20} />
        <h1 className="text-lg font-bold text-gray-900">Relatório por Conta</h1>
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
              Tipo de Transação
            </label>
            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white py-1.5 px-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Todos os tipos</option>
              <option value="receita">Receita</option>
              <option value="despesa">Despesa</option>
              <option value="transferencia">Transferência</option>
            </select>
          </div>
          
          <div className="lg:col-span-2 flex items-end gap-2">
            <button
              onClick={() => {}}
              className="px-3 py-1.5 bg-primary-600 text-white rounded-md hover:bg-primary-700 text-xs font-medium flex-1"
            >
              Aplicar Filtros
            </button>
            <button
              onClick={() => {
                setFiltroConta('')
                setFiltroTipo('')
                const date = new Date()
                date.setMonth(date.getMonth() - 3)
                setDataInicio(date.toISOString().split('T')[0])
                setDataFim(new Date().toISOString().split('T')[0])
              }}
              className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 text-xs font-medium"
            >
              Limpar
            </button>
          </div>
        </div>
      </Card>

      {/* Resumo por conta */}
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">
          Resumo por Conta
        </h2>
        
        {loading ? (
          <div className="flex justify-center items-center h-24">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
          </div>
        ) : resumoContas.length === 0 ? (
          <Card className="p-6 text-center">
            <p className="text-xs text-gray-500">
              Nenhuma conta encontrada com os filtros aplicados
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {resumoContas.map(conta => (
              <Card key={conta.id} className="p-3">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-medium text-sm text-gray-900 truncate">
                      {conta.nome}
                    </h3>
                    <p className="text-[10px] text-gray-500 capitalize">
                      {conta.tipo}
                    </p>
                  </div>
                  <span className={`text-xs font-bold ${conta.saldo_pago >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(conta.saldo_pago)}
                  </span>
                </div>
                
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Receitas:</span>
                    <span className="text-green-600 font-medium">
                      {formatCurrency(conta.total_receitas)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Despesas:</span>
                    <span className="text-red-600 font-medium">
                      {formatCurrency(conta.total_despesas)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs pt-1 border-t border-gray-100">
                    <span className="text-gray-500">Transações:</span>
                    <span className="font-medium">
                      {conta.qtd_transacoes}
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Lista de transações detalhadas */}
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
            Nenhuma transação encontrada com os filtros aplicados
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 font-medium text-gray-700">Data</th>
                  <th className="text-left py-2 font-medium text-gray-700">Conta</th>
                  <th className="text-left py-2 font-medium text-gray-700">Descrição</th>
                  <th className="text-left py-2 font-medium text-gray-700">Categoria</th>
                  <th className="text-right py-2 font-medium text-gray-700">Valor</th>
                </tr>
              </thead>
              <tbody>
                {transacoes.map(transacao => (
                  <tr key={transacao.id} className="border-b border-gray-100 last:border-0">
                    <td className="py-2">
                      {format(new Date(transacao.data_transacao), "dd/MM/yyyy", { locale: ptBR })}
                    </td>
                    <td className="py-2">
                      <div>
                        <p className="font-medium">{transacao.conta_nome}</p>
                        <p className="text-[10px] text-gray-500 capitalize">
                          {transacao.conta_tipo}
                        </p>
                      </div>
                    </td>
                    <td className="py-2">
                      {transacao.descricao || 'Sem descrição'}
                    </td>
                    <td className="py-2">
                      {transacao.categoria || '-'}
                    </td>
                    <td className={`py-2 text-right font-bold ${transacao.tipo === 'receita' ? 'text-green-600' : transacao.tipo === 'despesa' ? 'text-red-600' : 'text-blue-600'}`}>
                      {transacao.tipo === 'receita' ? '+' : transacao.tipo === 'despesa' ? '-' : ''}
                      {formatCurrency(transacao.valor)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}