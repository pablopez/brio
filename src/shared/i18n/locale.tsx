import { BRAND_NAME } from '../config/brand'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { localStore } from '@/shared/lib/storage'

export type Locale = 'es' | 'en'
export const tagLabels = {
  cardio: { es: 'Cardio', en: 'Cardio' },
  strength: { es: 'Fuerza', en: 'Strength' },
  equipment: { es: 'Con material', en: 'With equipment' },
  'no-equipment': { es: 'Sin material', en: 'No equipment' },
  '15min': { es: '15 minutos', en: '15 minutes' },
  '30min': { es: '30 minutos', en: '30 minutes' },
  '45min': { es: '45 minutos', en: '45 minutes' },
  outdoor: { es: 'Exterior', en: 'Outdoor' },
  indoor: { es: 'Interior', en: 'Indoor' },
} satisfies Record<string, Record<Locale, string>>
export const musicLabel = { es: 'Abrir lista de música', en: 'Open music playlist' }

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
    document.title = t(`${BRAND_NAME} · Entrenamientos HIIT`, `${BRAND_NAME} · HIIT workouts`)
    document.querySelector('meta[name="description"]')?.setAttribute('content', t(
      `Crea, guarda y practica tus entrenamientos por intervalos con ${BRAND_NAME}, incluso sin conexión.`,
      `Create, save and run your interval workouts with ${BRAND_NAME}, even offline.`,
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
