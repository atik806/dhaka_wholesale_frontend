/**
 * Runs `tick` every `intervalMs` while the tab is visible.
 *
 * Each admin poll wakes the backend, and on Vercel's Hobby plan that CPU time
 * is capped. A background tab left open all day used to poll around the clock,
 * so ticks are skipped while the tab is hidden. If any were skipped, one tick
 * runs as soon as the tab is shown again, so the page is fresh when looked at.
 *
 * Returns a cleanup function that stops the timer and the visibility listener.
 */
export function startVisiblePoll(tick: () => void, intervalMs: number): () => void {
  let missed = false;

  const timer = setInterval(() => {
    if (document.hidden) {
      missed = true;
      return;
    }
    tick();
  }, intervalMs);

  const onVisibility = () => {
    if (!document.hidden && missed) {
      missed = false;
      tick();
    }
  };
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
