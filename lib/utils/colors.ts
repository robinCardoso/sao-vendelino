/**
 * Paleta de cores pré-definidas para categorias
 * Organizadas por temperatura: quentes, neutras, frias
 */

export interface ColorOption {
  value: string
  name: string
  group: 'quente' | 'neutra' | 'fria'
}

export const categoriaColors: ColorOption[] = [
  // Cores Quentes
  { value: '#EF4444', name: 'Vermelho', group: 'quente' },
  { value: '#DC2626', name: 'Vermelho Escuro', group: 'quente' },
  { value: '#F97316', name: 'Laranja', group: 'quente' },
  { value: '#EA580C', name: 'Laranja Escuro', group: 'quente' },
  { value: '#F59E0B', name: 'Âmbar', group: 'quente' },
  { value: '#D97706', name: 'Âmbar Escuro', group: 'quente' },
  { value: '#EAB308', name: 'Amarelo', group: 'quente' },
  { value: '#CA8A04', name: 'Amarelo Escuro', group: 'quente' },
  { value: '#F43F5E', name: 'Rosa', group: 'quente' },
  { value: '#E11D48', name: 'Rosa Escuro', group: 'quente' },
  { value: '#EC4899', name: 'Rosa Vibrante', group: 'quente' },
  { value: '#DB2777', name: 'Rosa Profundo', group: 'quente' },
  { value: '#F87171', name: 'Vermelho Claro', group: 'quente' },
  { value: '#FB923C', name: 'Laranja Claro', group: 'quente' },
  
  // Cores Neutras
  { value: '#6B7280', name: 'Cinza', group: 'neutra' },
  { value: '#4B5563', name: 'Cinza Escuro', group: 'neutra' },
  { value: '#9CA3AF', name: 'Cinza Claro', group: 'neutra' },
  { value: '#374151', name: 'Cinza Muito Escuro', group: 'neutra' },
  { value: '#78716C', name: 'Marrom', group: 'neutra' },
  { value: '#57534E', name: 'Marrom Escuro', group: 'neutra' },
  { value: '#A78BFA', name: 'Roxo Claro', group: 'neutra' },
  { value: '#8B5CF6', name: 'Roxo', group: 'neutra' },
  { value: '#7C3AED', name: 'Roxo Escuro', group: 'neutra' },
  { value: '#6D28D9', name: 'Roxo Profundo', group: 'neutra' },
  
  // Cores Frias
  { value: '#3B82F6', name: 'Azul', group: 'fria' },
  { value: '#2563EB', name: 'Azul Escuro', group: 'fria' },
  { value: '#1D4ED8', name: 'Azul Profundo', group: 'fria' },
  { value: '#60A5FA', name: 'Azul Claro', group: 'fria' },
  { value: '#10B981', name: 'Verde', group: 'fria' },
  { value: '#059669', name: 'Verde Escuro', group: 'fria' },
  { value: '#047857', name: 'Verde Profundo', group: 'fria' },
  { value: '#34D399', name: 'Verde Claro', group: 'fria' },
  { value: '#06B6D4', name: 'Ciano', group: 'fria' },
  { value: '#0891B2', name: 'Ciano Escuro', group: 'fria' },
  { value: '#0E7490', name: 'Ciano Profundo', group: 'fria' },
  { value: '#22D3EE', name: 'Ciano Claro', group: 'fria' },
  { value: '#14B8A6', name: 'Verde Água', group: 'fria' },
  { value: '#0D9488', name: 'Verde Água Escuro', group: 'fria' },
]

/**
 * Agrupa cores por temperatura
 */
export function getColorsByGroup() {
  return {
    quente: categoriaColors.filter(c => c.group === 'quente'),
    neutra: categoriaColors.filter(c => c.group === 'neutra'),
    fria: categoriaColors.filter(c => c.group === 'fria'),
  }
}

/**
 * Busca uma cor pelo valor
 */
export function getColorByName(value: string): ColorOption | undefined {
  return categoriaColors.find(c => c.value === value)
}

