import { describe, expect, it } from 'vitest'
import { durationSeconds, parseWorkout, workoutSchema, type WorkoutPayload } from './schema'
import { buildWorkoutTimeline } from './timeline'

const workout: WorkoutPayload = {
  name: 'Tabata Core 4m',
  tags: ['hiit', 'core', 'sin-material'],
  author: 'Pablo',
  repeat: 4,
  hiit: [
    { exercise: 'Plancha frontal', duration: 40, type: 'work' },
    { exercise: 'Descanso', duration: 20, type: 'rest' },
  ],
}

describe('Contrato de entrenamiento', () => {
  it('limpia los textos, respeta el orden y descarta los metadatos externos', () => {
    const result = parseWorkout({
      ...workout,
      id: 'ajeno',
      name: ' Tabata Core 4m ',
      tags: [' hiit ', '', 'core', 'hiit', '  ', 'sin-material'],
      author: ' Pablo ',
      hiit: workout.hiit.map(interval => ({ ...interval, id: 33, exercise: ' ' + interval.exercise })),
    })
    expect(result).toEqual(workout)
  })

  it.each([
    [{ name: 'x'.repeat(41) }, ['name']],
    [{ name: '   ' }, ['name']],
    [{ author: 12 }, ['author']],
    [{ hiit: [{ ...workout.hiit[0], exercise: 'x'.repeat(41) }] }, ['hiit', 0, 'exercise']],
    [{ repeat: 0 }, ['repeat']],
    [{ repeat: 1.5 }, ['repeat']],
    [{ repeat: 5001 }, ['repeat']],
    [{ tags: ['hiit', 42] }, ['tags', 1]],
    [{ hiit: [] }, ['hiit']],
    [{ hiit: [{ ...workout.hiit[0], type: 'otro' }] }, ['hiit', 0, 'type']],
    [{ hiit: [{ ...workout.hiit[0], duration: 0 }] }, ['hiit', 0, 'duration']],
    [{ hiit: [{ ...workout.hiit[0], exercise: ' ' }] }, ['hiit', 0, 'exercise']],
    [{ hiit: [{ ...workout.hiit[0], duration: Number.MAX_SAFE_INTEGER }] }, ['hiit']],
  ])('señala el campo inválido en %o', (change, path) => {
    const result = workoutSchema.safeParse({ ...workout, ...change })
    expect(result.error?.issues[0]?.path).toEqual(path)
  })

  it('rechaza entradas desmesuradas antes de recorrer los intervalos o expandir las rondas', () => {
    expect(() => parseWorkout({ ...workout, hiit: Array(10_001).fill(null) })).toThrow(/10.000/)
    expect(() => buildWorkoutTimeline({ ...workout, repeat: 1e9 })).toThrow(/10.000/)
  })

  it('admite 40 caracteres en ambos nombres y normaliza autores ausentes o en blanco', () => {
    for (const author of [undefined, null, '', '  ']) {
      const name = 'á'.repeat(40)
      const result = parseWorkout({ ...workout, name, author, hiit: [{ ...workout.hiit[0], exercise: name }] })
      expect(result).toMatchObject({ name, author: 'Anónimo', hiit: [{ exercise: name }] })
    }
  })
})

describe('Línea temporal', () => {
  it('calcula ocho intervalos contiguos y los avisos absolutos de las cuatro rondas', () => {
    const { segments, totalDurationMs } = buildWorkoutTimeline(workout)
    expect(durationSeconds(workout)).toBe(240)
    expect(totalDurationMs).toBe(240_000)
    expect(segments).toHaveLength(8)
    expect(segments.flatMap(segment => segment.milestonesMs)).toHaveLength(32)
    expect(segments[0]).toEqual({
      index: 0, round: 1, exercise: 'Plancha frontal', type: 'work',
      durationMs: 40_000, startMs: 0, endMs: 40_000,
      milestonesMs: [10_000, 20_000, 30_000, 40_000],
    })
    expect(segments[1]?.milestonesMs).toEqual([45_000, 50_000, 55_000, 60_000])
    expect(segments[2]).toMatchObject({ round: 2, startMs: 60_000 })
    expect(segments[7]).toMatchObject({ round: 4, type: 'rest', endMs: totalDurationMs })
  })

  it('conserva los cuartos de segundo en intervalos de un segundo', () => {
    const { segments } = buildWorkoutTimeline({
      ...workout, repeat: 2, hiit: [{ exercise: 'Salto', duration: 1, type: 'work' }],
    })
    expect(segments[0]?.milestonesMs).toEqual([250, 500, 750, 1000])
    expect(segments[1]?.milestonesMs).toEqual([1250, 1500, 1750, 2000])
  })
})
