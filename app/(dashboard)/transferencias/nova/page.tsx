'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Input from '@/components/ui/input'
import Button from '@/components/ui/button'
import Card from '@/components/ui/card'
import Select from '@/components/ui/select'
import { formatCurrency } from '@/lib/utils/format'

export default function NovaTransferenciaPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  
  const eventoParam = searchParams.get('evento')
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [contas, setContas] = useState<Array<{ id: string; nome: string; saldo_atual: number }>>([])
  
  const [eventos, setEventos] = useState<Array<{ id: string; nome: string }>>([])
  
  const [formData, setFormData] = useState({
    conta_origem_id: '',
    conta_destino_id: '',
    valor: '',
    descricao: '',
    data_transferencia: new Date().toISOString().split('T')[0],
    evento_id: eventoParam || '',
  })

  useEffect(() => {
    async function loadContas() {
      const { data, error } = await supabase
        .schema('api')
        .from('contas')
        .select('id, nome, saldo_atual')
        .eq('ativa', true)
        .eq('excluido', false) // Apenas contas não excluídas
        .order('nome')

      if (error) {
        console.error('Erro ao carregar contas:', error)
        return
      }

      setContas(data || [])
    }

    async function loadEventos() {
      const { data, error } = await supabase
        .schema('api')
        .from('eventos')
        .select('id, nome')
        .eq('excluido', false)
        .in('status', ['planejamento', 'em_andamento'])
        .order('data_evento', { ascending: false })

      if (error) {
        console.error('Erro ao carregar eventos:', error)
        return
      }

      setEventos(data || [])
    }

    loadContas()
    loadEventos()
  }, [supabase])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    // Validações
    if (!formData.conta_origem_id || !formData.conta_destino_id) {
      setError('Selecione a conta de origem e destino')
      setLoading(false)
      return
    }

    if (formData.conta_origem_id === formData.conta_destino_id) {
      setError('A conta de origem e destino devem ser diferentes')
      setLoading(false)
      return
    }

    const valor = parseFloat(formData.valor.replace(/[^\d,]/g, '').replace(',', '.'))
    if (isNaN(valor) || valor <= 0) {
      setError('Valor inválido')
      setLoading(false)
      return
    }

    // Validar saldo suficiente
    const contaOrigem = contas.find(c => c.id === formData.conta_origem_id)
    if (contaOrigem && Number(contaOrigem.saldo_atual) < valor) {
      setError(`Saldo insuficiente. Saldo disponível: ${formatCurrency(Number(contaOrigem.saldo_atual))}`)
      setLoading(false)
      return
    }

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setError('Usuário não autenticado')
        setLoading(false)
        return
      }

      // Usar função RPC no schema api (PostgREST só aceita schema api)
      const { data, error: insertError } = await supabase
        .schema('api')
        .rpc('create_transferencia', {
          p_conta_origem_id: formData.conta_origem_id,
          p_conta_destino_id: formData.conta_destino_id,
          p_valor: valor,
          p_descricao: formData.descricao || null,
          p_data_transferencia: formData.data_transferencia,
          p_status: 'pendente',
          p_evento_id: formData.evento_id || null,
        })

      if (insertError) {
        setError(insertError.message)
        setLoading(false)
        return
      }

      // Sucesso! Redirecionar
      if (formData.evento_id) {
        router.push(`/eventos/${formData.evento_id}`)
      } else {
        router.push('/transferencias')
      }
      router.refresh()
    } catch (err) {
      setError('Erro ao criar transferência. Tente novamente.')
      setLoading(false)
    }
  }

  const handleValorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    const cleaned = value.replace(/[^\d,.]/g, '')
    setFormData({ ...formData, valor: cleaned })
  }

  const valorFormatado = formData.valor
    ? formatCurrency(parseFloat(formData.valor.replace(/[^\d,]/g, '').replace(',', '.')) || 0)
    : ''

  const contaOrigem = contas.find(c => c.id === formData.conta_origem_id)
  const saldoDisponivel = contaOrigem ? Number(contaOrigem.saldo_atual) : 0

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="container mx-auto px-4 py-6">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">
            Nova Transferência
          </h1>

          <Card>
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                  {error}
                </div>
              )}

              <Select
                label="Conta de Origem"
                value={formData.conta_origem_id}
                onChange={(e) => setFormData({ ...formData, conta_origem_id: e.target.value })}
                required
                disabled={loading}
                options={[
                  { value: '', label: 'Selecione a conta de origem' },
                  ...contas.map((conta) => ({
                    value: conta.id,
                    label: `${conta.nome} - Saldo: ${formatCurrency(Number(conta.saldo_atual))}`,
                  })),
                ]}
              />
              {contaOrigem && (
                <p className="text-sm text-gray-600 -mt-4">
                  Saldo disponível: <strong>{formatCurrency(saldoDisponivel)}</strong>
                </p>
              )}

              <Select
                label="Conta de Destino"
                value={formData.conta_destino_id}
                onChange={(e) => setFormData({ ...formData, conta_destino_id: e.target.value })}
                required
                disabled={loading}
                options={[
                  { value: '', label: 'Selecione a conta de destino' },
                  ...contas
                    .filter(c => c.id !== formData.conta_origem_id)
                    .map((conta) => ({
                      value: conta.id,
                      label: `${conta.nome} - Saldo: ${formatCurrency(Number(conta.saldo_atual))}`,
                    })),
                ]}
              />

              <Input
                label="Valor"
                type="text"
                placeholder="0,00"
                value={formData.valor}
                onChange={handleValorChange}
                required
                disabled={loading}
              />
              {formData.valor && (
                <p className="text-sm text-gray-500">
                  Valor formatado: {valorFormatado}
                </p>
              )}

              <Input
                label="Data da Transferência"
                type="date"
                value={formData.data_transferencia}
                onChange={(e) => setFormData({ ...formData, data_transferencia: e.target.value })}
                required
                disabled={loading}
              />

              <Input
                label="Descrição (opcional)"
                type="text"
                placeholder="Descreva a transferência"
                value={formData.descricao}
                onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                disabled={loading}
              />

              {eventos.length > 0 && (
                <Select
                  label="Evento (opcional)"
                  value={formData.evento_id}
                  onChange={(e) => {
                    const { value } = e.target
                    setFormData({ ...formData, evento_id: value })
                  }}
                  disabled={loading}
                  options={[
                    { value: '', label: 'Nenhum evento' },
                    ...eventos.map((evento) => ({
                      value: evento.id,
                      label: evento.nome,
                    })),
                  ]}
                />
              )}

              <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded text-sm">
                <p className="font-medium mb-1">⚠️ Importante:</p>
                <p>A transferência ficará pendente até ser aprovada por um usuário autorizado.</p>
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => router.back()}
                  disabled={loading}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={loading}
                  className="flex-1"
                >
                  {loading ? 'Salvando...' : 'Criar Transferência'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  )
}

