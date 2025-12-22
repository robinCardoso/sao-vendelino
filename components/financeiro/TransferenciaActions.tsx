'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Button from '@/components/ui/button'
import Card from '@/components/ui/card'

interface TransferenciaActionsProps {
  transferenciaId: string
}

export function TransferenciaActions({ transferenciaId }: TransferenciaActionsProps) {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState<'approve' | 'reject' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleApprove = async () => {
    setLoading('approve')
    setError(null)
    setSuccess(null)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setError('Usuário não autenticado')
        setLoading(null)
        return
      }

      // Buscar transferência para validar saldo
      const { data: transferencia, error: fetchError } = await supabase
        .schema('api')
        .from('transferencias')
        .select('*')
        .eq('id', transferenciaId)
        .single()

      if (fetchError || !transferencia) {
        setError('Erro ao buscar transferência')
        setLoading(null)
        return
      }

      // Buscar saldo da conta origem
      const { data: contaOrigem } = await supabase
        .schema('api')
        .from('contas')
        .select('saldo_atual')
        .eq('id', transferencia.conta_origem_id)
        .single()

      // Validar saldo
      const saldoOrigem = Number(contaOrigem?.saldo_atual || 0)
      const valor = Number(transferencia.valor)

      if (saldoOrigem < valor) {
        setError(`Saldo insuficiente na conta de origem. Saldo disponível: R$ ${saldoOrigem.toFixed(2)}`)
        setLoading(null)
        return
      }

      // Use the new approval function
      const { error: approveError } = await supabase
        .schema('api')
        .rpc('approve_transfer', {
          p_transfer_id: transferenciaId
        })

      if (approveError) {
        setError(approveError.message)
        setLoading(null)
        return
      }

      // Sucesso! Mostrar mensagem e redirecionar
      setSuccess('Transferência aprovada com sucesso!')
      setTimeout(() => {
        router.push('/transferencias')
      }, 2000)
    } catch (err) {
      setError('Erro ao aprovar transferência. Tente novamente.')
      setLoading(null)
    }
  }

  const handleReject = async () => {
    if (!confirm('Tem certeza que deseja rejeitar esta transferência?')) {
      return
    }

    setLoading('reject')
    setError(null)
    setSuccess(null)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setError('Usuário não autenticado')
        setLoading(null)
        return
      }

      // Use the new rejection function
      const { error: rejectError } = await supabase
        .schema('api')
        .rpc('reject_transfer', {
          p_transfer_id: transferenciaId
        })

      if (rejectError) {
        setError(rejectError.message)
        setLoading(null)
        return
      }

      // Sucesso! Mostrar mensagem e redirecionar
      setSuccess('Transferência rejeitada com sucesso!')
      setTimeout(() => {
        router.push('/transferencias')
      }, 2000)
    } catch (err) {
      setError('Erro ao rejeitar transferência. Tente novamente.')
      setLoading(null)
    }
  }

  return (
    <Card>
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">
          Ações de Aprovação
        </h2>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
            {success}
          </div>
        )}

        <div className="flex gap-3">
          <Button
            variant="primary"
            size="sm"
            onClick={handleApprove}
            disabled={loading !== null || success !== null}
            className="flex-1"
          >
            {loading === 'approve' ? 'Aprovando...' : 'Aprovar Transferência'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleReject}
            disabled={loading !== null || success !== null}
            className="flex-1"
          >
            {loading === 'reject' ? 'Rejeitando...' : 'Rejeitar'}
          </Button>
        </div>
      </div>
    </Card>
  )
}