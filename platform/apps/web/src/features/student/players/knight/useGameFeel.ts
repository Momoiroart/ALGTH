// One game-feel driver for every Coding Knight world. `feel(event)` picks the tier (gameFeel.ts), adds trauma, and runs a
// short requestAnimationFrame loop that writes the shake to the stage's CSS variables until the trauma decays to rest.
// Calm (Lite or reduced motion) never starts the loop. Sound stays with the caller's existing cue() calls.
import { useCallback, useEffect, useRef, useState } from 'react';
import { isCalm } from '@algorithmics/course-sdk';
import { FEEL, TRAUMA_DECAY, addTrauma, shakeAt, tierFor, type FeelTier } from './gameFeel';

export function useGameFeel(stage: { readonly current: HTMLElement | null }) {
  const trauma = useRef(0), frame = useRef(0), last = useRef(0), clock = useRef(0);
  const [tier, setTier] = useState<FeelTier | undefined>();
  const tierTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const write = (x: number, y: number, rot: number) => {
    const node = stage.current; if (!node) return;
    node.style.setProperty('--shake-x', `${x.toFixed(2)}px`); node.style.setProperty('--shake-y', `${y.toFixed(2)}px`); node.style.setProperty('--shake-rot', `${rot.toFixed(3)}deg`);
  };
  const stop = useCallback(() => { cancelAnimationFrame(frame.current); frame.current = 0; trauma.current = 0; write(0, 0, 0); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { stop(); clearTimeout(tierTimer.current); }, [stop]);
  const feel = useCallback((event: string) => {
    const calm = isCalm(), next = tierFor(event, calm), preset = FEEL[next];
    clearTimeout(tierTimer.current);
    setTier(next === 'calm' || next === 'small' ? undefined : next);
    if (next !== 'calm' && next !== 'small') tierTimer.current = setTimeout(() => setTier(undefined), 360);
    if (calm || preset.trauma <= 0 || typeof requestAnimationFrame !== 'function') return next;
    trauma.current = addTrauma(trauma.current, preset.trauma);
    if (frame.current) return next;
    last.current = 0;
    const tick = (now: number) => {
      const dt = last.current ? Math.min(.05, (now - last.current) / 1000) : 0; last.current = now; clock.current += dt;
      trauma.current = Math.max(0, trauma.current - TRAUMA_DECAY * dt);
      const s = shakeAt({ trauma: trauma.current, t: clock.current, calm: false }); write(s.x, s.y, s.rot);
      if (trauma.current > 0) frame.current = requestAnimationFrame(tick); else { frame.current = 0; write(0, 0, 0); }
    };
    frame.current = requestAnimationFrame(tick);
    return next;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { feel, tier };
}
