import { format as formatDate } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export function formatDateBR(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  return formatDate(dateObj, "dd/MM/yyyy", { locale: ptBR })
}

export function formatDateTimeBR(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  return formatDate(dateObj, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
}

export function formatTimeBR(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  return formatDate(dateObj, "HH:mm", { locale: ptBR })
}

