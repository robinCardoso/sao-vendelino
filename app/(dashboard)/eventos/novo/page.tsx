'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Input from '@/components/ui/input'
import Select from '@/components/ui/select'
import Button from '@/components/ui/button'
import Card from '@/components/ui/card'
import { EventoStatus } from '@/types'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'

const statusOptions = [
  { value: 'planejamento', label: 'Planejamento' },
  { value: 'em_andamento', label: 'Em Andamento' },
  { value: 'concluido', label: 'Concluído' },
  { value: 'cancelado', label: 'Cancelado' },
]

export default function NovoEventoPage() {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    nome: '',
    data_evento: new Date().toISOString().split('T')[0],
    descricao: '',
    status: 'planejamento' as EventoStatus,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setError('Usuário não autenticado')
        setLoading(false)
        return
      }

      const { data, error: insertError } = await supabase
        .schema('api')
        .from('eventos')
        .insert({
          nome: formData.nome.trim(),
          data_evento: formData.data_evento,
          descricao: formData.descricao.trim() || null,
          status: formData.status,
          created_by: user.id,
        })
        .select()
        .single()

      if (insertError) {
        console.error('Erro ao criar evento:', insertError)
        setError(insertError.message || 'Erro ao criar evento')
        setLoading(false)
        return
      }

      // Sucesso! Redirecionar para detalhes do evento
      router.push(`/eventos/${data.id}`)
      router.refresh()
    } catch (err) {
      console.error('Erro inesperado:', err)
      setError('Erro ao criar evento. Tente novamente.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="container mx-auto px-4 py-4 max-w-2xl">
        <div className="mb-6">
          <Link
            href="/eventos"
            className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-4"
          >
            <ArrowLeft size={20} className="mr-2" />
            Voltar para Eventos
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Novo Evento</h1>
          <p className="text-gray-600 mt-1">Crie um novo evento para agrupar transações</p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-6 p-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <Input
              label="Nome do Evento"
              type="text"
              placeholder="Ex: Festa Junina 2024"
              value={formData.nome}
              onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
              required
              disabled={loading}
            />

            <Input
              label="Data do Evento"
              type="date"
              value={formData.data_evento}
              onChange={(e) => setFormData({ ...formData, data_evento: e.target.value })}
              required
              disabled={loading}
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Descrição (opcional)
              </label>
              <textarea
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition resize-none"
                rows={4}
                placeholder="Descrição do evento..."
                value={formData.descricao}
                onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                disabled={loading}
              />
            </div>

            <Select
              label="Status"
              options={statusOptions}
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as EventoStatus })}
              required
              disabled={loading}
            />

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
                disabled={loading || !formData.nome.trim()}
                className="flex-1"
              >
                {loading ? 'Criando...' : 'Criar Evento'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}

