'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Card from '@/components/ui/card'
import Button from '@/components/ui/button'
import Input from '@/components/ui/input'
import { Plus, Edit2, Trash2, X } from 'lucide-react'
import Link from 'next/link'
import ColorPicker from '@/components/ui/ColorPicker'

interface Categoria {
  id: string
  nome: string
  cor: string
  descricao?: string
  ativa: boolean
  created_at: string
}

export default function CategoriasPage() {
  const supabase = createClient()
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    nome: '',
    cor: '#EF4444', // Começar com vermelho (cor quente)
    descricao: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadCategorias()
  }, [])

  const loadCategorias = async () => {
    try {
      const { data, error } = await supabase
        .schema('api')
        .from('categorias')
        .select('*')
        .eq('excluido', false) // Apenas categorias não excluídas
        .order('nome')

      if (error) {
        console.error('Erro ao carregar categorias:', error)
        setError('Erro ao carregar categorias')
        return
      }

      setCategorias(data || [])
    } catch (err) {
      console.error('Erro inesperado:', err)
      setError('Erro ao carregar categorias')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async () => {
    if (!formData.nome.trim()) {
      setError('Nome da categoria é obrigatório')
      return
    }

    setSaving(true)
    setError(null)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setError('Usuário não autenticado')
        setSaving(false)
        return
      }

      const { data, error } = await supabase
        .schema('api')
        .from('categorias')
        .insert({
          nome: formData.nome.trim(),
          cor: formData.cor,
          descricao: formData.descricao.trim() || null,
          created_by: user.id,
        })
        .select()
        .single()

      if (error) {
        console.error('Erro ao criar categoria:', error)
        setError(error.message || 'Erro ao criar categoria')
        setSaving(false)
        return
      }

      if (data) {
        setCategorias([...categorias, data])
        setFormData({ nome: '', cor: '#EF4444', descricao: '' })
        setShowCreateForm(false)
      }
    } catch (err) {
      console.error('Erro inesperado:', err)
      setError('Erro ao criar categoria')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (id: string) => {
    if (!formData.nome.trim()) {
      setError('Nome da categoria é obrigatório')
      return
    }

    setSaving(true)
    setError(null)

    try {
      const { data, error } = await supabase
        .schema('api')
        .from('categorias')
        .update({
          nome: formData.nome.trim(),
          cor: formData.cor,
          descricao: formData.descricao.trim() || null,
        })
        .eq('id', id)
        .select()
        .single()

      if (error) {
        console.error('Erro ao atualizar categoria:', error)
        setError(error.message || 'Erro ao atualizar categoria')
        setSaving(false)
        return
      }

      if (data) {
        setCategorias(categorias.map(cat => cat.id === id ? data : cat))
        setEditingId(null)
        setFormData({ nome: '', cor: '#EF4444', descricao: '' })
      }
    } catch (err) {
      console.error('Erro inesperado:', err)
      setError('Erro ao atualizar categoria')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta categoria?')) {
      return
    }

    try {
      // Soft delete: marcar como excluído em vez de deletar
      const { error } = await supabase
        .schema('api')
        .from('categorias')
        .update({
          excluido: true,
          deleted_at: new Date().toISOString()
        })
        .eq('id', id)

      if (error) {
        console.error('Erro ao excluir categoria:', error)
        setError(error.message || 'Erro ao excluir categoria')
        return
      }

      // Remover da lista local (já que não será mais exibida)
      setCategorias(categorias.filter(cat => cat.id !== id))
    } catch (err) {
      console.error('Erro inesperado:', err)
      setError('Erro ao excluir categoria')
    }
  }

  const startEdit = (categoria: Categoria) => {
    setEditingId(categoria.id)
    setFormData({
      nome: categoria.nome,
      cor: categoria.cor,
      descricao: categoria.descricao || '',
    })
    setShowCreateForm(false)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setFormData({ nome: '', cor: '#3B82F6', descricao: '' })
  }

  if (loading) {
    return (
      <div className="container mx-auto px-3 py-2">
        <div className="text-center py-6">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mx-auto mb-3"></div>
          <p className="text-xs text-gray-600">Carregando categorias...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-3 py-2 max-w-4xl">
      <div className="flex justify-between items-center mb-3">
        <h1 className="text-lg font-bold text-gray-900">Categorias</h1>
        {!showCreateForm && !editingId && (
          <Button
            variant="primary"
            onClick={() => setShowCreateForm(true)}
            className="flex items-center gap-2 text-xs"
          >
            <Plus size={16} />
            Nova Categoria
          </Button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded mb-3 text-xs">
          {error}
        </div>
      )}

      {showCreateForm && (
        <Card className="mb-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Criar Nova Categoria</h2>
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false)
                  setFormData({ nome: '', cor: '#3B82F6', descricao: '' })
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            <Input
              label="Nome"
              type="text"
              placeholder="Ex: Alimentação, Material, etc."
              value={formData.nome}
              onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
              required
              disabled={saving}
            />

            <ColorPicker
              label="Cor"
              value={formData.cor}
              onChange={(cor) => setFormData({ ...formData, cor })}
              disabled={saving}
            />

            <Input
              label="Descrição (opcional)"
              type="text"
              placeholder="Descrição da categoria"
              value={formData.descricao}
              onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
              disabled={saving}
            />

            <div className="flex gap-2">
              <Button
                variant="primary"
                onClick={handleCreate}
                disabled={saving || !formData.nome.trim()}
                className="flex-1"
              >
                {saving ? 'Salvando...' : 'Criar Categoria'}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setShowCreateForm(false)
                  setFormData({ nome: '', cor: '#3B82F6', descricao: '' })
                }}
                disabled={saving}
              >
                Cancelar
              </Button>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {categorias
          .filter(cat => cat.ativa)
          .map((categoria) => (
            <Card key={categoria.id}>
              {editingId === categoria.id ? (
                <div className="space-y-2.5">
                  <Input
                    label="Nome"
                    type="text"
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    required
                    disabled={saving}
                  />

                  <ColorPicker
                    label="Cor"
                    value={formData.cor}
                    onChange={(cor) => setFormData({ ...formData, cor })}
                    disabled={saving}
                  />

                  <Input
                    label="Descrição"
                    type="text"
                    value={formData.descricao}
                    onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                    disabled={saving}
                  />

                  <div className="flex gap-2">
                    <Button
                      variant="primary"
                      onClick={() => handleUpdate(categoria.id)}
                      disabled={saving || !formData.nome.trim()}
                      className="flex-1"
                    >
                      {saving ? 'Salvando...' : 'Salvar'}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={cancelEdit}
                      disabled={saving}
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <div
                        className="w-5 h-5 rounded-full border border-gray-300 flex-shrink-0"
                        style={{ backgroundColor: categoria.cor }}
                      />
                      <h3 className="font-semibold text-xs text-gray-900 truncate">{categoria.nome}</h3>
                    </div>
                    <div className="flex gap-1 flex-shrink-0 ml-2">
                      <button
                        type="button"
                        onClick={() => startEdit(categoria)}
                        className="p-1 text-gray-500 hover:text-blue-600"
                        title="Editar"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(categoria.id)}
                        className="p-1 text-gray-500 hover:text-red-600"
                        title="Excluir"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  {categoria.descricao && (
                    <p className="text-[10px] text-gray-600 mb-1.5 line-clamp-2">{categoria.descricao}</p>
                  )}
                  <div className="text-[10px] text-gray-500">
                    Cor: <code className="bg-gray-100 px-1 rounded text-[10px]">{categoria.cor}</code>
                  </div>
                </>
              )}
            </Card>
          ))}
      </div>

      {categorias.filter(cat => cat.ativa).length === 0 && (
        <Card>
          <div className="text-center py-6">
            <p className="text-xs text-gray-600 mb-3">Nenhuma categoria cadastrada</p>
            <Button
              variant="primary"
              onClick={() => setShowCreateForm(true)}
              className="flex items-center gap-2 mx-auto"
            >
              <Plus size={20} />
              Criar Primeira Categoria
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}

