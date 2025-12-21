import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Card from '@/components/ui/card'
import Link from 'next/link'
import { FileText, TrendingUp, TrendingDown, DollarSign, PieChart, BarChart3, Download, Calendar } from 'lucide-react'

export default async function RelatoriosPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="container mx-auto px-3 py-2">
      <div className="flex items-center gap-2 mb-3">
        <FileText className="text-primary-600" size={20} />
        <h1 className="text-lg font-bold text-gray-900">Relatórios</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        <Link href="/relatorios/receitas-despesas" className="block">
          <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer h-full">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <TrendingUp className="text-green-600" size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-gray-900 mb-1">
                  Receitas e Despesas
                </h3>
                <p className="text-xs text-gray-500">
                  Análise detalhada de receitas e despesas por período
                </p>
              </div>
            </div>
          </Card>
        </Link>

        <Link href="/relatorios/por-conta" className="block">
          <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer h-full">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <DollarSign className="text-blue-600" size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-gray-900 mb-1">
                  Por Conta
                </h3>
                <p className="text-xs text-gray-500">
                  Visualização de movimentações por conta específica
                </p>
              </div>
            </div>
          </Card>
        </Link>

        <Link href="/relatorios/balanco-mensal" className="block">
          <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer h-full">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Calendar className="text-purple-600" size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-gray-900 mb-1">
                  Balanço Mensal
                </h3>
                <p className="text-xs text-gray-500">
                  Receitas/despesas pagas e pendentes por mês
                </p>
              </div>
            </div>
          </Card>
        </Link>

        <Link href="/relatorios/graficos" className="block">
          <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer h-full">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <BarChart3 className="text-purple-600" size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-gray-900 mb-1">
                  Gráficos e Análises
                </h3>
                <p className="text-xs text-gray-500">
                  Visualizações gráficas de dados financeiros
                </p>
              </div>
            </div>
          </Card>
        </Link>

        <Link href="/relatorios/auditoria" className="block md:col-span-2">
          <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer h-full">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-indigo-100 rounded-lg">
                <FileText className="text-indigo-600" size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-gray-900 mb-1">
                  Auditoria
                </h3>
                <p className="text-xs text-gray-500">
                  Histórico completo de todas as ações realizadas no sistema
                </p>
              </div>
            </div>
          </Card>
        </Link>
      </div>

      <Card className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Download className="text-gray-600" size={18} />
          <h2 className="font-semibold text-sm text-gray-900">Exportação</h2>
        </div>
        <p className="text-xs text-gray-500 mb-4">
          Exporte relatórios completos em formatos compatíveis com planilhas
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md text-xs font-medium transition-colors">
            Exportar PDF
          </button>
          <button className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md text-xs font-medium transition-colors">
            Exportar Excel
          </button>
          <button className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md text-xs font-medium transition-colors">
            Exportar CSV
          </button>
        </div>
      </Card>
    </div>
  )
}