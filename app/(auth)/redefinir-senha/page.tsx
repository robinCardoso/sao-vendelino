'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Input from '@/components/ui/input'
import Button from '@/components/ui/button'
import Card from '@/components/ui/card'

function RedefinirSenhaContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loadingToken, setLoadingToken] = useState(true)
  const [tokenValid, setTokenValid] = useState(false)

  useEffect(() => {
    async function processRecovery() {
      // Verificar se há token nos query params
      let accessToken = searchParams.get('access_token')
      let tokenType = searchParams.get('type')

      // Ou verificar no hash da URL
      if (!accessToken) {
        const hash = window.location.hash
        if (hash) {
          const params = new URLSearchParams(hash.substring(1))
          accessToken = params.get('access_token')
          tokenType = params.get('type')
        }
      }

      if (!accessToken || tokenType !== 'recovery') {
        setError('Link de recuperação inválido ou expirado.')
        setLoadingToken(false)
        return
      }

      try {
        // Fazer login com o token de recuperação
        const { data: { session }, error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: searchParams.get('refresh_token') || '',
        })

        if (sessionError) {
          setError(sessionError.message)
          setLoadingToken(false)
          return
        }

        if (session?.user) {
          setTokenValid(true)
          setLoadingToken(false)
        } else {
          setError('Não foi possível processar o link de recuperação.')
          setLoadingToken(false)
        }
      } catch (err) {
        setError('Erro ao processar link de recuperação.')
        setLoadingToken(false)
      }
    }

    processRecovery()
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
      // Atualizar senha
      const { error: updateError } = await supabase.auth.updateUser({
        password: password,
      })

      if (updateError) {
        setError(updateError.message)
        setLoading(false)
        return
      }

      // Sucesso! Redirecionar para o dashboard
      router.push('/dashboard')
      router.refresh()
    } catch (err) {
      setError('Erro ao redefinir senha. Tente novamente.')
      setLoading(false)
    }
  }

  if (loadingToken) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <Card className="w-full max-w-md">
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Verificando link...</p>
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
              Link Inválido
            </h1>
            <p className="text-gray-600 mb-4">{error || 'Link de recuperação inválido ou expirado.'}</p>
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
              Redefinir Senha
            </h1>
            <p className="text-gray-600">
              Digite sua nova senha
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
              {loading ? 'Redefinindo...' : 'Redefinir Senha'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
    )
}

export default function RedefinirSenhaPage() {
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
      <RedefinirSenhaContent />
    </Suspense>
  )
}
