'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { getNotifications, markNotificationAsRead, markAllNotificationsAsRead, deleteNotification } from '@/lib/supabase/queries/notificacoes'
import { Notification } from '@/types'
import { formatDistanceToNow, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Bell, CheckCircle, XCircle, Trash2, ExternalLink } from 'lucide-react'
import Card from '@/components/ui/card'

export default function NotificacoesPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'todas' | 'nao_lidas' | 'lidas'>('todas')
  const router = useRouter()
  const supabase = createClient()

  // Get user session
  const [userId, setUserId] = useState<string | null>(null)
  
  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
      } else {
        router.push('/login')
      }
    }
    
    getUser()
  }, [router, supabase])

  // Fetch notifications
  useEffect(() => {
    if (!userId) return
    
    const fetchNotifications = async () => {
      try {
        const allNotifications = await getNotifications(userId)
        setNotifications(allNotifications)
      } catch (error) {
        console.error('Error fetching notifications:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchNotifications()
    
    // Set up real-time subscription
    const channel = supabase
      .channel('notifications-page-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notificacoes',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          const newNotification = payload.new as Notification
          setNotifications(prev => [newNotification, ...prev])
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notificacoes',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          const updatedNotification = payload.new as Notification
          setNotifications(prev => 
            prev.map(n => n.id === updatedNotification.id ? updatedNotification : n)
          )
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'notificacoes',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          setNotifications(prev => 
            prev.filter(n => n.id !== payload.old.id)
          )
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId])

  const filteredNotifications = notifications.filter(notification => {
    if (filter === 'nao_lidas') return !notification.lida
    if (filter === 'lidas') return notification.lida
    return true
  })

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await markNotificationAsRead(notificationId)
      
      // Update local state
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId ? { ...n, lida: true } : n
        )
      )
    } catch (error) {
      console.error('Error marking notification as read:', error)
    }
  }

  const handleMarkAllAsRead = async () => {
    if (!userId) return
    
    try {
      await markAllNotificationsAsRead(userId)
      
      // Update local state
      setNotifications(prev => 
        prev.map(n => ({ ...n, lida: true }))
      )
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
    }
  }

  const handleDelete = async (notificationId: string) => {
    try {
      await deleteNotification(notificationId)
      
      // Update local state
      setNotifications(prev => 
        prev.filter(n => n.id !== notificationId)
      )
    } catch (error) {
      console.error('Error deleting notification:', error)
    }
  }

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.lida) {
      handleMarkAsRead(notification.id)
    }
    
    if (notification.link) {
      router.push(notification.link)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-12 px-2">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
          <p className="mt-2 text-gray-600 text-sm">Carregando notificações...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-2 py-6 sm:px-4">
      <div className="mb-6 px-2 sm:px-0">
        <h1 className="text-2xl font-bold text-gray-900">Notificações</h1>
        <p className="text-gray-600 text-sm">Gerencie todas as suas notificações</p>
      </div>

      <Card className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          <div className="flex space-x-1 sm:space-x-2">
            <button
              onClick={() => setFilter('todas')}
              className={`px-2 py-1 text-xs sm:px-3 sm:py-1.5 sm:text-sm rounded-full ${
                filter === 'todas'
                  ? 'bg-blue-100 text-blue-800 font-medium'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Todas
            </button>
            <button
              onClick={() => setFilter('nao_lidas')}
              className={`px-2 py-1 text-xs sm:px-3 sm:py-1.5 sm:text-sm rounded-full ${
                filter === 'nao_lidas'
                  ? 'bg-yellow-100 text-yellow-800 font-medium'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Não lidas
            </button>
            <button
              onClick={() => setFilter('lidas')}
              className={`px-2 py-1 text-xs sm:px-3 sm:py-1.5 sm:text-sm rounded-full ${
                filter === 'lidas'
                  ? 'bg-green-100 text-green-800 font-medium'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Lidas
            </button>
          </div>
          
          {filteredNotifications.some(n => !n.lida) && (
            <button
              onClick={handleMarkAllAsRead}
              className="flex items-center text-xs sm:text-sm text-blue-600 hover:text-blue-800"
            >
              <CheckCircle size={14} className="mr-1 sm:size-16" />
              <span className="hidden xs:inline">Marcar todas como lidas</span>
              <span className="xs:hidden">Marcar todas</span>
            </button>
          )}
        </div>
      </Card>

      {filteredNotifications.length === 0 ? (
        <Card>
          <div className="text-center py-8 sm:py-12">
            <Bell size={32} className="mx-auto text-gray-300 sm:size-48" />
            <h3 className="mt-4 text-base sm:text-lg font-medium text-gray-900">Nenhuma notificação</h3>
            <p className="mt-1 text-gray-500 text-sm sm:text-base px-2">
              {filter === 'todas'
                ? 'Você não tem nenhuma notificação no momento.'
                : filter === 'nao_lidas'
                ? 'Você não tem notificações não lidas.'
                : 'Você não tem notificações lidas.'}
            </p>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((notification) => (
            <Card 
              key={notification.id} 
              className={`cursor-pointer transition-all hover:shadow-md ${
                !notification.lida ? 'border-l-4 border-l-blue-500 bg-blue-50' : ''
              }`}
              onClick={() => handleNotificationClick(notification)}
            >
              <div className="flex justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-start">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 truncate text-sm sm:text-base">
                        {notification.titulo}
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-600 mt-1">
                        {notification.mensagem}
                      </p>
                      <div className="flex flex-wrap items-center mt-2 gap-1">
                        <span className="text-xs text-gray-400">
                          {formatDistanceToNow(parseISO(notification.created_at), { 
                            addSuffix: true, 
                            locale: ptBR 
                          })}
                        </span>
                        {notification.tipo && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            {notification.tipo}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex space-x-1 ml-2 sm:ml-4 flex-shrink-0">
                  {!notification.lida ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleMarkAsRead(notification.id)
                      }}
                      className="p-1 sm:p-2 text-gray-500 hover:text-green-600 rounded-full hover:bg-green-50"
                      title="Marcar como lida"
                    >
                      <CheckCircle size={16} className="sm:size-18" />
                    </button>
                  ) : (
                    <span className="p-1 sm:p-2 text-green-600" title="Lida">
                      <CheckCircle size={16} className="sm:size-18" />
                    </span>
                  )}
                  
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDelete(notification.id)
                    }}
                    className="p-1 sm:p-2 text-gray-500 hover:text-red-600 rounded-full hover:bg-red-50"
                    title="Excluir"
                  >
                    <Trash2 size={16} className="sm:size-18" />
                  </button>
                  
                  {notification.link && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        router.push(notification.link!)
                      }}
                      className="p-1 sm:p-2 text-gray-500 hover:text-blue-600 rounded-full hover:bg-blue-50"
                      title="Ir para"
                    >
                      <ExternalLink size={16} className="sm:size-18" />
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}