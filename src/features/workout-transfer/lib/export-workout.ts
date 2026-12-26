import { jsonCodec, needsShorterNames, type WorkoutPayload } from '@/entities/workout'
import { downloadFile, slug } from '@/shared/lib/download'

export function exportWorkout(workout: WorkoutPayload) {
  // Retain the original text of pre-limit local entries in their JSON backup.
  const { name, author, tags, repeat, hiit, musicUrl } = workout
  const text = needsShorterNames(workout)
    ? JSON.stringify({ name, author, tags, repeat, hiit, musicUrl })
    : jsonCodec.serialize(workout)
  downloadFile(new Blob([text], { type: 'application/json;charset=utf-8' }), slug(name) + '.json')
}
