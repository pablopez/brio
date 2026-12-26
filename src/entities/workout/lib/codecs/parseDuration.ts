/** Returns seconds, or null when the token is not a positive whole duration. */
export function parseDuration(token: string): number | null {
  const clock = /^(\d+):([0-5]\d)$/.exec(token)
  const units = /^(?:(\d+)m)?(?:(\d+)s)?$/.exec(token)
  const match = clock ?? units
  if (!match) return null
  const seconds = Number(match[1] ?? 0) * 60 + Number(match[2] ?? 0)
  return seconds > 0 && Number.isSafeInteger(seconds) ? seconds : null
}
