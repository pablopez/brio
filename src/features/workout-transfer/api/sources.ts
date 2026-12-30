import { BRAND_NAME } from '@/shared/config'
import { MAX_WORKOUT_BYTES, parseRoutine, parseWorkout, type ParseError, type Routine } from '@/entities/workout'
import type { Locale } from '@/shared/i18n'

export interface WorkoutSource {
  load(): Promise<Routine>
}

function assertSize(bytes: number) {
  if (bytes > MAX_WORKOUT_BYTES) throw new Error('El archivo supera el límite de 1 MiB.')
}

export class ImportError extends Error {
  readonly errors: ParseError[]
  constructor(errors: ParseError[]) {
    super(errors[0]?.message)
    this.errors = errors
  }
}

export function importText(text: string): Routine {
  const result = parseRoutine(text)
  if (!result.ok) throw new ImportError(result.errors)
  return result.routine
}

function decodeWorkout(bytes: Uint8Array): Routine {
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new Error('El archivo debe usar codificación UTF-8.')
  }
  return importText(text)
}

async function fileBytes(file: File): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === 'function') return file.arrayBuffer()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as ArrayBuffer)
    reader.onerror = reader.onabort = () => reject(reader.error)
    reader.readAsArrayBuffer(file)
  })
}

export class FileJsonSource implements WorkoutSource {
  private readonly file: File

  constructor(file: File) {
    this.file = file
  }

  async load(): Promise<Routine> {
    assertSize(this.file.size)
    const bytes = await fileBytes(this.file).catch(() => {
      throw new Error('No se pudo leer el archivo. Vuelve a seleccionarlo.')
    })
    return decodeWorkout(new Uint8Array(bytes))
  }
}

function parseUrl(input: string): URL {
  let url: URL
  try {
    url = new URL(input)
  } catch {
    throw new Error('Indica la URL completa del archivo.')
  }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Usa un enlace HTTP o HTTPS sin usuario ni contraseña.')
  }
  return url
}

// Content-Length puede faltar o medir el archivo comprimido. También se limita
// el tamaño de los datos descomprimidos a medida que llegan.
async function downloadBytes(response: Response): Promise<Uint8Array> {
  if (!response.body) throw new Error('El servidor no ha devuelto ningún archivo.')
  const reader = response.body.getReader()
  try {
    assertSize(Number(response.headers.get('Content-Length')))
    const bytes = new Uint8Array(MAX_WORKOUT_BYTES)
    let offset = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) return bytes.subarray(0, offset)
      assertSize(offset + value.length)
      bytes.set(value, offset)
      offset += value.length
    }
  } finally {
    void reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

export class UrlJsonSource implements WorkoutSource {
  private readonly input: string
  private readonly signal: AbortSignal | undefined

  constructor(input: string, signal?: AbortSignal) {
    this.input = input
    this.signal = signal
  }

  async load(): Promise<Routine> {
    const url = parseUrl(this.input)
    let bytes: Uint8Array
    try {
      const response = await fetch(url, {
        signal: this.signal ?? null,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      })
      if (!response.ok) throw new Error(`El servidor devolvió el error HTTP ${response.status}.`)
      bytes = await downloadBytes(response)
    } catch (error) {
      if (this.signal?.aborted) throw new DOMException('Descarga cancelada.', 'AbortError')
      if (error instanceof TypeError) {
        throw new Error(`No se pudo descargar el archivo. Comprueba la conexión y que el servidor permita la descarga desde ${BRAND_NAME}.`)
      }
      throw error
    }
    return decodeWorkout(bytes)
  }
}

export function importFile(file: File): Promise<Routine> {
  return new FileJsonSource(file).load()
}

export function importUrl(url: string, signal?: AbortSignal): Promise<Routine> {
  return new UrlJsonSource(url, signal).load()
}

export async function loadDefaultWorkouts(locale: Locale): Promise<Routine[]> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 12000)
  try {
    const response = await fetch('/workouts/defaults.json', { signal: controller.signal })
    if (!response.ok) throw new Error()
    const bytes = await downloadBytes(response)
    const catalog = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    const routines: unknown = catalog?.[locale] ?? catalog?.es
    if (!Array.isArray(routines) || !routines.length) throw new Error()
    return routines.map(parseWorkout)
  } catch {
    throw new Error('No se pudieron cargar los entrenamientos. Vuelve a intentarlo.')
  } finally {
    clearTimeout(timeout)
  }
}
