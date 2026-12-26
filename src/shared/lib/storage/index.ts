function accessStorage<T>(operation: (storage: Storage) => T): T {
  try {
    return operation(window.localStorage)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'QuotaExceededError') {
      throw new Error('No hay espacio suficiente en el navegador. Libera espacio y vuelve a intentarlo.')
    }
    throw new Error('No se puede acceder a los datos locales. Revisa los permisos del navegador.')
  }
}

export const localStore = {
  get(key: string): string | null {
    return accessStorage(storage => storage.getItem(key))
  },
  set(key: string, value: string): void {
    accessStorage(storage => storage.setItem(key, value))
  },
  remove(key: string): void {
    accessStorage(storage => storage.removeItem(key))
  },
  keys(prefix: string): string[] {
    return accessStorage(storage => {
      const keys: string[] = []
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i)
        if (key?.startsWith(prefix)) keys.push(key)
      }
      return keys
    })
  },
}
