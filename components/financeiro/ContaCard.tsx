'use client'

import Link from 'next/link'
import { formatCurrency } from '@/lib/utils/format'
import { Conta } from '@/types'
import Card from '@/components/ui/card'

interface ContaCardProps {
  conta: Conta
}

export function ContaCard({ conta }: ContaCardProps) {
  return (
    <Link href={`/contas/${conta.id}`}>
      <Card className="cursor-pointer hover:shadow-lg transition-shadow h-full">
        <div className="flex justify-between items-start mb-2">
          <div className="flex-1">
            <h3 className="font-semibold text-lg text-gray-900 mb-1">
              {conta.nome}
            </h3>
            <p className="text-sm text-gray-500 capitalize">
              {conta.tipo}
            </p>
          </div>
          <span
            className={`text-xs px-2 py-1 rounded ${
              conta.ativa
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-800'
            }`}
          >
            {conta.ativa ? 'Ativa' : 'Inativa'}
          </span>
        </div>
        <div className="mt-4">
          <p className="text-2xl font-bold text-green-600">
            {formatCurrency(Number(conta.saldo_atual))}
          </p>
        </div>
      </Card>
    </Link>
  )
}

