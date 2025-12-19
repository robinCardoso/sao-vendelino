/**
 * Script para gerar ícones PWA
 * Gera ícones PNG básicos para o PWA
 * 
 * Uso: node scripts/generate-pwa-icons.js
 */

const fs = require('fs')
const path = require('path')

// Cores do tema
const themeColor = '#1a1a1a'
const backgroundColor = '#ffffff'
const iconColor = '#2563eb' // Azul

// Função para criar um ícone SVG simples
function createSVGIcon(size) {
  return `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" fill="${backgroundColor}"/>
  <rect x="${size * 0.1}" y="${size * 0.1}" width="${size * 0.8}" height="${size * 0.8}" rx="${size * 0.15}" fill="${iconColor}"/>
  <text x="50%" y="50%" font-family="Arial, sans-serif" font-size="${size * 0.4}" font-weight="bold" fill="white" text-anchor="middle" dominant-baseline="middle">SV</text>
</svg>`
}

// Tamanhos de ícones necessários
const iconSizes = [
  { size: 72, name: 'icon-72x72.png' },
  { size: 96, name: 'icon-96x96.png' },
  { size: 128, name: 'icon-128x128.png' },
  { size: 144, name: 'icon-144x144.png' },
  { size: 152, name: 'icon-152x152.png' },
  { size: 192, name: 'icon-192x192.png' },
  { size: 384, name: 'icon-384x384.png' },
  { size: 512, name: 'icon-512x512.png' },
]

// Diretório de ícones
const iconsDir = path.join(__dirname, '..', 'public', 'icons')

// Criar diretório se não existir
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true })
}

console.log('📱 Gerando ícones PWA...')
console.log('⚠️  NOTA: Este script gera ícones SVG básicos.')
console.log('   Para ícones profissionais, use uma ferramenta como:')
console.log('   - https://realfavicongenerator.net/')
console.log('   - https://www.pwabuilder.com/imageGenerator')
console.log('')

// Gerar arquivos SVG temporários (que podem ser convertidos para PNG depois)
iconSizes.forEach(({ size, name }) => {
  const svgContent = createSVGIcon(size)
  const svgPath = path.join(iconsDir, name.replace('.png', '.svg'))
  
  fs.writeFileSync(svgPath, svgContent)
  console.log(`✅ Criado: ${name.replace('.png', '.svg')} (${size}x${size})`)
})

console.log('')
console.log('⚠️  IMPORTANTE: Os arquivos gerados são SVG.')
console.log('   Para usar como PNG, você precisa:')
console.log('   1. Abrir os SVG em um editor de imagens')
console.log('   2. Exportar como PNG')
console.log('   3. Ou usar uma ferramenta online para converter')
console.log('')
console.log('💡 Alternativa: Use um gerador online de ícones PWA')
console.log('   com uma imagem base de 512x512px ou maior.')

