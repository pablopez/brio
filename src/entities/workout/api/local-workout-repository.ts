import { localStore } from '@/shared/lib/storage'
import type { WorkoutRepository } from '../model/repository'
import { previousStoredSchema, storedWorkoutSchema, type StoredWorkout } from '../model/schema'

// Una clave por rutina evita sobrescribir otras rutinas modificadas en otra pestaña.
const prefix = 'brio:workout:'

function readWorkout(key: string): StoredWorkout | undefined {
  const raw = localStore.get(key)
  if (raw === null) return undefined

  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    throw new Error('Un entrenamiento guardado contiene JSON dañado. Se ha conservado el original.')
  }
  const result = previousStoredSchema.safeParse(value)
  if (!result.success || prefix + result.data.id !== key) {
    throw new Error('No se reconoce el formato de un entrenamiento guardado. Se ha conservado el original.')
  }
  return result.data
}

export class LocalWorkoutRepository implements WorkoutRepository {
  async list(): Promise<StoredWorkout[]> {
    return localStore.keys(prefix)
      .map(readWorkout)
      .filter(workout => workout !== undefined)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }

  async getById(id: string): Promise<StoredWorkout | undefined> {
    return readWorkout(prefix + id)
  }

  async save(workout: StoredWorkout): Promise<void> {
    const result = storedWorkoutSchema.safeParse(workout)
    if (!result.success) throw new Error('Los datos del entrenamiento no son válidos.')
    localStore.set(prefix + result.data.id, JSON.stringify(result.data))
  }

  async remove(id: string): Promise<void> {
    localStore.remove(prefix + id)
  }
}
