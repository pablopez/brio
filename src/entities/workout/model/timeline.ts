import { parseWorkout, type Interval, type WorkoutPayload } from './schema'

export interface TimelineSegment extends Pick<Interval, 'exercise' | 'type'> {
  index: number
  round: number
  durationMs: number
  startMs: number
  endMs: number
  milestonesMs: number[]
}

export interface WorkoutTimeline {
  segments: TimelineSegment[]
  totalDurationMs: number
}

export function buildWorkoutTimeline(workout: WorkoutPayload): WorkoutTimeline {
  const { hiit, repeat } = parseWorkout(workout)
  const segments: TimelineSegment[] = []
  let startMs = 0
  for (let round = 1; round <= repeat; round++) {
    for (const { exercise, type, duration } of hiit) {
      const durationMs = duration * 1000
      const endMs = startMs + durationMs
      segments.push({
        index: segments.length,
        round,
        exercise,
        type,
        durationMs,
        startMs,
        endMs,
        milestonesMs: [0.25, 0.5, 0.75, 1].map(fraction => startMs + durationMs * fraction),
      })
      startMs = endMs
    }
  }
  return { segments, totalDurationMs: startMs }
}
