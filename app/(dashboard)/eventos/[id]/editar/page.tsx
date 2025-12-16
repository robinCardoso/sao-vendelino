'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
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

export default function EditarEventoPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    nome: '',
    data_evento: new Date().toISOString().split('T')[0],
    descricao: '',
    status: 'planejamento' as EventoStatus,
  })

  useEffect(() => {
    async function loadEvento() {
      const { data, error } = await supabase
        .schema('api')
        .from('eventos')
        .select('*')
        .eq('id', params.id)
        .eq('excluido', false)
        .single()

      if (error || !data) {
        setError('Evento não encontrado')
        setLoadingData(false)
        return
      }

      setFormData({
        nome: data.nome,
        data_evento: data.data_evento,
        descricao: data.descricao || '',
        status: data.status,
      })
      setLoadingData(false)
    }

    loadEvento()
  }, [params.id, supabase])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const { error: updateError } = await supabase
        .schema('api')
        .from('eventos')
        .update({
          nome: formData.nome.trim(),
          data_evento: formData.data_evento,
          descricao: formData.descricao.trim() || null,
          status: formData.status,
        })
        .eq('id', params.id)
        .eq('excluido', false)

      if (updateError) {
        setError(updateError.message)
        setLoading(false)
        return
      }

      router.push(`/eventos/${params.id}`)
      router.refresh()
    } catch (err) {
      setError('Erro ao atualizar evento. Tente novamente.')
      setLoading(false)
    }
  }

  if (loadingData) {
    return (
      <div className="min-h-screen bg-gray-50 pb-20">
        <div className="container mx-auto px-4 py-4">
          <div className="text-center py-12">
            <p className="text-gray-600">Carregando...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="container mx-auto px-4 py-4 max-w-2xl">
        <div className="mb-6">
          <Link
            href={`/eventos/${params.id}`}
            className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-4"
          >
            <ArrowLeft size={20} className="mr-2" />
            Voltar
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Editar Evento</h1>
          <p className="text-gray-600 mt-1">Atualize as informações do evento</p>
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
                {loading ? 'Salvando...' : 'Salvar Alterações'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}

