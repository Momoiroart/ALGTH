// Wun as a helper in the lesson header (motion plan §3, lesson shell 3; the Owner's yes to the 2-frame mock, 11 Oct 16:27):
// the approved Wun with a small lantern beside the step dots. She hops along when a step is done, leans in with a brighter
// lantern while the child has Hints open, and her lantern glows once after a saved pass. Decorative only (aria-hidden):
// never a hint, nothing before hand-in. Motion is CSS (trace.css; Lite: liteMotion.css); reduced motion and Motion off show her still.
import { useEffect, useRef, useState } from 'react';
import { LanternMark } from '@algorithmics/lantern-art';
import { MOOD_STATE, type WunMood } from '@algorithmics/lantern-art/friendState';
import { Friend, useLite } from '@algorithmics/lantern-art/revised';
import './wunPose.css';
import './liteMotion.css';

/** watch, cheer, puzzled, speak: the Python step player's per-line poses (the Owner 20 Oct P1), stills that read in Lite too. */
export type { WunMood };

/** `won`: the lesson's pass is on the sheet. Lite then keeps her proud face while she has nothing else to show; on a
 * reload she shows it still, and the glow after this visit's pass dances once (Relief 21:58 FIX 4). */
export function WunHelper({ step, mood, side = false, won = false }: { step: number; mood: WunMood; side?: boolean; won?: boolean }) {
  // She hops only when a step is done while she is on screen: not on mount, a layout switch or when she shows again.
  const shown = useRef(step); const [hop, setHop] = useState(false);
  useEffect(() => { if (step !== shown.current) { shown.current = step; setHop(true); } }, [step]);
  const proud = useLite() && won && (mood === 'idle' || mood === 'glow');
  return (
    <span className="trace-wun" data-mood={mood} data-side={side || undefined} data-still={(proud && mood !== 'glow') || undefined} aria-hidden="true">
      <Friend id="wun" state={proud ? 'cheering' : MOOD_STATE[mood]} pose={mood === 'lean' || mood === 'puzzled' ? 'look' : 'idle'} className="trace-wun-body" win={mood === 'glow' || proud} data-hop={hop || undefined} onAnimationEnd={() => setHop(false)}>
        {(mood === 'puzzled' || mood === 'speak' || mood === 'cheer') && <span className="trace-wun-mark">{mood === 'puzzled' ? '?' : mood === 'speak' ? '…' : '!'}</span>}
        <span className="trace-wun-lantern"><LanternMark size={16}/><span className="trace-wun-halo"/></span>
      </Friend>
    </span>
  );
}
