'use client'

import Link from 'next/link'
import { formatCurrency } from '@/lib/utils/format'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Transferencia } from '@/types'
import Card from '@/components/ui/card'

interface TransferenciaCardProps {
  transferencia: Transferencia & { 
    conta_origem?: { nome: string; tipo: string } | null
    conta_destino?: { nome: string; tipo: string } | null
  }
}

export function TransferenciaCard({ transferencia }: TransferenciaCardProps) {
  const isPendente = transferencia.status === 'pendente'
  const isAprovado = transferencia.status === 'aprovado'
  const isRejeitado = transferencia.status === 'rejeitado'

  const statusColors = {
    pendente: 'bg-yellow-100 text-yellow-800',
    aprovado: 'bg-green-100 text-green-800',
    rejeitado: 'bg-red-100 text-red-800',
  }

  return (
    <Link href={`/transferencias/${transferencia.id}`}>
      <Card className="cursor-pointer hover:shadow-lg transition-shadow">
        <div className="flex justify-between items-start mb-2">
          <div className="flex-1">
            <h3 className="font-semibold text-base text-gray-900 mb-1">
              {transferencia.descricao || 'Transferência sem descrição'}
            </h3>
            <div className="text-sm text-gray-600 space-y-1">
              <p>
                <span className="text-red-600">De:</span>{' '}
                {transferencia.conta_origem?.nome || 'Conta origem'}
              </p>
              <p>
                <span className="text-green-600">Para:</span>{' '}
                {transferencia.conta_destino?.nome || 'Conta destino'}
              </p>
            </div>
            <p className="text-xs text-gray-400 mt-2">
              {format(new Date(transferencia.data_transferencia), "dd 'de' MMM 'de' yyyy", {
                locale: ptBR,
              })}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className="text-lg font-bold text-blue-600">
              {formatCurrency(Number(transferencia.valor))}
            </span>
            <span
              className={`text-xs px-2 py-1 rounded ${statusColors[transferencia.status]}`}
            >
              {isPendente && 'Pendente'}
              {isAprovado && 'Aprovado'}
              {isRejeitado && 'Rejeitado'}
            </span>
          </div>
        </div>
      </Card>
    </Link>
  )
}

