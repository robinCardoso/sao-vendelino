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
        <div className="flex justify-between items-start mb-1.5">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm text-gray-900 mb-0.5 truncate">
              {conta.nome}
            </h3>
            <p className="text-[10px] text-gray-500 capitalize">
              {conta.tipo}
            </p>
          </div>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded flex-shrink-0 ml-2 ${
              conta.ativa
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-800'
            }`}
          >
            {conta.ativa ? 'Ativa' : 'Inativa'}
          </span>
        </div>
        <div className="mt-2">
          <p className="text-lg font-bold text-green-600">
            {formatCurrency(Number(conta.saldo_atual))}
          </p>
        </div>
      </Card>
    </Link>
  )
}

