// The flat cast (Lite, calm, no 3D, a code step's short stage): Wun and the meadow's three young slimes as stills, each
// stepped line a clear pose a child sees in one still (Relief 06:28 P1: one mirrored Wun read the same for every line).
// Wun watches (leans in), cheers (jumps up with sparks), is puzzled (tilts with a ?) or speaks (the print bubble beside
// her, SceneBeat); the line's slime lifts with its tag, a new round's slime grows, an error makes the slimes wobble still.
// Decorative only (aria-hidden): the runner announces the lines. Card 6 M2: with motion allowed, a pose springs into the next
// (reaction.css); still devices keep the stills.
import { MOOD_STATE } from '@algorithmics/lantern-art/friendState';
import { Friend, LiteFriend2D, RevisedFriendArt, useLite } from '@algorithmics/lantern-art/revised';
import { CAST_SLIMES, signLabel, type ActorBeat } from './SceneBeat.tsx';
import type { WunMood } from './WunHelper.tsx';
import './flatCast.css';
import './reaction.css';
import './liteMotion.css';

/** alt: every other replay step, so two steps of the same kind in a row still look different (a new nudge of the pose).
 * say: what a print line put on the screen, in a speech bubble at Wun's head with its tail to her. */
export function FlatCast({ pose, beat, alt = false, say }: { pose: WunMood; beat: ActorBeat; alt?: boolean; say?: string }) {
  const lifted = beat.kind === 'var' || beat.kind === 'round' ? beat.slime : beat.kind === 'error' ? beat.slime ?? -1 : -1;
  // The sign shows the value it holds (Relief 07:48 P2 4), cut short to fit.
  const sign = (beat.kind === 'var' || beat.kind === 'error') && beat.name !== undefined && beat.value !== undefined ? signLabel(beat.name, beat.value, beat.kind === 'var' ? beat.before : undefined) : '';
  const grown = beat.round?.slime ?? -1;
  // Lite (card 1 A0): the slimes are the 2D look too; the line's slime watches, a new round's slime cheers, an error puzzles them.
  const lite = useLite();
  const slimeState = (k: number) => beat.kind === 'error' ? 'puzzled' : k === lifted ? 'watching' : k === grown ? 'cheering' : 'idle';
  return (
    <div className="flat-cast" data-pose={pose} data-alt={alt || undefined} data-error={beat.kind === 'error' || undefined} aria-hidden="true">
      <Friend id="wun" state={MOOD_STATE[pose]} pose={pose === 'puzzled' || pose === 'lean' ? 'look' : 'idle'} className="flat-wun">
        {(pose === 'cheer' || pose === 'glow') && <span className="flat-sparks"><i/><i/><i/></span>}
        {pose === 'puzzled' && <span className="flat-mark">?</span>}
        {say !== undefined && <span className="flat-say" translate="no" lang="en" dir="ltr">{say || '↵'}</span>}
      </Friend>
      <span className="flat-slimes">
        {Array.from({ length: CAST_SLIMES }, (_, k) => (
          <span key={k} className="flat-slime" data-lifted={k === lifted || undefined} data-grown={k === grown && k !== lifted || undefined}>
            {k === lifted && sign && <span className="flat-tag" translate="no" lang="en" dir="ltr">{sign}</span>}
            {lite ? <LiteFriend2D friend="young" state={slimeState(k)}/> : <RevisedFriendArt friend="young"/>}
          </span>
        ))}
      </span>
    </div>
  );
}
