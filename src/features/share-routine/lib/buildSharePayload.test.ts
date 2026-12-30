import { expect, it } from 'vitest'
import { BRAND_NAME } from '@/shared/config'
import { durationSeconds, parseRoutine, type Routine } from '@/entities/workout'
import { buildSharePayload } from './buildSharePayload'

const routine: Routine = {
  name: '¡Glúteos & Core? #2', tags: ['rápido', 'a&b'], author: 'Tú', repeat: 4,
  musicUrl: 'https://example.com/a?b=1&c=2#lista',
  hiit: [{ exercise: 'Salto #2', type: 'work', duration: 40 }, { exercise: 'Descanso', type: 'rest', duration: 20 }],
}

it('codifica el asunto y el bloque literal sin perder acentos, signos ni saltos de línea', () => {
  const payload = buildSharePayload(routine)
  expect(payload.filename).toBe('gluteos-core-2.brio')
  expect(payload.subject).toBe('Importa el entrenamiento: ¡Glúteos & Core? #2 en ' + BRAND_NAME.toUpperCase())
  expect(payload.text).toContain('music: ' + routine.musicUrl)
  for (const url of [payload.whatsappUrl, payload.telegramUrl]) {
    expect(new URL(url).searchParams.get('text')).toBe(payload.text)
  }
  expect(buildSharePayload(routine, 'en').subject).toBe('Import workout: ¡Glúteos & Core? #2 in ' + BRAND_NAME.toUpperCase())
  const email = new URL(payload.mailtoUrl)
  expect(email.searchParams.get('subject')).toBe(payload.subject)
  expect(email.searchParams.get('body')).toBe(payload.text.replaceAll('\n', '\r\n'))
  const imported = parseRoutine(payload.text)
  if (!imported.ok) throw new Error('El mensaje debe poder pegarse entero')
  expect(durationSeconds(imported.routine)).toBe(240)
  expect(imported.routine.musicUrl).toBe(routine.musicUrl)
  expect(buildSharePayload(imported.routine).text).toBe(payload.text)
})

it('conserva el original y normaliza una sola vez el correo', () => {
  const rawSource = '# una\r\nname: Día\r\n45s Burpees\r'
  const original = buildSharePayload({ ...routine, sourceFormat: 'brio', rawSource })
  expect(original.text).toBe(rawSource)
  expect(original.mailtoUrl).not.toContain('%0D%0D')
  expect(original.file.size).toBe(new TextEncoder().encode(rawSource).length)
})
