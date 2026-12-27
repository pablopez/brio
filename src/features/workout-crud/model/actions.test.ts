// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { brioCodec, LocalWorkoutRepository, parseRoutine, type WorkoutPayload } from '@/entities/workout'
import { deleteWorkout, saveDefaultWorkouts, saveWorkout } from './actions'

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
  it('evita añadir rutinas iniciales si ya hay entrenamientos', async () => {
    const stored = await saveWorkout(repository, payload)
    expect(await saveDefaultWorkouts(repository, [payload])).toEqual([stored])
    expect(await repository.list()).toEqual([stored])
  })

  it('deshace una carga parcial si falla el almacenamiento', async () => {
    vi.spyOn(repository, 'save')
      .mockImplementationOnce(item => new LocalWorkoutRepository().save(item))
      .mockRejectedValueOnce(new Error('Sin espacio'))
    await expect(saveDefaultWorkouts(repository, [payload, payload])).rejects.toThrow('Sin espacio')
    expect(await repository.list()).toEqual([])
  })

  it('conserva los comentarios hasta que el entrenamiento se modifica', async () => {
    const raw = '# original\nname: Día 1\nmusic: https://example.com/hiit\n40s Plancha'
    const parsed = parseRoutine(raw)
    if (!parsed.ok) throw new Error('Error de importación')
    const first = await saveWorkout(repository, parsed.routine, undefined, 'imported')
    const stored = await repository.getById(first.id)
    expect(stored?.rawSource).toBe(raw)
    const unchanged = await saveWorkout(repository, first, stored)
    expect(brioCodec.serialize(unchanged)).toBe(raw)
    const updated = await saveWorkout(repository, { ...first, name: 'Otro' }, unchanged)
    expect(updated.rawSource).toBeUndefined()
    expect(brioCodec.serialize(updated)).toContain('name: Otro')
    expect(brioCodec.serialize(updated)).toContain('music: https://example.com/hiit')
  })

  it('recupera nombres históricos largos sin alterar los datos ni bloquear la biblioteca', async () => {
    const first = await saveWorkout(repository, payload)
    const old = { ...first, hiit: [{ ...first.hiit[0], exercise: 'A'.repeat(60) }] }
    localStorage.setItem('brio:workout:' + first.id, JSON.stringify(old))
    expect(await repository.list()).toEqual([old])
    await expect(saveWorkout(repository, old, old)).rejects.toThrow('40 caracteres')
    await saveWorkout(repository, payload, old)
    expect((await repository.list())[0].hiit).toEqual(payload.hiit)
  })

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
