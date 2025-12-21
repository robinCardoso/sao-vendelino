'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  Home, 
  Wallet, 
  Receipt, 
  ArrowLeftRight, 
  FileText, 
  Settings, 
  CheckCircle,
  Shield,
  LucideIcon
} from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { useEffect, useState } from 'react'
import { getUserRoleClient } from '@/lib/supabase/queries/user-client'
import { hasPermission, permissions } from '@/lib/auth/permissions'

interface NavItem {
  href: string
  icon: LucideIcon
  label: string
  permission?: keyof typeof permissions.presidente
}

const navItems: NavItem[] = [
  { href: '/dashboard', icon: Home, label: 'Início' },
  { href: '/contas', icon: Wallet, label: 'Contas' },
  { href: '/transacoes', icon: Receipt, label: 'Transações' },
  { href: '/transferencias', icon: ArrowLeftRight, label: 'Transferências' },
  { href: '/documentos', icon: FileText, label: 'Documentos' },
]

const navItemsConselho: NavItem[] = [
  { href: '/dashboard', icon: Home, label: 'Início' },
  { href: '/transacoes?status=pendente', icon: CheckCircle, label: 'Aprovar Transações' },
  { href: '/transferencias?status=pendente', icon: ArrowLeftRight, label: 'Aprovar Transferências' },
  { href: '/documentos', icon: FileText, label: 'Documentos' },
]

const settingsItem: NavItem = {
  href: '/configuracoes/aprovacao',
  icon: Shield,
  label: 'Aprovação',
  permission: 'manageSettings'
}

export default function SidebarNav() {
  const pathname = usePathname()
  const [userRole, setUserRole] = useState<'presidente' | 'tesoureiro' | 'conselho' | null>(null)
  const [showSettings, setShowSettings] = useState(false)

  useEffect(() => {
    const loadUserRole = async () => {
      const role = await getUserRoleClient()
      if (role) {
        setUserRole(role as 'presidente' | 'tesoureiro' | 'conselho')
        // Check if user has permission to see settings
        const hasSettingsPermission = hasPermission(
          role as 'presidente' | 'tesoureiro' | 'conselho',
          'manageSettings'
        )
        setShowSettings(hasSettingsPermission)
      }
    }
    loadUserRole()
  }, [])

  // Choose navigation items based on user role
  const items = userRole === 'conselho' ? navItemsConselho : navItems

  return (
    <div className="hidden md:block w-64 bg-white border-r border-gray-200 fixed left-0 top-0 bottom-0 z-40 pt-16">
      <nav className="mt-6 px-3">
        <ul className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href || 
              pathname.startsWith(item.href.split('?')[0] + '/') ||
              (pathname === '/' && item.href === '/dashboard')

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    'flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors',
                    isActive
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                  )}
                >
                  <Icon size={20} className="mr-3 flex-shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            )
          })}
          
          {/* Settings section */}
          {showSettings && (
            <>
              <li className="border-t border-gray-200 my-4"></li>
              <li>
                <Link
                  href={settingsItem.href}
                  className={cn(
                    'flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors',
                    pathname.startsWith('/configuracoes')
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                  )}
                >
                  <settingsItem.icon size={20} className="mr-3 flex-shrink-0" />
                  <span className="truncate">Configurações</span>
                </Link>
                <ul className="ml-8 mt-1 space-y-1">
                  <li>
                    <Link
                      href="/configuracoes/aprovacao"
                      className={cn(
                        'flex items-center px-3 py-2 text-sm rounded-md transition-colors',
                        pathname === '/configuracoes/aprovacao'
                          ? 'text-primary-700 font-medium'
                          : 'text-gray-600 hover:text-gray-900'
                      )}
                    >
                      <span className="truncate">Aprovação</span>
                    </Link>
                  </li>
                </ul>
              </li>
            </>
          )}
        </ul>
      </nav>
    </div>
  )
}