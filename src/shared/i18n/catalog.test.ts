import { expect, it } from 'vitest'
import { languages, resolveLocale, translate } from './catalog'
import spanish from './locales/es.json'
import english from './locales/en.json'

it('descubre los idiomas, usa español por defecto y respeta los valores del usuario', () => {
  expect(languages).toEqual(expect.arrayContaining([
    { code: 'es', name: 'Español' }, { code: 'en', name: 'English' },
  ]))
  expect(resolveLocale('unknown')).toBe('es')
  expect(translate('unknown', 'shareNamed', { name: '{brand}' })).toBe('Compartir {brand}')
})

it('mantiene completas las traducciones incluidas y sus marcadores', () => {
  expect(Object.keys(english).sort()).toEqual(Object.keys(spanish).sort())
  const tokens = (value: string) => value.match(/\{\w+\}/g)?.sort() ?? []
  for (const key of Object.keys(spanish) as (keyof typeof spanish)[]) {
    expect(tokens(english[key]), key).toEqual(tokens(spanish[key]))
  }
})
