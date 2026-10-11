// Wun as a helper in the lesson header (motion plan §3, lesson shell 3; the Owner's yes to the 2-frame mock, 11 Oct 16:27):
// the approved Wun with a small lantern beside the step dots. She hops along when a step is done, leans in with a brighter
// lantern while the child has Hints open, and her lantern glows once after a saved pass. Decorative only (aria-hidden):
// never a hint, nothing before hand-in. Motion is CSS (trace.css); Lite, calm and reduced motion show her still.
import { FriendArt, LanternMark } from '@algorithmics/lantern-art';

export type WunMood = 'idle' | 'lean' | 'glow';

export function WunHelper({ step, mood }: { step: number; mood: WunMood }) {
  return (
    <span className="trace-wun" data-mood={mood} aria-hidden="true">
      {/* A new key per step replays the hop. */}
      <span className="trace-wun-body" key={step}>
        <FriendArt friend="wun" pose={mood === 'lean' ? 'look' : 'idle'}/>
        <span className="trace-wun-lantern"><LanternMark size={16}/></span>
      </span>
    </span>
  );
}
