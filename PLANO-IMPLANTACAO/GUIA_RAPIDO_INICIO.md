# 🚀 Guia Rápido de Início

## Passo a Passo para Começar o Desenvolvimento

### 1️⃣ Preparação do Ambiente

#### Instalar Dependências
```bash
# Node.js 18+ necessário
node --version

# Criar projeto Next.js
npx create-next-app@latest sao-vendelino --typescript --tailwind --app --no-src-dir

cd sao-vendelino
```

#### Instalar Dependências Principais
```bash
npm install @supabase/supabase-js @supabase/ssr
npm install next-pwa
npm install react-hook-form zod @hookform/resolvers
npm install date-fns
npm install recharts
npm install web-push
npm install clsx lucide-react
```

#### Instalar Dev Dependencies
```bash
npm install -D @types/node @types/react @types/react-dom
npm install -D typescript eslint eslint-config-next
```

---

### 2️⃣ Configuração do Supabase

#### Criar Projeto
1. Acesse [supabase.com](https://supabase.com)
2. Crie uma nova conta ou faça login
3. Clique em "New Project"
4. Preencha:
   - **Name**: `sao-vendelino`
   - **Database Password**: (anote em local seguro)
   - **Region**: Escolha a mais próxima (ex: South America)
5. Aguarde a criação (2-3 minutos)

#### Obter Credenciais
1. Vá em **Settings** > **API**
2. Copie:
   - **Project URL**
   - **anon/public key**
   - **service_role key** (mantenha secreto!)

#### Configurar Variáveis de Ambiente
Crie `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key
```

---

### 3️⃣ Configuração do Banco de Dados

#### Acessar SQL Editor
1. No Supabase, vá em **SQL Editor**
2. Clique em **New Query**

#### Executar Migração Inicial
Copie e execute o SQL da migração inicial (ver `ESTRUTURA_DETALHADA.md`)

#### Configurar Storage
1. Vá em **Storage**
2. Crie buckets:
   - `documentos` (público: false)
   - `comprovantes` (público: false)
3. Configure políticas RLS para os buckets
   - **📖 Guia detalhado**: Veja `GUIA_STORAGE_RLS.md` na raiz do projeto
   - **Método rápido**: Execute o SQL do arquivo `GUIA_STORAGE_RLS.md` no SQL Editor

---

### 4️⃣ Configuração do Next.js

#### Atualizar `next.config.js`
```javascript
const withPWA = require('next-pwa')({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development'
})

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
    ],
  },
}

module.exports = withPWA(nextConfig)
```

#### Criar Estrutura de Pastas
```bash
mkdir -p app/\(auth\)/login
mkdir -p app/\(dashboard\)/dashboard
mkdir -p app/\(dashboard\)/contas
mkdir -p components/ui
mkdir -p components/financeiro
mkdir -p lib/supabase
mkdir -p lib/auth
mkdir -p types
mkdir -p supabase/migrations
```

---

### 5️⃣ Configuração do PWA

#### Criar `public/manifest.json`
```json
{
  "name": "São Vendelino - Gestão Financeira",
  "short_name": "São Vendelino",
  "description": "Sistema de gestão financeira",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#1a1a1a",
  "orientation": "portrait",
  "icons": [
    {
      "src": "/icons/icon-192x192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/icon-512x512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

#### Gerar Ícones PWA
Use ferramenta online como [PWA Asset Generator](https://github.com/onderceylan/pwa-asset-generator) ou crie manualmente:
- 192x192px
- 512x512px

Salve em `public/icons/`

---

### 6️⃣ Configuração de Push Notifications

#### Gerar VAPID Keys
```bash
npm install -g web-push
web-push generate-vapid-keys
```

Salve as keys geradas em `.env.local`:
```env
NEXT_PUBLIC_VAPID_PUBLIC_KEY=sua-public-key
VAPID_PRIVATE_KEY=sua-private-key
VAPID_EMAIL=mailto:seu-email@example.com
```

#### Configurar Service Worker
O `next-pwa` gera automaticamente, mas você pode customizar em `public/sw.js`

---

### 7️⃣ Criar Cliente Supabase

#### `lib/supabase/client.ts`
```typescript
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

#### `lib/supabase/server.ts`
```typescript
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {}
        },
      },
    }
  )
}
```

---

### 8️⃣ Criar Página de Login

#### `app/(auth)/login/page.tsx`
```typescript
'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      alert(error.message)
    } else {
      router.push('/dashboard')
    }

    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={handleLogin} className="w-full max-w-md space-y-4">
        <h1 className="text-2xl font-bold text-center">Login</h1>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full p-2 border rounded"
          required
        />
        <input
          type="password"
          placeholder="Senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full p-2 border rounded"
          required
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full p-2 bg-blue-600 text-white rounded disabled:opacity-50"
        >
          {loading ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}
```

---

### 9️⃣ Criar Middleware de Autenticação

#### `middleware.ts` (raiz do projeto)
```typescript
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          response = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Proteger rotas do dashboard
  if (request.nextUrl.pathname.startsWith('/dashboard') && !user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Redirecionar usuários autenticados da página de login
  if (request.nextUrl.pathname.startsWith('/login') && user) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
```

---

### 🔟 Criar Dashboard Básico

#### `app/(dashboard)/dashboard/page.tsx`
```typescript
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Dashboard</h1>
      <p>Bem-vindo, {user.email}!</p>
    </div>
  )
}
```

---

### 1️⃣1️⃣ Testar Localmente

```bash
# Rodar em desenvolvimento
npm run dev

# Acessar
http://localhost:3000
```

---

### 1️⃣2️⃣ Deploy na Vercel

#### Conectar Repositório
1. Crie repositório no GitHub
2. Faça push do código
3. Acesse [vercel.com](https://vercel.com)
4. Importe o repositório

#### Configurar Variáveis de Ambiente
Na Vercel, vá em **Settings** > **Environment Variables** e adicione:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
- `VAPID_PRIVATE_KEY`
- `VAPID_EMAIL`

#### Deploy
1. Clique em **Deploy**
2. Aguarde o build
3. Acesse a URL fornecida

---

## 📝 Próximos Passos

1. ✅ Criar todas as tabelas no Supabase
2. ✅ Implementar autenticação completa
3. ✅ Criar CRUD de contas
4. ✅ Implementar transações
5. ✅ Adicionar sistema de aprovação
6. ✅ Implementar upload de documentos
7. ✅ Configurar notificações push
8. ✅ Criar relatórios e fechamentos

---

## 🆘 Troubleshooting

### Erro de conexão com Supabase
- Verifique as variáveis de ambiente
- Confirme que o projeto está ativo no Supabase
- Verifique a URL e keys

### PWA não funciona
- Verifique se `next-pwa` está instalado
- Confirme que `manifest.json` existe
- Teste em HTTPS (Vercel fornece automaticamente)

### Push notifications não funcionam
- Verifique se VAPID keys estão configuradas
- Confirme permissão do navegador
- Teste em HTTPS (obrigatório para push)

### Erro de build na Vercel
- Verifique logs de build
- Confirme que todas as dependências estão no `package.json`
- Verifique variáveis de ambiente

---

## 📚 Recursos Úteis

- [Next.js Docs](https://nextjs.org/docs)
- [Supabase Docs](https://supabase.com/docs)
- [Vercel Docs](https://vercel.com/docs)
- [PWA Guide](https://web.dev/progressive-web-apps/)

---

**Boa sorte com o desenvolvimento! 🚀**

