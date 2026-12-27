// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MAX_WORKOUT_BYTES, type WorkoutPayload } from '@/entities/workout'
import { exportWorkout } from '../lib/export-workout'
import { importFile, importUrl } from './sources'

const workout: WorkoutPayload = {
  name: 'Glúteos y pierna',
  author: 'Pablo',
  repeat: 3,
  tags: [],
  hiit: [{ exercise: 'Sentadilla', duration: 30, type: 'work' }],
}

const url = 'https://example.org/rutina.json'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Intercambio de entrenamientos', () => {
  it.each(['brio', 'txt', 'brio.txt'])('lee texto UTF-8 desde .%s y mantiene el contenido original', async ext => {
    const raw = '# nota\r\nname: Día\r\n40s/20s Saltos'
    const file = new File([raw], 'rutina.' + ext, { type: 'text/plain' })
    expect(await importFile(file)).toMatchObject({ rawSource: raw, author: 'Anónimo', sourceFormat: 'brio' })
  })

  it('detecta JSON dentro de un archivo de texto por su contenido', async () => {
    expect(await importFile(new File([JSON.stringify(workout)], 'rutina.txt'))).toEqual(workout)
  })

  it('solo descarga el contrato público y vuelve a importarlo sin pérdidas', async () => {
    const stored = {
      ...workout, id: 'privado', schemaVersion: 1, source: 'local',
      hiit: workout.hiit.map(interval => ({ ...interval, privateId: 'oculto' })),
    }
    const createObjectURL = vi.fn<(file: Blob) => string>().mockReturnValue('blob:brio')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL })
    let filename = ''
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      filename = this.download
    })
    vi.useFakeTimers()
    exportWorkout(stored)
    expect(filename).toBe('gluteos-y-pierna.json')
    vi.runAllTimers()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:brio')
    vi.useRealTimers()
    const blob = createObjectURL.mock.calls[0]?.[0]
    if (!blob) throw new Error('Falta el archivo exportado')
    const reader = new FileReader()
    const content = new Promise<string>(resolve => {
      reader.onload = () => resolve(String(reader.result))
    })
    reader.readAsText(blob)
    expect(JSON.parse(await content)).toEqual(workout)
    await expect(importFile(new File([blob], 'rutina.json'))).resolves.toEqual(workout)
  })

  it('distingue entre JSON mal formado, un intervalo inválido y un archivo demasiado grande', async () => {
    const invalid = { ...workout, hiit: [{ ...workout.hiit[0], duration: -1 }] }
    await expect(importFile(new File(['{'], 'mal.json'))).rejects.toThrow(/JSON válido/)
    await expect(importFile(new File([JSON.stringify(invalid)], 'mal.json'))).rejects.toThrow(/Intervalo 1. La duración/)
    await expect(importFile(new File([new Uint8Array(MAX_WORKOUT_BYTES + 1)], 'mal.json'))).rejects.toThrow(/1 MiB/)
  })

  it('acepta un JSON remoto válido, ignora los metadatos y comprueba el estado HTTP', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ ...workout, id: 'ajeno' }))
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
    vi.stubGlobal('fetch', fetch)
    await expect(importUrl(url)).resolves.toEqual(workout)
    expect(fetch).toHaveBeenCalledWith(new URL(url), expect.objectContaining({ credentials: 'omit' }))
    await expect(importUrl(url)).rejects.toThrow(/404/)
  })

  it('rechaza otros protocolos antes de solicitar el archivo y permite cancelar la descarga', async () => {
    const fetch = vi.fn().mockRejectedValue(new DOMException('Cancelada', 'AbortError'))
    vi.stubGlobal('fetch', fetch)
    await expect(importUrl('data:application/json,{}')).rejects.toThrow(/HTTP/)
    expect(fetch).not.toHaveBeenCalled()
    const controller = new AbortController()
    controller.abort()
    await expect(importUrl(url, controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('interrumpe la descarga si el cuerpo supera el límite sin Content-Length', async () => {
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(MAX_WORKOUT_BYTES))
        controller.enqueue(new Uint8Array(1))
      },
    })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body)))
    await expect(importUrl(url)).rejects.toThrow(/1 MiB/)
  })
})
