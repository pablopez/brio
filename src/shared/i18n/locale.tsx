import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { localStore } from '@/shared/lib/storage'

export type Locale = 'es' | 'en'
type Translator = (es: string, en: string) => string
const localeKey = 'brio:locale'

const messages: Record<Locale, Translator> = {
  es: spanish => spanish,
  en: (_, english) => english,
}

interface Language {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: Translator
}

const I18n = createContext<Language>({ locale: 'es', setLocale: () => {}, t: messages.es })

function readLanguage(): Locale {
  try {
    return localStore.get(localeKey) === 'en' ? 'en' : 'es'
  } catch {
    return 'es'
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLanguage] = useState(readLanguage)
  const t = messages[locale]
  useEffect(() => {
    document.documentElement.lang = locale
    document.title = t('Brio · Entrenamientos HIIT', 'Brio · HIIT workouts')
    document.querySelector('meta[name="description"]')?.setAttribute('content', t(
      'Crea, guarda y practica tus entrenamientos por intervalos con Brio, incluso sin conexión.',
      'Create, save and run your interval workouts with Brio, even offline.',
    ))
  }, [locale, t])

  const setLocale = (choice: Locale) => {
    setLanguage(choice)
    try { localStore.set(localeKey, choice) }
    catch { /* The in-memory choice is still usable in private browsing. */ }
  }

  return <I18n.Provider value={{ locale, setLocale, t }}>{children}</I18n.Provider>
}

export const useI18n = () => useContext(I18n)
