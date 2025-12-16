'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Button from '@/components/ui/button'
import Card from '@/components/ui/card'

interface TransacaoActionsProps {
  transacaoId: string
}

export function TransacaoActions({ transacaoId }: TransacaoActionsProps) {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState<'approve' | 'reject' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleApprove = async () => {
    setLoading('approve')
    setError(null)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setError('Usuário não autenticado')
        setLoading(null)
        return
      }

      const { error: updateError } = await supabase
        .schema('api')
        .from('transacoes')
        .update({
          status: 'aprovado',
          aprovado_por: user.id,
        })
        .eq('id', transacaoId)
        .eq('excluido', false) // Apenas atualizar registros não excluídos

      if (updateError) {
        setError(updateError.message)
        setLoading(null)
        return
      }

      // Sucesso! Atualizar página
      router.refresh()
    } catch (err) {
      setError('Erro ao aprovar transação. Tente novamente.')
      setLoading(null)
    }
  }

  const handleReject = async () => {
    if (!confirm('Tem certeza que deseja rejeitar esta transação?')) {
      return
    }

    setLoading('reject')
    setError(null)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setError('Usuário não autenticado')
        setLoading(null)
        return
      }

      const { error: updateError } = await supabase
        .schema('api')
        .from('transacoes')
        .update({
          status: 'rejeitado',
          aprovado_por: user.id,
        })
        .eq('id', transacaoId)
        .eq('excluido', false) // Apenas atualizar registros não excluídos

      if (updateError) {
        setError(updateError.message)
        setLoading(null)
        return
      }

      // Sucesso! Atualizar página
      router.refresh()
    } catch (err) {
      setError('Erro ao rejeitar transação. Tente novamente.')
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

        <div className="flex gap-3">
          <Button
            variant="primary"
            onClick={handleApprove}
            disabled={loading !== null}
            className="flex-1"
          >
            {loading === 'approve' ? 'Aprovando...' : 'Aprovar Transação'}
          </Button>
          <Button
            variant="secondary"
            onClick={handleReject}
            disabled={loading !== null}
            className="flex-1"
          >
            {loading === 'reject' ? 'Rejeitando...' : 'Rejeitar'}
          </Button>
        </div>
      </div>
    </Card>
  )
}

