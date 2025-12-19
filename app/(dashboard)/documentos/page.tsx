'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Documento, DocumentoTipo } from '@/types'
import DocumentCard from '@/components/documentos/DocumentCard'
import DocumentUpload from '@/components/documentos/DocumentUpload'
import DocumentViewer from '@/components/documentos/DocumentViewer'
import Select from '@/components/ui/select'
import Button from '@/components/ui/button'
import Input from '@/components/ui/input'
import { Plus, FileText, Search } from 'lucide-react'
// Tipos de documento disponíveis
const tiposDocumentoOptions = [
  { value: 'todos', label: 'Todos os tipos' },
  { value: 'ata', label: 'Ata' },
  { value: 'alvara', label: 'Alvará' },
  { value: 'seguro', label: 'Seguro' },
  { value: 'contrato', label: 'Contrato' },
  { value: 'outros', label: 'Outros' },
]

export default function DocumentosPage() {
  const [documentos, setDocumentos] = useState<Documento[]>([])
  const [documentosFiltrados, setDocumentosFiltrados] = useState<Documento[]>([])
  const [loading, setLoading] = useState(true)
  const [tipoFiltro, setTipoFiltro] = useState<DocumentoTipo | 'todos'>('todos')
  const [busca, setBusca] = useState('')
  const [showUpload, setShowUpload] = useState(false)
  const [documentoSelecionado, setDocumentoSelecionado] = useState<Documento | null>(null)

  const loadDocumentos = async () => {
    try {
      setLoading(true)
      const supabase = createClient()
      
      const filters: { tipo_documento?: DocumentoTipo } = {}
      if (tipoFiltro !== 'todos') {
        filters.tipo_documento = tipoFiltro
      }

      const { data, error } = await supabase
        .schema('api')
        .from('documentos')
        .select('*')
        .eq('excluido', false)
        .order('created_at', { ascending: false })

      if (error) throw error

      setDocumentos((data || []) as Documento[])
    } catch (error) {
      console.error('Erro ao carregar documentos:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDocumentos()
  }, [])

  // Filtrar documentos por tipo e busca
  useEffect(() => {
    let filtered = [...documentos]

    // Filtro por tipo
    if (tipoFiltro !== 'todos') {
      filtered = filtered.filter((doc) => doc.tipo_documento === tipoFiltro)
    }

    // Filtro por busca (nome)
    if (busca.trim()) {
      const buscaLower = busca.toLowerCase()
      filtered = filtered.filter((doc) =>
        doc.nome.toLowerCase().includes(buscaLower)
      )
    }

    setDocumentosFiltrados(filtered)
  }, [documentos, tipoFiltro, busca])

  const handleUploadComplete = () => {
    setShowUpload(false)
    loadDocumentos()
  }

  const handleView = (documento: Documento) => {
    setDocumentoSelecionado(documento)
  }

  const handleDownload = (documento: Documento) => {
    window.open(documento.arquivo_url, '_blank')
  }

  const handleShare = async (documento: Documento) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: documento.nome,
          text: `Documento: ${documento.nome}`,
          url: documento.arquivo_url,
        })
      } catch (error) {
        // Usuário cancelou ou erro
      }
    } else {
      // Fallback: copiar URL
      navigator.clipboard.writeText(documento.arquivo_url)
      alert('Link copiado para a área de transferência!')
    }
  }

  return (
    <div className="container mx-auto px-3 py-4 pb-20 max-w-7xl">
      {/* Header */}
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-3">
          <FileText className="text-primary-600 flex-shrink-0" size={22} />
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Documentos</h1>
        </div>
        <Button
          onClick={() => setShowUpload(!showUpload)}
          className="w-full flex items-center justify-center gap-2 py-2.5 text-sm sm:text-base"
          size="md"
        >
          <Plus size={18} />
          Novo Documento
        </Button>
      </div>

      {/* Filtros */}
      <div className="mb-4 space-y-3 bg-white rounded-lg shadow-sm p-3 sm:p-4">
        <div>
          <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5">
            Buscar documento
          </label>
          <div className="relative">
            <Search className="absolute left-2.5 sm:left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <Input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Digite o nome do documento..."
              className="pl-9 sm:pl-10 text-sm sm:text-base py-2.5"
            />
          </div>
        </div>
        <div>
          <Select
            label="Filtrar por tipo"
            value={tipoFiltro}
            onChange={(e) => setTipoFiltro(e.target.value as DocumentoTipo | 'todos')}
            options={tiposDocumentoOptions}
          />
        </div>
      </div>

      {/* Upload */}
      {showUpload && (
        <div className="mb-6">
          <DocumentUpload
            onUploadComplete={handleUploadComplete}
            onCancel={() => setShowUpload(false)}
          />
        </div>
      )}

      {/* Listagem */}
      {loading ? (
        <div className="text-center py-8 sm:py-12">
          <p className="text-sm sm:text-base text-gray-500">Carregando documentos...</p>
        </div>
      ) : documentosFiltrados.length === 0 ? (
        <div className="text-center py-8 sm:py-12 bg-white rounded-lg shadow p-4">
          <FileText className="mx-auto text-gray-400 mb-3 sm:mb-4" size={40} />
          <p className="text-sm sm:text-base text-gray-500 mb-2">Nenhum documento encontrado</p>
          <p className="text-xs sm:text-sm text-gray-400 px-2">
            {busca.trim() || tipoFiltro !== 'todos'
              ? `Nenhum documento encontrado com os filtros aplicados`
              : 'Comece adicionando seu primeiro documento'}
          </p>
        </div>
      ) : (
        <>
          <div className="mb-3 text-xs sm:text-sm text-gray-600 px-1">
            {documentosFiltrados.length} {documentosFiltrados.length === 1 ? 'documento encontrado' : 'documentos encontrados'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {documentosFiltrados.map((documento) => (
              <DocumentCard
                key={documento.id}
                documento={documento}
                onView={handleView}
                onDownload={handleDownload}
                onShare={handleShare}
                onDeleteComplete={loadDocumentos}
              />
            ))}
          </div>
        </>
      )}

      {/* Visualizador */}
      {documentoSelecionado && (
        <DocumentViewer
          documento={documentoSelecionado}
          onClose={() => setDocumentoSelecionado(null)}
        />
      )}
    </div>
  )
}
