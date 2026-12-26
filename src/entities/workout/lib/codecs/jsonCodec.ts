import type { RoutineCodec } from '../../model/codec'
import { MAX_WORKOUT_BYTES, parseWorkout, workoutSchema } from '../../model/schema'

export const jsonCodec: RoutineCodec = {
  id: 'json',
  extensions: ['.json'],
  canParse: raw => raw.trimStart().startsWith('{'),
  parse(raw) {
    if (new TextEncoder().encode(raw).length > MAX_WORKOUT_BYTES) {
      return { ok: false, errors: [{ message: 'El archivo supera el límite de 1 MiB.' }] }
    }
    let input: unknown
    try {
      input = JSON.parse(raw.replace(/^\uFEFF/, ''))
    } catch (reason) {
      const match = reason instanceof Error && /line (\d+)/i.exec(reason.message)
      const line = match ? Number(match[1]) : raw.split(/\r\n?|\n/).length
      return { ok: false, errors: [{ line, message: 'El archivo debe contener JSON válido en formato UTF-8.' }] }
    }
    const result = workoutSchema.safeParse(input)
    if (!result.success) {
      const errors = result.error.issues.map(({ path, message }) => {
        const prefix = path[0] === 'hiit' && typeof path[1] === 'number' ? `Intervalo ${path[1] + 1}. ` : ''
        return { message: prefix + message }
      })
      return { ok: false, errors }
    }
    return { ok: true, routine: result.data }
  },
  serialize(routine) {
    const payload = parseWorkout(routine)
    const formatted = JSON.stringify(payload, null, 2)
    return new TextEncoder().encode(formatted).length <= MAX_WORKOUT_BYTES ? formatted : JSON.stringify(payload)
  },
}
