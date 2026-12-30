import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { localStore } from '@/shared/lib/storage'

import { resolveLocale, translator, type Locale } from './catalog'

const localeKey = 'brio:locale'

interface Language {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: ReturnType<typeof translator>
}

const I18n = createContext<Language>({ locale: 'es', setLocale: () => {}, t: translator('es') })

function readLanguage(): Locale {
  try {
    return resolveLocale(localStore.get(localeKey))
  } catch {
    return 'es'
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLanguage] = useState(readLanguage)
  const t = useMemo(() => translator(locale), [locale])
  useEffect(() => {
    document.documentElement.lang = locale
    document.title = t('pageTitle')
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('pageDescription'))
  }, [locale, t])

  const setLocale = (choice: Locale) => {
    setLanguage(choice)
    try { localStore.set(localeKey, choice) }
    catch { /* The in-memory choice is still usable in private browsing. */ }
  }

  return <I18n.Provider value={{ locale, setLocale, t }}>{children}</I18n.Provider>
}

export const useI18n = () => useContext(I18n)
