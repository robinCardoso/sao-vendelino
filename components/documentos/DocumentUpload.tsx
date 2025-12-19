'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { DocumentoTipo } from '@/types'
import Button from '@/components/ui/button'
import Input from '@/components/ui/input'
import Select from '@/components/ui/select'
import { Upload, X, FileText, Image as ImageIcon } from 'lucide-react'
import Card from '@/components/ui/card'

interface DocumentUploadProps {
  onUploadComplete?: () => void
  onCancel?: () => void
}

const tiposDocumento = [
  { value: 'ata', label: 'Ata' },
  { value: 'alvara', label: 'Alvará' },
  { value: 'seguro', label: 'Seguro' },
  { value: 'contrato', label: 'Contrato' },
  { value: 'outros', label: 'Outros' },
]

export default function DocumentUpload({
  onUploadComplete,
  onCancel,
}: DocumentUploadProps) {
  const [nome, setNome] = useState('')
  const [tipoDocumento, setTipoDocumento] = useState<DocumentoTipo>('outros')
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validar tamanho (máximo 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('Arquivo muito grande. Tamanho máximo: 10MB')
      return
    }

    // Validar tipo
    const isPDF = file.type === 'application/pdf'
    const isImage = file.type.startsWith('image/')
    
    if (!isPDF && !isImage) {
      setError('Tipo de arquivo não suportado. Use PDF ou imagem.')
      return
    }

    setArquivo(file)
    setError(null)

    // Gerar preview para imagens
    if (isImage) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    } else {
      setPreview(null)
    }
  }

  const handleUpload = async () => {
    if (!arquivo || !nome.trim()) {
      setError('Preencha o nome e selecione um arquivo')
      return
    }

    setUploading(true)
    setError(null)

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        throw new Error('Usuário não autenticado')
      }

      // Determinar tipo de arquivo
      const isPDF = arquivo.type === 'application/pdf'
      const tipoArquivo = isPDF ? 'pdf' : 'imagem'

      // Gerar nome único para o arquivo
      const fileExt = arquivo.name.split('.').pop()
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
      const filePath = `documentos/${tipoDocumento}/${fileName}`

      // Upload para Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('documentos')
        .upload(filePath, arquivo, {
          cacheControl: '3600',
          upsert: false,
        })

      if (uploadError) {
        throw uploadError
      }

      // Obter URL (pública se bucket for público, senão usar signed URL)
      // Para buckets privados, vamos usar signed URL com expiração de 1 ano
      let arquivoUrl: string
      
      // Tentar obter URL pública primeiro
      const { data: urlData } = supabase.storage
        .from('documentos')
        .getPublicUrl(filePath)

      if (urlData?.publicUrl) {
        arquivoUrl = urlData.publicUrl
      } else {
        // Se não for público, gerar signed URL (válida por 1 ano)
        const { data: signedUrlData, error: signedUrlError } = await supabase.storage
          .from('documentos')
          .createSignedUrl(filePath, 31536000) // 1 ano em segundos

        if (signedUrlError || !signedUrlData?.signedUrl) {
          throw new Error('Erro ao obter URL do arquivo')
        }
        arquivoUrl = signedUrlData.signedUrl
      }

      // Criar registro no banco
      const { error: dbError } = await supabase
        .schema('api')
        .from('documentos')
        .insert({
          nome: nome.trim(),
          tipo: tipoArquivo,
          tipo_documento: tipoDocumento,
          arquivo_url: arquivoUrl,
          tamanho: arquivo.size,
          mime_type: arquivo.type,
          uploaded_by: user.id,
        })

      if (dbError) {
        throw dbError
      }

      // Limpar formulário
      setNome('')
      setTipoDocumento('outros')
      setArquivo(null)
      setPreview(null)
      
      if (onUploadComplete) {
        onUploadComplete()
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao fazer upload do documento')
    } finally {
      setUploading(false)
    }
  }

  const handleRemoveFile = () => {
    setArquivo(null)
    setPreview(null)
    setError(null)
  }

  return (
    <Card className="p-3 sm:p-4">
      <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">
        Novo Documento
      </h3>

      <div className="space-y-3 sm:space-y-4">
        <div>
          <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5">
            Nome do Documento
          </label>
          <Input
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex: Ata de Reunião - Janeiro 2025"
            disabled={uploading}
            className="text-sm sm:text-base py-2.5"
          />
        </div>

        <div>
          <Select
            label="Tipo de Documento"
            value={tipoDocumento}
            onChange={(e) => setTipoDocumento(e.target.value as DocumentoTipo)}
            disabled={uploading}
            options={tiposDocumento}
          />
        </div>

        <div>
          <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5">
            Arquivo (PDF ou Imagem - máx. 10MB)
          </label>
          {!arquivo ? (
            <label className="flex flex-col items-center justify-center w-full h-28 sm:h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 active:bg-gray-200 transition-colors touch-manipulation">
              <div className="flex flex-col items-center justify-center pt-4 sm:pt-5 pb-4 sm:pb-6 px-2">
                <Upload className="text-gray-400 mb-1.5 sm:mb-2" size={28} />
                <p className="text-xs sm:text-sm text-gray-500 text-center">
                  Clique para selecionar ou arraste o arquivo
                </p>
                <p className="text-[10px] sm:text-xs text-gray-400 mt-1">
                  PDF ou Imagem (máx. 10MB)
                </p>
              </div>
              <input
                type="file"
                className="hidden"
                accept=".pdf,image/*"
                onChange={handleFileSelect}
                disabled={uploading}
              />
            </label>
          ) : (
            <div className="border-2 border-gray-300 rounded-lg p-3 sm:p-4 bg-gray-50">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                  {arquivo.type === 'application/pdf' ? (
                    <FileText className="text-red-600 flex-shrink-0" size={20} />
                  ) : (
                    <ImageIcon className="text-blue-600 flex-shrink-0" size={20} />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">
                      {arquivo.name}
                    </p>
                    <p className="text-[10px] sm:text-xs text-gray-500">
                      {(arquivo.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleRemoveFile}
                  className="p-1.5 text-gray-400 hover:text-gray-600 active:text-gray-700 transition-colors touch-manipulation flex-shrink-0"
                  disabled={uploading}
                >
                  <X size={18} />
                </button>
              </div>
              {preview && (
                <div className="mt-3">
                  <img
                    src={preview}
                    alt="Preview"
                    className="max-w-full max-h-40 sm:max-h-48 rounded-lg object-contain"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {error && (
          <div className="p-2.5 sm:p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-xs sm:text-sm text-red-600">{error}</p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2">
          <Button
            onClick={handleUpload}
            disabled={uploading || !arquivo || !nome.trim()}
            className="flex-1 w-full sm:w-auto py-2.5 text-sm sm:text-base"
            size="md"
          >
            {uploading ? 'Enviando...' : 'Enviar Documento'}
          </Button>
          {onCancel && (
            <Button
              onClick={onCancel}
              variant="outline"
              disabled={uploading}
              className="w-full sm:w-auto py-2.5 text-sm sm:text-base"
              size="md"
            >
              Cancelar
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}

