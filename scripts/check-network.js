/**
 * Script para verificar configuração de rede do Next.js
 * Mostra informações sobre acessibilidade do servidor
 */

const os = require('os')
const { execSync } = require('child_process')

console.log('🔍 Verificando configuração de rede...\n')

// Obter IPs da máquina
const networkInterfaces = os.networkInterfaces()
const ips = []

Object.keys(networkInterfaces).forEach((interfaceName) => {
  networkInterfaces[interfaceName].forEach((iface) => {
    if (iface.family === 'IPv4' && !iface.internal) {
      ips.push({
        interface: interfaceName,
        address: iface.address,
      })
    }
  })
})

console.log('📡 Interfaces de rede encontradas:')
ips.forEach((ip) => {
  console.log(`   - ${ip.interface}: ${ip.address}`)
})

console.log('\n🌐 URLs de acesso:')
console.log(`   - Local:    http://localhost:3000`)
console.log(`   - Local:    http://127.0.0.1:3000`)

ips.forEach((ip) => {
  console.log(`   - Network:  http://${ip.address}:3000`)
})

console.log('\n💡 Dica:')
console.log('   Se localhost não funcionar, use o IP da rede.')
console.log('   O servidor com -H 0.0.0.0 deveria funcionar em ambos.')
console.log('   Se não funcionar, pode ser configuração do Windows ou firewall.\n')

