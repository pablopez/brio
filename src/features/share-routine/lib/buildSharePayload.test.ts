import { expect, it } from 'vitest'
import { durationSeconds, parseRoutine, type Routine } from '@/entities/workout'
import { buildSharePayload } from './buildSharePayload'

const routine: Routine = {
  name: '¡Glúteos & Core? #2', tags: ['rápido', 'a&b'], author: 'Tú', repeat: 4,
  musicUrl: 'https://example.com/a?b=1&c=2#lista',
  hiit: [{ exercise: 'Salto #2', type: 'work', duration: 40 }, { exercise: 'Descanso', type: 'rest', duration: 20 }],
}

it('codifica el resumen y el bloque literal sin perder acentos, signos ni saltos de línea', () => {
  const payload = buildSharePayload(routine)
  expect(payload.filename).toBe('gluteos-core-2.brio')
  expect(payload.subject).toBe('¡Glúteos & Core? #2 · 04:00 · rápido, a&b')
  expect(payload.whatsappUrl).toContain('%26')
  expect(payload.whatsappUrl).toContain('%3F')
  expect(payload.whatsappUrl).toContain('%23')
  expect(payload.whatsappUrl).toContain('%C3%BA')
  expect(new URL(payload.whatsappUrl).searchParams.get('text')).toBe(payload.message)
  expect(payload.message).toContain('music: ' + routine.musicUrl)
  const email = new URL(payload.mailtoUrl)
  expect(email.searchParams.get('subject')).toBe(payload.subject)
  expect(email.searchParams.get('body')).toBe(payload.message.replaceAll('\n', '\r\n'))
  const imported = parseRoutine(payload.message)
  if (!imported.ok) throw new Error('El mensaje debe poder pegarse entero')
  expect(durationSeconds(imported.routine)).toBe(240)
  expect(imported.routine.musicUrl).toBe(routine.musicUrl)
  expect(buildSharePayload(imported.routine).message).toBe(payload.message)
})

it('normaliza CRLF una vez y mide límites sobre la URI codificada', () => {
  const rawSource = '# una\r\nname: Día\r\n45s Burpees\r'
  const original = buildSharePayload({ ...routine, sourceFormat: 'brio', rawSource })
  expect(original.text).toBe(rawSource)
  expect(original.mailtoUrl).not.toContain('%0D%0D')
  const normal = buildSharePayload(routine)
  const edge = buildSharePayload(routine, { mailto: normal.mailtoUrl.length, whatsapp: normal.whatsappUrl.length })
  expect(edge.mailtoTooLong || edge.whatsappTooLong).toBe(false)
  const large = buildSharePayload({ ...routine, author: 'ó'.repeat(1000) })
  expect(large.mailtoTooLong && large.whatsappTooLong).toBe(true)
  expect(large.text).toContain('ó'.repeat(1000))
  expect(buildSharePayload({ ...routine, name: '?!' }).filename).toBe('entrenamiento.brio')
})
