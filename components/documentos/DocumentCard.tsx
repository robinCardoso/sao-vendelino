'use client'

import { Documento, DocumentoTipo } from '@/types'
import Card from '@/components/ui/card'
import { FileText, Download, Share2, Eye, Calendar, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface DocumentCardProps {
  documento: Documento
  onView?: (documento: Documento) => void
  onDownload?: (documento: Documento) => void
  onShare?: (documento: Documento) => void
  onDeleteComplete?: () => void
  showDelete?: boolean
}

const tipoDocumentoLabels: Record<DocumentoTipo, string> = {
  ata: 'Ata',
  alvara: 'Alvará',
  seguro: 'Seguro',
  contrato: 'Contrato',
  outros: 'Outros',
}

const tipoDocumentoColors: Record<DocumentoTipo, string> = {
  ata: 'bg-blue-100 text-blue-800',
  alvara: 'bg-green-100 text-green-800',
  seguro: 'bg-yellow-100 text-yellow-800',
  contrato: 'bg-purple-100 text-purple-800',
  outros: 'bg-gray-100 text-gray-800',
}

export default function DocumentCard({
  documento,
  onView,
  onDownload,
  onShare,
  onDeleteComplete,
  showDelete = true,
}: DocumentCardProps) {
  const [deleting, setDeleting] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const formatFileSize = (bytes?: number | null) => {
    if (!bytes) return 'N/A'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const handleDownload = (e: React.MouseEvent) => {
    e.preventDefault()
    if (onDownload) {
      onDownload(documento)
    } else {
      // Download padrão
      window.open(documento.arquivo_url, '_blank')
    }
  }

  const handleShare = (e: React.MouseEvent) => {
    e.preventDefault()
    if (onShare) {
      onShare(documento)
    } else {
      // Compartilhar padrão
      if (navigator.share) {
        navigator.share({
          title: documento.nome,
          text: `Documento: ${documento.nome}`,
          url: documento.arquivo_url,
        }).catch(() => {
          // Fallback: copiar URL
          navigator.clipboard.writeText(documento.arquivo_url)
          alert('Link copiado para a área de transferência!')
        })
      } else {
        // Fallback: copiar URL
        navigator.clipboard.writeText(documento.arquivo_url)
        alert('Link copiado para a área de transferência!')
      }
    }
  }

  const handleView = (e: React.MouseEvent) => {
    e.preventDefault()
    if (onView) {
      onView(documento)
    }
  }

  const handleDelete = async () => {
    if (!showConfirm) {
      setShowConfirm(true)
      return
    }

    setDeleting(true)

    try {
      const supabase = createClient()

      // Soft delete no banco
      const { error: dbError } = await supabase
        .schema('api')
        .from('documentos')
        .update({
          excluido: true,
          deleted_at: new Date().toISOString(),
        })
        .eq('id', documento.id)

      if (dbError) {
        throw dbError
      }

      // Opcional: Excluir arquivo do storage também
      try {
        const url = new URL(documento.arquivo_url)
        const pathParts = url.pathname.split('/')
        const bucketIndex = pathParts.findIndex(part => part === 'documentos')
        
        if (bucketIndex !== -1) {
          const filePath = pathParts.slice(bucketIndex + 1).join('/')
          
          const { error: storageError } = await supabase.storage
            .from('documentos')
            .remove([filePath])

          if (storageError && !storageError.message.includes('not found')) {
            console.warn('Erro ao excluir arquivo do storage:', storageError)
          }
        }
      } catch (storageErr) {
        console.warn('Erro ao processar exclusão do storage:', storageErr)
      }

      if (onDeleteComplete) {
        onDeleteComplete()
      }
    } catch (error: any) {
      alert(`Erro ao excluir documento: ${error.message}`)
    } finally {
      setDeleting(false)
      setShowConfirm(false)
    }
  }

  return (
    <Card className="p-3 sm:p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-2.5">
        <div className="flex items-start gap-2 flex-1 min-w-0">
          <FileText className="text-primary-600 flex-shrink-0 mt-0.5" size={18} />
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm sm:text-base text-gray-900 line-clamp-2 leading-tight">
              {documento.nome}
            </h3>
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-medium ${tipoDocumentoColors[documento.tipo_documento]}`}
              >
                {tipoDocumentoLabels[documento.tipo_documento]}
              </span>
              {documento.tipo === 'pdf' && (
                <span className="px-2 py-0.5 bg-red-100 text-red-800 rounded-full text-[10px] sm:text-xs font-medium">
                  PDF
                </span>
              )}
              {documento.tipo === 'imagem' && (
                <span className="px-2 py-0.5 bg-pink-100 text-pink-800 rounded-full text-[10px] sm:text-xs font-medium">
                  Imagem
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px] sm:text-xs text-gray-500 mb-3">
        <div className="flex items-center gap-1">
          <Calendar size={11} />
          <span className="truncate">
            {format(new Date(documento.created_at), "dd/MM/yyyy 'às' HH:mm", {
              locale: ptBR,
            })}
          </span>
        </div>
        {documento.tamanho && (
          <span className="flex-shrink-0 ml-2">{formatFileSize(documento.tamanho)}</span>
        )}
      </div>

      {showConfirm ? (
        <div className="flex gap-2">
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="flex-1 px-3 py-2 bg-red-600 text-white rounded-lg text-xs font-medium hover:bg-red-700 active:bg-red-800 transition-colors disabled:opacity-50 touch-manipulation"
          >
            {deleting ? 'Excluindo...' : 'Confirmar'}
          </button>
          <button
            onClick={() => setShowConfirm(false)}
            disabled={deleting}
            className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-200 active:bg-gray-300 transition-colors disabled:opacity-50 touch-manipulation"
          >
            Cancelar
          </button>
        </div>
      ) : (
        <div className="flex gap-1.5 sm:gap-2 items-center">
          <button
            onClick={handleView}
            className="flex-1 flex items-center justify-center gap-1 px-2.5 sm:px-3 py-2 bg-primary-600 text-white rounded-lg text-xs font-medium hover:bg-primary-700 active:bg-primary-800 transition-colors touch-manipulation"
          >
            <Eye size={14} />
            <span className="hidden sm:inline">Visualizar</span>
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center justify-center p-2 sm:px-3 sm:py-2 bg-gray-100 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-200 active:bg-gray-300 transition-colors touch-manipulation"
            title="Baixar"
          >
            <Download size={14} />
          </button>
          <button
            onClick={handleShare}
            className="flex items-center justify-center p-2 sm:px-3 sm:py-2 bg-gray-100 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-200 active:bg-gray-300 transition-colors touch-manipulation"
            title="Compartilhar"
          >
            <Share2 size={14} />
          </button>
          {showDelete && (
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 active:bg-red-100 rounded-lg transition-colors disabled:opacity-50 touch-manipulation"
              title="Excluir documento"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      )}
    </Card>
  )
}

