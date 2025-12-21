'use client'

import { useState } from 'react'
import Card from '@/components/ui/card'
import Input from '@/components/ui/input'
import Button from '@/components/ui/button'
import { formatCurrency } from '@/lib/utils/format'
import { Edit2, Check, X, Eye } from 'lucide-react'

interface EditarParcelaInputProps {
  valorAtual: number
  onSalvar: (valor: number) => void
  onCancelar: () => void
}

function EditarParcelaInput({ valorAtual, onSalvar, onCancelar }: EditarParcelaInputProps) {
  const [valorInput, setValorInput] = useState(String(valorAtual).replace('.', ','))

  const handleSalvar = () => {
    const valorNumerico = parseFloat(valorInput.replace(/[^\d,]/g, '').replace(',', '.'))
    if (isNaN(valorNumerico) || valorNumerico <= 0) {
      alert('Valor inválido')
      return
    }
    onSalvar(valorNumerico)
  }

  return (
    <div className="space-y-2">
      <Input
        label="Valor"
        type="text"
        value={valorInput}
        onChange={(e) => {
          const { value } = e.target
          const cleaned = value.replace(/[^\d,]/g, '')
          setValorInput(cleaned)
        }}
        autoFocus
      />
      <div className="flex gap-2">
        <Button
          type="button"
          variant="primary"
          onClick={handleSalvar}
          className="flex-1"
          size="sm"
        >
          <Check size={16} className="mr-1" />
          Salvar
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={onCancelar}
          className="flex-1"
          size="sm"
        >
          <X size={16} className="mr-1" />
          Cancelar
        </Button>
      </div>
    </div>
  )
}

interface Parcela {
  numero: number
  valor: number
  dataVencimento: string
  editando?: boolean
}

interface ParcelasEditorProps {
  valorTotal: number
  numeroParcelas: number
  dataInicio: string
  onParcelasChange: (parcelas: Parcela[]) => void
  onCancel: () => void
  onConfirm: () => void
}

export default function ParcelasEditor({
  valorTotal,
  numeroParcelas,
  dataInicio,
  onParcelasChange,
  onCancel,
  onConfirm,
}: ParcelasEditorProps) {
  const [parcelas, setParcelas] = useState<Parcela[]>(() => {
    // Gerar parcelas iniciais
    const valorPorParcela = valorTotal / numeroParcelas
    const parcelasIniciais: Parcela[] = []
    
    // Validar se o valor total permite o número de parcelas
    const valorMinimoTotal = numeroParcelas * 1.00
    const valorMaximoTotal = numeroParcelas * 500000.00
    
    if (valorTotal < valorMinimoTotal) {
      // Não há erro aqui, apenas gerar as parcelas
      // O erro será mostrado quando tentar confirmar
    }
    
    for (let i = 1; i <= numeroParcelas; i++) {
      const data = new Date(dataInicio)
      data.setMonth(data.getMonth() + (i - 1))
      
      let valorParcela: number
      if (i === numeroParcelas) {
        // Última parcela pega o resto
        valorParcela = valorTotal - (valorPorParcela * (numeroParcelas - 1))
      } else {
        valorParcela = valorPorParcela
      }
      
      // Garantir que o valor mínimo seja respeitado (arredondar para cima se necessário)
      if (valorParcela < 1.00 && i < numeroParcelas) {
        valorParcela = 1.00
      }
      
      parcelasIniciais.push({
        numero: i,
        valor: valorParcela,
        dataVencimento: data.toISOString().split('T')[0],
        editando: false,
      })
    }
    
    return parcelasIniciais
  })

  const [mostrarParcelas, setMostrarParcelas] = useState(false)

  const calcularParcelasRestantes = (parcelaIndex: number, novoValor: number) => {
    const parcelasAtualizadas = [...parcelas]
    
    // Validar valor mínimo
    if (novoValor < 1.00) {
      return {
        parcelasAtualizadas: null,
        erro: 'O valor mínimo de cada parcela é R$ 1,00',
      }
    }
    
    // Validar valor máximo
    if (novoValor > 500000.00) {
      return {
        parcelasAtualizadas: null,
        erro: 'O valor máximo de cada parcela é R$ 500.000,00',
      }
    }
    
    // Calcular valores já usados
    let valorUsado = 0
    for (let i = 0; i < parcelaIndex; i++) {
      valorUsado += parcelasAtualizadas[i].valor
    }
    
    // Adicionar o novo valor da parcela sendo editada
    valorUsado += novoValor
    
    // Calcular valor restante
    const valorRestante = valorTotal - valorUsado
    const numeroParcelasRestantes = numeroParcelas - (parcelaIndex + 1)
    
    if (numeroParcelasRestantes <= 0) {
      return { parcelasAtualizadas, erro: null }
    }
    
    // Validar se o valor restante é suficiente
    if (valorRestante < 0) {
      return {
        parcelasAtualizadas: null,
        erro: `O valor ultrapassa o total disponível. Valor máximo para esta parcela: ${formatCurrency(valorTotal - (valorUsado - novoValor))}`,
      }
    }
    
    // Recalcular parcelas seguintes
    const valorPorParcela = valorRestante / numeroParcelasRestantes
    
    // Validar se as parcelas seguintes respeitam os limites
    for (let i = parcelaIndex + 1; i < numeroParcelas; i++) {
      let valorParcela: number
      if (i === numeroParcelas - 1) {
        // Última parcela pega o resto
        valorParcela = valorRestante - (valorPorParcela * (numeroParcelasRestantes - 1))
      } else {
        valorParcela = valorPorParcela
      }
      
      // Validar limites
      if (valorParcela < 1.00) {
        return {
          parcelasAtualizadas: null,
          erro: `Ao recalcular, a parcela ${i + 1} ficaria com valor menor que R$ 1,00. Ajuste o valor desta parcela.`,
        }
      }
      
      if (valorParcela > 500000.00) {
        return {
          parcelasAtualizadas: null,
          erro: `Ao recalcular, a parcela ${i + 1} ficaria com valor maior que R$ 500.000,00. Ajuste o valor desta parcela.`,
        }
      }
      
      parcelasAtualizadas[i].valor = valorParcela
    }
    
    return { parcelasAtualizadas, erro: null }
  }

  const handleEditarParcela = (index: number) => {
    const novasParcelas = parcelas.map((p, i) => ({
      ...p,
      editando: i === index,
    }))
    setParcelas(novasParcelas)
  }

  const handleSalvarParcela = (index: number, novoValor: number) => {
    const { parcelasAtualizadas, erro } = calcularParcelasRestantes(index, novoValor)
    
    if (erro) {
      alert(erro)
      return
    }
    
    if (parcelasAtualizadas) {
      parcelasAtualizadas[index].valor = novoValor
      parcelasAtualizadas[index].editando = false
      setParcelas(parcelasAtualizadas)
      onParcelasChange(parcelasAtualizadas)
    }
  }

  const handleCancelarEdicao = (index: number) => {
    const novasParcelas = parcelas.map((p, i) => ({
      ...p,
      editando: false,
    }))
    setParcelas(novasParcelas)
  }

  const handleDataVencimentoChange = (index: number, novaData: string) => {
    const novasParcelas = [...parcelas]
    novasParcelas[index].dataVencimento = novaData
    setParcelas(novasParcelas)
    onParcelasChange(novasParcelas)
  }

  const somaTotal = parcelas.reduce((acc, p) => acc + p.valor, 0)
  const diferenca = valorTotal - somaTotal

  return (
    <Card className="p-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">
            Visualizar Parcelas
          </h3>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setMostrarParcelas(!mostrarParcelas)}
            className="flex items-center gap-2"
          >
            <Eye size={18} />
            {mostrarParcelas ? 'Ocultar' : 'Visualizar'}
          </Button>
        </div>

        {mostrarParcelas && (
          <>
            <div className="space-y-3">
              {parcelas.map((parcela, index) => (
                <div
                  key={parcela.numero}
                  className="border rounded-lg p-4 bg-gray-50"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-gray-700">
                      Parcela {parcela.numero}/{numeroParcelas}
                    </span>
                    {!parcela.editando && (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => handleEditarParcela(index)}
                        className="p-2"
                        size="sm"
                      >
                        <Edit2 size={16} />
                      </Button>
                    )}
                  </div>

                  {parcela.editando ? (
                    <EditarParcelaInput
                      valorAtual={parcela.valor}
                      onSalvar={(novoValor) => handleSalvarParcela(index, novoValor)}
                      onCancelar={() => handleCancelarEdicao(index)}
                    />
                  ) : (
                    <div className="space-y-2">
                      <div>
                        <p className="text-sm text-gray-500">Valor</p>
                        <p className="text-lg font-bold text-gray-900">
                          {formatCurrency(parcela.valor)}
                        </p>
                      </div>
                      <Input
                        label="Data de Vencimento"
                        type="date"
                        value={parcela.dataVencimento}
                        onChange={(e) => {
                          handleDataVencimentoChange(index, e.target.value)
                        }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="border-t pt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Soma das parcelas:</span>
                <span className="font-semibold">{formatCurrency(somaTotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Valor total:</span>
                <span className="font-semibold">{formatCurrency(valorTotal)}</span>
              </div>
              {Math.abs(diferenca) > 0.01 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Diferença:</span>
                  <span
                    className={`font-semibold ${
                      diferenca > 0 ? 'text-green-600' : 'text-red-600'
                    }`}
                  >
                    {formatCurrency(diferenca)}
                  </span>
                </div>
              )}
              
              {/* Validações de limites */}
              {parcelas.some(p => p.valor < 1.00) && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded text-xs">
                  ⚠️ Algumas parcelas têm valor menor que R$ 1,00 (mínimo permitido)
                </div>
              )}
              {parcelas.some(p => p.valor > 500000.00) && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded text-xs">
                  ⚠️ Algumas parcelas têm valor maior que R$ 500.000,00 (máximo permitido)
                </div>
              )}
              {numeroParcelas > 240 && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded text-xs">
                  ⚠️ Número máximo de parcelas é 240
                </div>
              )}
            </div>

            <div className="flex gap-4 pt-4">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onCancel}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={onConfirm}
                className="flex-1"
                disabled={
                  Math.abs(diferenca) > 0.01 ||
                  parcelas.some(p => p.valor < 1.00) ||
                  parcelas.some(p => p.valor > 500000.00) ||
                  numeroParcelas > 240
                }
              >
                Confirmar Parcelas
              </Button>
            </div>
          </>
        )}
      </div>
    </Card>
  )
}

