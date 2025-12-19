# 📱 Acessar o Sistema na Rede Local

## 🚀 Solução Rápida

### 1. Parar o servidor atual (se estiver rodando)
Pressione `Ctrl + C` no terminal onde o servidor está rodando.

### 2. Iniciar o servidor com acesso à rede local

```bash
npm run dev:network
```

Ou se estiver em produção:
```bash
npm run start:network
```

### 3. Descobrir seu IP local

**Windows:**
```bash
ipconfig
```
Procure por "Endereço IPv4" (geralmente começa com 192.168.x.x ou 10.x.x.x)

**Mac/Linux:**
```bash
ifconfig
```
Ou:
```bash
ip addr show
```

### 4. Acessar no celular

No navegador do celular, acesse:
```
http://SEU_IP:3000
```

**Exemplo:**
```
http://192.168.0.104:3000
```

---

## ⚠️ Problemas Comuns

### 1. Localhost não funciona, mas IP da rede funciona

**Problema:** Windows pode estar usando IPv6 para localhost, mas o servidor está em IPv4.

**Soluções:**
- ✅ Use `127.0.0.1:3000` em vez de `localhost:3000`
- ✅ Ou use o IP da rede: `http://192.168.0.104:3000`
- ✅ Verifique se o servidor mostra ambos os endereços ao iniciar

**Teste rápido:**
```bash
# Testar localhost
curl http://127.0.0.1:3000

# Ou no navegador, use:
http://127.0.0.1:3000
```

### 2. Firewall bloqueando

**Windows:**
1. Abra "Firewall do Windows Defender"
2. Clique em "Permitir um aplicativo pelo firewall"
3. Procure por "Node.js" e marque as caixas para "Privado" e "Público"
4. Ou desative temporariamente o firewall para testar

**Mac:**
1. Preferências do Sistema → Segurança → Firewall
2. Clique em "Opções" e permita Node.js

### 3. Celular não encontra o servidor

- ✅ Certifique-se de que o celular está na **mesma rede Wi-Fi**
- ✅ Verifique se o IP está correto
- ✅ Tente acessar pelo IP do computador, não pelo nome
- ✅ Verifique se a porta 3000 não está bloqueada

### 4. Erro de conexão

- ✅ Certifique-se de que o servidor está rodando com `npm run dev:network`
- ✅ Verifique se não há outro processo usando a porta 3000
- ✅ Tente reiniciar o servidor

---

## 🔍 Verificar IP Atual

Execute no terminal:

**Windows:**
```bash
ipconfig | findstr /i "IPv4"
```

**Mac/Linux:**
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
```

---

## 📝 Scripts Disponíveis

- `npm run dev` - Desenvolvimento (apenas localhost)
- `npm run dev:network` - Desenvolvimento (acessível na rede local) ⭐ **USE ESTE**
- `npm run start` - Produção (apenas localhost)
- `npm run start:network` - Produção (acessível na rede local)
- `npm run check:network` - Verificar configuração de rede

---

## 🎯 Exemplo Completo

1. **No computador:**
   ```bash
   npm run dev:network
   ```
   
   Você verá algo como:
   ```
   ▲ Next.js 14.2.0
   - Local:        http://localhost:3000
   - Network:      http://192.168.0.104:3000
   ```

2. **No computador (localhost):**
   - Se `localhost:3000` não funcionar, use: `http://127.0.0.1:3000`
   - Ou use o IP da rede: `http://192.168.0.104:3000`

3. **No celular:**
   - Abra o navegador
   - Digite: `http://192.168.0.104:3000`
   - Pronto! 🎉

---

## 🔒 Segurança

⚠️ **Atenção**: Ao usar `dev:network`, o servidor fica acessível para qualquer dispositivo na mesma rede. Use apenas em desenvolvimento local.

Para produção, use HTTPS e configure adequadamente o firewall.

---

## 💡 Dica

Se o IP mudar frequentemente, você pode:
1. Configurar um IP estático no roteador
2. Ou usar um serviço como ngrok para criar um túnel público

