import { createClient } from '@/lib/supabase/client'
import { Notification } from '@/types'

export async function getNotifications(userId: string): Promise<Notification[]> {
  const supabase = createClient()
  
  const { data, error } = await supabase
    .schema('api')
    .from('notificacoes')
    .select('*')
    .eq('user_id', userId)
    .eq('excluido', false)
    .order('created_at', { ascending: false })
  if (error) {
    console.error('Error fetching notifications:', error)
    throw new Error('Failed to fetch notifications')
  }
  
  return data as Notification[]
}

export async function getUnreadNotificationsCount(userId: string): Promise<number> {
  const supabase = createClient()
  
  const { count, error } = await supabase
    .schema('api')
    .from('notificacoes')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('lida', false)
    .eq('excluido', false)
  
  if (error) {
    console.error('Error fetching unread notifications count:', error)
    throw new Error('Failed to fetch unread notifications count')
  }
  
  return count || 0
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  const supabase = createClient()
  
  const { error } = await supabase
    .schema('api')
    .from('notificacoes')
    .update({ lida: true })
    .eq('id', notificationId)
  
  if (error) {
    console.error('Error marking notification as read:', error)
    throw new Error('Failed to mark notification as read')
  }
}

export async function markAllNotificationsAsRead(userId: string): Promise<void> {
  const supabase = createClient()
  
  const { error } = await supabase
    .schema('api')
    .from('notificacoes')
    .update({ lida: true })
    .eq('user_id', userId)
    .eq('lida', false)
  
  if (error) {
    console.error('Error marking all notifications as read:', error)
    throw new Error('Failed to mark all notifications as read')
  }
}

export async function deleteNotification(notificationId: string): Promise<void> {
  const supabase = createClient()
  
  const { error } = await supabase
    .schema('api')
    .from('notificacoes')
    .update({ excluido: true, deleted_at: new Date().toISOString() })
    .eq('id', notificationId)
  
  if (error) {
    console.error('Error deleting notification:', error)
    throw new Error('Failed to delete notification')
  }
}

export async function createNotification(
  userId: string,
  tipo: string,
  titulo: string,
  mensagem: string,
  link?: string
): Promise<void> {
  const supabase = createClient()
  
  const { error } = await supabase
    .schema('api')
    .from('notificacoes')
    .insert({
      user_id: userId,
      tipo,
      titulo,
      mensagem,
      link,
      lida: false,
      excluido: false
    })
  
  if (error) {
    console.error('Error creating notification:', error)
    throw new Error('Failed to create notification')
  }
}