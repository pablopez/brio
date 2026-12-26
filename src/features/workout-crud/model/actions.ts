import {
  parseWorkout,
  type StoredWorkout,
  type WorkoutPayload,
  type WorkoutRepository,
} from '@/entities/workout'

function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  // Algunos móviles no permiten randomUUID al probar desde la red local por HTTP.
  return crypto.getRandomValues(new Uint32Array(4)).join('-')
}

export async function saveWorkout(
  repository: WorkoutRepository,
  payload: WorkoutPayload,
  existing?: StoredWorkout,
  source: StoredWorkout['source'] = 'local',
): Promise<StoredWorkout> {
  const now = new Date().toISOString()
  const workout: StoredWorkout = {
    ...parseWorkout(payload),
    id: existing?.id ?? newId(),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    source: existing?.source ?? source,
    schemaVersion: 1,
  }
  await repository.save(workout)
  return workout
}

export function deleteWorkout(repository: WorkoutRepository, id: string): Promise<void> {
  return repository.remove(id)
}
