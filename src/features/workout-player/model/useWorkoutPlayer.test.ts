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

  it('procesa un hito en el gesto de pausa y descuenta solo el tiempo activo', () => {
    const { result, progress } = mount()
    act(result.current.start)
    frame(19_999)
    now = 20_000
    act(result.current.pause)
    expect(result.current.status).toBe('paused')
    expect(frames.size).toBe(0)
    frame(30_000)
    expect(progress()).toBe(0.5)
    expect(result.current.remainingSeconds).toBe(20)
    expect(beeper.play).toHaveBeenCalledTimes(2)
    act(result.current.resume)
    frame(39_999)
    expect(beeper.play).toHaveBeenCalledTimes(2)
    frame(40_000)
    expect(beeper.play).toHaveBeenCalledTimes(3)
    expect(progress()).toBe(0.75)
    expect(result.current.remainingSeconds).toBe(10)
  })

  it('cambia de intervalo entre fotogramas y emite 24 avisos y 8 cierres en cuatro rondas', () => {
    const { result, progress } = mount()
    act(result.current.start)
    frame(39_900)
    frame(40_100)
    expect(result.current.current.exercise).toBe('Descanso')
    expect(result.current.remainingSeconds).toBe(20)
    expect(progress()).toBeCloseTo(0.005)
    expect(beeper.play.mock.calls).toEqual([[false], [false], [false], [true]])
    expect(result.current.next?.round).toBe(2)
    frame(60_000)
    expect(progress()).toBe(0)
    expect(result.current.current.round).toBe(2)
    for (let time = 61_000; time <= 240_000; time += 1000) frame(time)
    expect(beeper.play.mock.calls.filter(([closing]) => closing)).toHaveLength(8)
    expect(beeper.play).toHaveBeenCalledTimes(32)
    expect(result.current.status).toBe('finished')
    expect(result.current.remainingSeconds).toBe(0)
    expect(result.current.next).toBeUndefined()
    expect(progress()).toBe(1)
    expect(frames.size).toBe(0)
    act(result.current.reset)
    expect(result.current.status).toBe('ready')
    expect(progress()).toBe(0)
    act(result.current.start)
    frame(250_000)
    expect(beeper.play).toHaveBeenCalledTimes(33)
  })

  it('respeta los cuartos de segundo y da prioridad al final sobre la pausa', () => {
    const { result, progress } = mount({
      ...tabata, repeat: 1, hiit: [{ exercise: 'Salto', type: 'work', duration: 1 }],
    })
    act(result.current.start)
    for (let i = 1; i <= 3; i++) {
      frame(i * 250 - 1)
      expect(beeper.play).toHaveBeenCalledTimes(i - 1)
      frame(i * 250)
      expect(beeper.play).toHaveBeenCalledTimes(i)
      expect(result.current.remainingSeconds).toBe(1)
    }
    now = 1001
    act(result.current.pause)
    expect(result.current.status).toBe('finished')
    expect(progress()).toBe(1)
    expect(beeper.play.mock.calls).toEqual([[false], [false], [false], [true]])
  })
})
