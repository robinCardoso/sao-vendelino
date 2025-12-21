'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Button from '@/components/ui/button'
import Card from '@/components/ui/card'
import { Trash2, AlertTriangle } from 'lucide-react'

interface TransacaoDeleteButtonProps {
  transacaoId: string
  transacaoPaiId?: string | null
  parcelaNumero?: number | null
  parcelaTotal?: number | null
  pago?: boolean
}

export function TransacaoDeleteButton({
  transacaoId,
  transacaoPaiId,
  parcelaNumero,
  parcelaTotal,
  pago,
}: TransacaoDeleteButtonProps) {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mostrarDialog, setMostrarDialog] = useState(false)
  const [tipoExclusao, setTipoExclusao] = useState<'essa' | 'proximas' | 'todas'>('essa')
  const [parcelasPai, setParcelasPai] = useState<Array<{ id: string; parcela_numero: number; pago: boolean }>>([])

  const isParcela = transacaoPaiId !== null && transacaoPaiId !== undefined
  const temParcelasPagas = parcelasPai.some(p => p.pago)

  useEffect(() => {
    if (isParcela && transacaoPaiId) {
      loadParcelas()
    }
  }, [isParcela, transacaoPaiId])

  const loadParcelas = async () => {
    if (!transacaoPaiId) return

    const { data, error } = await supabase
      .schema('api')
      .from('transacoes')
      .select('id, parcela_numero, pago')
      .eq('transacao_pai_id', transacaoPaiId)
      .eq('excluido', false)
      .order('parcela_numero')

    if (error) {
      console.error('Erro ao carregar parcelas:', error)
      return
    }

    setParcelasPai(data || [])
  }

  const handleDelete = async () => {
    // Se está pago, não pode excluir sem estornar
    if (pago) {
      setError('Esta transação está marcada como paga. Estorne antes de excluir.')
      return
    }

    // Se é parcela, mostrar dialog de opções
    if (isParcela) {
      setMostrarDialog(true)
      return
    }

    // Transação única
    await executarExclusao('essa')
  }

  const executarExclusao = async (tipo: 'essa' | 'proximas' | 'todas') => {
    setLoading(true)
    setError(null)

    try {
      // Se for excluir todas e houver parcelas pagas, verificar
      if (tipo === 'todas' && temParcelasPagas) {
        setError('Não é possível excluir todas as parcelas porque algumas estão marcadas como pagas. Estorne-as primeiro.')
        setLoading(false)
        return
      }

      let idsParaExcluir: string[] = []

      if (tipo === 'essa') {
        idsParaExcluir = [transacaoId]
      } else if (tipo === 'proximas' && parcelaNumero) {
        // Excluir esta e as próximas
        const parcelasParaExcluir = parcelasPai.filter(
          p => p.parcela_numero >= parcelaNumero && !p.pago
        )
        idsParaExcluir = parcelasParaExcluir.map(p => p.id)
        
        // Incluir a atual se não estiver na lista
        if (!idsParaExcluir.includes(transacaoId)) {
          idsParaExcluir.push(transacaoId)
        }
      } else if (tipo === 'todas') {
        // Excluir todas (apenas as não pagas)
        const parcelasParaExcluir = parcelasPai.filter(p => !p.pago)
        idsParaExcluir = parcelasParaExcluir.map(p => p.id)
        
        // Incluir a atual se não estiver na lista
        if (!idsParaExcluir.includes(transacaoId)) {
          idsParaExcluir.push(transacaoId)
        }
      }

      // Verificar se todas as parcelas a excluir não estão pagas
      for (const id of idsParaExcluir) {
        const parcela = parcelasPai.find(p => p.id === id)
        if (parcela?.pago) {
          setError(`A parcela ${parcela.parcela_numero} está marcada como paga. Estorne antes de excluir.`)
          setLoading(false)
          return
        }
      }

      // Executar exclusão
      const { error: updateError } = await supabase
        .schema('api')
        .from('transacoes')
        .update({
          excluido: true,
          deleted_at: new Date().toISOString()
        })
        .in('id', idsParaExcluir)
        .eq('excluido', false)

      if (updateError) {
        console.error('Erro ao excluir transação:', updateError)
        setError(updateError.message || 'Erro ao excluir transação')
        setLoading(false)
        return
      }

      // Sucesso! Redirecionar para lista
      router.push('/transacoes')
      router.refresh()
    } catch (err) {
      console.error('Erro inesperado:', err)
      setError('Erro ao excluir transação. Tente novamente.')
      setLoading(false)
    }
  }

  return (
    <>
      <Card>
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Ações
          </h2>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded flex items-start gap-2">
              <AlertTriangle size={20} className="flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">{error}</p>
                {pago && (
                  <p className="text-sm mt-1">
                    Use o botão "Estornar" para desmarcar como pago antes de excluir.
                  </p>
                )}
              </div>
            </div>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={handleDelete}
            disabled={loading || pago}
            className="w-full flex items-center justify-center gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <Trash2 size={18} />
            {loading ? 'Excluindo...' : 'Excluir Transação'}
          </Button>

          {pago && (
            <p className="text-xs text-yellow-600 text-center">
              Esta transação está marcada como paga. Estorne antes de excluir.
            </p>
          )}

          {!pago && (
            <p className="text-xs text-gray-500 text-center">
              A transação será marcada como excluída e não aparecerá mais nas listagens.
            </p>
          )}
        </div>
      </Card>

      {mostrarDialog && isParcela && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-md w-full">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Excluir Parcela
              </h3>
              <p className="text-sm text-gray-600">
                Esta transação faz parte de um parcelamento. Como deseja proceder?
              </p>

              <div className="space-y-2">
                <label className="flex items-start p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="tipoExclusao"
                    value="essa"
                    checked={tipoExclusao === 'essa'}
                    onChange={() => setTipoExclusao('essa')}
                    className="mt-1 mr-3"
                  />
                  <div>
                    <p className="font-medium text-sm">Excluir somente esta</p>
                    <p className="text-xs text-gray-500">
                      Remove apenas esta parcela
                    </p>
                  </div>
                </label>

                <label className="flex items-start p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="tipoExclusao"
                    value="proximas"
                    checked={tipoExclusao === 'proximas'}
                    onChange={() => setTipoExclusao('proximas')}
                    className="mt-1 mr-3"
                  />
                  <div>
                    <p className="font-medium text-sm">Excluir esta e as próximas</p>
                    <p className="text-xs text-gray-500">
                      Remove esta parcela e todas as parcelas seguintes (não pagas)
                    </p>
                  </div>
                </label>

                <label className="flex items-start p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="tipoExclusao"
                    value="todas"
                    checked={tipoExclusao === 'todas'}
                    onChange={() => setTipoExclusao('todas')}
                    className="mt-1 mr-3"
                  />
                  <div>
                    <p className="font-medium text-sm">Excluir todas</p>
                    <p className="text-xs text-gray-500">
                      Remove todas as parcelas (apenas as não pagas)
                    </p>
                    {temParcelasPagas && (
                      <p className="text-xs text-yellow-600 mt-1">
                        ⚠️ Algumas parcelas estão pagas e não serão excluídas
                      </p>
                    )}
                  </div>
                </label>
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setMostrarDialog(false)
                    setTipoExclusao('essa')
                  }}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setMostrarDialog(false)
                    executarExclusao(tipoExclusao)
                  }}
                  disabled={loading}
                  className="flex-1"
                >
                  {loading ? 'Excluindo...' : 'Confirmar'}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </>
  )
}

