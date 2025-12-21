'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Button from '@/components/ui/button'
import Card from '@/components/ui/card'
import Input from '@/components/ui/input'
import { CheckCircle, XCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface MarcarComoPagoButtonProps {
  transacaoId: string
  dataVencimento?: string | null
  pago?: boolean
  tipo: 'receita' | 'despesa'
}

export default function MarcarComoPagoButton({
  transacaoId,
  dataVencimento,
  pago,
  tipo,
}: MarcarComoPagoButtonProps) {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [mostrarDialog, setMostrarDialog] = useState(false)
  const [dataPagamento, setDataPagamento] = useState(new Date().toISOString().split('T')[0])
  const [atualizarDataVencimento, setAtualizarDataVencimento] = useState(false)

  const hoje = new Date().toISOString().split('T')[0]
  const dataVenc = dataVencimento ? new Date(dataVencimento).toISOString().split('T')[0] : null
  const dataDiferente = dataVenc && dataVenc !== hoje

  const handleMarcarComoPago = async () => {
    setLoading(true)

    try {
      // Se a data for diferente, já mostramos o dialog
      if (!mostrarDialog && dataDiferente) {
        setMostrarDialog(true)
        setLoading(false)
        return
      }

      const { error } = await supabase
        .schema('api')
        .rpc('marcar_transacao_paga', {
          p_transacao_id: transacaoId,
          p_data_pagamento: dataPagamento || new Date().toISOString().split('T')[0],
          p_atualizar_data_vencimento: atualizarDataVencimento,
        })

      if (error) {
        console.error('Erro ao marcar como pago:', error)
        alert('Erro ao marcar como pago. Tente novamente.')
        setLoading(false)
        return
      }

      // Sucesso!
      router.refresh()
    } catch (err) {
      console.error('Erro inesperado:', err)
      alert('Erro ao marcar como pago. Tente novamente.')
      setLoading(false)
    }
  }

  const handleEstornar = async () => {
    if (!confirm('Tem certeza que deseja estornar esta transação?')) {
      return
    }

    setLoading(true)

    try {
      const { error } = await supabase
        .schema('api')
        .rpc('estornar_transacao', {
          p_transacao_id: transacaoId,
        })

      if (error) {
        console.error('Erro ao estornar:', error)
        alert('Erro ao estornar transação. Tente novamente.')
        setLoading(false)
        return
      }

      // Sucesso!
      router.refresh()
    } catch (err) {
      console.error('Erro inesperado:', err)
      alert('Erro ao estornar transação. Tente novamente.')
      setLoading(false)
    }
  }

  if (pago) {
    return (
      <Card>
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-green-600">
            <CheckCircle size={20} />
            <span className="font-semibold">
              {tipo === 'receita' ? 'Recebido' : 'Pago'}
            </span>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleEstornar}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <XCircle size={18} />
            {loading ? 'Estornando...' : 'Estornar'}
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <>
      <Card>
        <div className="space-y-4">
          <Button
            variant="primary"
            size="sm"
            onClick={handleMarcarComoPago}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2"
          >
            <CheckCircle size={18} />
            {loading ? 'Processando...' : tipo === 'receita' ? 'Marcar como Recebido' : 'Marcar como Pago'}
          </Button>
        </div>
      </Card>

      {mostrarDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-md w-full">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Data de {tipo === 'receita' ? 'Recebimento' : 'Pagamento'} Diferente
              </h3>
              <p className="text-sm text-gray-600">
                A data de vencimento ({dataVenc}) é diferente da data atual ({hoje}).
                Deseja atualizar a data de vencimento para a data de {tipo === 'receita' ? 'recebimento' : 'pagamento'}?
              </p>

              <Input
                label={`Data de ${tipo === 'receita' ? 'Recebimento' : 'Pagamento'}`}
                type="date"
                value={dataPagamento}
                onChange={(e) => setDataPagamento(e.target.value)}
                required
              />

              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={atualizarDataVencimento}
                  onChange={(e) => setAtualizarDataVencimento(e.target.checked)}
                  className="mr-2"
                />
                <span className="text-sm text-gray-700">
                  Atualizar data de vencimento para a data de {tipo === 'receita' ? 'recebimento' : 'pagamento'}
                </span>
              </label>

              <div className="flex gap-4 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setMostrarDialog(false)
                    setAtualizarDataVencimento(false)
                  }}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={handleMarcarComoPago}
                  disabled={loading}
                  className="flex-1"
                >
                  {loading ? 'Processando...' : 'Confirmar'}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </>
  )
}

