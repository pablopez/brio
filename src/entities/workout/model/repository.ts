import type { StoredWorkout } from './schema'

export interface WorkoutRepository {
  list(): Promise<StoredWorkout[]>
  getById(id: string): Promise<StoredWorkout | undefined>
  save(workout: StoredWorkout): Promise<void>
  remove(id: string): Promise<void>
}
