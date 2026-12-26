import { MAX_WORKOUT_BYTES, parseWorkout, type WorkoutPayload } from '@/entities/workout'

function slug(name: string): string {
  return name.normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '') || 'entrenamiento'
}

export function exportWorkout(workout: WorkoutPayload): void {
  const payload = parseWorkout(workout)
  const options = { type: 'application/json;charset=utf-8' }
  let file = new Blob([JSON.stringify(payload, null, 2)], options)
  if (file.size > MAX_WORKOUT_BYTES) file = new Blob([JSON.stringify(payload)], options)

  const link = document.createElement('a')
  link.download = slug(payload.name) + '.json'
  link.href = URL.createObjectURL(file)
  document.body.append(link)
  try {
    link.click()
  } finally {
    link.remove()
    // Dar tiempo al navegador para iniciar la descarga antes de revocar la URL.
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
}
