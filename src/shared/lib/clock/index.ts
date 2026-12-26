/** Returning false stops the loop. Read the clock at dispatch, even on a late frame. */
export function runFrameLoop(update: (now: number) => boolean) {
  function tick() {
    if (update(performance.now())) frame = requestAnimationFrame(tick)
  }

  let frame = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(frame)
}
