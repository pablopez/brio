import { BRAND_NAME } from '../config/brand'
import spanish from './locales/es.json'

export type Locale = string
export type MessageKey = keyof typeof spanish
type Params = Record<string, string | number>
type Catalog = Partial<Record<MessageKey, string>>

const files = import.meta.glob<Catalog>('./locales/*.json', { eager: true, import: 'default' })
const catalogs = new Map(Object.entries(files).map(([path, catalog]) => [
  path.slice('./locales/'.length, -'.json'.length), catalog,
]))

export const languages = [...catalogs].map(([code, catalog]) => ({
  code, name: catalog.languageName || code,
})).sort((a, b) => Number(b.code === 'es') - Number(a.code === 'es'))

export function resolveLocale(code: string | null | undefined): Locale {
  return code && catalogs.has(code) ? code : 'es'
}

export function translate(locale: Locale, key: MessageKey, params: Params = {}) {
  const pattern = catalogs.get(locale)?.[key] || spanish[key]
  const values: Params = { brand: BRAND_NAME, brandUpper: BRAND_NAME.toUpperCase(), ...params }
  return pattern.replace(/\{(\w+)\}/g, (token, name) => String(values[name] ?? token))
}

export const translator = (locale: Locale) =>
  (key: MessageKey, params?: Params) => translate(locale, key, params)
