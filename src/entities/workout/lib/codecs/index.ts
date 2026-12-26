import type { ParseResult } from '../../model/codec'
import { brioCodec } from './brioCodec'
import { jsonCodec } from './jsonCodec'

export { brioCodec, jsonCodec }
export function detectFormat(raw: string) {
  return jsonCodec.canParse(raw) ? jsonCodec.id : brioCodec.id
}

export function parseRoutine(raw: string): ParseResult {
  return jsonCodec.canParse(raw) ? jsonCodec.parse(raw) : brioCodec.parse(raw)
}
