// P1-B (Relief 14 Nov P1 minor): one clock for one lesson load. The page loader, the 3-zone frame and the 3D desert's own
// wait hand over to each other within a few frames; each used to start its own clock at 0:00, so the time waited jumped
// back. They now share this clock: a loader that shows within GAP ms of the last one keeps counting; a loader after a
// quiet spell (the lesson had loaded) starts again at 0:00.
import { useEffect, useState } from 'react';

/** From this (ms) every lesson loader says the wait is long and what to do. */
export const LOADING_SLOW = 15000;
/** A loader that mounts this long (ms) after the last loader was seen starts a new wait. */
export const LOAD_CLOCK_GAP = 2500;
let started = 0;
let seen = -Infinity;

/** When the current wait began (ms since epoch); also marks a loader as showing now. */
export function loadStart(now = Date.now()): number {
  if (now - seen > LOAD_CLOCK_GAP) started = now;
  seen = now;
  return started;
}

/** For tests: forget the current wait. */
export function resetLoadClock() { started = 0; seen = -Infinity; }

/** Whole seconds waited in this load, ticking once a second while `on` (default) and the loader is mounted. */
export function useLoadSeconds(on = true): number {
  const [since] = useState(() => loadStart());
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.floor((Date.now() - since) / 1000)));
  useEffect(() => {
    if (!on) return;
    const tick = setInterval(() => { const now = Date.now(); loadStart(now); setSeconds(Math.floor((now - since) / 1000)); }, 1000);
    return () => { clearInterval(tick); loadStart(); };
  }, [on, since]);
  return seconds;
}
