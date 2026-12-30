import { afterEach, expect, it, vi } from 'vitest'
import { createBeeper } from './index'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('reproduce las muestras de la cuenta atrás y el cierre y corta el sonido al pausar', async () => {
  const close = vi.fn().mockResolvedValue(undefined)
  const resume = vi.fn().mockResolvedValue(undefined)
  const fetch = vi.fn()
    .mockResolvedValueOnce(new Response(new Uint8Array([1])))
    .mockResolvedValueOnce(new Response(new Uint8Array([2])))
  vi.stubGlobal('fetch', fetch)
  const source = vi.fn(() => ({ buffer: null, connect: vi.fn(), start: vi.fn(), stop: vi.fn() }))
  const decode = vi.fn(async (buffer: ArrayBuffer) => new Uint8Array(buffer)[0])
  vi.stubGlobal('AudioContext', class {
    state = 'suspended'
    createBufferSource = source
    decodeAudioData = decode
    resume = resume
    close = close
  })
  const beeper = createBeeper()
  expect(fetch).not.toHaveBeenCalled()
  beeper.unlock()
  expect(resume).toHaveBeenCalledOnce()
  beeper.play('tick')
  await vi.waitFor(() => expect(source).toHaveBeenCalledOnce())
  const tick = source.mock.results[0].value
  expect(tick.buffer).toBe(1)
  expect(tick.start).toHaveBeenCalledOnce()
  beeper.play('finish')
  await vi.waitFor(() => expect(source).toHaveBeenCalledTimes(2))
  expect(tick.stop).toHaveBeenCalledOnce()
  const finish = source.mock.results[1].value
  expect(finish.buffer).toBe(2)
  beeper.stop()
  expect(finish.stop).toHaveBeenCalledOnce()
  beeper.play('tick')
  beeper.dispose()
  await Promise.resolve()
  expect(source).toHaveBeenCalledTimes(2)
  expect(close).toHaveBeenCalledOnce()
})

it('mantiene los avisos de cuartos y el cierre de reserva si no se decodifica el WAV', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error()))
  const oscillator = vi.fn(() => ({
    frequency: { value: 0 }, connect: (node: unknown) => node, start: vi.fn(), stop: vi.fn(),
  }))
  const gain = {
    setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(),
  }
  vi.stubGlobal('AudioContext', class {
    state = 'running'
    currentTime = 0
    createOscillator = oscillator
    createGain = () => ({ gain, connect: vi.fn() })
    close = vi.fn().mockResolvedValue(undefined)
  })
  const beeper = createBeeper()
  beeper.unlock()
  beeper.play('quarter')
  beeper.play('finish')
  await vi.waitFor(() => expect(oscillator).toHaveBeenCalledTimes(2))
  const [short, closing] = oscillator.mock.results.map(result => result.value)
  expect(closing.frequency.value).toBeGreaterThan(short.frequency.value)
  expect(closing.stop.mock.calls[0][0]).toBeGreaterThan(short.stop.mock.calls[0][0])
  beeper.dispose()
})

it('tolera que Web Audio no esté disponible', () => {
  vi.stubGlobal('AudioContext', undefined)
  const beeper = createBeeper()
  beeper.unlock()
  beeper.play('finish')
  beeper.dispose()
})
