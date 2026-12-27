import { expect, it } from 'vitest'
import { brioCodec, detectFormat, jsonCodec, parseRoutine } from './index'
import { durationSeconds, type WorkoutPayload } from '../../model/schema'

const data: WorkoutPayload = {
  name: 'HIIT', repeat: 2, tags: [], author: 'Pablo',
  hiit: [
    { type: 'work', exercise: 'Saltos', duration: 40 },
    { type: 'rest', exercise: 'dEsCaNsO', duration: 20 },
    { type: 'rest', exercise: 'Respirar', duration: 15 },
  ],
}

it('autodetecta JSON sin aceptar metadatos externos ni exponerlos en la exportación', () => {
  const raw = '  ' + JSON.stringify({ ...data, id: 'foreign', rawSource: 'ignored', sourceFormat: 'brio' })
  expect(detectFormat(raw)).toBe('json')
  expect(parseRoutine(raw)).toEqual({ ok: true, routine: data })
  expect(parseRoutine('{')).toMatchObject({ ok: false, errors: [{ message: expect.stringContaining('JSON') }] })
  const parsed = parseRoutine('name: Rutina\n20s X')
  if (!parsed.ok) throw new Error('No se pudo importar')
  expect(JSON.parse(jsonCodec.serialize(parsed.routine))).toEqual({
    name: 'Rutina', author: 'Anónimo', tags: [], repeat: 1,
    hiit: [{ duration: 20, exercise: 'X', type: 'work' }],
  })
})

it('comprime pares de trabajo y descanso y mantiene el tiempo completo', () => {
  const raw = brioCodec.serialize(data)
  expect(raw).toContain('@repeat 2\n40s/20s Saltos\n- 15s Respirar')
  const result = parseRoutine(raw)
  if (!result.ok) throw new Error('No se pudo importar')
  expect(durationSeconds(result.routine)).toBe(durationSeconds(data))
  expect(result.routine.hiit).toHaveLength(6)
})

it.each(['https://example.org/a?b=1#c', 'http://example.org/lista'])('conserva %s en ambos formatos', musicUrl => {
  for (const codec of [brioCodec, jsonCodec]) {
    expect(codec.parse(codec.serialize({ ...data, musicUrl }))).toMatchObject({ ok: true, routine: { musicUrl } })
  }
})

it('rechaza música sin URL HTTP o HTTPS absoluta en ambos formatos', () => {
  for (const musicUrl of ['', '//example.org', 'javascript:alert(0)', 'data:text/plain,x', 'https://', 'https://a.org b']) {
    expect(parseRoutine(JSON.stringify({ ...data, musicUrl })).ok).toBe(false)
    expect(parseRoutine('name: Uno\nmusic: ' + musicUrl + '\n20s Plancha').ok).toBe(false)
  }
})
