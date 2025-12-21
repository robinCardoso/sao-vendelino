export type UserRole = 'presidente' | 'tesoureiro' | 'conselho'
export type ContaTipo = 'comunidade' | 'igreja' | 'evento' | 'projeto'
export type TransacaoTipo = 'receita' | 'despesa' | 'transferencia'
export type StatusEnum = 'pendente' | 'aprovado' | 'rejeitado'

export interface Conta {
  id: string
  nome: string
  tipo: ContaTipo
  saldo_atual: number
  descricao?: string
  ativa: boolean
  excluido?: boolean
  deleted_at?: string | null
  created_at: string
  updated_at: string
}

export interface Transacao {
  id: string
  conta_id: string
  tipo: TransacaoTipo
  valor: number
  descricao?: string
  categoria?: string
  data_transacao: string
  data_vencimento?: string | null
  data_pagamento?: string | null
  pago?: boolean
  parcela_numero?: number | null
  parcela_total?: number | null
  transacao_pai_id?: string | null
  valor_original?: number | null
  transferencia_id?: string
  evento_id?: string | null
  aprovado_por?: string
  status: StatusEnum
  created_by: string
  excluido?: boolean
  deleted_at?: string | null
  created_at: string
}

export interface Transferencia {
  id: string
  conta_origem_id: string
  conta_destino_id: string
  valor: number
  descricao?: string
  data_transferencia: string
  evento_id?: string | null
  aprovado_por?: string
  status: StatusEnum
  created_by: string
  excluido?: boolean
  deleted_at?: string | null
  created_at: string
}

export interface Evento {
  id: string
  nome: string
  data_evento: string
  descricao?: string
  status: EventoStatus
  created_by: string
  excluido?: boolean
  deleted_at?: string | null
  created_at: string
  updated_at: string
  // Campos calculados
  receitas_total?: number
  despesas_total?: number
  saldo?: number
}

export interface Categoria {
  id: string
  nome: string
  cor: string
  descricao?: string
  ativo: boolean
  excluido?: boolean
  deleted_at?: string | null
  created_by: string
  created_at: string
}

export type MovimentacaoTipoAcao = 'criar' | 'atualizar' | 'excluir' | 'aprovar' | 'rejeitar'
export type MovimentacaoEntidadeTipo = 'conta' | 'transacao' | 'transferencia' | 'categoria' | 'documento' | 'fechamento' | 'evento'
export type EventoStatus = 'planejamento' | 'em_andamento' | 'concluido' | 'cancelado'
export type DocumentoTipo = 'ata' | 'alvara' | 'seguro' | 'contrato' | 'outros'
export type DocumentoTipoArquivo = 'pdf' | 'imagem'

export interface Movimentacao {
  id: string
  user_id: string
  tipo_acao: MovimentacaoTipoAcao
  entidade_tipo: MovimentacaoEntidadeTipo
  entidade_id: string | null
  descricao: string
  dados_anteriores?: Record<string, any> | null
  dados_novos?: Record<string, any> | null
  ip_address?: string | null
  user_agent?: string | null
  excluido?: boolean
  deleted_at?: string | null
  created_at: string
  // Relacionamentos
  user?: {
    email?: string
    nome?: string
  }
}

export interface Documento {
  id: string
  nome: string
  tipo: DocumentoTipoArquivo
  tipo_documento: DocumentoTipo
  arquivo_url: string
  categoria?: string
  conta_id?: string | null
  transacao_id?: string | null
  tamanho?: number | null
  mime_type?: string | null
  uploaded_by: string
  excluido?: boolean
  deleted_at?: string | null
  created_at: string
  // Relacionamentos
  uploaded_by_user?: {
    email?: string
    nome?: string
  }
}

export interface Notification {
  id: string
  user_id: string
  tipo: string
  titulo: string
  mensagem: string
  lida: boolean
  link?: string
  excluido?: boolean
  deleted_at?: string | null
  created_at: string
}

