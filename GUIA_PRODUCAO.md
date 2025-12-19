# 🚀 Guia de Produção - São Vendelino

## 📋 Índice

1. [Build e Execução Local](#build-e-execução-local)
2. [Deploy na Vercel](#deploy-na-vercel)
3. [Configuração de Variáveis de Ambiente](#variáveis-de-ambiente)
4. [Verificações Pós-Deploy](#verificações)
5. [Troubleshooting](#troubleshooting)

---

## 🏗️ Build e Execução Local

### Passo 1: Preparar o Ambiente

```bash
# Certifique-se de estar na raiz do projeto
cd c:\Users\Robson\source\SaoVendelino\sao-vendelino

# Instalar/atualizar dependências
npm install
```

### Passo 2: Configurar Variáveis de Ambiente

Crie ou verifique o arquivo `.env.local`:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key

# VAPID Keys (Push Notifications - opcional)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=sua-vapid-public-key
VAPID_PRIVATE_KEY=sua-vapid-private-key
VAPID_EMAIL=mailto:seu-email@example.com

# App URL (para produção, use a URL real)
NEXT_PUBLIC_APP_URL=https://seu-dominio.com
```

### Passo 3: Fazer o Build

```bash
# Build de produção
npm run build
```

**O que acontece:**
- Next.js otimiza o código
- Gera arquivos estáticos
- Compila TypeScript
- Gera Service Worker do PWA
- Cria pasta `.next/` com os arquivos de produção

**Tempo estimado:** 2-5 minutos

### Passo 4: Executar em Produção

#### Opção A: Apenas localhost
```bash
npm start
```

Acesse: `http://localhost:3000`

#### Opção B: Acessível na rede local
```bash
npm run start:network
```

Acesse:
- Computador: `http://127.0.0.1:3000` ou `http://localhost:3000`
- Celular: `http://192.168.0.104:3000` (use seu IP)

---

## ☁️ Deploy na Vercel

### Passo 1: Preparar o Repositório

```bash
# Verificar se está tudo commitado
git status

# Fazer commit das mudanças (se necessário)
git add .
git commit -m "Preparar para produção"

# Fazer push para o repositório
git push origin main
```

### Passo 2: Conectar na Vercel

1. **Acesse [vercel.com](https://vercel.com)**
2. **Faça login** (pode usar GitHub)
3. **Clique em "Add New Project"**
4. **Importe seu repositório** do GitHub/GitLab/Bitbucket
5. **Configure o projeto:**
   - **Framework Preset:** Next.js (detectado automaticamente)
   - **Root Directory:** `./` (raiz)
   - **Build Command:** `npm run build` (padrão)
   - **Output Directory:** `.next` (padrão)
   - **Install Command:** `npm install` (padrão)

### Passo 3: Configurar Variáveis de Ambiente

Na Vercel, vá em **Settings** → **Environment Variables** e adicione:

#### Variáveis Obrigatórias:
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
```

#### Variáveis Opcionais (Push Notifications):
```
NEXT_PUBLIC_VAPID_PUBLIC_KEY
VAPID_PRIVATE_KEY
VAPID_EMAIL
```

#### Variáveis de Ambiente (Opcional):
```
NEXT_PUBLIC_APP_URL
```

**Importante:**
- ✅ Marque todas para **Production**, **Preview** e **Development**
- ✅ Use os valores do seu `.env.local` (mas nunca commite esse arquivo!)

### Passo 4: Fazer Deploy

1. **Clique em "Deploy"**
2. **Aguarde o build** (2-5 minutos)
3. **Acompanhe os logs** para verificar erros
4. **Acesse a URL fornecida** após o deploy

**URL será algo como:** `https://sao-vendelino.vercel.app`

---

## 🔧 Configuração de Variáveis de Ambiente

### Variáveis Necessárias

#### 1. Supabase (Obrigatório)

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Onde encontrar:**
- Supabase Dashboard → Settings → API

#### 2. VAPID Keys (Opcional - Push Notifications)

```env
NEXT_PUBLIC_VAPID_PUBLIC_KEY=BGxxxxx...
VAPID_PRIVATE_KEY=xxxxx...
VAPID_EMAIL=mailto:seu-email@example.com
```

**Como gerar:**
```bash
npm install -g web-push
web-push generate-vapid-keys
```

#### 3. App URL (Opcional)

```env
NEXT_PUBLIC_APP_URL=https://seu-dominio.com
```

**Uso:** Para links absolutos, emails, etc.

---

## ✅ Verificações Pós-Deploy

### 1. Verificar Build

**No terminal (build local):**
```bash
npm run build
# Deve terminar com: ✓ Compiled successfully
```

**Na Vercel:**
- Verificar logs do deploy
- Deve aparecer: "Build Completed"

### 2. Verificar PWA

**Acesse a URL de produção e verifique:**

1. **Service Worker:**
   - DevTools → Application → Service Workers
   - Deve aparecer um service worker ativo

2. **Manifest:**
   - DevTools → Application → Manifest
   - Deve mostrar todas as informações

3. **Ícones:**
   - Acesse: `https://seu-dominio.com/icons/icon-192x192.png`
   - Deve carregar a imagem

### 3. Verificar Funcionalidades

- ✅ Login funciona
- ✅ Dashboard carrega
- ✅ Contas aparecem
- ✅ Transações funcionam
- ✅ PWA pode ser instalado

### 4. Testar em Diferentes Dispositivos

- ✅ Desktop (Chrome, Firefox, Edge)
- ✅ Mobile Android (Chrome)
- ✅ Mobile iOS (Safari)

---

## 🔍 Troubleshooting

### Erro: "Module not found"

**Causa:** Dependências não instaladas

**Solução:**
```bash
npm install
npm run build
```

### Erro: "NEXT_PUBLIC_SUPABASE_URL is not defined"

**Causa:** Variáveis de ambiente não configuradas

**Solução:**
- Verifique `.env.local` (local)
- Verifique Environment Variables na Vercel (produção)

### Erro: "PWA support is disabled"

**Causa:** Normal em desenvolvimento

**Solução:**
- Em produção, PWA está sempre habilitado
- Se aparecer em produção, verifique `next.config.js`

### Build falha na Vercel

**Verificar:**
1. Logs do build na Vercel
2. Variáveis de ambiente configuradas
3. Node.js version (deve ser 18+)
4. Dependências no `package.json`

### PWA não funciona em produção

**Verificar:**
1. HTTPS está ativo (Vercel fornece automaticamente)
2. Manifest.json acessível: `https://seu-dominio.com/manifest.json`
3. Service Worker registrado (DevTools)
4. Ícones presentes

---

## 📊 Scripts Disponíveis

| Script | Descrição | Uso |
|--------|-----------|-----|
| `npm run build` | Build de produção | Preparar para deploy |
| `npm start` | Rodar produção (localhost) | Testar localmente |
| `npm run start:network` | Rodar produção (rede) | Testar no celular |
| `npm run dev` | Desenvolvimento | Desenvolvimento normal |
| `npm run dev:network` | Dev + rede | Testar no celular (dev) |

---

## 🎯 Checklist de Produção

Antes de fazer deploy, verifique:

### Código
- [ ] Código commitado e pushed
- [ ] Sem erros de TypeScript (`npm run lint`)
- [ ] Build funciona localmente (`npm run build`)

### Configuração
- [ ] Variáveis de ambiente configuradas
- [ ] Supabase configurado e acessível
- [ ] Banco de dados com todas as tabelas

### PWA
- [ ] Ícones presentes (`public/icons/`)
- [ ] Manifest.json válido
- [ ] Service Worker será gerado (em produção)

### Segurança
- [ ] `.env.local` não commitado (está no `.gitignore`)
- [ ] `SUPABASE_SERVICE_ROLE_KEY` secreto
- [ ] RLS configurado no Supabase

### Testes
- [ ] Login funciona
- [ ] Dashboard carrega
- [ ] Funcionalidades principais testadas

---

## 🚀 Deploy Rápido (Resumo)

```bash
# 1. Preparar
git add .
git commit -m "Deploy produção"
git push

# 2. Na Vercel
# - Importar repositório
# - Configurar variáveis de ambiente
# - Deploy

# 3. Verificar
# - Acessar URL fornecida
# - Testar funcionalidades
# - Verificar PWA
```

---

## 📚 Recursos

- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [Vercel Documentation](https://vercel.com/docs)
- [Supabase Production](https://supabase.com/docs/guides/platform)

---

## 💡 Dicas

1. **Sempre teste o build localmente antes de fazer deploy**
2. **Use preview deployments na Vercel para testar**
3. **Configure domínio customizado na Vercel**
4. **Monitore logs na Vercel para erros**
5. **Configure alertas de erro (Sentry, etc.)**

---

**🎉 Pronto para produção!**

