import type { WorkoutPayload } from './schema'

export type Routine = WorkoutPayload & {
  rawSource?: string
  sourceFormat?: 'json' | 'brio'
}

export interface ParseError {
  line?: number
  message: string
}

export type ParseResult =
  | { ok: true; routine: Routine }
  | { ok: false; errors: ParseError[] }

export interface RoutineCodec {
  id: 'json' | 'brio'
  extensions: string[]
  canParse(raw: string): boolean
  parse(raw: string): ParseResult
  serialize(routine: Routine): string
}
