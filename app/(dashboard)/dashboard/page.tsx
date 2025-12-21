import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getCurrentUserProfile } from '@/lib/supabase/queries/user'
import { DashboardPresidente } from '@/components/dashboard/DashboardPresidente'
import { DashboardTesoureiro } from '@/components/dashboard/DashboardTesoureiro'
import { DashboardConselho } from '@/components/dashboard/DashboardConselho'
import Card from '@/components/ui/card'
import { getContasComSaldosPago } from '@/lib/supabase/queries/contas'
export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Buscar perfil do usuário
  const userProfile = await getCurrentUserProfile()
  
  if (!userProfile) {
    console.error('⚠️ Perfil do usuário não encontrado para:', user.id)
  }
  
  const userRole = (userProfile?.tipo_usuario as 'presidente' | 'tesoureiro' | 'conselho') || 'conselho'

  // Buscar estatísticas baseadas no tipo de usuário
  // Usar schema api primeiro
  const [contasComSaldos, transacoesPendentesResult, transferenciasPendentesResult] = await Promise.all([
    getContasComSaldosPago(supabase),
    supabase.schema('api')
      .from('transacoes')
      .select('id, status, descricao, tipo, valor')
      .eq('status', 'pendente')
      .eq('excluido', false) // Apenas transações não excluídas
      .order('created_at', { ascending: false }),
    supabase.schema('api')
      .from('transferencias')
      .select('id, status, descricao, valor')
      .eq('status', 'pendente')
      .eq('excluido', false) // Apenas transferências não excluídas
      .order('created_at', { ascending: false }),
  ])

  const contas = contasComSaldos || []
  const transacoesPendentes = transacoesPendentesResult.data || []
  const transferenciasPendentes = transferenciasPendentesResult.data || []

  // Calcular saldo total baseado apenas em transações pagas/recebidas
  const saldoTotal = contas.reduce(
    (total, conta) => total + Number(conta.saldo_pago || 0),
    0
  )
  // Buscar transações recentes (apenas aprovadas para conselho)
  const transacoesQuery = supabase.schema('api')
    .from('transacoes')
    .select('*, contas(nome)')
    .eq('excluido', false) // Apenas transações não excluídas
    .order('created_at', { ascending: false })
    .limit(5)

  if (userRole === 'conselho') {
    transacoesQuery.eq('status', 'aprovado')
  }

  const { data: transacoesRecentes } = await transacoesQuery

  // Renderizar dashboard baseado no tipo de usuário
  return (
    <div className="container mx-auto px-3 py-2">
      <div className="mb-3">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Dashboard</h1>
        <p className="text-sm text-gray-600">
          Bem-vindo, {userProfile?.nome || user.email}!
        </p>
      </div>

      {userRole === 'presidente' && (
        <DashboardPresidente
          contas={contas}
          transacoesPendentes={transacoesPendentes}
          transacoesRecentes={transacoesRecentes || []}
          saldoTotal={saldoTotal}
        />
      )}

      {userRole === 'tesoureiro' && (
        <DashboardTesoureiro
          contas={contas}
          transacoesPendentes={transacoesPendentes}
          transacoesRecentes={transacoesRecentes || []}
          saldoTotal={saldoTotal}
        />
      )}

      {userRole === 'conselho' && (
        <DashboardConselho
          transacoesPendentes={transacoesPendentes}
          transferenciasPendentes={transferenciasPendentes}
        />
      )}

      {/* Fallback caso não tenha perfil ou role não identificado */}
      {!userProfile && (
        <Card className="bg-yellow-50 border-yellow-200">
          <p className="text-yellow-800">
            ⚠️ Seu perfil ainda não foi configurado. Entre em contato com o administrador.
          </p>
        </Card>
      )}

      {/* Debug: mostrar se nenhum dashboard foi renderizado */}
      {userProfile && userRole !== 'presidente' && userRole !== 'tesoureiro' && userRole !== 'conselho' && (
        <Card className="bg-red-50 border-red-200">
          <p className="text-red-800">
            ⚠️ Erro: Tipo de usuário não reconhecido: {userRole}
          </p>
          <p className="text-red-600 text-sm mt-2">
            Perfil: {JSON.stringify(userProfile, null, 2)}
          </p>
        </Card>
      )}
    </div>
  )
}

