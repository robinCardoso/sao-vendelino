# Script para permitir Node.js no Firewall do Windows
# Execute como Administrador: powershell -ExecutionPolicy Bypass -File scripts/allow-firewall.ps1

Write-Host "🔥 Configurando Firewall para Node.js..." -ForegroundColor Yellow
Write-Host ""

# Verificar se está executando como administrador
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    Write-Host "❌ Este script precisa ser executado como Administrador!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Como executar:" -ForegroundColor Yellow
    Write-Host "1. Clique com botão direito no PowerShell" -ForegroundColor White
    Write-Host "2. Selecione 'Executar como administrador'" -ForegroundColor White
    Write-Host "3. Execute: powershell -ExecutionPolicy Bypass -File scripts/allow-firewall.ps1" -ForegroundColor White
    Write-Host ""
    exit 1
}

# Porta padrão do Next.js
$port = 3000

# Adicionar regra de entrada para Node.js
try {
    Write-Host "📝 Adicionando regra de firewall para porta $port..." -ForegroundColor Cyan
    
    # Remover regra existente se houver
    netsh advfirewall firewall delete rule name="Node.js Next.js Dev Server" 2>$null
    
    # Adicionar nova regra
    netsh advfirewall firewall add rule `
        name="Node.js Next.js Dev Server" `
        dir=in `
        action=allow `
        protocol=TCP `
        localport=$port `
        profile=private,domain
    
    Write-Host "✅ Regra de firewall adicionada com sucesso!" -ForegroundColor Green
    Write-Host ""
    Write-Host "A porta $port está agora acessível na rede local." -ForegroundColor Green
    Write-Host ""
    
} catch {
    Write-Host "❌ Erro ao configurar firewall: $_" -ForegroundColor Red
    Write-Host ""
    Write-Host "Você pode configurar manualmente:" -ForegroundColor Yellow
    Write-Host "1. Abra 'Firewall do Windows Defender'" -ForegroundColor White
    Write-Host "2. Clique em 'Configurações avançadas'" -ForegroundColor White
    Write-Host "3. Clique em 'Regras de Entrada' > 'Nova Regra'" -ForegroundColor White
    Write-Host "4. Selecione 'Porta' > 'TCP' > Porta $port" -ForegroundColor White
    Write-Host "5. Permita a conexão" -ForegroundColor White
    Write-Host ""
    exit 1
}

Write-Host "🎉 Configuração concluída!" -ForegroundColor Green
Write-Host ""
Write-Host "Agora você pode:" -ForegroundColor Yellow
Write-Host "1. Executar: npm run dev:network" -ForegroundColor White
Write-Host "2. Acessar no celular: http://SEU_IP:3000" -ForegroundColor White
Write-Host ""

