'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Input from '@/components/ui/input'
import Button from '@/components/ui/button'
import Card from '@/components/ui/card'

function AceitarConviteContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loadingToken, setLoadingToken] = useState(true)
  const [tokenValid, setTokenValid] = useState(false)
  const [userEmail, setUserEmail] = useState<string | null>(null)

  useEffect(() => {
    async function processInvite() {
      // Verificar se há token nos query params (vindo do login)
      const accessToken = searchParams.get('access_token')
      const type = searchParams.get('type')

      // Ou verificar no hash da URL (método direto do Supabase)
      let token = accessToken
      let tokenType = type

      if (!token) {
        // Tentar pegar do hash
        const hash = window.location.hash
        if (hash) {
          const params = new URLSearchParams(hash.substring(1))
          token = params.get('access_token')
          tokenType = params.get('type')
        }
      }

      if (!token || tokenType !== 'invite') {
        setError('Token de convite não encontrado. Verifique o link do email.')
        setLoadingToken(false)
        return
      }

      try {
        // Fazer login com o token de convite
        const { data: { session }, error: sessionError } = await supabase.auth.setSession({
          access_token: token,
          refresh_token: searchParams.get('refresh_token') || '',
        })

        if (sessionError) {
          setError(sessionError.message)
          setLoadingToken(false)
          return
        }

        if (session?.user) {
          setUserEmail(session.user.email || null)
          setTokenValid(true)
          setLoadingToken(false)
        } else {
          setError('Não foi possível processar o convite.')
          setLoadingToken(false)
        }
      } catch (err) {
        setError('Erro ao processar convite. Tente novamente.')
        setLoadingToken(false)
      }
    }

    processInvite()
  }, [searchParams, supabase.auth])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    // Validações
    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres')
      setLoading(false)
      return
    }

    if (password !== confirmPassword) {
      setError('As senhas não coincidem')
      setLoading(false)
      return
    }

    try {
      // Atualizar senha do usuário
      const { error: updateError } = await supabase.auth.updateUser({
        password: password,
      })

      if (updateError) {
        setError(updateError.message)
        setLoading(false)
        return
      }

      // Garantir que o perfil do usuário existe (o trigger deve criar, mas garantimos aqui também)
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { error: profileError } = await supabase
          .from('user_profiles')
          .upsert({
            id: user.id,
            nome: user.email?.split('@')[0] || 'Usuário',
            tipo_usuario: 'conselho',
            ativo: true,
          }, {
            onConflict: 'id'
          })

        // Não bloqueia se houver erro no perfil (pode já existir)
        if (profileError) {
          console.warn('Erro ao criar perfil:', profileError)
        }
      }

      // Sucesso! Redirecionar para o dashboard
      router.push('/dashboard')
      router.refresh()
    } catch (err) {
      setError('Erro ao processar convite. Tente novamente.')
      setLoading(false)
    }
  }

  if (loadingToken) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <Card className="w-full max-w-md">
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Processando convite...</p>
          </div>
        </Card>
      </div>
    )
  }

  if (!tokenValid) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <Card className="w-full max-w-md">
          <div className="text-center py-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              Convite Inválido
            </h1>
            <p className="text-gray-600 mb-4">{error || 'Token de convite inválido ou expirado.'}</p>
            <Button onClick={() => router.push('/login')}>
              Voltar para Login
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
      <div className="w-full max-w-md">
        <Card>
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Aceitar Convite
            </h1>
            <p className="text-gray-600">
              {userEmail && (
                <>Bem-vindo, <strong>{userEmail}</strong>!</>
              )}
            </p>
            <p className="text-gray-600 mt-2">
              Crie sua senha para acessar o sistema
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <Input
              label="Nova Senha"
              type="password"
              placeholder="Mínimo 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
              minLength={6}
            />

            <Input
              label="Confirmar Senha"
              type="password"
              placeholder="Digite a senha novamente"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              disabled={loading}
              minLength={6}
            />

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Processando...' : 'Criar Senha e Entrar'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}

export default function AceitarConvitePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <Card className="w-full max-w-md">
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Carregando...</p>
          </div>
        </Card>
      </div>
    }>
      <AceitarConviteContent />
    </Suspense>
  )
}
