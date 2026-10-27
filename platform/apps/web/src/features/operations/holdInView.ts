const STOP_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

/**
 * Fix request B (Relief 23:11): the shell scrolls to a hash target as soon as it exists, and on a phone the page can
 * still grow above it. Bring the target back to the top whenever the page resizes, for a short settle window, and stop
 * at the first scroll, tap or key so the user stays in control. Returns the stop function.
 */
export function holdInView(target: HTMLElement, ms = 2000, win: Window & typeof globalThis = window) {
  if (typeof win.ResizeObserver === 'undefined') return () => {};
  const keep = () => {
    const top = target.getBoundingClientRect().top;
    if (top < 0 || top > win.innerHeight / 2) target.scrollIntoView({ block: 'start' });
  };
  const observer = new win.ResizeObserver(keep);
  const stop = () => {
    observer.disconnect(); win.clearTimeout(timer);
    for (const name of STOP_EVENTS) win.removeEventListener(name, stop);
  };
  observer.observe(win.document.body);
  for (const name of STOP_EVENTS) win.addEventListener(name, stop, { passive: true });
  const timer = win.setTimeout(stop, ms);
  return stop;
}
