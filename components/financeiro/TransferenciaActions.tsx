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

      // Buscar transferência para validar saldo
      const { data: transferencia, error: fetchError } = await supabase
        .schema('api')
        .from('transferencias')
        .select('*')
        .eq('id', transferenciaId)
        .eq('excluido', false) // Apenas registros não excluídos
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
        .eq('excluido', false)
        .single()

      // Validar saldo
      const saldoOrigem = Number(contaOrigem?.saldo_atual || 0)
      const valor = Number(transferencia.valor)

      if (saldoOrigem < valor) {
        setError(`Saldo insuficiente na conta de origem. Saldo disponível: R$ ${saldoOrigem.toFixed(2)}`)
        setLoading(null)
        return
      }

      const { error: updateError } = await supabase
        .schema('api')
        .from('transferencias')
        .update({
          status: 'aprovado',
          aprovado_por: user.id,
        })
        .eq('id', transferenciaId)
        .eq('excluido', false) // Apenas atualizar registros não excluídos

      if (updateError) {
        setError(updateError.message)
        setLoading(null)
        return
      }

      // Atualizar saldos das contas
      const { error: updateOrigemError } = await supabase.rpc('atualizar_saldo_transferencia', {
        transferencia_id: transferenciaId
      })

      // Se a função RPC não existir, fazer manualmente
      if (updateOrigemError) {
        // Atualizar conta origem (diminuir)
        await supabase
          .schema('api')
          .from('contas')
          .update({ 
            saldo_atual: saldoOrigem - valor,
            updated_at: new Date().toISOString()
          })
          .eq('id', transferencia.conta_origem_id)
          .eq('excluido', false)

        // Buscar saldo da conta destino
        const { data: contaDestino } = await supabase
          .schema('api')
          .from('contas')
          .select('saldo_atual')
          .eq('id', transferencia.conta_destino_id)
          .eq('excluido', false)
          .single()

        if (contaDestino) {
          // Atualizar conta destino (aumentar)
          await supabase
            .schema('api')
            .from('contas')
            .update({ 
              saldo_atual: Number(contaDestino.saldo_atual) + valor,
              updated_at: new Date().toISOString()
            })
            .eq('id', transferencia.conta_destino_id)
            .eq('excluido', false)
        }
      }

      // Sucesso! Atualizar página
      router.refresh()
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

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setError('Usuário não autenticado')
        setLoading(null)
        return
      }

      const { error: updateError } = await supabase
        .schema('api')
        .from('transferencias')
        .update({
          status: 'rejeitado',
          aprovado_por: user.id,
        })
        .eq('id', transferenciaId)
        .eq('excluido', false) // Apenas atualizar registros não excluídos

      if (updateError) {
        setError(updateError.message)
        setLoading(null)
        return
      }

      // Sucesso! Atualizar página
      router.refresh()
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

        <div className="flex gap-3">
          <Button
            variant="primary"
            onClick={handleApprove}
            disabled={loading !== null}
            className="flex-1"
          >
            {loading === 'approve' ? 'Aprovando...' : 'Aprovar Transferência'}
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

