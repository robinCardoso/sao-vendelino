'use client'

import { Documento } from '@/types'
import { X, Download, Share2 } from 'lucide-react'
import { useEffect } from 'react'

interface DocumentViewerProps {
  documento: Documento | null
  onClose: () => void
}

export default function DocumentViewer({
  documento,
  onClose,
}: DocumentViewerProps) {
  useEffect(() => {
    if (documento) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [documento])

  if (!documento) return null

  const handleDownload = () => {
    window.open(documento.arquivo_url, '_blank')
  }

  const handleShare = async () => {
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
    <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[95vh] sm:max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-3 sm:p-4 border-b flex-shrink-0">
          <h2 className="text-sm sm:text-lg font-semibold text-gray-900 truncate flex-1 mr-2 sm:mr-4">
            {documento.nome}
          </h2>
          <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
            <button
              onClick={handleDownload}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 active:bg-gray-200 rounded-lg transition-colors touch-manipulation"
              title="Baixar"
            >
              <Download size={18} />
            </button>
            <button
              onClick={handleShare}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 active:bg-gray-200 rounded-lg transition-colors touch-manipulation"
              title="Compartilhar"
            >
              <Share2 size={18} />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 active:bg-gray-200 rounded-lg transition-colors touch-manipulation"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-2 sm:p-4">
          {documento.tipo === 'pdf' ? (
            <iframe
              src={documento.arquivo_url}
              className="w-full h-full min-h-[400px] sm:min-h-[500px] border-0 rounded-lg"
              title={documento.nome}
            />
          ) : documento.tipo === 'imagem' ? (
            <div className="flex items-center justify-center min-h-[300px] sm:min-h-[400px]">
              <img
                src={documento.arquivo_url}
                alt={documento.nome}
                className="max-w-full max-h-[60vh] sm:max-h-[70vh] object-contain rounded-lg"
              />
            </div>
          ) : (
            <div className="flex items-center justify-center h-full min-h-[300px]">
              <p className="text-sm sm:text-base text-gray-500">Tipo de arquivo não suportado para visualização</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

