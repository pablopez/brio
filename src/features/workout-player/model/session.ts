import type { WorkoutTimeline } from '@/entities/workout'

interface ClockState {
  status: 'ready' | 'running' | 'paused' | 'finished'
  accumulatedMs: number
  segmentStartTimestamp: number
}

type Action =
  | { type: 'start' | 'resume'; now: number }
  | { type: 'pause' | 'finish'; elapsedMs: number }
  | { type: 'reset' }

export const initialClock: ClockState = {
  status: 'ready',
  accumulatedMs: 0,
  segmentStartTimestamp: 0,
}

export function clockReducer(state: ClockState, action: Action): ClockState {
  switch (action.type) {
    case 'start':
    case 'resume':
      if (state.status !== (action.type === 'start' ? 'ready' : 'paused')) return state
      return { ...state, status: 'running', segmentStartTimestamp: action.now }
    case 'pause':
    case 'finish':
      if (state.status !== 'running') return state
      return {
        status: action.type === 'finish' ? 'finished' : 'paused',
        accumulatedMs: action.elapsedMs,
        segmentStartTimestamp: 0,
      }
    case 'reset':
      return state.status === 'finished' ? initialClock : state
  }
}

export function readFrame(timeline: WorkoutTimeline, elapsedMs: number, index = 0) {
  const { segments } = timeline
  while (index < segments.length - 1 && elapsedMs >= segments[index].endMs) index++
  const current = segments[index]

  // The ordinal is unique across rounds. All preceding milestones have been
  // crossed, so a single forward cursor replaces a growing set of keys.
  let crossedMilestones = index * 4
  for (const threshold of current.milestonesMs) {
    if (elapsedMs < threshold) break
    crossedMilestones++
  }
  return {
    current,
    crossedMilestones,
    remainingSeconds: Math.ceil((current.endMs - elapsedMs) / 1000),
    progress: (elapsedMs - current.startMs) / current.durationMs,
  }
}
