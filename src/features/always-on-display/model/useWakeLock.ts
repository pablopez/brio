import { useEffect, useState } from 'react'
import { keepScreenOn } from '@/shared/lib/wake-lock'

export function useWakeLock(active: boolean): string | null {
  const [failed, setFailed] = useState(false)
  const supported = 'wakeLock' in navigator

  useEffect(() => {
    if (active && supported) return keepScreenOn(setFailed)
  }, [active, supported])

  if (!active) return null
  if (!supported) return 'Este navegador no permite mantener la pantalla encendida.'
  return failed ? 'La pantalla podría apagarse durante el entrenamiento.' : null
}
