import { expect, it } from 'vitest'
import { MAX_WORKOUT_BYTES } from '../../model/schema'
import { decodeImportText, encodeImportText } from './importLink'

it('conserva UTF-8 y saltos de línea en Base64URL sin relleno', () => {
  const raw = 'name: Mañana 🏃\r\n# ¡Día 1!\n40s Flexión\n'.repeat(500)
  const encoded = encodeImportText(raw)
  expect(encoded).toMatch(/^[a-zA-Z0-9_-]+$/)
  expect(decodeImportText(encoded)).toBe(raw)
})

it.each(['', 'a', '%%%', '_w', 'Zg==', 'Zh', 'YW Jj'])('descarta Base64URL o UTF-8 inválido (%#)', encoded => {
  expect(decodeImportText(encoded)).toBeNull()
})

it('limita el tamaño antes de decodificar', () => {
  expect(decodeImportText('a'.repeat(Math.ceil(MAX_WORKOUT_BYTES * 4 / 3) + 1))).toBeNull()
})
