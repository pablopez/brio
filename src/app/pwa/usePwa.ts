import { useEffect, useState } from 'react'
import type { Preferences } from '@/shared/config'

interface InstallEvent extends Event {
  prompt(): Promise<void>
}

const standalone = () => window.matchMedia?.('(display-mode: standalone)').matches ||
  Boolean((navigator as Navigator & { standalone?: boolean }).standalone)

export function usePwa(): Pick<Preferences, 'installed' | 'offlineReady' | 'install' | 'update'> {
  const [installed, setInstalled] = useState(standalone)
  const [prompt, setPrompt] = useState<InstallEvent>()
  const [offlineReady, setReady] = useState(false)
  const [update, setUpdate] = useState<() => Promise<void>>()
  useEffect(() => {
    const beforeInstall = (event: Event) => {
      event.preventDefault()
      setPrompt(event as InstallEvent)
    }
    const installed = () => { setInstalled(true); setPrompt(undefined) }
    window.addEventListener('beforeinstallprompt', beforeInstall)
    window.addEventListener('appinstalled', installed)
    if (import.meta.env.PROD && location.protocol !== 'file:' && 'serviceWorker' in navigator) {
      void import('virtual:pwa-register').then(({ registerSW }) => {
        const refresh = registerSW({
          immediate: true,
          onOfflineReady: () => setReady(true),
          onNeedRefresh: () => setUpdate(() => refresh),
          onRegisteredSW: (_, registration) => {
            if (registration?.active) setReady(true)
          },
          onRegisterError: () => setReady(false),
        })
      }).catch(() => setReady(false))
    }
    return () => {
      window.removeEventListener('beforeinstallprompt', beforeInstall)
      window.removeEventListener('appinstalled', installed)
    }
  }, [])

  const install = prompt ? async () => {
    setPrompt(undefined)
    await prompt.prompt()
  } : undefined
  return { installed, install, update, offlineReady }
}
