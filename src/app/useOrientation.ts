import { useLayoutEffect, useState } from 'react'
import type { Orientation } from '@/shared/config'
import { localStore } from '@/shared/lib/storage'

const key = 'brio:orientation'

function readOrientation(): Orientation {
  try {
    const saved = localStore.get(key)
    if (saved === 'portrait' || saved === 'landscape') return saved
  } catch { /* Auto works without access to storage. */ }
  return 'auto'
}

export function useOrientation() {
  const [orientation, setOrientation] = useState(readOrientation)

  useLayoutEffect(() => {
    const viewport = window.matchMedia?.('(orientation: landscape)')
    const root = document.documentElement
    function sync() {
      const current = viewport?.matches ? 'landscape' : 'portrait'
      if (orientation === 'auto' || orientation === current) delete root.dataset.rotate
      else root.dataset.rotate = orientation
    }
    sync()
    viewport?.addEventListener('change', sync)
    return () => {
      viewport?.removeEventListener('change', sync)
      delete root.dataset.rotate
    }
  }, [orientation])

  function onOrientation(value: Orientation) {
    setOrientation(value)
    try { localStore.set(key, value) }
    catch { /* Keep the setting for this session. */ }
  }

  return { orientation, onOrientation }
}
