export function formatTime(seconds: number) {
  const fullSeconds = Math.max(0, Math.ceil(seconds))
  const twoDigits = (n: number) => String(n).padStart(2, '0')
  return twoDigits(Math.floor(fullSeconds / 60)) + ':' + twoDigits(fullSeconds % 60)
}
