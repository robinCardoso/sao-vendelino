# 🔧 Troubleshooting PWA - Instalação no Celular

## ❌ Problema: Opção de instalação não aparece no celular

### ✅ Checklist de Verificação

#### 1. PWA está habilitado?

**Verificar no terminal:**
```bash
# Deve aparecer:
[PWA] PWA support is enabled

# NÃO deve aparecer:
[PWA] PWA support is disabled
```

**Solução:**
```bash
# Habilitar PWA em desenvolvimento
npm run dev:pwa:network
```

---

#### 2. HTTPS ou localhost?

**PWA requer:**
- ✅ HTTPS (produção)
- ✅ localhost (desenvolvimento)
- ❌ HTTP com IP (192.168.x.x) - **NÃO FUNCIONA**

**Solução para desenvolvimento:**
- Use `http://localhost:3000` no computador
- Para celular, use um túnel HTTPS:
  - [ngrok](https://ngrok.com/) - `ngrok http 3000`
  - [localtunnel](https://localtunnel.github.io/www/) - `npx localtunnel --port 3000`
  - Ou teste em produção

---

#### 3. iOS Safari (iPhone/iPad)

**iOS NÃO suporta `beforeinstallprompt`** - precisa instalar manualmente.

**Como instalar no iOS:**
1. Abra o site no Safari (não Chrome/Firefox)
2. Toque no botão de compartilhar (📤)
3. Role para baixo
4. Toque em **"Adicionar à Tela de Início"**
5. Toque em **"Adicionar"**

**O componente agora mostra instruções para iOS automaticamente!**

---

#### 4. Android/Chrome

**Verificar requisitos:**
- ✅ Chrome ou navegador baseado em Chromium
- ✅ HTTPS ou localhost
- ✅ Manifest.json válido
- ✅ Service Worker registrado
- ✅ Ícones presentes (192x192 e 512x512)

**Se não aparecer:**
1. Verifique se já não está instalado
2. Limpe cache do navegador
3. Verifique se Service Worker está ativo (DevTools → Application)

---

#### 5. Manifest.json acessível?

**Testar:**
```
http://192.168.0.104:3000/manifest.json
```

**Deve retornar JSON válido, não erro 404.**

**Verificar:**
- Arquivo existe em `public/manifest.json`
- Caminho correto no HTML: `<link rel="manifest" href="/manifest.json">`

---

#### 6. Service Worker registrado?

**Verificar:**
1. Abra DevTools (F12)
2. Vá em **Application** → **Service Workers**
3. Deve aparecer um service worker ativo

**Se não aparecer:**
- PWA pode estar desabilitado em desenvolvimento
- Execute: `npm run dev:pwa:network`
- Ou verifique `next.config.js` - `disable: false` em produção

---

#### 7. Ícones presentes?

**Verificar:**
```
http://192.168.0.104:3000/icons/icon-192x192.png
http://192.168.0.104:3000/icons/icon-512x512.png
```

**Ambos devem carregar, não dar erro 404.**

---

## 🧪 Testes por Navegador

### Chrome (Android)
- ✅ Suporta `beforeinstallprompt`
- ✅ Prompt automático aparece
- ✅ Instalação com um clique

### Safari (iOS)
- ❌ NÃO suporta `beforeinstallprompt`
- ✅ Instalação manual via menu compartilhar
- ✅ Componente mostra instruções

### Firefox (Android)
- ⚠️ Suporte limitado
- Pode precisar de configuração adicional

### Samsung Internet
- ✅ Suporta PWA
- ✅ Funciona similar ao Chrome

---

## 🔍 Debug no Celular

### Chrome DevTools Remoto

1. **No computador:**
   - Abra Chrome
   - Acesse `chrome://inspect`
   - Conecte o celular via USB
   - Ative "Depuração USB" no celular

2. **Inspecionar:**
   - Veja console de erros
   - Verifique Service Worker
   - Verifique Manifest

### Verificar Console

No celular, abra DevTools e verifique:
- Erros de Service Worker
- Erros de Manifest
- Erros de CORS
- Avisos de HTTPS

---

## 🚀 Soluções Rápidas

### Solução 1: Habilitar PWA em desenvolvimento

```bash
npm run dev:pwa:network
```

### Solução 2: Usar túnel HTTPS

```bash
# Instalar ngrok
npm install -g ngrok

# Criar túnel
ngrok http 3000

# Acessar URL HTTPS fornecida no celular
```

### Solução 3: Testar em produção

```bash
npm run build
npm run start:network
```

PWA sempre habilitado em produção.

### Solução 4: Limpar cache

**No celular:**
1. Chrome → Configurações → Privacidade
2. Limpar dados de navegação
3. Marcar "Cache" e "Cookies"
4. Limpar dados

---

## 📱 Instruções por Sistema

### Android (Chrome)
1. Abra o site
2. Aguarde o prompt aparecer
3. Toque em "Instalar"
4. Ou: Menu (3 pontos) → "Adicionar à tela inicial"

### iOS (Safari)
1. Abra o site no Safari
2. Toque no botão compartilhar (📤)
3. Role para baixo
4. Toque em "Adicionar à Tela de Início"
5. Toque em "Adicionar"

---

## ⚠️ Problemas Comuns

### "Add to Home Screen" não aparece (iOS)

**Causas:**
- Não está usando Safari
- Site não está em HTTPS
- Manifest.json com erro
- Service Worker não registrado

**Solução:**
- Use Safari (não Chrome/Firefox)
- Use HTTPS ou localhost
- Verifique manifest.json

### Prompt não aparece (Android)

**Causas:**
- PWA desabilitado
- Não está em HTTPS
- Já está instalado
- Cache antigo

**Solução:**
- Habilite PWA: `npm run dev:pwa:network`
- Use HTTPS (ngrok) ou teste em produção
- Desinstale app antigo
- Limpe cache

### Service Worker não registra

**Causas:**
- PWA desabilitado em desenvolvimento
- Erro no service worker
- HTTPS não configurado

**Solução:**
- Verifique `next.config.js`
- Execute `npm run dev:pwa:network`
- Verifique console para erros

---

## 📚 Recursos

- [PWA Checklist](https://web.dev/pwa-checklist/)
- [Testing PWA](https://web.dev/testing-pwa/)
- [Service Worker Debugging](https://developer.chrome.com/docs/workbox/service-worker-debugging/)

---

## ✅ Checklist Final

Antes de reportar problema, verifique:

- [ ] PWA está habilitado (`npm run dev:pwa:network`)
- [ ] Está usando HTTPS ou localhost
- [ ] Manifest.json acessível (`/manifest.json`)
- [ ] Service Worker registrado (DevTools)
- [ ] Ícones presentes (192x192 e 512x512)
- [ ] Não está já instalado
- [ ] Cache limpo
- [ ] Navegador compatível (Chrome/Safari)
- [ ] iOS: usando Safari, não Chrome

---

**Se ainda não funcionar, verifique os logs do console no celular!**

