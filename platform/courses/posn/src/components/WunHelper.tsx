// Wun as a helper in the lesson header (motion plan §3, lesson shell 3; the Owner's yes to the 2-frame mock, 11 Oct 16:27):
// the approved Wun with a small lantern beside the step dots. She hops along when a step is done, leans in with a brighter
// lantern while the child has Hints open, and her lantern glows once after a saved pass. Decorative only (aria-hidden):
// never a hint, nothing before hand-in. Motion is CSS (trace.css); Lite, calm and reduced motion show her still.
import { useEffect, useRef, useState } from 'react';
import { LanternMark } from '@algorithmics/lantern-art';
import { RevisedFriendArt } from '@algorithmics/lantern-art/revised';

export type WunMood = 'idle' | 'lean' | 'glow';

export function WunHelper({ step, mood }: { step: number; mood: WunMood }) {
  // She hops only when a step is done while she is on screen: not on mount, a layout switch or when she shows again.
  const shown = useRef(step); const [hop, setHop] = useState(false);
  useEffect(() => { if (step !== shown.current) { shown.current = step; setHop(true); } }, [step]);
  return (
    <span className="trace-wun" data-mood={mood} aria-hidden="true">
      <span className="trace-wun-body" data-hop={hop || undefined} onAnimationEnd={() => setHop(false)}>
        <RevisedFriendArt friend="wun" pose={mood === 'lean' ? 'look' : 'idle'}/>
        <span className="trace-wun-lantern"><LanternMark size={16}/><span className="trace-wun-halo"/></span>
      </span>
    </span>
  );
}
