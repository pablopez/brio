import { StrictMode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { WorkoutPayload } from '@/entities/workout'
import { useWorkoutPlayer } from './useWorkoutPlayer'

const beeper = vi.hoisted(() => ({
  unlock: vi.fn(), play: vi.fn(), stop: vi.fn(), dispose: vi.fn(),
}))
vi.mock('@/shared/lib/audio', () => ({ createBeeper: () => beeper }))

const tabata: WorkoutPayload = {
  name: 'Tabata Core 4m',
  author: 'Pablo',
  tags: [],
  repeat: 4,
  hiit: [
    { exercise: 'Plancha frontal', type: 'work', duration: 40 },
    { exercise: 'Descanso', type: 'rest', duration: 20 },
  ],
}

let now: number
const frames = new Map<number, FrameRequestCallback>()

beforeEach(() => {
  now = 0
  let id = 0
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.stubGlobal('requestAnimationFrame', (tick: FrameRequestCallback) => {
    frames.set(++id, tick)
    return id
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
})

afterEach(() => {
  frames.clear()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

function frame(at: number) {
  now = at
  const pending = Array.from(frames.values())
  frames.clear()
  act(() => pending.forEach(tick => tick(now)))
}

function mount(workout = tabata) {
  const { result, unmount } = renderHook(() => useWorkoutPlayer(workout), { wrapper: StrictMode })
  const stage = document.createElement('div')
  result.current.stageRef.current = stage
  const progress = () => Number(stage.style.getPropertyValue('--workout-progress'))
  return { result, progress, unmount }
}

describe('reproductor de intervalos', () => {
  it('mantiene un solo reloj y actualiza la cortina sin renderizar a cada fotograma', () => {
    const { result, progress, unmount } = mount()
    expect(result.current.status).toBe('ready')
    act(result.current.start)
    const initial = result.current
    act(result.current.start)
    expect(beeper.unlock).toHaveBeenCalledTimes(1)
    expect(frames.size).toBe(1)
    frame(500)
    expect(progress()).toBe(0.0125)
    expect(result.current).toBe(initial)
    frame(1000)
    expect(result.current.remainingSeconds).toBe(39)
    beeper.dispose.mockClear()
    unmount()
    expect(frames.size).toBe(0)
    expect(beeper.dispose).toHaveBeenCalledOnce()
  })

  it('interrumpe la cuenta atrás al pausar y no repite pitidos al reanudar', () => {
    const { result, progress } = mount()
    act(result.current.start)
    frame(35_000)
    expect(beeper.play).toHaveBeenLastCalledWith('tick')
    now = 35_500
    act(result.current.pause)
    expect(result.current.status).toBe('paused')
    expect(beeper.stop).toHaveBeenCalledOnce()
    expect(frames.size).toBe(0)
    frame(45_500)
    expect(progress()).toBe(35.5 / 40)
    expect(result.current.remainingSeconds).toBe(5)
    act(result.current.resume)
    frame(45_999)
    expect(beeper.play).toHaveBeenCalledTimes(1)
    frame(46_000)
    expect(beeper.play).toHaveBeenCalledTimes(2)
    expect(result.current.remainingSeconds).toBe(4)
    frame(50_000)
    expect(beeper.play).toHaveBeenLastCalledWith('finish')
    expect(result.current.current.type).toBe('rest')
  })

  it('avisa en 5, 4, 3, 2, 1 y 0 tanto en trabajo como en descanso, sin duplicar cuartos', () => {
    const { result, progress } = mount()
    act(result.current.start)
    const cues = []
    for (let time = 0; time <= 240_000; time += 250) {
      const count = beeper.play.mock.calls.length
      frame(time)
      if (count < beeper.play.mock.calls.length) cues.push([time / 1000, beeper.play.mock.lastCall?.[0]])
    }
    const countdown = ['tick', 'tick', 'tick', 'tick', 'tick', 'finish']
    const expected = [0, 60, 120, 180].flatMap(start => [
      ...[10, 20, 30].map(second => [start + second, 'quarter']),
      ...countdown.map((cue, i) => [start + 35 + i, cue]),
      ...[45, 50].map(second => [start + second, 'quarter']),
      ...countdown.map((cue, i) => [start + 55 + i, cue]),
    ])
    expect(cues).toEqual(expected)
    expect(beeper.play).toHaveBeenCalledTimes(expected.length)
    expect(result.current.status).toBe('finished')
    expect(result.current.remainingSeconds).toBe(0)
    expect(result.current.next).toBeUndefined()
    expect(progress()).toBe(1)
    expect(frames.size).toBe(0)
    act(result.current.reset)
    expect(beeper.stop).toHaveBeenCalledOnce()
    expect(result.current.status).toBe('ready')
    expect(progress()).toBe(0)
    act(result.current.start)
    frame(250_000)
    expect(beeper.play).toHaveBeenLastCalledWith('quarter')
  })

  it('da prioridad al cierre cuando el intervalo siguiente también dura menos de cinco segundos', () => {
    const { result, progress } = mount({
      ...tabata, repeat: 2, hiit: [{ exercise: 'Salto', type: 'work', duration: 2 }],
    })
    act(result.current.start)
    frame(250)
    frame(1000)
    frame(2000)
    frame(3000)
    now = 4001
    act(result.current.pause)
    expect(result.current.status).toBe('finished')
    expect(progress()).toBe(1)
    expect(beeper.play.mock.calls.flat()).toEqual(['tick', 'tick', 'finish', 'tick', 'finish'])
  })
})
