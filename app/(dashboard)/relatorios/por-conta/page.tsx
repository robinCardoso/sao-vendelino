'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Card from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils/format'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { DollarSign, Calendar, Filter, AlertTriangle, ShieldAlert } from 'lucide-react'
import { getResumoTransacoesPorConta, getResumoTransferenciasPorConta, verificarConsistenciaSaldos } from '@/lib/supabase/queries/relatorios'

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
  conta_id: string
  nome_conta: string
  tipo_conta: string
  saldo_pago: number
  total_receitas: number
  total_despesas: number
  qtd_transacoes: number
  total_enviadas: number
  total_recebidas: number
  saldo_transferencias: number
  qtd_transferencias: number
}

export default function PorContaReport() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [transacoes, setTransacoes] = useState<TransacaoConta[]>([])
  const [resumoContas, setResumoContas] = useState<ResumoConta[]>([])
  const [inconsistencias, setInconsistencias] = useState<any[]>([])
  const [erroPermissao, setErroPermissao] = useState<string | null>(null)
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
      setErroPermissao(null)
      
      try {
        // Carregar resumos usando as novas funções consolidadas
        const [resumoTransacoes, resumoTransferencias, inconsistenciasData] = await Promise.all([
          getResumoTransacoesPorConta(supabase, dataInicio, dataFim, filtroConta ? filtroConta : undefined),
          getResumoTransferenciasPorConta(supabase, dataInicio, dataFim, filtroConta ? filtroConta : undefined),
          verificarConsistenciaSaldos(supabase)
        ])

        // Combinar os resumos
        const resumoCombinado: ResumoConta[] = resumoTransacoes.map(transacao => {
          const transferencia = resumoTransferencias.find(t => t.conta_id === transacao.conta_id) || {
            conta_id: transacao.conta_id,
            nome_conta: transacao.nome_conta,
            tipo_conta: transacao.tipo_conta,
            total_enviadas: 0,
            total_recebidas: 0,
            saldo_transferencias: 0,
            qtd_transferencias: 0
          }

          return {
            conta_id: transacao.conta_id,
            nome_conta: transacao.nome_conta,
            tipo_conta: transacao.tipo_conta,
            saldo_pago: transacao.saldo_periodo + transferencia.saldo_transferencias,
            total_receitas: transacao.total_receitas,
            total_despesas: transacao.total_despesas,
            qtd_transacoes: transacao.qtd_transacoes,
            total_enviadas: transferencia.total_enviadas,
            total_recebidas: transferencia.total_recebidas,
            saldo_transferencias: transferencia.saldo_transferencias,
            qtd_transferencias: transferencia.qtd_transferencias
          }
        })

        setResumoContas(resumoCombinado)
        setInconsistencias(inconsistenciasData)
      } catch (err: any) {
        console.error('Erro ao carregar dados:', err)
        if (err.message.includes('Permissão negada')) {
          setErroPermissao('Você não tem permissão para acessar os relatórios financeiros. Entre em contato com o administrador.')
        } else {
          setErroPermissao('Erro ao carregar dados. Tente novamente mais tarde.')
        }
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [dataInicio, dataFim, filtroConta])

  if (erroPermissao) {
    return (
      <div className="min-h-screen bg-gray-50 pb-20">
        <div className="container mx-auto px-2 py-2">
          <div className="flex items-center gap-2 mb-3">
            <ShieldAlert className="text-red-600" size={20} />
            <h1 className="text-lg font-bold text-gray-900">Acesso Negado</h1>
          </div>
          
          <Card className="p-6">
            <div className="text-center">
              <ShieldAlert className="mx-auto text-red-500 mb-4" size={48} />
              <h2 className="text-lg font-semibold text-gray-900 mb-2">
                Permissão Insuficiente
              </h2>
              <p className="text-gray-600 mb-4">
                {erroPermissao}
              </p>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors"
              >
                Tentar Novamente
              </button>
            </div>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="container mx-auto px-2 py-2">
        <div className="flex items-center gap-2 mb-3">
          <DollarSign className="text-blue-600" size={20} />
          <h1 className="text-lg font-bold text-gray-900">Relatório por Conta</h1>
        </div>

        {/* Alerta de inconsistências */}
        {inconsistencias.length > 0 && (
          <Card className="mb-4 p-3 bg-yellow-50 border-yellow-200">
            <div className="flex items-start gap-2">
              <AlertTriangle className="text-yellow-600 mt-0.5" size={16} />
              <div>
                <h3 className="text-sm font-semibold text-yellow-800 mb-1">
                  Inconsistências Detectadas
                </h3>
                <p className="text-xs text-yellow-700">
                  Foram encontradas {inconsistencias.length} inconsistências nos saldos das contas. 
                  Verifique o relatório de auditoria para mais detalhes.
                </p>
              </div>
            </div>
          </Card>
        )}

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
                Tipo
              </label>
              <select
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-white py-1.5 px-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Todos os tipos</option>
                <option value="corrente">Corrente</option>
                <option value="poupanca">Poupança</option>
                <option value="investimento">Investimento</option>
              </select>
            </div>
            
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Conta
              </label>
              <input
                type="text"
                placeholder="Buscar conta..."
                value={filtroConta}
                onChange={(e) => setFiltroConta(e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-white py-1.5 px-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>
        </Card>

        {/* Resumo por Contas */}
        <div className="mb-4">
          <h2 className="text-base font-bold text-gray-900 mb-2">
            Resumo por Contas
          </h2>
          
          {loading ? (
            <div className="flex justify-center items-center h-32">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
            </div>
          ) : resumoContas.length === 0 ? (
            <Card className="p-6 text-center">
              <p className="text-gray-500 text-sm">
                Nenhuma conta encontrada para o período selecionado
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {resumoContas.map((conta) => (
                <Card key={conta.conta_id} className="p-3">
                  <div className="flex justify-between items-start mb-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-sm text-gray-900 truncate">
                        {conta.nome_conta}
                      </h3>
                      <p className="text-[10px] text-gray-500 capitalize">
                        {conta.tipo_conta}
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
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Transferências:</span>
                      <span className="font-medium">
                        {conta.qtd_transferencias}
                      </span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}