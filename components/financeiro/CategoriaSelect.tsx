'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Select from '@/components/ui/select'
import Button from '@/components/ui/button'
import Input from '@/components/ui/input'
import ColorPicker from '@/components/ui/ColorPicker'
import { Plus, X } from 'lucide-react'

interface Categoria {
  id: string
  nome: string
  cor: string
}

interface CategoriaSelectProps {
  value: string
  onChange: (value: string) => void
  label?: string
  required?: boolean
  disabled?: boolean
}

export default function CategoriaSelect({
  value,
  onChange,
  label = 'Categoria',
  required = false,
  disabled = false,
}: CategoriaSelectProps) {
  const supabase = createClient()
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [newCategoriaNome, setNewCategoriaNome] = useState('')
  const [newCategoriaCor, setNewCategoriaCor] = useState('#EF4444') // Começar com vermelho (cor quente)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    loadCategorias()
  }, [])

  const loadCategorias = async () => {
    try {
      const { data, error } = await supabase
        .schema('api')
        .from('categorias')
        .select('id, nome, cor')
        .eq('ativa', true)
        .order('nome')

      if (error) {
        console.error('Erro ao carregar categorias:', error)
        return
      }

      setCategorias(data || [])
    } catch (err) {
      console.error('Erro inesperado:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateCategoria = async () => {
    if (!newCategoriaNome.trim()) {
      return
    }

    setCreating(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        return
      }

      const { data, error } = await supabase
        .schema('api')
        .from('categorias')
        .insert({
          nome: newCategoriaNome.trim(),
          cor: newCategoriaCor,
          created_by: user.id,
        })
        .select()
        .single()

      if (error) {
        console.error('Erro ao criar categoria:', error)
        return
      }

      if (data) {
        setCategorias([...categorias, data])
        onChange(data.nome)
        setNewCategoriaNome('')
        setNewCategoriaCor('#EF4444')
        setShowCreateForm(false)
      }
    } catch (err) {
      console.error('Erro inesperado:', err)
    } finally {
      setCreating(false)
    }
  }

  const categoriaAtual = categorias.find(c => c.nome === value)

  const options = [
    { value: '', label: 'Selecione uma categoria' },
    ...categorias.map(cat => ({
      value: cat.nome,
      label: cat.nome,
    })),
    { value: '__create__', label: '+ Criar nova categoria' },
  ]

  return (
    <div className="space-y-2">
      <Select
        label={label}
        value={value}
        onChange={(e) => {
          const { value: selectedValue } = e.target
          if (selectedValue === '__create__') {
            setShowCreateForm(true)
            onChange('')
          } else {
            onChange(selectedValue)
          }
        }}
        required={required}
        disabled={disabled || loading}
        options={options}
      />

      {categoriaAtual && (
        <div className="flex items-center gap-2 text-sm">
          <span
            className="inline-block w-4 h-4 rounded-full"
            style={{ backgroundColor: categoriaAtual.cor }}
          />
          <span className="text-gray-600">Cor: {categoriaAtual.cor}</span>
        </div>
      )}

      {showCreateForm && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-blue-900">Criar Nova Categoria</h3>
            <button
              type="button"
              onClick={() => {
                setShowCreateForm(false)
                setNewCategoriaNome('')
                setNewCategoriaCor('#3B82F6')
              }}
              className="text-blue-600 hover:text-blue-800"
            >
              <X size={20} />
            </button>
          </div>

          <Input
            label="Nome da Categoria"
            type="text"
            placeholder="Ex: Alimentação, Material, etc."
            value={newCategoriaNome}
            onChange={(e) => setNewCategoriaNome(e.target.value)}
            disabled={creating}
          />

          <ColorPicker
            label="Cor"
            value={newCategoriaCor}
            onChange={setNewCategoriaCor}
            disabled={creating}
          />

          <div className="flex gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleCreateCategoria}
              disabled={creating || !newCategoriaNome.trim()}
              className="flex-1"
            >
              {creating ? 'Criando...' : 'Criar Categoria'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setShowCreateForm(false)
                setNewCategoriaNome('')
                setNewCategoriaCor('#3B82F6')
              }}
              disabled={creating}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

