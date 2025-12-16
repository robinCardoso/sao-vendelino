'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Input from '@/components/ui/input'
import Select from '@/components/ui/select'
import Button from '@/components/ui/button'
import Card from '@/components/ui/card'
import { ContaTipo } from '@/types'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function EditarContaPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    nome: '',
    tipo: 'comunidade' as ContaTipo,
    descricao: '',
    ativa: true,
  })

  const tipoOptions = [
    { value: 'comunidade', label: 'Comunidade' },
    { value: 'igreja', label: 'Igreja' },
    { value: 'evento', label: 'Evento' },
    { value: 'projeto', label: 'Projeto' },
  ]

  useEffect(() => {
    async function loadConta() {
      const { data, error } = await supabase
        .schema('api')
        .from('contas')
        .select('*')
        .eq('id', params.id)
        .eq('excluido', false) // Apenas contas não excluídas
        .single()

      if (error || !data) {
        setError('Conta não encontrada')
        setLoadingData(false)
        return
      }

      setFormData({
        nome: data.nome,
        tipo: data.tipo,
        descricao: data.descricao || '',
        ativa: data.ativa,
      })
      setLoadingData(false)
    }

    loadConta()
  }, [params.id, supabase])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const { error: updateError } = await supabase
        .schema('api')
        .from('contas')
        .update({
          nome: formData.nome,
          tipo: formData.tipo,
          descricao: formData.descricao || null,
          ativa: formData.ativa,
        })
        .eq('id', params.id)
        .eq('excluido', false) // Apenas atualizar contas não excluídas

      if (updateError) {
        setError(updateError.message)
        setLoading(false)
        return
      }

      router.push(`/contas/${params.id}`)
      router.refresh()
    } catch (err) {
      setError('Erro ao atualizar conta. Tente novamente.')
      setLoading(false)
    }
  }

  if (loadingData) {
    return (
      <div className="container mx-auto p-4">
        <div className="text-center py-12">
          <p className="text-gray-600">Carregando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 max-w-2xl">
      <div className="mb-6">
        <Link
          href={`/contas/${params.id}`}
          className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-4"
        >
          <ArrowLeft size={20} className="mr-2" />
          Voltar
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Editar Conta</h1>
        <p className="text-gray-600 mt-1">Atualize as informações da conta</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <Input
            label="Nome da Conta"
            placeholder="Ex: Comunidade São Vendelino"
            value={formData.nome}
            onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
            required
          />

          <Select
            label="Tipo de Conta"
            options={tipoOptions}
            value={formData.tipo}
            onChange={(e) =>
              setFormData({ ...formData, tipo: e.target.value as ContaTipo })
            }
            required
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Descrição (opcional)
            </label>
            <textarea
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition resize-none"
              rows={4}
              placeholder="Descrição da conta..."
              value={formData.descricao}
              onChange={(e) =>
                setFormData({ ...formData, descricao: e.target.value })
              }
            />
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="ativa"
              checked={formData.ativa}
              onChange={(e) =>
                setFormData({ ...formData, ativa: e.target.checked })
              }
              className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
            />
            <label htmlFor="ativa" className="ml-2 text-sm text-gray-700">
              Conta ativa
            </label>
          </div>

          <div className="flex gap-4 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

