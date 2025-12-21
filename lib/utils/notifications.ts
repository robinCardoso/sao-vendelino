import { createNotification } from '@/lib/supabase/queries/notificacoes'

/**
 * Create a transaction notification
 */
export async function createTransactionNotification(
  userId: string,
  transactionId: string,
  action: 'created' | 'approved' | 'rejected',
  description?: string
) {
  const titulo = 
    action === 'created' ? 'Nova transação criada' :
    action === 'approved' ? 'Transação aprovada' :
    'Transação rejeitada'
    
  const mensagem = 
    action === 'created' ? `Uma nova transação foi criada: ${description || 'Sem descrição'}` :
    action === 'approved' ? `Sua transação foi aprovada: ${description || 'Sem descrição'}` :
    `Sua transação foi rejeitada: ${description || 'Sem descrição'}`
    
  const link = `/transacoes/${transactionId}`
  
  return createNotification(userId, 'transacao', titulo, mensagem, link)
}

/**
 * Create a transfer notification
 */
export async function createTransferNotification(
  userId: string,
  transferId: string,
  action: 'created' | 'approved' | 'rejected',
  description?: string
) {
  const titulo = 
    action === 'created' ? 'Nova transferência criada' :
    action === 'approved' ? 'Transferência aprovada' :
    'Transferência rejeitada'
    
  const mensagem = 
    action === 'created' ? `Uma nova transferência foi criada: ${description || 'Sem descrição'}` :
    action === 'approved' ? `Sua transferência foi aprovada: ${description || 'Sem descrição'}` :
    `Sua transferência foi rejeitada: ${description || 'Sem descrição'}`
    
  const link = `/transferencias/${transferId}`
  
  return createNotification(userId, 'transferencia', titulo, mensagem, link)
}

/**
 * Create an event notification
 */
export async function createEventNotification(
  userId: string,
  eventId: string,
  eventName: string,
  action: 'created' | 'updated' | 'cancelled'
) {
  const titulo = 
    action === 'created' ? 'Novo evento criado' :
    action === 'updated' ? 'Evento atualizado' :
    'Evento cancelado'
    
  const mensagem = 
    action === 'created' ? `Um novo evento foi criado: ${eventName}` :
    action === 'updated' ? `O evento foi atualizado: ${eventName}` :
    `O evento foi cancelado: ${eventName}`
    
  const link = `/eventos/${eventId}`
  
  return createNotification(userId, 'evento', titulo, mensagem, link)
}

/**
 * Create a system notification
 */
export async function createSystemNotification(
  userId: string,
  title: string,
  message: string,
  link?: string
) {
  return createNotification(userId, 'sistema', title, message, link)
}

/**
 * Create a bulk notification for multiple users
 */
export async function createBulkNotification(
  userIds: string[],
  tipo: string,
  titulo: string,
  mensagem: string,
  link?: string
) {
  const promises = userIds.map(userId => 
    createNotification(userId, tipo, titulo, mensagem, link)
  )
  
  return Promise.all(promises)
}