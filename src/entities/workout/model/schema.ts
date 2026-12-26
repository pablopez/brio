import { z } from 'zod'

// Un archivo pequeño también puede generar una secuencia enorme al repetir las rondas.
export const MAX_WORKOUT_BYTES = 1_048_576
const MAX_SEGMENTS = 10_000
const segmentLimitMessage = 'Reduce las rondas o los intervalos. El máximo es de 10.000 intervalos en total.'

const durationMessage = 'La duración debe ser un número entero de segundos mayor que cero.'
const roundMessage = 'Las rondas deben ser un número entero mayor que cero.'

const intervalSchema = z.object({
  exercise: z.string('Indica el ejercicio.').trim().min(1, 'Indica el ejercicio.'),
  duration: z.int(durationMessage).positive(durationMessage),
  type: z.enum(['work', 'rest'], 'El tipo debe ser «work» o «rest».'),
}, 'Cada intervalo debe incluir ejercicio, duración y tipo.')

export type Interval = z.infer<typeof intervalSchema>

const nameMessage = 'El nombre debe tener entre 1 y 20 caracteres.'
const tagsMessage = 'Las etiquetas deben ser una lista de textos.'
const sequenceMessage = 'Añade al menos un intervalo.'

export const workoutSchema = z.object({
  name: z.string(nameMessage).trim().min(1, nameMessage).max(20, nameMessage),
  tags: z.array(z.unknown(), tagsMessage)
    .max(10_000, 'Se admiten hasta 10.000 etiquetas.')
    .pipe(z.array(z.string(tagsMessage).trim()))
    .transform(tags => [...new Set(tags.filter(Boolean))]),
  author: z.string('Indica el autor.').trim().min(1, 'Indica el autor.'),
  repeat: z.int(roundMessage).positive(roundMessage),
  // Comprobar el tamaño antes de validar cada objeto evita miles de errores anidados.
  hiit: z.array(z.unknown(), sequenceMessage)
    .min(1, sequenceMessage)
    .max(MAX_SEGMENTS, segmentLimitMessage)
    .pipe(z.array(intervalSchema)),
}, 'El JSON debe contener un entrenamiento.').superRefine((workout, ctx) => {
  if (workout.repeat * workout.hiit.length > MAX_SEGMENTS) {
    ctx.addIssue({ code: 'custom', path: ['repeat'], message: segmentLimitMessage })
  }
  if (!Number.isSafeInteger(durationSeconds(workout) * 1000)) {
    ctx.addIssue({ code: 'custom', path: ['hiit'], message: 'La duración total es demasiado larga.' })
  }
})

export type WorkoutPayload = z.infer<typeof workoutSchema>

export const storedWorkoutSchema = workoutSchema.safeExtend({
  id: z.string().min(1),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  source: z.enum(['local', 'imported', 'remote']),
  schemaVersion: z.literal(1),
})

export type StoredWorkout = z.infer<typeof storedWorkoutSchema>

export function durationSeconds(workout: Pick<WorkoutPayload, 'repeat' | 'hiit'>): number {
  return workout.repeat * workout.hiit.reduce((sum, interval) => sum + interval.duration, 0)
}

// Los objetos de Zod conservan solo los campos públicos, también dentro de cada intervalo.
export function parseWorkout(input: unknown): WorkoutPayload {
  const result = workoutSchema.safeParse(input)
  if (!result.success) {
    const issue = result.error.issues[0]
    if (!issue) throw new Error('El entrenamiento no es válido.')
    const [field, index] = issue.path
    const prefix = field === 'hiit' && typeof index === 'number' ? `Intervalo ${index + 1}. ` : ''
    throw new Error(prefix + issue.message)
  }
  if (new TextEncoder().encode(JSON.stringify(result.data)).length > MAX_WORKOUT_BYTES) {
    throw new Error('El JSON del entrenamiento supera el límite de 1 MiB.')
  }
  return result.data
}
