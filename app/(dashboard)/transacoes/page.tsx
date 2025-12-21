'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { TransacaoCard } from '@/components/financeiro/TransacaoCard'
import Button from '@/components/ui/button'
import Link from 'next/link'
import Select from '@/components/ui/select'
import Card from '@/components/ui/card'
import { Tag, Filter, Calendar, Info } from 'lucide-react'
import { Transacao } from '@/types'
import { getApprovalConfig } from '@/lib/supabase/queries/approval-config'

const meses = [
  { value: '1', label: 'Janeiro' },
  { value: '2', label: 'Fevereiro' },
  { value: '3', label: 'Março' },
  { value: '4', label: 'Abril' },
  { value: '5', label: 'Maio' },
  { value: '6', label: 'Junho' },
  { value: '7', label: 'Julho' },
  { value: '8', label: 'Agosto' },
  { value: '9', label: 'Setembro' },
  { value: '10', label: 'Outubro' },
  { value: '11', label: 'Novembro' },
  { value: '12', label: 'Dezembro' },
]

export default function TransacoesPage() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [transacoes, setTransacoes] = useState<(Transacao & { contas?: { nome: string; tipo: string } })[]>([])
  const [approvalConfig, setApprovalConfig] = useState<any>(null)
  
  // Obter mês e ano atual
  const hoje = new Date()
  const [mesSelecionado, setMesSelecionado] = useState(String(hoje.getMonth() + 1))
  const [anoSelecionado, setAnoSelecionado] = useState(String(hoje.getFullYear()))

  // Gerar lista de anos (últimos 5 anos até próximo ano)
  const anos = []
  const anoAtual = hoje.getFullYear()
  for (let i = anoAtual - 2; i <= anoAtual + 1; i++) {
    anos.push({ value: String(i), label: String(i) })
  }

  const loadTransacoes = async () => {
    setLoading(true)
    try {
      let query = supabase.schema('api')
        .from('transacoes')
        .select(`
          *,
          contas(nome, tipo)
        `)
        .eq('excluido', false)

      // Aplicar filtro de data baseado nas seleções
      if (mesSelecionado && anoSelecionado) {
        // Filtro por mês e ano específicos
        const mes = parseInt(mesSelecionado)
        const ano = parseInt(anoSelecionado)
        const dataInicio = `${ano}-${String(mes).padStart(2, '0')}-01`
        const ultimoDia = new Date(ano, mes, 0).getDate()
        const dataFim = `${ano}-${String(mes).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`
        
        query = query.gte('data_transacao', dataInicio)
        query = query.lte('data_transacao', dataFim)
      } else if (anoSelecionado && !mesSelecionado) {
        // Se apenas ano estiver selecionado (sem mês), filtrar por ano inteiro
        const ano = parseInt(anoSelecionado)
        const dataInicio = `${ano}-01-01`
        const dataFim = `${ano}-12-31`
        
        query = query.gte('data_transacao', dataInicio)
        query = query.lte('data_transacao', dataFim)
      }
      // Se nenhum filtro estiver selecionado, mostrar todas as transações

      query = query.order('data_transacao', { ascending: false })
      query = query.order('created_at', { ascending: false })

      const { data, error } = await query

      if (error) {
        console.error('Erro ao carregar transações:', error)
        setTransacoes([])
        return
      }

      setTransacoes((data || []) as (Transacao & { contas?: { nome: string; tipo: string } })[])
    } catch (err) {
      console.error('Erro inesperado:', err)
      setTransacoes([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTransacoes()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mesSelecionado, anoSelecionado])

  // Carregar configuração de aprovação
  useEffect(() => {
    const loadApprovalConfig = async () => {
      const config = await getApprovalConfig()
      setApprovalConfig(config)
    }
    
    loadApprovalConfig()
  }, [])

  const resetarFiltro = () => {
    const hoje = new Date()
    setMesSelecionado(String(hoje.getMonth() + 1))
    setAnoSelecionado(String(hoje.getFullYear()))
  }

  const isMesAtual = () => {
    const hoje = new Date()
    return mesSelecionado === String(hoje.getMonth() + 1) && 
           anoSelecionado === String(hoje.getFullYear())
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="container mx-auto px-2 py-2 sm:px-3">
        {/* Header - Mobile First */}
        <div className="mb-3">
          <h1 className="text-base font-bold text-gray-900 mb-0.5">Transações</h1>
          <p className="text-[10px] text-gray-500">
            Gerencie receitas e despesas
          </p>
        </div>

        {/* Approval Configuration Info */}
        {approvalConfig && (
          <div className="mb-3 bg-blue-50 border border-blue-200 rounded-md p-2">
            <div className="flex items-start">
              <Info className="h-4 w-4 text-blue-400 flex-shrink-0 mt-0.5" />
              <div className="ml-2">
                <p className="text-xs text-blue-800 font-medium">Fluxo de Aprovação</p>
                <p className="text-[10px] text-blue-700 mt-0.5">
                  {approvalConfig.require_approval 
                    ? 'Transações requerem aprovação' 
                    : 'Transações são criadas diretamente como aprovadas'}
                  {approvalConfig.auto_mark_paid_on_approval && ' • Pagas automaticamente'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Filtros */}
        <Card className="mb-3">
          <div className="flex items-center gap-2 mb-2">
            <Filter size={14} className="text-gray-500" />
            <h2 className="text-[10px] font-semibold text-gray-700">Filtros</h2>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Select
              label="Mês"
              value={mesSelecionado}
              onChange={(e) => setMesSelecionado(e.target.value)}
              options={[
                { value: '', label: 'Todos' },
                ...meses
              ]}
              className="text-xs sm:text-sm"
            />
            <Select
              label="Ano"
              value={anoSelecionado}
              onChange={(e) => setAnoSelecionado(e.target.value)}
              options={[
                { value: '', label: 'Todos' },
                ...anos
              ]}
              className="text-xs sm:text-sm"
            />
          </div>
          {!isMesAtual() && (
            <div className="mt-2">
              <Button
                variant="secondary"
                onClick={resetarFiltro}
                className="w-full text-xs py-1.5 flex items-center justify-center gap-1.5"
              >
                <Calendar size={14} />
                Voltar para mês atual
              </Button>
            </div>
          )}
        </Card>

        {/* Botões de ação - Stack em mobile, row em desktop */}
        <div className="flex flex-col sm:flex-row gap-2 mb-3">
          <Link href="/categorias" className="w-full sm:w-auto">
            <Button 
              variant="secondary" 
              className="w-full sm:w-auto flex items-center justify-center gap-2 text-sm py-2"
            >
              <Tag size={16} className="sm:size-4.5" />
              <span className="sm:inline">Categorias</span>
            </Button>
          </Link>
          <div className="flex gap-2 w-full sm:w-auto">
            <Link href="/transacoes/nova?tipo=receita" className="flex-1 sm:flex-none">
              <Button variant="primary" className="w-full sm:w-auto text-sm py-2">
                + Receita
              </Button>
            </Link>
            <Link href="/transacoes/nova?tipo=despesa" className="flex-1 sm:flex-none">
              <Button variant="secondary" className="w-full sm:w-auto text-sm py-2">
                - Despesa
              </Button>
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600 text-xs">Carregando transações...</p>
          </div>
        ) : transacoes.length === 0 ? (
          <div className="text-center py-12 px-4">
            <p className="text-gray-500 mb-4 text-xs sm:text-sm">
              {mesSelecionado && anoSelecionado ? (
                <>Nenhuma transação encontrada para {meses.find(m => m.value === mesSelecionado)?.label} de {anoSelecionado}</>
              ) : anoSelecionado ? (
                <>Nenhuma transação encontrada para o ano {anoSelecionado}</>
              ) : (
                <>Nenhuma transação encontrada</>
              )}
            </p>
            <Link href="/transacoes/nova?tipo=receita" className="inline-block">
              <Button variant="primary" className="w-full sm:w-auto text-sm py-2">
                Criar Primeira Transação
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-3 text-xs text-gray-600 sm:text-sm">
              <p>
                Mostrando {transacoes.length} {transacoes.length === 1 ? 'transação' : 'transações'}
                {mesSelecionado && anoSelecionado && (
                  <> em {meses.find(m => m.value === mesSelecionado)?.label} de {anoSelecionado}</>
                )}
                {!mesSelecionado && anoSelecionado && (
                  <> em {anoSelecionado}</>
                )}
              </p>
            </div>
            <div className="space-y-2 sm:space-y-2.5">
              {transacoes.map((transacao) => (
                <TransacaoCard
                  key={transacao.id}
                  transacao={transacao}
                  showConta={true}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
