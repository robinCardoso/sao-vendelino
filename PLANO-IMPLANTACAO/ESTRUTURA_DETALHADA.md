# Estrutura Detalhada do Projeto

## 📂 Estrutura Completa de Pastas

```
sao-vendelino/
├── .env.local                    # Variáveis de ambiente locais
├── .env.example                  # Exemplo de variáveis
├── .gitignore
├── next.config.js                # Configuração Next.js + PWA
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
│
├── app/                          # Next.js 14 App Router
│   ├── layout.tsx                # Layout raiz
│   ├── page.tsx                  # Página inicial (redirect)
│   ├── globals.css               # Estilos globais
│   │
│   ├── (auth)/                   # Grupo de rotas de autenticação
│   │   ├── layout.tsx
│   │   ├── login/
│   │   │   └── page.tsx
│   │   └── recuperar-senha/
│   │       └── page.tsx
│   │
│   ├── (dashboard)/              # Grupo de rotas protegidas
│   │   ├── layout.tsx            # Layout com sidebar/header
│   │   ├── dashboard/
│   │   │   └── page.tsx          # Dashboard principal
│   │   │
│   │   ├── contas/
│   │   │   ├── page.tsx          # Lista de contas
│   │   │   ├── nova/
│   │   │   │   └── page.tsx      # Criar conta
│   │   │   └── [id]/
│   │   │       ├── page.tsx      # Detalhes da conta
│   │   │       └── editar/
│   │   │           └── page.tsx
│   │   │
│   │   ├── transacoes/
│   │   │   ├── page.tsx          # Lista de transações
│   │   │   ├── nova/
│   │   │   │   └── page.tsx      # Nova transação
│   │   │   └── [id]/
│   │   │       └── page.tsx      # Detalhes da transação
│   │   │
│   │   ├── transferencias/
│   │   │   ├── page.tsx          # Lista de transferências
│   │   │   ├── nova/
│   │   │   │   └── page.tsx      # Nova transferência
│   │   │   └── [id]/
│   │   │       └── page.tsx      # Detalhes da transferência
│   │   │
│   │   ├── documentos/
│   │   │   ├── page.tsx          # Lista de documentos
│   │   │   ├── upload/
│   │   │   │   └── page.tsx      # Upload de documento
│   │   │   └── [id]/
│   │   │       └── page.tsx      # Visualizar documento
│   │   │
│   │   ├── fechamentos/
│   │   │   ├── page.tsx          # Lista de fechamentos
│   │   │   └── [id]/
│   │   │       └── page.tsx      # Detalhes do fechamento
│   │   │
│   │   ├── relatorios/
│   │   │   └── page.tsx          # Relatórios
│   │   │
│   │   └── perfil/
│   │       └── page.tsx          # Perfil do usuário
│   │
│   └── api/                      # API Routes
│       ├── webhook/
│       │   └── supabase/
│       │       └── route.ts      # Webhooks do Supabase
│       ├── push/
│       │   ├── subscribe/
│       │   │   └── route.ts      # Registrar subscription
│       │   └── send/
│       │       └── route.ts      # Enviar notificação
│       └── upload/
│           └── route.ts          # Upload de arquivos
│
├── components/
│   ├── ui/                       # Componentes base (shadcn/ui)
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── select.tsx
│   │   ├── toast.tsx
│   │   └── ...
│   │
│   ├── financeiro/
│   │   ├── ContaCard.tsx         # Card de conta
│   │   ├── ContaForm.tsx         # Formulário de conta
│   │   ├── TransacaoCard.tsx     # Card de transação
│   │   ├── TransacaoForm.tsx     # Formulário de transação
│   │   ├── TransferenciaForm.tsx # Formulário de transferência
│   │   ├── TransferenciaCard.tsx # Card de transferência
│   │   ├── SaldoDisplay.tsx       # Display de saldo
│   │   └── AprovacaoButton.tsx   # Botão de aprovação
│   │
│   ├── documentos/
│   │   ├── DocumentUpload.tsx    # Upload de documento
│   │   ├── DocumentCard.tsx      # Card de documento
│   │   ├── DocumentViewer.tsx    # Visualizador de PDF
│   │   ├── ImageGallery.tsx      # Galeria de imagens
│   │   └── FilePreview.tsx       # Preview de arquivo
│   │
│   ├── layout/
│   │   ├── Header.tsx            # Cabeçalho
│   │   ├── Sidebar.tsx           # Menu lateral (mobile: drawer)
│   │   ├── BottomNav.tsx         # Navegação inferior (mobile)
│   │   ├── NotificationBell.tsx  # Sino de notificações
│   │   └── UserMenu.tsx          # Menu do usuário
│   │
│   ├── dashboard/
│   │   ├── DashboardStats.tsx    # Estatísticas do dashboard
│   │   ├── ContasOverview.tsx    # Visão geral de contas
│   │   ├── RecentTransactions.tsx # Transações recentes
│   │   └── Charts/
│   │       ├── SaldoChart.tsx
│   │       └── ReceitasDespesasChart.tsx
│   │
│   └── shared/
│       ├── LoadingSpinner.tsx
│       ├── ErrorMessage.tsx
│       ├── EmptyState.tsx
│       └── SearchBar.tsx
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # Cliente Supabase (browser)
│   │   ├── server.ts             # Cliente Supabase (server)
│   │   ├── middleware.ts         # Middleware de auth
│   │   └── queries/              # Funções de query
│   │       ├── contas.ts
│   │       ├── transacoes.ts
│   │       ├── transferencias.ts
│   │       └── documentos.ts
│   │
│   ├── auth/
│   │   ├── permissions.ts        # Lógica de permissões
│   │   ├── roles.ts              # Definição de roles
│   │   └── middleware.ts         # Middleware de autorização
│   │
│   ├── push/
│   │   ├── notifications.ts      # Funções de notificação
│   │   ├── service-worker.ts     # Service worker
│   │   └── vapid.ts              # Gerenciamento VAPID
│   │
│   ├── utils/
│   │   ├── format.ts             # Formatação (moeda, data)
│   │   ├── validation.ts         # Validações
│   │   ├── upload.ts             # Helpers de upload
│   │   └── cn.ts                 # Class names (clsx)
│   │
│   └── hooks/
│       ├── useAuth.ts            # Hook de autenticação
│       ├── usePermissions.ts     # Hook de permissões
│       ├── useNotifications.ts   # Hook de notificações
│       └── useRealtime.ts         # Hook de realtime
│
├── types/
│   ├── database.types.ts        # Tipos gerados do Supabase
│   ├── index.ts                  # Tipos customizados
│   └── enums.ts                  # Enums do sistema
│
├── supabase/
│   ├── migrations/
│   │   ├── 20250101000000_initial_schema.sql
│   │   ├── 20250102000000_add_rls_policies.sql
│   │   └── 20250103000000_add_functions.sql
│   │
│   ├── functions/
│   │   ├── send-notification/
│   │   │   └── index.ts
│   │   └── generate-fechamento/
│   │       └── index.ts
│   │
│   └── config.toml
│
├── public/
│   ├── manifest.json             # Manifest PWA
│   ├── sw.js                     # Service Worker
│   ├── icons/
│   │   ├── icon-72x72.png
│   │   ├── icon-96x96.png
│   │   ├── icon-128x128.png
│   │   ├── icon-144x144.png
│   │   ├── icon-152x152.png
│   │   ├── icon-192x192.png
│   │   ├── icon-384x384.png
│   │   └── icon-512x512.png
│   └── images/
│       └── logo.png
│
└── scripts/
    ├── seed.ts                   # Script de seed
    └── generate-types.ts         # Gerar tipos do Supabase
```

---

## 🔧 Arquivos de Configuração

### `next.config.js`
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
    domains: ['your-supabase-project.supabase.co'],
  },
  experimental: {
    serverActions: true,
  },
}

module.exports = withPWA(nextConfig)
```

### `package.json` (dependências principais)
```json
{
  "name": "sao-vendelino",
  "version": "1.0.0",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "db:types": "supabase gen types typescript --local > types/database.types.ts"
  },
  "dependencies": {
    "next": "^14.0.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "@supabase/supabase-js": "^2.38.0",
    "@supabase/ssr": "^0.0.10",
    "tailwindcss": "^3.3.0",
    "autoprefixer": "^10.4.16",
    "postcss": "^8.4.31",
    "next-pwa": "^5.6.0",
    "date-fns": "^2.30.0",
    "react-hook-form": "^7.48.2",
    "zod": "^3.22.4",
    "@hookform/resolvers": "^3.3.2",
    "recharts": "^2.10.3",
    "react-pdf": "^7.5.1",
    "web-push": "^3.6.6",
    "clsx": "^2.0.0",
    "lucide-react": "^0.294.0"
  },
  "devDependencies": {
    "@types/node": "^20.10.0",
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "typescript": "^5.3.0",
    "eslint": "^8.54.0",
    "eslint-config-next": "^14.0.0"
  }
}
```

### `.env.example`
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# VAPID Keys (Push Notifications)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your-vapid-public-key
VAPID_PRIVATE_KEY=your-vapid-private-key
VAPID_EMAIL=mailto:your-email@example.com

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 📝 Exemplos de Código

### `lib/supabase/client.ts`
```typescript
import { createBrowserClient } from '@supabase/ssr'
import { Database } from '@/types/database.types'

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

### `lib/supabase/server.ts`
```typescript
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { Database } from '@/types/database.types'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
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
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    }
  )
}
```

### `lib/auth/permissions.ts`
```typescript
export type UserRole = 'presidente' | 'tesoureiro' | 'conselho'

export const permissions = {
  presidente: {
    viewAll: true,
    createTransaction: true,
    approveTransaction: true,
    createTransfer: true,
    approveTransfer: true,
    manageAccounts: true,
    viewReports: true,
    manageUsers: true,
  },
  tesoureiro: {
    viewAll: true,
    createTransaction: true,
    approveTransaction: true,
    createTransfer: true,
    approveTransfer: true,
    manageAccounts: true,
    viewReports: true,
    manageUsers: false,
  },
  conselho: {
    viewAll: false,
    createTransaction: false,
    approveTransaction: true,
    createTransfer: false,
    approveTransfer: true,
    manageAccounts: false,
    viewReports: true,
    manageUsers: false,
  },
} as const

export function hasPermission(
  role: UserRole,
  permission: keyof typeof permissions.presidente
): boolean {
  return permissions[role]?.[permission] ?? false
}
```

### `components/financeiro/ContaCard.tsx`
```typescript
'use client'

import { Card } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils/format'
import { Conta } from '@/types'

interface ContaCardProps {
  conta: Conta
  onClick?: () => void
}

export function ContaCard({ conta, onClick }: ContaCardProps) {
  return (
    <Card
      className="p-4 cursor-pointer hover:shadow-lg transition-shadow"
      onClick={onClick}
    >
      <div className="flex justify-between items-start mb-2">
        <div>
          <h3 className="font-semibold text-lg">{conta.nome}</h3>
          <p className="text-sm text-gray-500 capitalize">{conta.tipo}</p>
        </div>
        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
          {conta.ativa ? 'Ativa' : 'Inativa'}
        </span>
      </div>
      <div className="mt-4">
        <p className="text-2xl font-bold text-green-600">
          {formatCurrency(conta.saldo_atual)}
        </p>
      </div>
    </Card>
  )
}
```

### `app/(dashboard)/contas/page.tsx`
```typescript
import { createClient } from '@/lib/supabase/server'
import { ContaCard } from '@/components/financeiro/ContaCard'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { redirect } from 'next/navigation'

export default async function ContasPage() {
  const supabase = await createClient()
  
  // Verificar autenticação
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Buscar contas
  const { data: contas, error } = await supabase
    .from('contas')
    .select('*')
    .eq('ativa', true)
    .order('nome')

  if (error) {
    return <div>Erro ao carregar contas</div>
  }

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Contas</h1>
        <Link href="/contas/nova">
          <Button>Nova Conta</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {contas?.map((conta) => (
          <Link key={conta.id} href={`/contas/${conta.id}`}>
            <ContaCard conta={conta} />
          </Link>
        ))}
      </div>
    </div>
  )
}
```

---

## 🗄️ Migrações SQL Exemplo

### `supabase/migrations/20250101000000_initial_schema.sql`
```sql
-- Criar extensões
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enum para tipo de usuário
CREATE TYPE user_role AS ENUM ('presidente', 'tesoureiro', 'conselho');

-- Enum para tipo de conta
CREATE TYPE conta_tipo AS ENUM ('comunidade', 'igreja', 'evento', 'projeto');

-- Enum para tipo de transação
CREATE TYPE transacao_tipo AS ENUM ('receita', 'despesa', 'transferencia');

-- Enum para status
CREATE TYPE status_enum AS ENUM ('pendente', 'aprovado', 'rejeitado');

-- Tabela de contas
CREATE TABLE contas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL,
  tipo conta_tipo NOT NULL,
  saldo_atual DECIMAL(15, 2) DEFAULT 0.00,
  descricao TEXT,
  ativa BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de transações
CREATE TABLE transacoes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conta_id UUID NOT NULL REFERENCES contas(id) ON DELETE CASCADE,
  tipo transacao_tipo NOT NULL,
  valor DECIMAL(15, 2) NOT NULL,
  descricao TEXT,
  categoria TEXT,
  data_transacao DATE NOT NULL DEFAULT CURRENT_DATE,
  transferencia_id UUID REFERENCES transferencias(id),
  aprovado_por UUID REFERENCES auth.users(id),
  status status_enum DEFAULT 'pendente',
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de transferências
CREATE TABLE transferencias (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conta_origem_id UUID NOT NULL REFERENCES contas(id),
  conta_destino_id UUID NOT NULL REFERENCES contas(id),
  valor DECIMAL(15, 2) NOT NULL,
  descricao TEXT,
  data_transferencia DATE NOT NULL DEFAULT CURRENT_DATE,
  aprovado_por UUID REFERENCES auth.users(id),
  status status_enum DEFAULT 'pendente',
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CHECK (conta_origem_id != conta_destino_id)
);

-- Trigger para atualizar saldo ao criar transação
CREATE OR REPLACE FUNCTION atualizar_saldo_conta()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.tipo = 'receita' THEN
    UPDATE contas
    SET saldo_atual = saldo_atual + NEW.valor
    WHERE id = NEW.conta_id;
  ELSIF NEW.tipo = 'despesa' THEN
    UPDATE contas
    SET saldo_atual = saldo_atual - NEW.valor
    WHERE id = NEW.conta_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_atualizar_saldo
AFTER INSERT ON transacoes
FOR EACH ROW
WHEN (NEW.status = 'aprovado')
EXECUTE FUNCTION atualizar_saldo_conta();

-- Índices para performance
CREATE INDEX idx_transacoes_conta_id ON transacoes(conta_id);
CREATE INDEX idx_transacoes_data ON transacoes(data_transacao);
CREATE INDEX idx_transacoes_status ON transacoes(status);
CREATE INDEX idx_contas_tipo ON contas(tipo);
```

---

## 📱 Service Worker (`public/sw.js`)
```javascript
const CACHE_NAME = 'sao-vendelino-v1'
const urlsToCache = [
  '/',
  '/dashboard',
  '/manifest.json',
]

// Install
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache)
    })
  )
})

// Fetch
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request)
    })
  )
})

// Push notifications
self.addEventListener('push', (event) => {
  const data = event.data.json()
  const options = {
    body: data.body,
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-72x72.png',
    vibrate: [200, 100, 200],
    data: {
      url: data.url,
    },
  }

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  )
})

// Notification click
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    clients.openWindow(event.notification.data.url || '/')
  )
})
```

---

Este documento complementa o plano principal com detalhes técnicos e exemplos práticos de implementação.

