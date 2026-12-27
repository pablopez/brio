import {
  parseWorkout,
  needsShorterNames,
  type StoredWorkout,
  type Routine,
  type WorkoutRepository,
} from '@/entities/workout'

function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  // Algunos móviles no permiten randomUUID al probar desde la red local por HTTP.
  return crypto.getRandomValues(new Uint32Array(4)).join('-')
}

export async function saveWorkout(
  repository: WorkoutRepository,
  payload: Routine,
  existing?: StoredWorkout,
  source: StoredWorkout['source'] = 'local',
): Promise<StoredWorkout> {
  const now = new Date().toISOString()
  const clean = parseWorkout(payload)
  const unchanged = existing && !needsShorterNames(existing) &&
    JSON.stringify(clean) === JSON.stringify(parseWorkout(existing))
  const original = existing ?? payload
  const sourceFormat = original.sourceFormat ?? (source !== 'local' ? 'json' : undefined)
  const workout: StoredWorkout = {
    ...clean,
    ...(sourceFormat && { sourceFormat }),
    ...(sourceFormat === 'brio' && original.rawSource && (!existing || unchanged) && { rawSource: original.rawSource }),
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

export async function saveDefaultWorkouts(repository: WorkoutRepository, routines: Routine[]) {
  const existing = await repository.list()
  if (existing.length) return existing

  const saved: StoredWorkout[] = []
  try {
    // La biblioteca presenta primero las últimas rutinas guardadas.
    for (const routine of [...routines].reverse()) {
      saved.push(await saveWorkout(repository, routine, undefined, 'remote'))
    }
    return await repository.list()
  } catch (reason) {
    // Si se agota el espacio, dejar la biblioteca vacía para poder reintentar.
    await Promise.all(saved.map(item => repository.remove(item.id)))
    throw reason
  }
}
