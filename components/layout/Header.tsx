'use client'

import { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { LogOut, Bell, Activity, Calendar } from 'lucide-react'
import Link from 'next/link'

interface HeaderProps {
  user: User
}

export default function Header({ user }: HeaderProps) {
  const router = useRouter()
  const supabase = createClient()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <header className="bg-white shadow-sm border-b sticky top-0 z-50">
      <div className="container mx-auto px-3 sm:px-4 py-2.5 sm:py-3">
        <div className="flex items-center justify-between">
          <div className="min-w-0 flex-1">
            <h1 className="text-lg sm:text-xl font-bold text-gray-900 truncate">São Vendelino</h1>
            <p className="text-xs text-gray-500 truncate">{user.email}</p>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
            <Link
              href="/eventos"
              className="p-2 text-gray-600 hover:text-gray-900 active:scale-95 transition-transform"
              aria-label="Eventos"
              title="Eventos"
            >
              <Calendar size={18} className="sm:w-5 sm:h-5" />
            </Link>

            <Link
              href="/movimentacoes"
              className="p-2 text-gray-600 hover:text-gray-900 active:scale-95 transition-transform"
              aria-label="Movimentações"
              title="Movimentações"
            >
              <Activity size={18} className="sm:w-5 sm:h-5" />
            </Link>

            <button
              className="p-2 text-gray-600 hover:text-gray-900 relative active:scale-95 transition-transform"
              aria-label="Notificações"
            >
              <Bell size={18} className="sm:w-5 sm:h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>

            <button
              onClick={handleLogout}
              className="p-2 text-gray-600 hover:text-gray-900 active:scale-95 transition-transform"
              aria-label="Sair"
            >
              <LogOut size={18} className="sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}

