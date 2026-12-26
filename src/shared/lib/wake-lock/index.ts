function release(lock: WakeLockSentinel) {
  if (!lock.released) void lock.release().catch(() => {})
}

/** Owns the sentinel and any in-flight request until the caller disposes it. */
export function keepScreenOn(onFailure: (failed: boolean) => void) {
  let disposed = false
  let pending = false
  let lock: WakeLockSentinel | undefined

  function onRelease() {
    if (!disposed && !document.hidden && lock?.released) onFailure(true)
  }

  async function acquire() {
    if (document.hidden || pending || (lock && !lock.released)) return

    pending = true
    try {
      const sentinel = await navigator.wakeLock.request('screen')
      if (disposed || document.hidden) {
        release(sentinel)
        return
      }
      lock = sentinel
      lock.addEventListener('release', onRelease, { once: true })
      onFailure(lock.released)
    } catch {
      if (!disposed) onFailure(true)
    } finally {
      pending = false
    }
  }

  document.addEventListener('visibilitychange', acquire)
  void acquire()
  return () => {
    disposed = true
    document.removeEventListener('visibilitychange', acquire)
    if (lock) {
      lock.removeEventListener('release', onRelease)
      release(lock)
    }
  }
}
