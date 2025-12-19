# Plano de Desenvolvimento - Sistema Financeiro Comunidade São Vendelino

## 📋 Visão Geral

Sistema financeiro completo para gestão de contas, transferências e documentos da Comunidade São Vendelino, desenvolvido com foco 100% mobile, utilizando Vercel para hospedagem e Supabase como backend.

---

## 🎯 Objetivos do Sistema

1. **Gestão Financeira Completa**
   - Múltiplos tipos de contas (Comunidade, Igreja, Eventos, Projetos)
   - Transferências entre contas
   - Controle de receitas e despesas
   - Fechamentos mensais

2. **Gestão de Documentos**
   - Upload e armazenamento de PDFs
   - Upload de fotos de comprovantes
   - Organização por categorias (Eventos, Obras, Contas)

3. **Controle de Acesso Hierárquico**
   - Presidente: Acesso total
   - Tesoureiro: Gestão financeira completa
   - Conselho: Visualização e aprovações

4. **Experiência Mobile-First**
   - PWA automático
   - Notificações push
   - Interface otimizada para smartphones

---

## 🛠️ Stack Tecnológica

### Frontend
- **Framework**: Next.js 14+ (App Router)
- **UI**: React Native Web / Tailwind CSS
- **PWA**: next-pwa
- **Notificações**: Web Push API + Service Workers
- **Hospedagem**: Vercel

### Backend
- **Database**: Supabase (PostgreSQL)
- **Autenticação**: Supabase Auth
- **Storage**: Supabase Storage (para PDFs e imagens)
- **Realtime**: Supabase Realtime (para atualizações em tempo real)
- **Edge Functions**: Supabase Edge Functions (para lógica serverless)

### Mobile
- **PWA**: Configuração completa com manifest.json
- **Service Worker**: Para notificações offline
- **Push Notifications**: VAPID keys + Web Push

---

## 📁 Estrutura do Projeto

```
sao-vendelino/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Rotas de autenticação
│   │   ├── login/
│   │   └── layout.tsx
│   ├── (dashboard)/              # Rotas protegidas
│   │   ├── dashboard/
│   │   ├── contas/
│   │   ├── transferencias/
│   │   ├── documentos/
│   │   └── layout.tsx
│   ├── api/                      # API Routes
│   │   ├── webhook/
│   │   └── push/
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── ui/                       # Componentes base (shadcn/ui)
│   ├── financeiro/
│   │   ├── ContaCard.tsx
│   │   ├── TransferenciaForm.tsx
│   │   └── TransacaoList.tsx
│   ├── documentos/
│   │   ├── DocumentUpload.tsx
│   │   └── DocumentViewer.tsx
│   └── layout/
│       ├── Header.tsx
│       ├── Sidebar.tsx
│       └── NotificationBell.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── server.ts
│   │   └── middleware.ts
│   ├── push/
│   │   └── notifications.ts
│   └── utils/
├── public/
│   ├── manifest.json
│   ├── sw.js
│   └── icons/                    # Ícones PWA
├── types/
│   ├── database.types.ts         # Tipos gerados do Supabase
│   └── index.ts
├── supabase/
│   ├── migrations/               # Migrações do banco
│   ├── functions/                # Edge Functions
│   └── config.toml
└── package.json
```

---

## 🗄️ Estrutura do Banco de Dados (Supabase)

### Tabelas Principais

#### 1. **users** (estendida do Supabase Auth)
```sql
- id (uuid, PK)
- email (text)
- nome (text)
- tipo_usuario (enum: 'presidente', 'tesoureiro', 'conselho')
- ativo (boolean)
- created_at (timestamp)
```

#### 2. **contas**
```sql
- id (uuid, PK)
- nome (text) -- "Comunidade São Vendelino", "Igreja São Vendelino", etc.
- tipo (enum: 'comunidade', 'igreja', 'evento', 'projeto')
- saldo_atual (decimal)
- descricao (text)
- ativa (boolean)
- created_at (timestamp)
- updated_at (timestamp)
```

#### 3. **transacoes** (com parcelamento e pagamento)
```sql
- id (uuid, PK)
- conta_id (uuid, FK -> contas.id)
- tipo (enum: 'receita', 'despesa')
- valor (decimal)
- descricao (text)
- categoria (text)
- data_transacao (date)
- data_vencimento (date, nullable) -- Data de vencimento da parcela
- data_pagamento (date, nullable) -- Data em que foi pago/recebido
- pago (boolean, default false) -- Se foi pago/recebido
- parcela_numero (integer, nullable) -- Número da parcela (1, 2, 3...)
- parcela_total (integer, nullable) -- Total de parcelas
- transacao_pai_id (uuid, FK -> transacoes.id, nullable) -- ID da transação pai (parcelamento)
- valor_original (decimal, nullable) -- Valor original antes do parcelamento
- transferencia_id (uuid, nullable) -- Para vincular transferências
- evento_id (uuid, FK -> eventos.id, nullable) -- Para vincular eventos
- aprovado_por (uuid, FK -> users.id, nullable)
- status (enum: 'pendente', 'aprovado', 'rejeitado')
- created_by (uuid, FK -> users.id)
- excluido (boolean, default false) -- Soft delete
- deleted_at (timestamp, nullable) -- Data da exclusão
- created_at (timestamp)
```

#### 4. **transferencias**
```sql
- id (uuid, PK)
- conta_origem_id (uuid, FK -> contas.id)
- conta_destino_id (uuid, FK -> contas.id)
- valor (decimal)
- descricao (text)
- data_transferencia (date)
- evento_id (uuid, FK -> eventos.id, nullable) -- Para vincular eventos
- aprovado_por (uuid, FK -> users.id, nullable)
- status (enum: 'pendente', 'aprovado', 'rejeitado')
- created_by (uuid, FK -> users.id)
- excluido (boolean, default false) -- Soft delete
- deleted_at (timestamp, nullable) -- Data da exclusão
- created_at (timestamp)
```

#### 5. **documentos**
```sql
- id (uuid, PK)
- nome (text)
- tipo (enum: 'pdf', 'imagem')
- arquivo_url (text) -- URL do Supabase Storage
- categoria (text) -- "evento", "obra", "conta", etc.
- conta_id (uuid, FK -> contas.id, nullable)
- transacao_id (uuid, FK -> transacoes.id, nullable)
- tamanho (bigint)
- mime_type (text)
- uploaded_by (uuid, FK -> users.id)
- created_at (timestamp)
```

#### 6. **notificacoes**
```sql
- id (uuid, PK)
- user_id (uuid, FK -> users.id)
- tipo (enum: 'transacao', 'transferencia', 'aprovacao', 'sistema')
- titulo (text)
- mensagem (text)
- lida (boolean)
- link (text, nullable)
- created_at (timestamp)
```

#### 7. **categorias**
```sql
- id (uuid, PK)
- nome (text, NOT NULL)
- cor (text, NOT NULL) -- Código hexadecimal da cor
- descricao (text, nullable)
- created_by (uuid, FK -> users.id)
- excluido (boolean, default false) -- Soft delete
- deleted_at (timestamp, nullable)
- created_at (timestamp)
```

#### 8. **eventos**
```sql
- id (uuid, PK)
- nome (text, NOT NULL)
- descricao (text, nullable)
- data_inicio (date, NOT NULL)
- data_fim (date, nullable)
- status (text, default 'ativo') -- 'ativo', 'concluido', 'cancelado'
- created_by (uuid, FK -> users.id)
- excluido (boolean, default false) -- Soft delete
- deleted_at (timestamp, nullable)
- created_at (timestamp)
```

#### 9. **movimentacoes** (Log de Auditoria)
```sql
- id (uuid, PK)
- user_id (uuid, FK -> users.id, NOT NULL)
- tipo_acao (text, NOT NULL) -- 'criar', 'atualizar', 'excluir', 'aprovar', 'rejeitar', 'estornar'
- entidade_tipo (text, NOT NULL) -- 'transacao', 'transferencia', 'conta', 'categoria', 'evento'
- entidade_id (uuid, NOT NULL)
- descricao (text, NOT NULL)
- dados_anteriores (jsonb, nullable) -- Dados antes da atualização
- dados_novos (jsonb, nullable) -- Dados após a atualização
- ip_address (text, nullable)
- user_agent (text, nullable)
- created_at (timestamp)
```

#### 10. **fechamentos**
```sql
- id (uuid, PK)
- conta_id (uuid, FK -> contas.id)
- mes (integer)
- ano (integer)
- saldo_inicial (decimal)
- saldo_final (decimal)
- receitas_total (decimal)
- despesas_total (decimal)
- documento_url (text, nullable) -- PDF do fechamento
- aprovado_por (uuid, FK -> users.id, nullable)
- excluido (boolean, default false) -- Soft delete
- deleted_at (timestamp, nullable)
- created_at (timestamp)
```

### Políticas RLS (Row Level Security)

```sql
-- Exemplo: Usuários só veem transações de contas que têm permissão
CREATE POLICY "Usuários veem transações de suas contas"
ON transacoes FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM contas
    WHERE contas.id = transacoes.conta_id
    AND (
      -- Presidente vê tudo
      (SELECT tipo_usuario FROM users WHERE id = auth.uid()) = 'presidente'
      OR
      -- Tesoureiro vê tudo
      (SELECT tipo_usuario FROM users WHERE id = auth.uid()) = 'tesoureiro'
      OR
      -- Conselho vê apenas aprovadas
      (
        (SELECT tipo_usuario FROM users WHERE id = auth.uid()) = 'conselho'
        AND transacoes.status = 'aprovado'
      )
    )
  )
);
```

---

## 🚀 Fases de Desenvolvimento

### **FASE 1: Setup e Infraestrutura** ✅ **CONCLUÍDA**

#### 1.1 Configuração Inicial
- [x] Criar projeto Next.js com TypeScript
- [x] Configurar Supabase (projeto, database, storage)
- [ ] Configurar Vercel (deploy, variáveis de ambiente) - **Pendente: aguardando deploy**
- [x] Setup de autenticação Supabase
- [x] Configurar PWA (manifest.json, service worker)
- [ ] Setup de notificações push (VAPID keys) - **Pendente: aguardando implementação**

#### 1.2 Banco de Dados
- [x] Criar todas as tabelas
- [x] Configurar RLS (Row Level Security) - **Básico implementado**
- [x] Criar funções SQL (triggers, cálculos)
- [x] Trigger para criar perfil de usuário automaticamente
- [ ] Seed de dados iniciais (contas, usuários admin) - **Opcional**

#### 1.3 UI Base
- [x] Instalar e configurar Tailwind CSS
- [x] Criar componentes base (Button, Input, Card, Select)
- [x] Layout responsivo mobile-first
- [x] Tema e cores da aplicação

---

### **FASE 2: Autenticação e Controle de Acesso** ✅ **CONCLUÍDA**

#### 2.1 Sistema de Login
- [x] Página de login
- [x] Integração com Supabase Auth
- [x] Recuperação de senha
- [x] Aceitar convite do Supabase
- [x] Criar senha após convite
- [x] Redefinir senha via link
- [x] Middleware de autenticação (Next.js)

#### 2.2 Controle de Acesso
- [x] Sistema de permissões por tipo de usuário
- [x] Buscar perfil do usuário
- [x] Dashboards personalizados por tipo
- [x] Navegação mobile adaptada por permissões
- [x] Proteção de rotas no middleware

---

### **FASE 3: Gestão de Contas** ✅ **CONCLUÍDA**

#### 3.1 CRUD de Contas
- [x] Listagem de contas (cards mobile-friendly)
- [x] Criação de nova conta
- [x] Edição de conta
- [x] Visualização de detalhes (saldo, histórico)
- [x] Componente ContaCard reutilizável

#### 3.2 Dashboard Financeiro
- [x] Visão geral de todas as contas
- [x] Dashboards personalizados por tipo de usuário:
  - [x] Dashboard Presidente (acesso total)
  - [x] Dashboard Tesoureiro (gestão financeira)
  - [x] Dashboard Conselho (apenas aprovações)
- [ ] Gráficos de saldos (Chart.js ou Recharts) - **Pendente**
- [ ] Filtros por tipo de conta - **Pendente**
- [ ] Busca e ordenação - **Pendente**

---

### **FASE 4: Transações e Transferências** ✅ **CONCLUÍDA**

#### 4.1 Gestão de Transações
- [x] Formulário de receita/despesa (unificado)
- [x] Listagem de transações (com filtros por mês/ano)
- [x] Filtros por mês e ano (padrão: mês/ano atual)
- [x] Parcelamento avançado (até 240 parcelas)
  - [x] Edição individual de valores
  - [x] Recalculo automático de parcelas seguintes
  - [x] Validação de limites (min: R$ 1,00, max: R$ 500.000,00)
- [x] Marcar como pago/recebido
  - [x] Validação de data
  - [x] Opção de atualizar data de vencimento
  - [x] Estorno de transações pagas
- [x] Exclusão de parcelas (com opções flexíveis)
- [x] Atualização de saldo automática (trigger SQL - apenas quando aprovado)
- [x] Vinculação com eventos e categorias

#### 4.2 Sistema de Transferências
- [x] Formulário de transferência
- [x] Validação de saldo suficiente
- [x] Histórico de transferências
- [x] Atualização automática de saldos (origem e destino)
- [x] Vinculação com eventos

#### 4.3 Sistema de Aprovação
- [x] Workflow de aprovação básico
- [ ] Notificações push para aprovadores
- [x] Histórico de aprovações
- [x] Rejeição de transações/transferências

---

### **FASE 5: Categorias e Eventos** ✅ **CONCLUÍDA**

#### 5.1 Categorias
- [x] CRUD completo de categorias
- [x] Paleta de cores pré-definida (30-40 cores)
- [x] Seletor visual de cores
- [x] Integração com transações
- [x] Soft delete

#### 5.2 Eventos
- [x] CRUD completo de eventos
- [x] Vinculação de transações e transferências
- [x] Cálculo automático de saldo (receitas - despesas)
- [x] Visualização de receitas e despesas por evento
- [x] Status de eventos
- [x] Soft delete

### **FASE 6: Auditoria e Soft Delete** ✅ **CONCLUÍDA**

#### 6.1 Movimentações (Auditoria)
- [x] Tabela de movimentações
- [x] Log completo de ações (criar, atualizar, excluir, aprovar, rejeitar, estornar)
- [x] Rastreamento de usuário, IP e user agent
- [x] Dados anteriores e novos (para atualizações)
- [x] Interface de visualização com filtros

#### 6.2 Soft Delete
- [x] Implementado em todas as tabelas principais
- [x] Colunas `excluido` (boolean) e `deleted_at` (timestamp)
- [x] Índices otimizados para consultas
- [x] Políticas RLS atualizadas

### **FASE 7: Gestão de Documentos** ⏳ **PENDENTE**

#### 5.1 Upload de Arquivos
- [ ] Upload de PDFs (Supabase Storage)
- [ ] Upload de imagens (com preview)
- [ ] Compressão de imagens (client-side)
- [ ] Progress bar de upload
- [ ] Validação de tipo e tamanho

#### 5.2 Visualização e Organização
- [ ] Visualizador de PDFs (react-pdf ou iframe)
- [ ] Galeria de imagens
- [ ] Download de arquivos
- [ ] Organização por categoria
- [ ] Vinculação com transações/contas

---

### **FASE 8: Notificações Push** ⏳ **PENDENTE**

#### 6.1 Configuração Push
- [ ] Service Worker para notificações
- [ ] Solicitação de permissão
- [ ] Registro de subscription (Supabase)
- [ ] Gerenciamento de tokens

#### 6.2 Sistema de Notificações
- [ ] Notificações de novas transações
- [ ] Notificações de aprovações pendentes
- [ ] Notificações de transferências
- [ ] Centro de notificações na UI
- [ ] Marcar como lida

---

### **FASE 9: Fechamentos e Relatórios** ⏳ **PENDENTE**

#### 7.1 Fechamentos Mensais
- [ ] Geração automática de fechamento
- [ ] Cálculo de saldos e totais
- [ ] Geração de PDF do fechamento
- [ ] Histórico de fechamentos
- [ ] Aprovação de fechamentos

#### 7.2 Relatórios
- [ ] Relatório de receitas/despesas
- [ ] Relatório por período
- [ ] Exportação para PDF/Excel
- [ ] Gráficos de análise

---

### **FASE 8: PWA e Otimizações** (Semana 11)

#### 8.1 PWA Completo
- [ ] Manifest.json completo
- [ ] Ícones em múltiplos tamanhos
- [ ] Splash screen
- [ ] Instalação na home screen
- [ ] Modo offline básico

#### 8.2 Performance
- [ ] Otimização de imagens (next/image)
- [ ] Lazy loading
- [ ] Code splitting
- [ ] Cache de assets
- [ ] Compressão de dados

---

### **FASE 9: Testes e Ajustes** (Semana 12)

#### 9.1 Testes
- [ ] Testes de funcionalidades
- [ ] Testes de permissões
- [ ] Testes em diferentes dispositivos
- [ ] Testes de performance
- [ ] Testes de segurança

#### 9.2 Ajustes Finais
- [ ] Correção de bugs
- [ ] Melhorias de UX
- [ ] Ajustes de design
- [ ] Documentação

---

## 🔐 Segurança

### Implementações de Segurança

1. **Autenticação**
   - JWT tokens do Supabase
   - Refresh tokens automáticos
   - Sessões seguras

2. **Autorização**
   - Row Level Security (RLS) no Supabase
   - Middleware de permissões no Next.js
   - Validação server-side

3. **Dados Sensíveis**
   - Variáveis de ambiente para secrets
   - Criptografia de dados sensíveis
   - HTTPS obrigatório

4. **Upload de Arquivos**
   - Validação de tipo MIME
   - Limite de tamanho
   - Sanitização de nomes
   - Storage privado com RLS

---

## 📱 PWA - Progressive Web App

### Configuração

1. **manifest.json**
```json
{
  "name": "São Vendelino - Gestão Financeira",
  "short_name": "São Vendelino",
  "description": "Sistema de gestão financeira da Comunidade São Vendelino",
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

2. **Service Worker**
   - Cache de assets estáticos
   - Estratégia de cache (Cache First, Network First)
   - Atualização automática

3. **Instalação**
   - Botão "Adicionar à Tela Inicial"
   - Prompt automático (após uso)
   - Instruções visuais

---

## 🔔 Notificações Push

### Implementação

1. **Configuração**
   - VAPID keys (gerar no Supabase ou Firebase)
   - Service Worker com push listener
   - Subscription management

2. **Tipos de Notificações**
   - Nova transação criada
   - Transferência pendente de aprovação
   - Aprovação/rejeição de transação
   - Fechamento mensal gerado
   - Lembretes importantes

3. **Gerenciamento**
   - Tabela de subscriptions no Supabase
   - Envio via Edge Function ou API Route
   - Centro de notificações na UI

---

## 🎨 Design e UX

### Princípios

1. **Mobile-First**
   - Design pensado primeiro para mobile
   - Touch-friendly (botões grandes, espaçamento adequado)
   - Navegação intuitiva (bottom navigation)

2. **Acessibilidade**
   - Contraste adequado
   - Tamanhos de fonte legíveis
   - Navegação por teclado
   - Screen reader friendly

3. **Performance**
   - Carregamento rápido (< 3s)
   - Animações suaves
   - Feedback visual imediato

### Componentes UI Sugeridos

- **shadcn/ui** ou **Radix UI** (componentes acessíveis)
- **Tailwind CSS** (estilização)
- **Framer Motion** (animações, opcional)

---

## 📊 Métricas e Monitoramento

### Implementar

1. **Analytics**
   - Vercel Analytics
   - Eventos customizados (transações, uploads)

2. **Erros**
   - Sentry ou similar
   - Logs estruturados

3. **Performance**
   - Web Vitals
   - Core Web Vitals tracking

---

## 🚢 Deploy e CI/CD

### Pipeline

1. **GitHub Actions** (ou similar)
   - Testes automáticos
   - Build e deploy na Vercel
   - Migrations do Supabase

2. **Ambientes**
   - Development (local)
   - Staging (Vercel Preview)
   - Production (Vercel Production)

3. **Variáveis de Ambiente**
   - Supabase URL e keys
   - VAPID keys
   - Secrets de API

---

## 📝 Próximos Passos Imediatos

1. **Criar repositório Git**
2. **Configurar projeto Next.js**
3. **Configurar Supabase**
4. **Criar estrutura inicial do banco**
5. **Implementar autenticação básica**
6. **Criar layout mobile-first**

---

## 📚 Recursos e Documentação

- [Next.js Documentation](https://nextjs.org/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [Vercel Documentation](https://vercel.com/docs)
- [PWA Guide](https://web.dev/progressive-web-apps/)
- [Web Push Notifications](https://web.dev/push-notifications-overview/)

---

## ⚠️ Considerações Importantes

1. **LGPD Compliance**
   - Política de privacidade
   - Consentimento de dados
   - Direito ao esquecimento

2. **Backup**
   - Backup automático do Supabase
   - Versionamento de documentos

3. **Escalabilidade**
   - Estrutura preparada para crescimento
   - Otimização de queries
   - Cache estratégico

---

---

## 📊 Status Atual da Implementação

### ✅ Concluído (35% do projeto)

**FASE 1: Setup e Infraestrutura** - ✅ 100%
- Projeto Next.js configurado
- Supabase configurado (database, storage, RLS)
- PWA configurado
- Componentes UI base criados
- Triggers e funções SQL implementadas

**FASE 2: Autenticação e Controle de Acesso** - ✅ 100%
- Sistema de login completo
- Aceitar convites do Supabase
- Recuperar/redefinir senha
- Dashboards personalizados por tipo de usuário
- Sistema de permissões implementado

**FASE 3: Gestão de Contas** - ✅ 90%
- CRUD completo de contas
- Listagem, criação, edição, detalhes
- Dashboard personalizado por tipo de usuário

### ⏳ Em Andamento

**FASE 4: Transações e Transferências** - ⏳ 0%
- Próxima fase a ser implementada

### 📝 Detalhes

Ver arquivo `STATUS_IMPLEMENTACAO.md` para detalhes completos do progresso.

---

**Última atualização**: Janeiro 2025
**Versão**: 1.1.0
**Progresso**: 35% concluído

