'use client'

import { useEffect, useState } from 'react'
import { Download, X, Smartphone, Share2 } from 'lucide-react'
import Button from '@/components/ui/button'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)
  const [showPrompt, setShowPrompt] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [showIOSInstructions, setShowIOSInstructions] = useState(false)

  useEffect(() => {
    // Detectar iOS
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream
    setIsIOS(iOS)

    // Verificar se já está instalado
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true
    ) {
      setIsInstalled(true)
      return
    }

    // Verificar se já foi instalado anteriormente (localStorage)
    const installDismissed = localStorage.getItem('pwa-install-dismissed')
    const installTimestamp = localStorage.getItem('pwa-install-timestamp')
    
    if (installDismissed === 'true') {
      // Se foi dispensado há menos de 7 dias, não mostrar novamente
      if (installTimestamp) {
        const daysSinceDismissed =
          (Date.now() - parseInt(installTimestamp)) / (1000 * 60 * 60 * 24)
        if (daysSinceDismissed < 7) {
          return
        }
      }
    }

    // Para iOS, mostrar instruções manuais após um delay
    if (iOS) {
      const timer = setTimeout(() => {
        setShowIOSInstructions(true)
        setShowPrompt(true)
      }, 3000) // Mostrar após 3 segundos
      return () => clearTimeout(timer)
    }

    // Escutar o evento beforeinstallprompt (Android/Chrome)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setShowPrompt(true)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)

    // Verificar se o app foi instalado
    window.addEventListener('appinstalled', () => {
      setIsInstalled(true)
      setShowPrompt(false)
      setDeferredPrompt(null)
      localStorage.removeItem('pwa-install-dismissed')
      localStorage.removeItem('pwa-install-timestamp')
    })

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    }
  }, [])

  const handleInstallClick = async () => {
    if (!deferredPrompt) return

    // Mostrar o prompt de instalação
    await deferredPrompt.prompt()

    // Aguardar a escolha do usuário
    const { outcome } = await deferredPrompt.userChoice

    if (outcome === 'accepted') {
      setIsInstalled(true)
      setShowPrompt(false)
      localStorage.removeItem('pwa-install-dismissed')
      localStorage.removeItem('pwa-install-timestamp')
    } else {
      // Usuário recusou, salvar no localStorage
      localStorage.setItem('pwa-install-dismissed', 'true')
      localStorage.setItem('pwa-install-timestamp', Date.now().toString())
      setShowPrompt(false)
    }

    setDeferredPrompt(null)
  }

  const handleDismiss = () => {
    setShowPrompt(false)
    localStorage.setItem('pwa-install-dismissed', 'true')
    localStorage.setItem('pwa-install-timestamp', Date.now().toString())
  }

  // Não mostrar se já estiver instalado
  if (isInstalled) {
    return null
  }

  // iOS - Mostrar instruções manuais
  if (isIOS && showIOSInstructions && showPrompt) {
    return (
      <div className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:w-96">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-4 animate-in slide-in-from-bottom-5">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                <Smartphone className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">
                Instalar no iPhone/iPad
              </h3>
              <div className="text-xs text-gray-600 dark:text-gray-300 mb-3 space-y-2">
                <p>1. Toque no botão <Share2 className="w-3 h-3 inline" /> (compartilhar)</p>
                <p>2. Role para baixo e toque em <strong>"Adicionar à Tela de Início"</strong></p>
                <p>3. Toque em <strong>"Adicionar"</strong></p>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={handleDismiss}
                  variant="outline"
                  size="sm"
                  className="flex-1 text-xs"
                >
                  Entendi
                </Button>
                <Button
                  onClick={handleDismiss}
                  variant="outline"
                  size="sm"
                  className="text-xs"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Android/Chrome - Mostrar prompt automático
  if (!isIOS && showPrompt && deferredPrompt) {
    return (
      <div className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:w-96">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-4 animate-in slide-in-from-bottom-5">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                <Download className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">
                Instalar App
              </h3>
              <p className="text-xs text-gray-600 dark:text-gray-300 mb-3">
                Instale o São Vendelino no seu dispositivo para acesso rápido e
                offline.
              </p>
              <div className="flex gap-2">
                <Button
                  onClick={handleInstallClick}
                  size="sm"
                  className="flex-1 text-xs"
                >
                  <Download className="w-4 h-4 mr-1" />
                  Instalar
                </Button>
                <Button
                  onClick={handleDismiss}
                  variant="outline"
                  size="sm"
                  className="text-xs"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return null
}

