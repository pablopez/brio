import type { ParseError, ParseResult, Routine, RoutineCodec } from '../../model/codec'
import {
  MAX_SEGMENTS, MAX_WORKOUT_BYTES, parseWorkout, segmentLimitMessage,
  workoutSchema, type Interval,
} from '../../model/schema'
import { parseDuration } from './parseDuration'

type Row = { interval: Interval; line: number }
type Block = { line: number; count: number; between?: number; rows: Row[] }
const defaultRest = 'Descanso'
const sizeError = 'El archivo supera el límite de 1 MiB.'

function parseBrio(raw: string): ParseResult {
  const bytes = new TextEncoder()
  if (bytes.encode(raw).length > MAX_WORKOUT_BYTES) {
    return { ok: false, errors: [{ message: sizeError }] }
  }
  const lines = raw.replace(/\r\n?/g, '\n').split('\n')
  const header = new Map<string, { value: string; line: number }>()
  const errors: ParseError[] = []
  const hiit: Interval[] = []
  const origins: number[] = []
  let inHeader = true
  let defaultType: Interval['type'] = 'work'
  let block: Block | undefined
  let overflow = false

  function error(line: number, message: string) {
    errors.push({ line, message })
  }

  function add(row: Row) {
    if (overflow) return
    if (hiit.length + (block?.rows.length ?? 0) >= MAX_SEGMENTS) {
      overflow = true
      error(row.line, segmentLimitMessage)
    } else if (block) {
      block.rows.push(row)
    } else {
      hiit.push(row.interval)
      origins.push(row.line)
    }
  }

  function closeBlock() {
    if (!block) return
    const { rows, count, line, between } = block
    block = undefined
    if (overflow) return
    if (!rows.length) {
      error(line, 'El bloque @repeat está vacío.')
      return
    }
    const length = count * rows.length + (between ? count - 1 : 0)
    if (length + hiit.length > MAX_SEGMENTS) {
      error(line, segmentLimitMessage)
      return
    }
    for (let round = 0; round < count; round++) {
      if (round && between) add({ line, interval: { exercise: defaultRest, duration: between, type: 'rest' } })
      for (const row of rows) add(row)
    }
  }

  function duration(token: string, line: number) {
    const seconds = parseDuration(token)
    if (seconds === null) error(line, `Duración inválida «${token}».`)
    return seconds
  }

  for (const [index, rawLine] of lines.entries()) {
    const text = rawLine.trim()
    const line = index + 1
    if (!text || text.startsWith('#')) continue

    // M:SS is an interval, even before the first block directive.
    const field = /^([^:\s][^:]*):\s*(.*)$/.exec(text)
    if (inHeader && field && !/^\d/.test(text) && !/^[@+-]/.test(text)) {
      const key = field[1].trim()
      if (!['name', 'author', 'tags', 'music'].includes(key)) {
        error(line, `Clave desconocida «${key}».`)
      } else if (header.has(key)) {
        error(line, `Clave duplicada «${key}».`)
      } else {
        header.set(key, { value: field[2].trim(), line })
      }
      continue
    }

    inHeader = false
    const tokens = text.split(/\s+/, 4)
    const [first, count, option, pause] = tokens
    if (text.startsWith('@')) {
      const repeated = Boolean(block)
      closeBlock()
      defaultType = 'work'
      if (first === '@repeat') {
        const times = Number(count)
        const validCount = /^\d+$/.test(count) && Number.isSafeInteger(times) && times >= 1
        if (!validCount) {
          error(line, 'La repetición debe ser un entero positivo.')
        } else if (times > MAX_SEGMENTS) {
          error(line, segmentLimitMessage)
        }
        let between: number | undefined
        if (option === 'between') between = duration(pause ?? '', line) ?? undefined
        else if (option) error(line, 'Se esperaba «between» seguido de una duración.')
        block = { line, count: validCount && times <= MAX_SEGMENTS ? times : 0, between, rows: [] }
      } else if (text === '@cooldown') {
        defaultType = 'rest'
      } else if (text === '@end') {
        if (!repeated) error(line, 'No hay un bloque @repeat abierto.')
      } else if (first !== '@block' && text !== '@warmup') {
        error(line, `Directiva desconocida «${first}».`)
      }
      continue
    }

    const forced = first === '-' || first === '+'
    const time = forced ? tokens[1] ?? '' : first
    const label = text.replace(forced ? /^[+-]\s+\S+\s*/ : /^\S+\s*/, '').trim()
    const pair = !forced && time.includes('/') ? time.split('/') : null
    if (pair && pair.length !== 2) {
      error(line, `Duración inválida «${time}».`)
      continue
    }
    const seconds = duration(pair ? pair[0] : time, line)
    const rest = pair ? duration(pair[1], line) : null
    if (!seconds || (pair && !rest)) continue
    if (!label && first !== '-') {
      error(line, 'Indica el ejercicio.')
      continue
    }
    const type = first === '-' ? 'rest' : first === '+' || pair ? 'work' : defaultType
    add({ line, interval: { duration: seconds, exercise: label || defaultRest, type } })
    if (rest) add({ line, interval: { duration: rest, exercise: defaultRest, type: 'rest' } })
  }
  closeBlock()

  const result = workoutSchema.safeParse({
    name: header.get('name')?.value,
    author: header.get('author')?.value,
    tags: header.get('tags')?.value.split(',') ?? [],
    musicUrl: header.get('music')?.value,
    repeat: 1,
    hiit,
  })
  if (!result.success) {
    const seen = new Set<string>()
    for (const issue of result.error.issues) {
      const [key, index] = issue.path
      const line = key === 'hiit'
        ? typeof index === 'number' ? origins[index] : lines.length
        : header.get(key === 'musicUrl' ? 'music' : String(key))?.line ?? 1
      const signature = line + ':' + issue.message
      if (!seen.has(signature)) error(line, issue.message)
      seen.add(signature)
    }
  }
  if (!result.success || errors.length) {
    errors.sort((a, b) => (a.line ?? 0) - (b.line ?? 0))
    return { ok: false, errors }
  }
  if (bytes.encode(JSON.stringify(result.data)).length > MAX_WORKOUT_BYTES) {
    return { ok: false, errors: [{ message: 'El JSON del entrenamiento supera el límite de 1 MiB.' }] }
  }
  return { ok: true, routine: { ...result.data, rawSource: raw, sourceFormat: 'brio' } }
}

function serializeBrio(routine: Routine) {
  if (routine.sourceFormat === 'brio' && routine.rawSource) return routine.rawSource
  const { name, author, tags, musicUrl, hiit, repeat } = parseWorkout(routine)
  // Prevent a multiline JSON value from turning into a directive when pasted.
  if ([name, author, ...tags, ...hiit.map(item => item.exercise)].some(value => /[\r\n]/.test(value)) ||
      tags.some(tag => tag.includes(','))) {
    throw new Error('Usa JSON para conservar saltos de línea o etiquetas que contienen comas.')
  }
  const lines = ['name: ' + name, 'author: ' + author]
  if (tags.length) lines.push('tags: ' + tags.join(', '))
  if (musicUrl) lines.push('music: ' + musicUrl)
  lines.push('')
  if (repeat > 1) lines.push('@repeat ' + repeat)
  for (let i = 0; i < hiit.length; i++) {
    const { duration, exercise, type } = hiit[i]
    const next = hiit[i + 1]
    if (type === 'work' && next?.type === 'rest' && next.exercise.toLowerCase() === 'descanso') {
      lines.push(`${duration}s/${next.duration}s ${exercise}`)
      i++
    } else {
      lines.push(`${type === 'rest' ? '- ' : ''}${duration}s ${exercise}`)
    }
  }
  return lines.join('\n')
}

export const brioCodec: RoutineCodec = {
  id: 'brio',
  extensions: ['.brio', '.txt'],
  canParse: raw => !raw.trimStart().startsWith('{'),
  parse: parseBrio,
  serialize: serializeBrio,
}
