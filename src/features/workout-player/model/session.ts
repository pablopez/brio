import type { WorkoutTimeline } from '@/entities/workout'
import type { Cue } from '@/shared/lib/audio'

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

  return {
    current,
    elapsedMs,
    remainingSeconds: Math.ceil((current.endMs - elapsedMs) / 1000),
    progress: (elapsedMs - current.startMs) / current.durationMs,
  }
}

type Frame = ReturnType<typeof readFrame>

// Emit at most one cue per frame. A closing tone also marks the start of
// the next interval, including when that interval is five seconds or less.
export function cueForFrame(previous: Frame, frame: Frame): Cue | undefined {
  const { current, remainingSeconds, elapsedMs } = frame
  const changed = current !== previous.current
  if (!remainingSeconds || (changed && elapsedMs - current.startMs < 500)) return 'finish'
  if (remainingSeconds <= 5) {
    if (changed || remainingSeconds !== previous.remainingSeconds) return 'tick'
  } else if (current.milestonesMs.some(time => previous.elapsedMs < time && time <= elapsedMs)) {
    return 'quarter'
  }
}
