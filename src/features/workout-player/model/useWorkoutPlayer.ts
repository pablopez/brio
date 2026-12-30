import { useCallback, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { buildWorkoutTimeline, type WorkoutPayload } from '@/entities/workout'
import { createBeeper } from '@/shared/lib/audio'
import { runFrameLoop } from '@/shared/lib/clock'
import { clockReducer, cueForFrame, initialClock, readFrame } from './session'

/** Mount a new session when the workout changes. Editing can keep this one paused. */
export function useWorkoutPlayer(workout: WorkoutPayload) {
  const [timeline] = useState(() => buildWorkoutTimeline(workout))
  const [beeper] = useState(createBeeper)
  const [clock, dispatch] = useReducer(clockReducer, initialClock)
  const [display, setDisplay] = useState(() => readFrame(timeline, 0))
  const cursor = useRef(display)
  const stageRef = useRef<HTMLDivElement>(null)

  const advance = useCallback((now: number, pausing = false) => {
    const elapsedMs = Math.min(
      timeline.totalDurationMs,
      clock.accumulatedMs + (now - clock.segmentStartTimestamp),
    )
    const previous = cursor.current
    const frame = readFrame(timeline, elapsedMs, previous.current.index)
    cursor.current = frame
    stageRef.current?.style.setProperty('--workout-progress', String(frame.progress))
    const cue = cueForFrame(previous, frame)
    if (cue && (!pausing || !frame.remainingSeconds)) beeper.play(cue)

    if (previous.current !== frame.current || previous.remainingSeconds !== frame.remainingSeconds) {
      setDisplay(frame)
    }
    const finished = elapsedMs >= timeline.totalDurationMs
    if (finished || pausing) {
      dispatch({ type: finished ? 'finish' : 'pause', elapsedMs })
      return false
    }
    return true
  }, [beeper, clock, timeline])

  useLayoutEffect(() => {
    stageRef.current?.style.setProperty('--workout-progress', String(cursor.current.progress))
    if (clock.status === 'running') return runFrameLoop(advance)
  }, [clock.status, advance])

  useLayoutEffect(() => beeper.dispose, [beeper])

  function start() {
    if (clock.status !== 'ready') return
    beeper.unlock()
    if (cursor.current.remainingSeconds <= 5) beeper.play('tick')
    dispatch({ type: 'start', now: performance.now() })
  }

  function resume() {
    if (clock.status !== 'paused') return
    beeper.unlock()
    dispatch({ type: 'resume', now: performance.now() })
  }

  function pause() {
    if (clock.status !== 'running') return
    beeper.stop()
    // Sample at the gesture, not at the last animation frame. A simultaneous
    // end of the session must win over the pause.
    advance(performance.now(), true)
  }

  function reset() {
    if (clock.status !== 'finished') return
    beeper.stop()
    cursor.current = readFrame(timeline, 0)
    setDisplay(cursor.current)
    dispatch({ type: 'reset' })
  }

  return {
    status: clock.status,
    current: display.current,
    next: timeline.segments.at(display.current.index + 1),
    remainingSeconds: display.remainingSeconds,
    stageRef,
    start,
    pause,
    resume,
    reset,
  }
}
