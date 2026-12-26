// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LocalWorkoutRepository, type WorkoutPayload } from '@/entities/workout'
import { deleteWorkout, saveWorkout } from './actions'

const payload: WorkoutPayload = {
  name: 'Tabata', author: 'Pablo', repeat: 2, tags: ['hiit'],
  hiit: [{ exercise: 'Plancha', duration: 40, type: 'work' }],
}

const repository = new LocalWorkoutRepository()

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  localStorage.clear()
})

describe('Biblioteca local', () => {
  it('genera identificadores locales y conserva la identidad y el origen al editar', async () => {
    vi.useFakeTimers()
    const first = await saveWorkout(repository, payload)
    const second = await saveWorkout(repository, first, undefined, 'imported')
    expect(first.id).not.toBe(second.id)
    vi.advanceTimersByTime(1000)
    const updated = await saveWorkout(repository, { ...payload, repeat: 4 }, second)
    expect(updated).toEqual({ ...second, repeat: 4, updatedAt: new Date().toISOString() })
    expect(updated.source).toBe('imported')
    expect(await new LocalWorkoutRepository().list()).toEqual([updated, first])
    await deleteWorkout(repository, updated.id)
    expect(await repository.getById(updated.id)).toBeUndefined()
    expect(await repository.list()).toEqual([first])
  })

  it('una edición inválida o un fallo de espacio dejan intacta la copia guardada', async () => {
    const original = await saveWorkout(repository, payload)
    await expect(saveWorkout(repository, { ...payload, hiit: [] }, original)).rejects.toThrow(/intervalo/)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Cuota agotada', 'QuotaExceededError')
    })
    await expect(saveWorkout(repository, { ...payload, repeat: 3 }, original)).rejects.toThrow(/espacio/)
    expect(await repository.getById(original.id)).toEqual(original)
  })

  it('no borra datos dañados ni sobrescribe otras claves del navegador', async () => {
    localStorage.setItem('brio:always-on', 'true')
    localStorage.setItem('brio:workout:dañado', '{')
    await expect(repository.list()).rejects.toThrow(/dañado/)
    const first = await saveWorkout(repository, payload)
    expect(await repository.getById(first.id)).toEqual(first)
    expect(localStorage.getItem('brio:workout:dañado')).toBe('{')
    expect(localStorage.getItem('brio:always-on')).toBe('true')
  })
})
