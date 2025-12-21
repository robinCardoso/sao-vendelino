import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Card from '@/components/ui/card'
import { FileText, TrendingUp, TrendingDown, DollarSign, Database } from 'lucide-react'

export default async function RelatoriosPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="container mx-auto p-4 pb-20">
      <div className="flex items-center gap-2 mb-6">
        <FileText className="text-primary-600" size={24} />
        <h1 className="text-2xl font-bold text-gray-900">Relatórios</h1>
      </div>

      <Card className="p-6">
        <div className="text-center py-12">
          <FileText className="mx-auto text-gray-400 mb-4" size={48} />
          <h2 className="text-lg font-semibold text-gray-900 mb-2">
            Relatórios em Desenvolvimento
          </h2>
          <p className="text-gray-500 mb-4">
            Esta funcionalidade está sendo desenvolvida e estará disponível em breve.
          </p>
          <div className="mt-8 space-y-4 text-left max-w-md mx-auto">
            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <TrendingUp className="text-green-600 flex-shrink-0 mt-0.5" size={20} />
              <div>
                <h3 className="font-medium text-sm text-gray-900 mb-1">
                  Relatório de Receitas e Despesas
                </h3>
                <p className="text-xs text-gray-500">
                  Análise detalhada de receitas e despesas por período
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <DollarSign className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
              <div>
                <h3 className="font-medium text-sm text-gray-900 mb-1">
                  Relatório por Conta
                </h3>
                <p className="text-xs text-gray-500">
                  Visualização de movimentações por conta específica
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <TrendingDown className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
              <div>
                <h3 className="font-medium text-sm text-gray-900 mb-1">
                  Gráficos e Análises
                </h3>
                <p className="text-xs text-gray-500">
                  Visualizações gráficas de dados financeiros
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <FileText className="text-purple-600 flex-shrink-0 mt-0.5" size={20} />
              <div>
                <h3 className="font-medium text-sm text-gray-900 mb-1">
                  Exportação
                </h3>
                <p className="text-xs text-gray-500">
                  Exportar relatórios em PDF ou Excel
                </p>
              </div>
            </div>
            
            <a href="/relatorios/auditoria" className="block">
              <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                <Database className="text-indigo-600 flex-shrink-0 mt-0.5" size={20} />
                <div>
                  <h3 className="font-medium text-sm text-gray-900 mb-1">
                    Auditoria
                  </h3>
                  <p className="text-xs text-gray-500">
                    Histórico completo de todas as ações realizadas no sistema
                  </p>
                </div>
              </div>
            </a>
          </div>
        </div>
      </Card>
    </div>
  )
}

