'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { formatCurrency } from '@/lib/utils/format'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Transacao } from '@/types'
import Card from '@/components/ui/card'
import { createClient } from '@/lib/supabase/client'
import { Trash2 } from 'lucide-react'

interface TransacaoCardProps {
  transacao: Transacao & { contas?: { nome: string; tipo: string } }
  showConta?: boolean
}

export function TransacaoCard({ transacao, showConta = true }: TransacaoCardProps) {
  const router = useRouter()
  const supabase = createClient()
  const [deleting, setDeleting] = useState(false)

  const isReceita = transacao.tipo === 'receita'
  const isDespesa = transacao.tipo === 'despesa'
  const isPendente = transacao.status === 'pendente'
  const isAprovado = transacao.status === 'aprovado'
  const isRejeitado = transacao.status === 'rejeitado'

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (!confirm('Tem certeza que deseja excluir esta transação?')) {
      return
    }

    setDeleting(true)
    try {
      const { error } = await supabase
        .schema('api')
        .from('transacoes')
        .update({
          excluido: true,
          deleted_at: new Date().toISOString()
        })
        .eq('id', transacao.id)

      if (error) {
        console.error('Erro ao excluir transação:', error)
        alert('Erro ao excluir transação. Tente novamente.')
        setDeleting(false)
        return
      }

      // Sucesso! Atualizar página
      router.refresh()
    } catch (err) {
      console.error('Erro inesperado:', err)
      alert('Erro ao excluir transação. Tente novamente.')
      setDeleting(false)
    }
  }

  const statusColors = {
    pendente: 'bg-yellow-100 text-yellow-800',
    aprovado: 'bg-green-100 text-green-800',
    rejeitado: 'bg-red-100 text-red-800',
  }

  const tipoColors = {
    receita: 'text-green-600',
    despesa: 'text-red-600',
    transferencia: 'text-blue-600',
  }

  return (
    <div 
      className="relative group"
    >
      <Link href={`/transacoes/${transacao.id}`} className="block">
        <Card className="cursor-pointer hover:shadow-lg transition-all active:scale-[0.98] active:shadow-md p-3 sm:p-4">
          <div className="flex justify-between items-start gap-2">
            <div className="flex-1 min-w-0 pr-2">
              {showConta && transacao.contas && (
                <p className="text-[10px] text-gray-500 mb-0.5 truncate">
                  {transacao.contas.nome}
                </p>
              )}
              <h3 className="font-semibold text-sm text-gray-900 mb-1 line-clamp-2 break-words sm:text-base">
                {transacao.descricao || 'Sem descrição'}
              </h3>
              {transacao.categoria && (
                <p className="text-xs text-gray-500 mb-0.5 truncate sm:text-[10px]">
                  {transacao.categoria}
                </p>
              )}
              <p className="text-xs text-gray-400 sm:text-[10px]">
                {format(new Date(transacao.data_transacao), "dd 'de' MMM 'de' yyyy", {
                  locale: ptBR,
                })}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1 flex-shrink-0">
              <span
                className={`text-sm font-bold whitespace-nowrap ${tipoColors[transacao.tipo] || 'text-gray-600'} sm:text-base`}
              >
                {isReceita ? '+' : isDespesa ? '-' : ''}
                {formatCurrency(Number(transacao.valor))}
              </span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full whitespace-nowrap ${statusColors[transacao.status]}`}
              >
                {isPendente && 'Pendente'}
                {isAprovado && 'Aprovado'}
                {isRejeitado && 'Rejeitado'}
              </span>
            </div>
          </div>
        </Card>
      </Link>
      
      {/* Botão de exclusão - aparece no hover (desktop) ou sempre visível (mobile) */}
      <button
        onClick={handleDelete}
        disabled={deleting}
        className="absolute top-1.5 right-1.5 p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-md transition-all active:scale-95 z-10 shadow-sm opacity-0 group-hover:opacity-100 md:opacity-100 sm:p-2"
        title="Excluir transação"
        aria-label="Excluir transação"
      >
        {deleting ? (
          <div className="w-3 h-3 border-2 border-red-600 border-t-transparent rounded-full animate-spin sm:w-4 sm:h-4"></div>
        ) : (
          <Trash2 size={14} className="sm:size-16" />
        )}
      </button>
    </div>
  )
}

