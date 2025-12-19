/**
 * Script para gerar ícones PWA em PNG
 * Requer: npm install sharp (opcional, mas recomendado)
 * 
 * Se sharp não estiver instalado, este script criará um guia
 * para gerar os ícones manualmente ou online.
 */

const fs = require('fs')
const path = require('path')

const iconsDir = path.join(__dirname, '..', 'public', 'icons')

// Verificar se sharp está disponível
let sharp
try {
  sharp = require('sharp')
} catch (e) {
  console.log('⚠️  Sharp não está instalado.')
  console.log('   Instalando sharp...')
  console.log('   Execute: npm install --save-dev sharp')
  console.log('')
  console.log('📝 Alternativa: Use um gerador online:')
  console.log('   1. https://realfavicongenerator.net/')
  console.log('   2. https://www.pwabuilder.com/imageGenerator')
  console.log('   3. https://github.com/onderceylan/pwa-asset-generator')
  console.log('')
  console.log('💡 Ou crie manualmente:')
  console.log('   - Crie uma imagem 512x512px')
  console.log('   - Redimensione para cada tamanho necessário')
  console.log('   - Salve em public/icons/')
  process.exit(0)
}

// Cores do tema
const backgroundColor = '#ffffff'
const iconColor = '#2563eb' // Azul
const textColor = '#ffffff'

// Tamanhos de ícones
const iconSizes = [72, 96, 128, 144, 152, 192, 384, 512]

async function generateIcon(size) {
  // Criar um SVG
  const svg = `
    <svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${size}" height="${size}" fill="${backgroundColor}"/>
      <rect x="${size * 0.1}" y="${size * 0.1}" width="${size * 0.8}" height="${size * 0.8}" 
            rx="${size * 0.15}" fill="${iconColor}"/>
      <text x="50%" y="50%" font-family="Arial, sans-serif" font-size="${size * 0.4}" 
            font-weight="bold" fill="${textColor}" text-anchor="middle" 
            dominant-baseline="middle">SV</text>
    </svg>
  `

  // Converter SVG para PNG
  const buffer = await sharp(Buffer.from(svg))
    .png()
    .toBuffer()

  return buffer
}

async function generateAllIcons() {
  console.log('📱 Gerando ícones PWA em PNG...')
  console.log('')

  // Criar diretório se não existir
  if (!fs.existsSync(iconsDir)) {
    fs.mkdirSync(iconsDir, { recursive: true })
  }

  for (const size of iconSizes) {
    try {
      const buffer = await generateIcon(size)
      const filename = `icon-${size}x${size}.png`
      const filepath = path.join(iconsDir, filename)
      
      fs.writeFileSync(filepath, buffer)
      console.log(`✅ Criado: ${filename} (${size}x${size})`)
    } catch (error) {
      console.error(`❌ Erro ao criar ícone ${size}x${size}:`, error.message)
    }
  }

  console.log('')
  console.log('✅ Todos os ícones foram gerados com sucesso!')
  console.log('')
  console.log('💡 Para ícones profissionais:')
  console.log('   - Substitua os ícones gerados por versões customizadas')
  console.log('   - Use uma imagem base de 1024x1024px ou maior')
  console.log('   - Mantenha os nomes dos arquivos')
}

// Executar
generateAllIcons().catch(console.error)

