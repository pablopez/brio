import { expect, it } from 'vitest'
import { parseDuration } from './parseDuration'

it.each([['45s', 45], ['2m', 120], ['1m20s', 80], ['1:20', 80], ['0:05', 5], ['0m1s', 1]] as const)(
  'convierte %s a segundos', (text, seconds) => expect(parseDuration(text)).toBe(seconds),
)
it.each(['0s', '0:00', '-5s', '40', '40x', '1:75', '1.5m', '1:3', '', '999999999999999999999m'])(
  'rechaza %s', text => expect(parseDuration(text)).toBeNull(),
)
