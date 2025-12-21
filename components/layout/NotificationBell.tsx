'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Bell, CheckCircle, XCircle, ExternalLink } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { getUnreadNotificationsCount, getNotifications, markNotificationAsRead, markAllNotificationsAsRead } from '@/lib/supabase/queries/notificacoes'
import { Notification } from '@/types'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface NotificationBellProps {
  userId: string
}

export default function NotificationBell({ userId }: NotificationBellProps) {
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  // Fetch unread count and notifications
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const count = await getUnreadNotificationsCount(userId)
        setUnreadCount(count)
        
        const notifs = await getNotifications(userId)
        setNotifications(notifs.slice(0, 5)) // Show only first 5 notifications
      } catch (error) {
        console.error('Error fetching notifications:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchInitialData()
    
    // Set up real-time subscription
    const channel = supabase
      .channel('notifications-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notificacoes',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          // New notification received
          const newNotification = payload.new as Notification
          setNotifications(prev => [newNotification, ...prev].slice(0, 5))
          setUnreadCount(prev => prev + 1)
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
          // Notification updated (marked as read, etc.)
          const updatedNotification = payload.new as Notification
          setNotifications(prev => 
            prev.map(n => n.id === updatedNotification.id ? updatedNotification : n)
          )
          
          // Update unread count
          if (updatedNotification.lida && !payload.old.lida) {
            setUnreadCount(prev => Math.max(0, prev - 1))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId])

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await markNotificationAsRead(notificationId)
      
      // Update local state
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId ? { ...n, lida: true } : n
        )
      )
      
      setUnreadCount(prev => Math.max(0, prev - 1))
      
      // Find the notification to get its link
      const notification = notifications.find(n => n.id === notificationId)
      if (notification?.link) {
        router.push(notification.link)
      }
    } catch (error) {
      console.error('Error marking notification as read:', error)
    }
  }

  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsRead(userId)
      
      // Update local state
      setNotifications(prev => 
        prev.map(n => ({ ...n, lida: true }))
      )
      
      setUnreadCount(0)
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
    }
  }

  const handleViewAll = () => {
    setIsOpen(false)
    router.push('/notificacoes')
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 text-gray-600 hover:text-gray-900 relative active:scale-95 transition-transform"
        aria-label="Notificações"
      >
        <Bell size={18} className="sm:w-5 sm:h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div 
          className="fixed left-1/2 transform -translate-x-1/2 mt-2 w-screen max-w-xs bg-white rounded-lg shadow-lg border z-50 md:w-80 md:max-w-md"
          onMouseLeave={() => setIsOpen(false)}
          style={{ maxHeight: 'calc(100vh - 4rem)', top: 'var(--header-height, 60px)' }}
        >
          <div className="p-3 border-b">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-gray-900 text-sm">Notificações</h3>
              {unreadCount > 0 && (
                <button 
                  onClick={handleMarkAllAsRead}
                  className="text-xs text-blue-600 hover:text-blue-800"
                >
                  <span className="hidden xs:inline">Marcar todas como lidas</span>
                  <span className="xs:hidden">Marcar todas</span>
                </button>
              )}
            </div>
          </div>
          
          <div className="overflow-y-auto" style={{ maxHeight: 'calc(100vh - 12rem)' }}>
            {loading ? (
              <div className="p-4 text-center text-gray-500">
                Carregando...
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                Nenhuma notificação
              </div>
            ) : (
              <ul>
                {notifications.map((notification) => (
                  <li 
                    key={notification.id} 
                    className={`border-b last:border-b-0 ${!notification.lida ? 'bg-blue-50' : ''}`}
                  >
                    <div className="p-3 hover:bg-gray-50">
                      <div className="flex justify-between items-start">
                        <h4 className="font-medium text-sm text-gray-900 mr-2">
                          {notification.titulo}
                        </h4>
                        {!notification.lida && (
                          <button 
                            onClick={(e) => {
                              e.stopPropagation()
                              handleMarkAsRead(notification.id)
                            }}
                            className="text-blue-600 hover:text-blue-800 flex-shrink-0"
                          >
                            <CheckCircle size={14} />
                          </button>
                        )}
                      </div>
                      
                      <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                        {notification.mensagem}
                      </p>
                      
                      <div className="flex justify-between items-center mt-2">
                        <span className="text-xs text-gray-400 truncate max-w-[120px]">
                          {formatDistanceToNow(new Date(notification.created_at), { 
                            addSuffix: true, 
                            locale: ptBR 
                          })}
                        </span>
                        
                        {notification.link && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              router.push(notification.link!)
                            }}
                            className="text-blue-600 hover:text-blue-800 flex-shrink-0"
                          >
                            <ExternalLink size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          
          <div className="p-2 border-t text-center">
            <button 
              onClick={handleViewAll}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium"
            >
              Ver todas as notificações
            </button>
          </div>
        </div>
      )}
    </div>
  )
}