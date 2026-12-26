import { useState } from 'react'
import { localStore } from '@/shared/lib/storage'

const key = 'brio:always-on'

function readPreference() {
  try {
    return localStore.get(key) !== 'false'
  } catch {
    return true
  }
}

export function useScreenPreference(): [boolean, (value: boolean) => void] {
  const [enabled, setEnabled] = useState(readPreference)

  function update(value: boolean) {
    setEnabled(value)
    try {
      localStore.set(key, String(value))
    } catch {
      // Keep the in-memory preference when storage is disabled.
    }
  }

  return [enabled, update]
}
