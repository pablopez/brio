import tickUrl from './countdown.wav?inline'
import finishUrl from './finish.wav?inline'

export type Cue = 'quarter' | 'tick' | 'finish'

// The five short pulses in the original WAV are identical. Keep one pulse
// and the long tone separately to follow the timer through pauses and skips.
async function decode(context: AudioContext, url: string) {
  try {
    const response = await fetch(url)
    return await context.decodeAudioData(await response.arrayBuffer())
  } catch {
    return null
  }
}

/** One audio context per session, initialized only during a user gesture. */
export function createBeeper() {
  let context: AudioContext | undefined
  let voice: AudioScheduledSourceNode | undefined
  let samples: Record<'tick' | 'finish', Promise<AudioBuffer | null>> | undefined
  let revision = 0

  function unlock() {
    try {
      context ??= new AudioContext()
      if (context.state !== 'running') void context.resume().catch(() => {})
      samples ??= { tick: decode(context, tickUrl), finish: decode(context, finishUrl) }
    } catch {
      // The timer is still usable in browsers without Web Audio.
    }
  }

  function stop() {
    revision++
    voice?.stop()
    voice = undefined
  }

  function tone(ctx: AudioContext, closing: boolean) {
    const now = ctx.currentTime
    const end = now + (closing ? 0.19 : 0.085)
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.frequency.value = closing ? 1100 : 780
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(0.18, now + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    oscillator.connect(gain).connect(ctx.destination)
    oscillator.onended = () => {
      oscillator.disconnect()
      gain.disconnect()
      if (voice === oscillator) voice = undefined
    }
    oscillator.start(now)
    oscillator.stop(end)
    voice = oscillator
  }

  function play(cue: Cue) {
    const ctx = context
    if (!ctx || ctx.state === 'closed' || !samples) return
    stop()
    if (cue === 'quarter') return tone(ctx, false)
    const request = revision
    void samples[cue].then(buffer => {
      if (request !== revision || ctx.state === 'closed') return
      if (!buffer) return tone(ctx, cue === 'finish')
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(ctx.destination)
      source.onended = () => {
        source.disconnect()
        if (voice === source) voice = undefined
      }
      source.start()
      voice = source
    })
  }

  function dispose() {
    stop()
    if (context) void context.close().catch(() => {})
    context = undefined
    samples = undefined
  }

  return { unlock, play, stop, dispose }
}
