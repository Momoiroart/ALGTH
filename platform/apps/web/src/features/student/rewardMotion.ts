import { useEffect, useRef, useState } from 'react';
import { useDevicePrefs } from '../../lib/devicePrefs';
import type { Highlights } from './highlights';
import { RewardChanges, type NewRewards } from './rewards';

const changes = new RewardChanges();
const animated = new WeakSet<object>();
const none: NewRewards = { badges: [], places: [] };

/** A real saved response may settle once; rerender/remount and repeat hand-ins remain still. */
export function useAwardMotion(award: object, eligible: boolean) {
  const prefs = useDevicePrefs(), own = useRef<{ award: object; until: number } | undefined>(undefined);
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (!eligible || animated.has(award) && own.current?.award !== award) { setActive(false); return; }
    if (own.current?.award !== award) { own.current = { award, until: Date.now() + 900 }; animated.add(award); }
    if (prefs.lite || prefs.reducedMotion) own.current.until = 0;
    const remaining = own.current.until - Date.now();
    setActive(remaining > 0);
    if (remaining <= 0) return;
    const timer = setTimeout(() => setActive(false), remaining);
    return () => clearTimeout(timer);
  }, [award, eligible, prefs.lite, prefs.reducedMotion]);
  return active && eligible && !prefs.lite && !prefs.reducedMotion;
}

/** First observation is a baseline, including a learner switching accounts on a shared PC. */
export function useNewRewards(learner: string, value?: Highlights) {
  const prefs = useDevicePrefs();
  const observation = useRef<{ learner: string; value?: Highlights; fresh: NewRewards } | undefined>(undefined);
  const [state, setState] = useState<{ learner: string; fresh: NewRewards; moving: boolean }>({ learner: '', fresh: none, moving: false });
  useEffect(() => {
    if (!observation.current || observation.current.learner !== learner || observation.current.value !== value) observation.current = { learner, value, fresh: changes.observe(learner, value) };
    const fresh = observation.current.fresh;
    setState({ learner, fresh, moving: true });
    const timer = setTimeout(() => setState(current => ({ ...current, moving: false })), 900);
    return () => clearTimeout(timer);
  }, [learner, value]);
  return { fresh: state.learner === learner ? state.fresh : none, moving: state.learner === learner && state.moving && !prefs.lite && !prefs.reducedMotion };
}
