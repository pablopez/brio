/** One audio context per session, initialized only during a user gesture. */
export function createBeeper() {
  let context: AudioContext | undefined
  let voice: OscillatorNode | undefined
  let startedAt = 0

  function unlock() {
    try {
      context ??= new AudioContext()
      if (context.state !== 'running') void context.resume().catch(() => {})
    } catch {
      // The timer is still usable in browsers without Web Audio.
    }
  }

  function stop() {
    voice?.stop()
    voice = undefined
  }

  function play(closing: boolean) {
    if (!context || context.state === 'closed') return

    const now = context.currentTime
    // When the page wakes after many missed intervals, keep one audible cue
    // per audio quantum, giving priority to the closing tone.
    const frequency = closing ? 1100 : 780
    if (voice && startedAt === now && voice.frequency.value >= frequency) return
    stop()
    startedAt = now
    const end = now + (closing ? 0.19 : 0.085)
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(0.18, now + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    oscillator.connect(gain).connect(context.destination)
    oscillator.onended = () => {
      oscillator.disconnect()
      gain.disconnect()
      if (voice === oscillator) voice = undefined
    }
    oscillator.start(now)
    oscillator.stop(end)
    voice = oscillator
  }

  function dispose() {
    stop()
    if (context) void context.close().catch(() => {})
    context = undefined
  }

  return { unlock, play, stop, dispose }
}
