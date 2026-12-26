import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useScreenPreference } from './useScreenPreference'
import { useWakeLock } from './useWakeLock'

const request = vi.fn()
let hidden: boolean

beforeEach(() => {
  hidden = false
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden)
  Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'wakeLock')
  localStorage.removeItem('brio:always-on')
  request.mockReset()
})

function sentinel() {
  return Object.assign(new EventTarget(), {
    released: false,
    release: vi.fn().mockResolvedValue(undefined),
  })
}

async function visibilityChange(isHidden: boolean) {
  hidden = isHidden
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
}

it('recuerda la preferencia al recargar y funciona con el almacenamiento bloqueado', () => {
  const first = renderHook(useScreenPreference)
  expect(first.result.current[0]).toBe(true)
  act(() => first.result.current[1](false))
  first.unmount()
  const second = renderHook(useScreenPreference)
  expect(second.result.current[0]).toBe(false)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error() })
  act(() => second.result.current[1](true))
  expect(second.result.current[0]).toBe(true)
})

it('solicita solo en ejecución y recupera un bloqueo perdido al volver a la app', async () => {
  const first = sentinel()
  const second = sentinel()
  request.mockResolvedValueOnce(first).mockResolvedValueOnce(second)
  const { rerender, unmount } = renderHook(active => useWakeLock(active), { initialProps: false })
  expect(request).not.toHaveBeenCalled()
  rerender(true)
  await visibilityChange(false)
  expect(request).toHaveBeenCalledExactlyOnceWith('screen')
  await visibilityChange(true)
  first.released = true
  first.dispatchEvent(new Event('release'))
  await visibilityChange(false)
  expect(request).toHaveBeenCalledTimes(2)
  unmount()
  expect(second.release).toHaveBeenCalledOnce()
  await visibilityChange(false)
  expect(request).toHaveBeenCalledTimes(2)
})

it('libera las solicitudes resueltas después de pausar y los bloqueos activos en pausa', async () => {
  const late = sentinel()
  const active = sentinel()
  request.mockResolvedValueOnce(late).mockResolvedValueOnce(active)
  const { rerender } = renderHook(enabled => useWakeLock(enabled), { initialProps: true })
  rerender(false)
  await act(async () => {})
  expect(late.release).toHaveBeenCalledOnce()
  rerender(true)
  await act(async () => {})
  expect(active.release).not.toHaveBeenCalled()
  rerender(false)
  expect(active.release).toHaveBeenCalledOnce()
})

it('informa de un rechazo sin interrumpir la sesión y oculta el aviso al desactivar', async () => {
  request.mockRejectedValueOnce(new Error('Denied'))
  const { result, rerender } = renderHook(active => useWakeLock(active), { initialProps: true })
  await act(async () => {})
  expect(result.current).toMatch(/podría apagarse/)
  rerender(false)
  expect(result.current).toBeNull()
  Reflect.deleteProperty(navigator, 'wakeLock')
  rerender(true)
  expect(result.current).toMatch(/navegador/)
})
