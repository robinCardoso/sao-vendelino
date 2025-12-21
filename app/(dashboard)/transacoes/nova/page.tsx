'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Input from '@/components/ui/input'
import Button from '@/components/ui/button'
import Card from '@/components/ui/card'
import Select from '@/components/ui/select'
import { formatCurrency } from '@/lib/utils/format'
import Link from 'next/link'
import { getUserRoleClient } from '@/lib/supabase/queries/user-client'
import { hasPermission } from '@/lib/auth/permissions'
import { UserRole } from '@/lib/auth/permissions'
import CategoriaSelect from '@/components/financeiro/CategoriaSelect'
import ParcelasEditor from '@/components/financeiro/ParcelasEditor'

export default function NovaTransacaoPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  
  const tipoParam = searchParams.get('tipo') as 'receita' | 'despesa' | null
  const eventoParam = searchParams.get('evento')
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [contas, setContas] = useState<Array<{ id: string; nome: string; saldo_atual: number }>>([])
  const [eventos, setEventos] = useState<Array<{ id: string; nome: string }>>([])
  const [userRole, setUserRole] = useState<UserRole | null>(null)
  const [canCreateAccount, setCanCreateAccount] = useState(false)
  
  const [formData, setFormData] = useState({
    conta_id: '',
    tipo: tipoParam || 'receita',
    valor: '',
    descricao: '',
    categoria: '',
    data_transacao: new Date().toISOString().split('T')[0],
    data_vencimento: new Date().toISOString().split('T')[0],
    evento_id: eventoParam || '',
  })

  // Estados para parcelamento
  const [parcelado, setParcelado] = useState(false)
  const [numeroParcelas, setNumeroParcelas] = useState(1)
  const [mostrarEditorParcelas, setMostrarEditorParcelas] = useState(false)
  const [parcelasConfirmadas, setParcelasConfirmadas] = useState<Array<{
    numero: number
    valor: number
    dataVencimento: string
  }>>([])

  useEffect(() => {
    const loadContas = async () => {
      const { data, error } = await supabase
        .schema('api')
        .from('contas')
        .select('id, nome, saldo_atual')
        .eq('ativa', true)
        .eq('excluido', false) // Apenas contas não excluídas
        .order('nome')

      if (error) {
        console.error('Erro ao carregar contas:', error)
        return
      }

      setContas(data || [])
    }

    const loadEventos = async () => {
      const { data, error } = await supabase
        .schema('api')
        .from('eventos')
        .select('id, nome')
        .eq('excluido', false)
        .in('status', ['planejamento', 'em_andamento'])
        .order('data_evento', { ascending: false })

      if (error) {
        console.error('Erro ao carregar eventos:', error)
        return
      }

      setEventos(data || [])
    }

    const checkUserPermission = async () => {
      const role = await getUserRoleClient()
      setUserRole(role)
      if (role) {
        const canCreate = hasPermission(role, 'manageAccounts')
        setCanCreateAccount(canCreate)
      }
    }

    loadContas()
    loadEventos()
    checkUserPermission()
  }, [supabase])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    // Validações
    if (!formData.conta_id) {
      setError('Selecione uma conta')
      setLoading(false)
      return
    }

    const valor = parseFloat(formData.valor.replace(/[^\d,]/g, '').replace(',', '.'))
    if (isNaN(valor) || valor <= 0) {
      setError('Valor inválido')
      setLoading(false)
      return
    }

    // Validar saldo para despesas
    if (formData.tipo === 'despesa') {
      const conta = contas.find(c => c.id === formData.conta_id)
      if (conta && Number(conta.saldo_atual) < valor) {
        setError('Saldo insuficiente na conta selecionada')
        setLoading(false)
        return
      }
    }

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setError('Usuário não autenticado')
        setLoading(false)
        return
      }

      // Se for parcelado, usar função de criar parcelas
      if (parcelado && parcelasConfirmadas.length > 0) {
        const valoresParcelas = parcelasConfirmadas.map(p => p.valor)
        const dataInicio = formData.data_vencimento || formData.data_transacao

        // Preparar parâmetros na ordem correta da função SQL
        const params: {
          p_conta_id: string
          p_tipo: 'receita' | 'despesa'
          p_valor_total: number
          p_descricao: string | null
          p_categoria: string | null
          p_data_inicio: string
          p_numero_parcelas: number
          p_created_by: string
          p_valores_parcelas?: number[]
        } = {
          p_conta_id: formData.conta_id,
          p_tipo: formData.tipo,
          p_valor_total: valor,
          p_descricao: formData.descricao || null,
          p_categoria: formData.categoria || null,
          p_data_inicio: dataInicio,
          p_numero_parcelas: numeroParcelas,
          p_created_by: user.id,
        }
        
        // Adicionar valores das parcelas apenas se foram fornecidos e diferentes do padrão
        // Se não passar, a função usará NULL e dividirá igualmente
        if (valoresParcelas.length > 0 && valoresParcelas.some((v, i) => {
          const valorPadrao = i === numeroParcelas - 1
            ? valor - (valor / numeroParcelas * (numeroParcelas - 1))
            : valor / numeroParcelas
          return Math.abs(v - valorPadrao) > 0.01
        })) {
          params.p_valores_parcelas = valoresParcelas
        }
        
        const { data, error: rpcError } = await supabase
          .schema('api')
          .rpc('criar_parcelas', params)

        if (rpcError) {
          console.error('Erro ao criar parcelas:', rpcError)
          setError(rpcError.message || 'Erro ao criar parcelas. Tente novamente.')
          setLoading(false)
          return
        }
      } else {
        // Transação única
        const { data, error: rpcError } = await supabase
          .schema('api')
          .rpc('create_transacao', {
            p_conta_id: formData.conta_id,
            p_tipo: formData.tipo,
            p_valor: valor,
            p_descricao: formData.descricao || null,
            p_categoria: formData.categoria || null,
            p_data_transacao: formData.data_transacao,
            p_evento_id: formData.evento_id || null,
            // Status will be determined by the backend based on approval configuration
          })

        if (rpcError) {
          console.error('Erro ao criar transação:', rpcError)
          setError(rpcError.message || 'Erro ao criar transação. Tente novamente.')
          setLoading(false)
          return
        }
      }

      // Sucesso! Redirecionar
      if (formData.evento_id) {
        router.push(`/eventos/${formData.evento_id}`)
      } else {
        router.push('/transacoes')
      }
      router.refresh()
    } catch (err) {
      console.error('Erro inesperado:', err)
      setError('Erro ao criar transação. Tente novamente.')
      setLoading(false)
    }
  }

  const handleValorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target
    // Permitir apenas números, vírgula e ponto
    const cleaned = value.replace(/[^\d,.]/g, '')
    setFormData({ ...formData, valor: cleaned })
  }

  const valorFormatado = formData.valor
    ? formatCurrency(parseFloat(formData.valor.replace(/[^\d,]/g, '').replace(',', '.')) || 0)
    : ''

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="container mx-auto px-4 py-6">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">
            Nova {formData.tipo === 'receita' ? 'Receita' : 'Despesa'}
          </h1>

          <Card>
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                  {error}
                </div>
              )}

              {contas.length === 0 ? (
                <div className="space-y-3">
                  <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded">
                    <p className="font-medium mb-2">Nenhuma conta encontrada</p>
                    <p className="text-sm">
                      Você precisa criar uma conta antes de registrar uma transação.
                    </p>
                    {canCreateAccount ? (
                      <div className="mt-4">
                        <Link href="/contas/nova">
                          <Button variant="primary" type="button" size="sm">
                            Criar Primeira Conta
                          </Button>
                        </Link>
                      </div>
                    ) : (
                      <p className="text-sm mt-2 font-semibold">
                        Nota: Apenas Presidente e Tesoureiro podem criar contas.
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <Select
                  label="Conta"
                  value={formData.conta_id}
                  onChange={(e) => {
                    const { value } = e.target
                    if (value === '__create__') {
                      router.push('/contas/nova')
                      return
                    }
                    setFormData({ ...formData, conta_id: value })
                  }}
                  required
                  disabled={loading}
                  options={[
                    { value: '', label: 'Selecione uma conta' },
                    ...contas.map((conta) => ({
                      value: conta.id,
                      label: `${conta.nome} - Saldo: ${formatCurrency(Number(conta.saldo_atual))}`,
                    })),
                    { value: '__create__', label: '+ Criar nova conta' },
                  ]}
                />
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tipo
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="receita"
                      checked={formData.tipo === 'receita'}
                      onChange={(e) => {
                        const { value } = e.target
                        setFormData({ ...formData, tipo: value as 'receita' | 'despesa' })
                      }}
                      className="mr-2"
                      disabled={loading}
                    />
                    <span className="text-green-600 font-medium">Receita</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="despesa"
                      checked={formData.tipo === 'despesa'}
                      onChange={(e) => {
                        const { value } = e.target
                        setFormData({ ...formData, tipo: value as 'receita' | 'despesa' })
                      }}
                      className="mr-2"
                      disabled={loading}
                    />
                    <span className="text-red-600 font-medium">Despesa</span>
                  </label>
                </div>
              </div>

              <Input
                label="Valor"
                type="text"
                placeholder="0,00"
                value={formData.valor}
                onChange={handleValorChange}
                required
                disabled={loading}
              />
              {formData.valor && (
                <p className="text-sm text-gray-500">
                  Valor formatado: {valorFormatado}
                </p>
              )}

              <Input
                label="Data da Transação"
                type="date"
                value={formData.data_transacao}
                onChange={(e) => {
                  const { value } = e.target
                  setFormData({ ...formData, data_transacao: value })
                }}
                required
                disabled={loading}
              />

              <div>
                <Input
                  label="Data de Vencimento"
                  type="date"
                  value={formData.data_vencimento}
                  onChange={(e) => {
                    const { value } = e.target
                    setFormData({ ...formData, data_vencimento: value })
                  }}
                  required
                  disabled={loading}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Data programada para pagamento/recebimento
                </p>
              </div>

              <div className="space-y-3">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={parcelado}
                    onChange={(e) => {
                      setParcelado(e.target.checked)
                      if (!e.target.checked) {
                        setMostrarEditorParcelas(false)
                        setParcelasConfirmadas([])
                        setNumeroParcelas(1)
                      }
                    }}
                    className="mr-2"
                    disabled={loading}
                  />
                  <span className="text-sm font-medium text-gray-700">
                    Dividir em parcelas
                  </span>
                </label>

                {parcelado && (
                  <div className="space-y-3 pl-6 border-l-2 border-gray-200">
                    <Input
                      label="Número de Parcelas"
                      type="number"
                      min="1"
                      max="240"
                      value={numeroParcelas}
                      onChange={(e) => {
                        const num = parseInt(e.target.value) || 1
                        setNumeroParcelas(Math.max(1, Math.min(240, num)))
                        setMostrarEditorParcelas(false)
                        setParcelasConfirmadas([])
                      }}
                      required
                      disabled={loading}
                    />
                    <p className="text-xs text-gray-500">
                      Máximo de 240 parcelas
                    </p>

                    {numeroParcelas > 1 && !mostrarEditorParcelas && (
                      <>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            const valor = parseFloat(formData.valor.replace(/[^\d,]/g, '').replace(',', '.')) || 0
                            const valorMinimoTotal = numeroParcelas * 1.00
                            const valorMaximoTotal = numeroParcelas * 500000.00
                            
                            if (valor < valorMinimoTotal) {
                              setError(`O valor total (${formatCurrency(valor)}) é insuficiente para ${numeroParcelas} parcelas. O valor mínimo necessário é ${formatCurrency(valorMinimoTotal)} (${numeroParcelas} x R$ 1,00).`)
                              return
                            }
                            
                            if (valor > valorMaximoTotal) {
                              setError(`O valor total (${formatCurrency(valor)}) excede o máximo permitido para ${numeroParcelas} parcelas. O valor máximo permitido é ${formatCurrency(valorMaximoTotal)} (${numeroParcelas} x R$ 500.000,00).`)
                              return
                            }
                            
                            setMostrarEditorParcelas(true)
                          }}
                          disabled={loading || !formData.valor}
                        >
                          Visualizar Parcelas
                        </Button>
                        {formData.valor && (() => {
                          const valor = parseFloat(formData.valor.replace(/[^\d,]/g, '').replace(',', '.')) || 0
                          const valorMinimoTotal = numeroParcelas * 1.00
                          const valorMaximoTotal = numeroParcelas * 500000.00
                          
                          if (valor < valorMinimoTotal) {
                            return (
                              <p className="text-xs text-red-600">
                                ⚠️ Valor insuficiente. Mínimo necessário: {formatCurrency(valorMinimoTotal)}
                              </p>
                            )
                          }
                          
                          if (valor > valorMaximoTotal) {
                            return (
                              <p className="text-xs text-red-600">
                                ⚠️ Valor excede o máximo. Máximo permitido: {formatCurrency(valorMaximoTotal)}
                              </p>
                            )
                          }
                          
                          return null
                        })()}
                      </>
                    )}

                    {mostrarEditorParcelas && formData.valor && (
                      <ParcelasEditor
                        valorTotal={parseFloat(formData.valor.replace(/[^\d,]/g, '').replace(',', '.')) || 0}
                        numeroParcelas={numeroParcelas}
                        dataInicio={formData.data_vencimento || formData.data_transacao}
                        onParcelasChange={(parcelas) => {
                          setParcelasConfirmadas(parcelas)
                        }}
                        onCancel={() => {
                          setMostrarEditorParcelas(false)
                          setParcelasConfirmadas([])
                        }}
                        onConfirm={() => {
                          setMostrarEditorParcelas(false)
                        }}
                      />
                    )}
                  </div>
                )}
              </div>

              <Input
                label="Descrição"
                type="text"
                placeholder="Descreva a transação"
                value={formData.descricao}
                onChange={(e) => {
                  const { value } = e.target
                  setFormData({ ...formData, descricao: value })
                }}
                disabled={loading}
              />

              <CategoriaSelect
                label="Categoria (opcional)"
                value={formData.categoria}
                onChange={(value) => {
                  setFormData({ ...formData, categoria: value })
                }}
                disabled={loading}
              />

              {eventos.length > 0 && (
                <Select
                  label="Evento (opcional)"
                  value={formData.evento_id}
                  onChange={(e) => {
                    const { value } = e.target
                    setFormData({ ...formData, evento_id: value })
                  }}
                  disabled={loading}
                  options={[
                    { value: '', label: 'Nenhum evento' },
                    ...eventos.map((evento) => ({
                      value: evento.id,
                      label: evento.nome,
                    })),
                  ]}
                />
              )}

              <div className="flex gap-4 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => router.back()}
                  disabled={loading}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={
                    loading || 
                    contas.length === 0 || 
                    (parcelado && parcelasConfirmadas.length === 0)
                  }
                  className="flex-1"
                >
                  {loading ? 'Salvando...' : parcelado ? 'Salvar Parcelas' : 'Salvar Transação'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  )
}

