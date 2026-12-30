import { translate, type Locale, type MessageKey } from './catalog'
import spanish from './locales/es.json'

// Validation and storage report their original Spanish messages.
const keys = new Map<string, MessageKey>()
for (const key of Object.keys(spanish) as MessageKey[]) {
  if (key.startsWith('error.')) keys.set(translate('es', key), key)
}

export function translateError(message: string, locale: Locale): string {
  const interval = /^Intervalo (\d+)\. (.+)$/.exec(message)
  const detail = interval?.[2] ?? message
  const syntax = /^(.+) «(.*)»\.$/.exec(detail)
  const key = keys.get(syntax ? syntax[1] + ' «{value}».' : detail)
  const status = /^El servidor devolvió el error HTTP (\d+)\.$/.exec(detail)
  const translated = status
    ? translate(locale, 'error.http', { code: status[1] })
    : key ? translate(locale, key, { value: syntax?.[2] ?? '' }) : detail
  return interval ? translate(locale, 'error.interval', { position: interval[1], detail: translated }) : translated
}
