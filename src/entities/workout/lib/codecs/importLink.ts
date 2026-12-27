import { MAX_WORKOUT_BYTES } from '../../model/schema'

export function encodeImportText(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  // Limit argument count even for workouts close to 1 MiB.
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192))
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

export function decodeImportText(encoded: string): string | null {
  if (encoded.length > Math.ceil(MAX_WORKOUT_BYTES * 4 / 3) || !/^[\w-]+$/.test(encoded)) return null
  try {
    const binary = atob(encoded.replaceAll('-', '+').replaceAll('_', '/'))
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0))
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
    return encodeImportText(text) === encoded ? text : null
  } catch {
    return null
  }
}
