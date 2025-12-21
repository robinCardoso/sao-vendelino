'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Button from '@/components/ui/button'
import Card from '@/components/ui/card'
import { usePermissions } from '@/lib/auth/use-permissions'
import { getApprovalConfig, updateApprovalConfig } from '@/lib/supabase/queries/approval-config'

interface ApprovalConfig {
  require_approval: boolean
  auto_mark_paid_on_approval: boolean
  allow_direct_payment: boolean
}

export default function ApprovalSettingsPage() {
  const supabase = createClient()
  const { user, hasPermission } = usePermissions()
  const [config, setConfig] = useState<ApprovalConfig>({
    require_approval: true,
    auto_mark_paid_on_approval: false,
    allow_direct_payment: true
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Check if user has permission to view this page
  useEffect(() => {
    if (user && !hasPermission('manageSettings')) {
      setError('Você não tem permissão para acessar esta página.')
      setLoading(false)
    } else {
      loadConfig()
    }
  }, [user, hasPermission])

  const loadConfig = async () => {
    try {
      setLoading(true)
      const data = await getApprovalConfig()
      
      if (data) {
        setConfig({
          require_approval: data.require_approval,
          auto_mark_paid_on_approval: data.auto_mark_paid_on_approval,
          allow_direct_payment: data.allow_direct_payment
        })
      }
    } catch (err) {
      console.error('Error loading config:', err)
      setError('Erro ao carregar configurações. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  const saveConfig = async () => {
    try {
      setSaving(true)
      setError(null)
      setSuccess(null)
      
      const data = await updateApprovalConfig({
        require_approval: config.require_approval,
        auto_mark_paid_on_approval: config.auto_mark_paid_on_approval,
        allow_direct_payment: config.allow_direct_payment
      })
      
      setSuccess('Configurações salvas com sucesso!')
      setTimeout(() => setSuccess(null), 3000)
    } catch (err) {
      console.error('Error saving config:', err)
      setError('Erro ao salvar configurações. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (error && !hasPermission('manageSettings')) {
    return (
      <Card>
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      </Card>
    )
  }

  return (
    <div className="container mx-auto px-2 py-2 sm:px-3 pb-20">
      <div className="mb-4">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Configurações de Aprovação</h1>
        <p className="text-sm sm:text-base text-gray-600 mt-1">
          Configure como as transações são tratadas no sistema
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 sm:px-4 sm:py-3 rounded text-sm sm:text-base">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-3 py-2 sm:px-4 sm:py-3 rounded text-sm sm:text-base">
          {success}
        </div>
      )}

      <Card className="shadow-sm mb-4">
        <div className="p-4 sm:p-6">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">
              Fluxo de Aprovação
            </h2>
            
            <div className="space-y-4">
              <div className="flex items-start p-4 rounded-lg hover:bg-gray-50 transition-colors -mx-1">
                <div className="flex items-center h-5 pt-0.5">
                  <input
                    id="require_approval"
                    type="checkbox"
                    checked={config.require_approval}
                    onChange={(e) => setConfig({
                      ...config,
                      require_approval: e.target.checked
                    })}
                    className="focus:ring-primary-500 h-5 w-5 text-primary-600 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="require_approval" className="font-medium text-gray-700 block mb-1">
                    Exigir aprovação de transações
                  </label>
                  <p className="text-gray-500 text-xs sm:text-sm pr-2">
                    Quando ativado, todas as transações criadas ficam com status &quot;Pendente&quot; até serem aprovadas.
                  </p>
                </div>
              </div>

              <div className={`flex items-start p-4 rounded-lg hover:bg-gray-50 transition-colors -mx-1 ${!config.require_approval ? 'opacity-50' : ''}`}>
                <div className="flex items-center h-5 pt-0.5">
                  <input
                    id="auto_mark_paid"
                    type="checkbox"
                    checked={config.auto_mark_paid_on_approval}
                    onChange={(e) => setConfig({
                      ...config,
                      auto_mark_paid_on_approval: e.target.checked
                    })}
                    disabled={!config.require_approval}
                    className="focus:ring-primary-500 h-5 w-5 text-primary-600 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="auto_mark_paid" className="font-medium text-gray-700 block mb-1">
                    Marcar automaticamente como pago ao aprovar
                  </label>
                  <p className="text-gray-500 text-xs sm:text-sm pr-2">
                    Quando ativado, transações aprovadas são automaticamente marcadas como pagas/recebidas.
                  </p>
                </div>
              </div>

              <div className="flex items-start p-4 rounded-lg hover:bg-gray-50 transition-colors -mx-1">
                <div className="flex items-center h-5 pt-0.5">
                  <input
                    id="allow_direct_payment"
                    type="checkbox"
                    checked={config.allow_direct_payment}
                    onChange={(e) => setConfig({
                      ...config,
                      allow_direct_payment: e.target.checked
                    })}
                    className="focus:ring-primary-500 h-5 w-5 text-primary-600 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="allow_direct_payment" className="font-medium text-gray-700 block mb-1">
                    Permitir lançamentos diretos como pagos
                  </label>
                  <p className="text-gray-500 text-xs sm:text-sm pr-2">
                    Permite que usuários com permissão lancem transações diretamente como pagas/recebidas.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              variant="primary"
              onClick={saveConfig}
              disabled={saving}
              className="w-full sm:w-auto py-2.5 text-sm sm:text-base"
            >
              {saving ? 'Salvando...' : 'Salvar Configurações'}
            </Button>
          </div>
        </div>
      </Card>

      <Card className="shadow-sm mb-4">
        <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-4 p-4 sm:p-6 pb-0">
          Visão Geral do Fluxo
        </h2>
        
        <div className="bg-gray-50 p-4 sm:p-5 rounded-lg">
          <div className="space-y-3">
            {config.require_approval ? (
              <>
                <div className="flex items-center">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-yellow-100 flex items-center justify-center">
                    <span className="text-yellow-800 text-sm font-medium">1</span>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-900">Transação Criada</p>
                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Status: Pendente</p>
                  </div>
                </div>
                
                <div className="flex">
                  <div className="flex flex-col items-center ml-4">
                    <div className="h-8 border-l-2 border-gray-200"></div>
                  </div>
                </div>
                
                <div className="flex items-center">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                    <span className="text-blue-800 text-sm font-medium">2</span>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-900">Aprovação</p>
                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Status: Aprovado</p>
                  </div>
                </div>
                
                {config.auto_mark_paid_on_approval && (
                  <>
                    <div className="flex">
                      <div className="flex flex-col items-center ml-4">
                        <div className="h-8 border-l-2 border-gray-200"></div>
                      </div>
                    </div>
                    
                    <div className="flex items-center">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                        <span className="text-green-800 text-sm font-medium">3</span>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900">Marcado como Pago</p>
                        <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Automaticamente após aprovação</p>
                      </div>
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="flex items-center">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                  <span className="text-green-800 text-sm font-medium">1</span>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-900">Transação Criada</p>
                  <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Status: Aprovado (direto)</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  )
}