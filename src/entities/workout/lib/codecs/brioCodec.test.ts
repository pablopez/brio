import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { durationSeconds } from '../../model/schema'
import { brioCodec } from './brioCodec'

function valid(raw: string) {
  const result = brioCodec.parse(raw)
  if (!result.ok) throw new Error(JSON.stringify(result.errors))
  return result.routine
}

describe('formato de texto de Brio', () => {
  it('suma 45 minutos completos y respeta los descansos del último ejercicio', () => {
    const raw = readFileSync('docs/hiit-45.brio', 'utf8')
    const routine = valid(raw)
    expect(durationSeconds(routine)).toBe(2700)
    expect(routine.hiit).toHaveLength(77)
    const breaks = routine.hiit.filter(i => i.type === 'rest' && i.duration === 60 && i.exercise === 'Descanso')
    expect(breaks).toHaveLength(3)
    expect(routine.hiit[20]).toMatchObject({ duration: 20, type: 'rest' })
    expect(routine.hiit[21]).toBe(breaks[0])
    expect(routine.hiit[71]).toMatchObject({ duration: 20, type: 'rest' })
    expect(routine.hiit[72].exercise).toContain('Caminata')
    expect(brioCodec.serialize(routine)).toBe(raw)
  })

  it('conserva acentos, # internos, CRLF y comentarios completos al volver a exportar', () => {
    const raw = [
      '  # arriba', 'name: Día #2', 'tags: hiit, ,casa, hiit', 'music: https://example.org/a?b=1#c',
      '', '@warmup', '- 5s', '1:20 Saltos #1', '@cooldown', '+ 45s Empuje', '2m Respiración',
    ].join('\r\n')
    const routine = valid(raw)
    expect(routine).toMatchObject({
      author: 'Anónimo', name: 'Día #2', tags: ['hiit', 'casa'], musicUrl: 'https://example.org/a?b=1#c',
      sourceFormat: 'brio', rawSource: raw,
      hiit: [
        { type: 'rest', exercise: 'Descanso', duration: 5 }, { type: 'work', exercise: 'Saltos #1', duration: 80 },
        { type: 'work', exercise: 'Empuje', duration: 45 }, { type: 'rest', exercise: 'Respiración', duration: 120 },
      ],
    })
    expect(brioCodec.serialize(routine)).toBe(raw)
  })

  it('cierra bloques al encontrar @end, otra directiva o el final del texto', () => {
    const routine = valid('name: Prueba\r@repeat 2 between 1m Bloque A\r40s/20s Zancadas\r@end\r1s Fin\r@block B\r- 5s Pausa\r@repeat 2\r10s Remo')
    expect(routine.hiit.map(i => i.duration)).toEqual([40, 20, 60, 40, 20, 1, 5, 10, 10])
    expect(routine.hiit[6].exercise).toBe('Pausa')
    expect(valid('name: Uno\n1:20 Trabajo').hiit[0].duration).toBe(80)
  })

  it('acumula los errores del archivo con líneas reales, incluidas las vacías', () => {
    const result = brioCodec.parse('# falta nombre\nfoo: bar\n\nmusic: http://example.org\n@repeat 0 between 0s\n40x Salto')
    expect(result.ok).toBe(false)
    if (result.ok) return
    const cases = [[1, /nombre/], [2, /desconocida/], [4, /HTTPS/], [5, /entero/], [5, /0s/], [6, /40x/], [6, /intervalo/]] as const
    for (const [line, message] of cases) expect(result.errors).toContainEqual({ line, message: expect.stringMatching(message) })
  })

  it.each(['@repeat 1000000000\n1s X', '@repeat 5001\n1s/2s X', '@repeat 2', '@other', '@end', '5s', '+ 2s', '2s/3s/5s X'])(
    'rechaza el bloque inválido %s', text => expect(brioCodec.parse('name: X\n' + text).ok).toBe(false),
  )

  it('identifica una sola vez la línea de un nombre demasiado largo aunque se repita', () => {
    const result = brioCodec.parse('name: X\n@repeat 3\n10s ' + 'y'.repeat(41))
    expect(result).toEqual({ ok: false, errors: [{ line: 3, message: expect.stringContaining('40 caracteres') }] })
  })
})
