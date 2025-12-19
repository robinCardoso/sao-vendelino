# 🔧 PWA em Desenvolvimento

## ❓ Por que o PWA está desabilitado em desenvolvimento?

O PWA está **desabilitado por padrão em desenvolvimento** (`NODE_ENV === 'development'`) por várias razões:

### ⚠️ Problemas que o Service Worker pode causar em desenvolvimento:

1. **Cache interfere no Hot Reload**
   - Service Workers fazem cache de arquivos
   - Mudanças no código podem não aparecer imediatamente
   - Precisa limpar cache manualmente

2. **Debugging mais difícil**
   - Service Workers rodam em contexto separado
   - Erros podem ser mais difíceis de rastrear
   - Console logs podem não aparecer

3. **Performance em desenvolvimento**
   - Service Workers adicionam overhead
   - Build mais lento
   - Mais recursos consumidos

4. **Comportamento inconsistente**
   - Cache pode fazer o app se comportar diferente
   - Pode mascarar bugs que só aparecem em produção

---

## ✅ Quando habilitar PWA em desenvolvimento?

Habilite **apenas quando**:
- ✅ Quer testar a instalação do PWA
- ✅ Quer testar funcionalidades offline
- ✅ Quer testar o prompt de instalação
- ✅ Quer verificar se os ícones estão corretos

**Não habilite** durante desenvolvimento normal de features.

---

## 🚀 Como habilitar PWA em desenvolvimento

### Opção 1: Scripts pré-configurados (Recomendado)

```bash
# Desenvolvimento normal (PWA desabilitado)
npm run dev

# Desenvolvimento com PWA habilitado (localhost)
npm run dev:pwa

# Desenvolvimento com PWA habilitado + acesso na rede
npm run dev:pwa:network
```

### Opção 2: Variável de ambiente manual

Crie ou edite `.env.local`:
```env
ENABLE_PWA_DEV=true
```

Depois execute:
```bash
npm run dev
```

### Opção 3: Habilitar permanentemente (NÃO RECOMENDADO)

Edite `next.config.js` e mude:
```javascript
disable: false,  // ⚠️ NÃO RECOMENDADO
```

---

## 📝 Scripts Disponíveis

| Script | PWA | Rede Local | Uso |
|--------|-----|------------|-----|
| `npm run dev` | ❌ | ❌ | Desenvolvimento normal |
| `npm run dev:network` | ❌ | ✅ | Testar no celular (sem PWA) |
| `npm run dev:pwa` | ✅ | ❌ | Testar PWA (localhost) |
| `npm run dev:pwa:network` | ✅ | ✅ | Testar PWA no celular ⭐ |

---

## 🧪 Testar PWA em desenvolvimento

### 1. Iniciar servidor com PWA habilitado

```bash
npm run dev:pwa:network
```

### 2. Verificar se PWA está ativo

No console do terminal, você deve ver:
```
[PWA] PWA support is enabled
```

**NÃO** deve aparecer:
```
[PWA] PWA support is disabled
```

### 3. Verificar Service Worker

1. Abra DevTools (F12)
2. Vá em **Application** → **Service Workers**
3. Deve aparecer um service worker registrado

### 4. Verificar Manifest

1. DevTools → **Application** → **Manifest**
2. Deve mostrar todas as informações do PWA

### 5. Testar Instalação

1. Acesse `http://192.168.0.104:3000` no celular
2. O prompt de instalação deve aparecer
3. Ou use o menu do navegador para instalar

---

## ⚠️ Problemas Comuns

### PWA ainda aparece desabilitado

1. **Verifique a variável de ambiente:**
   ```bash
   echo $ENABLE_PWA_DEV  # Linux/Mac
   echo %ENABLE_PWA_DEV% # Windows
   ```

2. **Reinicie o servidor:**
   - Pare o servidor (Ctrl + C)
   - Execute novamente: `npm run dev:pwa:network`

3. **Limpe o cache:**
   - DevTools → Application → Clear storage
   - Ou use modo anônimo

### Service Worker não registra

1. Verifique se está usando HTTPS ou localhost
2. Service Workers não funcionam em `file://`
3. Verifique se não há erros no console

### Cache causando problemas

1. **Limpar cache do Service Worker:**
   - DevTools → Application → Service Workers
   - Clique em "Unregister"

2. **Limpar cache do navegador:**
   - DevTools → Application → Clear storage
   - Ou use Ctrl + Shift + Delete

3. **Desabilitar cache:**
   - DevTools → Network → Marque "Disable cache"
   - Mantenha DevTools aberto

---

## 💡 Boas Práticas

### ✅ Faça

- Use `npm run dev` para desenvolvimento normal
- Use `npm run dev:pwa:network` apenas para testar PWA
- Limpe o cache quando mudar configurações do PWA
- Teste em produção (build) antes de fazer deploy

### ❌ Não Faça

- Não deixe PWA habilitado durante desenvolvimento normal
- Não commite `.env.local` com `ENABLE_PWA_DEV=true`
- Não esqueça de testar em produção também

---

## 🔄 Workflow Recomendado

### Desenvolvimento Normal
```bash
npm run dev
# ou
npm run dev:network  # Para testar no celular
```

### Testar PWA
```bash
npm run dev:pwa:network
# Testa instalação, ícones, manifest, etc.
```

### Produção
```bash
npm run build
npm run start
# PWA sempre habilitado em produção
```

---

## 📚 Referências

- [next-pwa Documentation](https://github.com/shadowwalker/next-pwa)
- [Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)
- [PWA Best Practices](https://web.dev/progressive-web-apps/)

---

**Lembre-se**: PWA em desenvolvimento é apenas para **testes**. Para uso real, sempre teste em produção! 🚀

