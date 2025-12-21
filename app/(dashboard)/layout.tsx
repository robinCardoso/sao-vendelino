import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Header from '@/components/layout/Header'
import BottomNav from '@/components/layout/BottomNav'
import SidebarNav from '@/components/layout/SidebarNav'
import PWAInstallPrompt from '@/components/pwa/PWAInstallPrompt'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header user={user} />
      <SidebarNav />
      <main className="pb-20 md:pb-4 pt-16 md:ml-64">{children}</main>
      <BottomNav />
      <PWAInstallPrompt />
    </div>
  )
}

