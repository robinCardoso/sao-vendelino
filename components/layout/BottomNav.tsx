'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Wallet, ArrowLeftRight, FileText, Settings, CheckCircle, Receipt } from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { useEffect, useState } from 'react'
import { getUserRoleClient } from '@/lib/supabase/queries/user-client'

const navItems = [
  { href: '/dashboard', icon: Home, label: 'Início' },
  { href: '/contas', icon: Wallet, label: 'Contas' },
  { href: '/transacoes', icon: Receipt, label: 'Transações' },
  { href: '/transferencias', icon: ArrowLeftRight, label: 'Transferências' },
  { href: '/perfil', icon: Settings, label: 'Perfil' },
]

// Itens específicos para conselho (foco em aprovações)
const navItemsConselho = [
  { href: '/dashboard', icon: Home, label: 'Início' },
  { href: '/transacoes?status=pendente', icon: CheckCircle, label: 'Aprovar' },
  { href: '/transferencias?status=pendente', icon: ArrowLeftRight, label: 'Transferências' },
  { href: '/documentos', icon: FileText, label: 'Documentos' },
  { href: '/perfil', icon: Settings, label: 'Perfil' },
]

export default function BottomNav() {
  const pathname = usePathname()
  const [userRole, setUserRole] = useState<'presidente' | 'tesoureiro' | 'conselho' | null>(null)

  useEffect(() => {
    async function loadUserRole() {
      // Usar função helper que acessa corretamente via schema api
      const role = await getUserRoleClient()
      if (role) {
        setUserRole(role)
      }
    }
    loadUserRole()
  }, [])

  // Escolher itens de navegação baseado no tipo de usuário
  const items = userRole === 'conselho' ? navItemsConselho : navItems

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 md:hidden z-50">
      <div className="flex justify-around items-center h-16">
        {items.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || pathname.startsWith(item.href.split('?')[0] + '/')

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center flex-1 h-full transition-colors',
                isActive
                  ? 'text-primary-600'
                  : 'text-gray-500 hover:text-gray-700'
              )}
            >
              <Icon size={24} />
              <span className="text-xs mt-1">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

