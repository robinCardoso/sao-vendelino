import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function DocumentosPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Documentos</h1>
      <div className="bg-white rounded-lg shadow p-8 text-center">
        <p className="text-gray-600">Funcionalidade em desenvolvimento...</p>
      </div>
    </div>
  )
}

