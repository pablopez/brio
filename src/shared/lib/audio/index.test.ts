import { afterEach, expect, it, vi } from 'vitest'
import { createBeeper } from './index'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('genera tonos distintos, sin precargar audio, y cierra el contexto', () => {
  const resume = vi.fn().mockResolvedValue(undefined)
  const close = vi.fn().mockResolvedValue(undefined)
  const oscillator = vi.fn(() => ({
    frequency: { value: 0 },
    connect: (node: unknown) => node,
    start: vi.fn(),
    stop: vi.fn(),
  }))
  const gain = {
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  }
  vi.stubGlobal('AudioContext', class {
    state = 'suspended'
    currentTime = 0
    createOscillator = oscillator
    createGain = () => ({ gain, connect: vi.fn() })
    resume = resume
    close = close
  })

  const beeper = createBeeper()
  beeper.play(false)
  expect(oscillator).not.toHaveBeenCalled()
  beeper.unlock()
  expect(resume).toHaveBeenCalledOnce()
  beeper.play(false)
  beeper.play(true)
  beeper.play(true)
  expect(oscillator).toHaveBeenCalledTimes(2)
  const [short, closing] = oscillator.mock.results.map(result => result.value)
  expect(closing.frequency.value).toBeGreaterThan(short.frequency.value)
  expect(closing.stop.mock.calls[0][0]).toBeGreaterThan(short.stop.mock.calls[0][0])
  expect(gain.exponentialRampToValueAtTime).toHaveBeenCalledTimes(2)
  beeper.dispose()
  expect(closing.stop).toHaveBeenLastCalledWith()
  expect(close).toHaveBeenCalledOnce()
})

it('tolera que Web Audio no esté disponible', () => {
  vi.stubGlobal('AudioContext', undefined)
  const beeper = createBeeper()
  beeper.unlock()
  beeper.play(true)
  beeper.dispose()
})
