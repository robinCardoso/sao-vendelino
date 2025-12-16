'use client'

import { useState } from 'react'
import { categoriaColors, getColorsByGroup, type ColorOption } from '@/lib/utils/colors'
import { X } from 'lucide-react'

interface ColorPickerProps {
  value: string
  onChange: (color: string) => void
  label?: string
  disabled?: boolean
}

export default function ColorPicker({
  value,
  onChange,
  label = 'Cor',
  disabled = false,
}: ColorPickerProps) {
  const [showPicker, setShowPicker] = useState(false)
  const colorsByGroup = getColorsByGroup()
  const selectedColor = categoriaColors.find(c => c.value === value)

  return (
    <div>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label}
        </label>
      )}

      {/* Botão para abrir o seletor */}
      <button
        type="button"
        onClick={() => setShowPicker(true)}
        disabled={disabled}
        className="flex items-center gap-3 w-full px-4 py-3 border border-gray-300 rounded-lg hover:border-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition bg-white disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <div
          className="w-10 h-10 rounded-lg border-2 border-gray-300 shadow-sm flex-shrink-0"
          style={{ backgroundColor: value }}
        />
        <div className="flex-1 text-left">
          <p className="text-sm font-medium text-gray-900">
            {selectedColor?.name || 'Selecione uma cor'}
          </p>
          <p className="text-xs text-gray-500">{value}</p>
        </div>
      </button>

      {/* Modal/Popover de seleção de cores */}
      {showPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Selecionar Cor</h3>
              <button
                type="button"
                onClick={() => setShowPicker(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            {/* Preview da cor selecionada */}
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <div
                  className="w-16 h-16 rounded-lg border-2 border-gray-300 shadow-sm"
                  style={{ backgroundColor: value }}
                />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {selectedColor?.name || 'Cor selecionada'}
                  </p>
                  <p className="text-xs text-gray-500">{value}</p>
                </div>
              </div>
            </div>

            {/* Paleta de cores */}
            <div className="p-4 space-y-4">
              {/* Cores Quentes */}
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Cores Quentes</p>
                <div className="grid grid-cols-7 gap-2">
                  {colorsByGroup.quente.map((color) => (
                    <button
                      key={color.value}
                      type="button"
                      onClick={() => {
                        onChange(color.value)
                        setShowPicker(false)
                      }}
                      className={`w-10 h-10 rounded-lg border-2 transition-all hover:scale-110 ${
                        value === color.value
                          ? 'border-gray-900 ring-2 ring-offset-2 ring-primary-500'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                      style={{ backgroundColor: color.value }}
                      title={color.name}
                      disabled={disabled}
                    />
                  ))}
                </div>
              </div>

              {/* Cores Neutras */}
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Cores Neutras</p>
                <div className="grid grid-cols-7 gap-2">
                  {colorsByGroup.neutra.map((color) => (
                    <button
                      key={color.value}
                      type="button"
                      onClick={() => {
                        onChange(color.value)
                        setShowPicker(false)
                      }}
                      className={`w-10 h-10 rounded-lg border-2 transition-all hover:scale-110 ${
                        value === color.value
                          ? 'border-gray-900 ring-2 ring-offset-2 ring-primary-500'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                      style={{ backgroundColor: color.value }}
                      title={color.name}
                      disabled={disabled}
                    />
                  ))}
                </div>
              </div>

              {/* Cores Frias */}
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Cores Frias</p>
                <div className="grid grid-cols-7 gap-2">
                  {colorsByGroup.fria.map((color) => (
                    <button
                      key={color.value}
                      type="button"
                      onClick={() => {
                        onChange(color.value)
                        setShowPicker(false)
                      }}
                      className={`w-10 h-10 rounded-lg border-2 transition-all hover:scale-110 ${
                        value === color.value
                          ? 'border-gray-900 ring-2 ring-offset-2 ring-primary-500'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                      style={{ backgroundColor: color.value }}
                      title={color.name}
                      disabled={disabled}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-white border-t border-gray-200 px-4 py-3">
              <button
                type="button"
                onClick={() => setShowPicker(false)}
                className="w-full px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

