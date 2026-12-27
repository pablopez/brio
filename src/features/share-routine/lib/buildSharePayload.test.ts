import { afterEach, expect, it, vi } from 'vitest'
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
  const edge = buildSharePayload(routine, { mailto: normal.mailtoUrl.length })
  expect(edge.mailtoTooLong).toBe(false)
  const large = buildSharePayload({ ...routine, author: 'ó'.repeat(1000) })
  expect(large.mailtoTooLong).toBe(true)
  expect(large.text).toContain('ó'.repeat(1000))
  expect(buildSharePayload({ ...routine, name: '?!' }).filename).toBe('rutina.brio')
})

afterEach(() => vi.unstubAllGlobals())

it.each([[true, 'gluteos-core-2.brio'], [false, 'gluteos-core-2.brio.txt']] as const)(
  'prepara el adjunto según canShare=%s', (supported, name) => {
    const canShare = vi.fn(() => supported)
    vi.stubGlobal('navigator', { canShare })
    const { file, text } = buildSharePayload(routine)
    expect(canShare).toHaveBeenCalledWith({ files: [expect.objectContaining({ name: 'gluteos-core-2.brio' })] })
    expect(file).toBeInstanceOf(File)
    expect(file.name).toBe(name)
    expect(file.type).toBe('text/plain')
    expect(file.size).toBe(new TextEncoder().encode(text).length)
})
