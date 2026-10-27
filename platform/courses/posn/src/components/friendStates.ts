// Which pose Wun takes in each player (Student v2 P2 "Friends"). The old look keeps exactly the poses it had; the new
// look (per device, html[data-look=v2]) adds encouraging (a hint, Show me how, the 2nd wrong try, a failed hand-in) and
// watching while a Run starts. Every pose is one of the five shared states (MOOD_STATE).
import { useEffect, useRef, useState } from 'react';
import { pickFriendState, type FriendState, type WunMood } from '@algorithmics/lantern-art/friendState';
import type { ActorBeat } from './SceneBeat.tsx';

/** The per-device "Try the new look" (apps/web devicePrefs sets html[data-look=v2]). Courses have no access to the app's
 * prefs, so this reads the attribute; shortcut: read at render, so a switch shows on the next render. */
export function newLook(): boolean {
  return typeof document !== 'undefined' && document.documentElement?.getAttribute?.('data-look') === 'v2';
}

export interface PyFriendInput {
  /** The stepped line on screen (idle when none). */
  actor: ActorBeat;
  /** A replay (runner, See it run, a code step's Run) is on screen. */
  replay: boolean;
  /** That replay is on its last step (it stopped stepping). */
  replayEnd?: boolean;
  verdict: { correct: boolean } | null;
  /** Wrong tries on this step. */
  wrong: number;
  completed: boolean;
  past: boolean;
  /** Show me how gave this step's answer. */
  shown: boolean;
  /** A hint (or a code step's model) was opened on this step. */
  hinted: boolean;
  /** A code step's Run is going. */
  running: boolean;
  look: boolean;
  /** Card 6 M3b: the Predict guess just made (true right, false wrong), on the next step until the child picks. */
  guess?: boolean;
}

/** The Python step player and its code steps: one pose for the header Wun, the verdict, the flat cast and the 3D meadow. */
export function pyFriendState({ actor, replay, replayEnd = false, verdict, wrong, completed, past, shown, hinted, running, look, guess }: PyFriendInput): WunMood {
  // A replay acts over the verdict and the lesson's glow to its last line (Relief 08:37 P2 2); under the new look a finished
  // replay gives way to the verdict, Show me how and a hint (P2 checker: a code step's Run stays on screen).
  if (replay && actor.kind !== 'idle' && !(look && replayEnd && (verdict || shown || hinted))) return actor.kind === 'print' ? 'speak' : actor.kind === 'error' || (actor.kind === 'test' && !actor.ok) ? 'puzzled' : actor.kind === 'test' ? 'cheer' : 'watch';
  if (look && shown && !completed && !past) return 'encouraging';
  if (completed || verdict?.correct || past) return 'glow';
  if (verdict) return !look ? 'lean' : wrong >= 2 || hinted ? 'encouraging' : 'puzzled';
  if (look && hinted) return 'encouraging';
  if (replay || (look && running)) return 'watch';
  // A right guess cheers once more; a wrong one leans in (no points were lost, so never puzzled).
  if (guess !== undefined) return guess ? 'cheer' : 'lean';
  return 'idle';
}

/** The C trace player's header Wun: Hints open leans in, a saved pass glows; the new look encourages after a failed
 * hand-in or a shown answer. */
export function traceFriendState({ glow, hintsOpen, failedSend, revealed, look }: { glow: boolean; hintsOpen: boolean; failedSend: boolean; revealed: boolean; look: boolean }): WunMood {
  return glow ? 'glow' : hintsOpen ? 'lean' : look && (failedSend || revealed) ? 'encouraging' : 'idle';
}

/** GameStage's scenes (the slimes, the garden, the train): one state from the beat. The neutral act watches, the react's
 * mark cheers or puzzles (saved and own-pattern stay idle), a round's cheer, the won goal and the finale cheer; the new look
 * encourages while a failed hand-in shows. */
export function stageFriendState({ phase, verdict, cheering, failed, look }: { phase: string; verdict: string | null | undefined; cheering: boolean; failed: boolean; look: boolean }): FriendState {
  const react = phase === 'react';
  return pickFriendState(cheering && 'cheering', react && verdict === 'fits' && 'cheering', react && verdict === 'look' && 'puzzled', look && failed && 'encouraging', (phase === 'highlight' || phase === 'act') && 'watching');
}

/** How long a reaction (cheering, puzzled, encouraging) stays before a calmer state replaces it (Relief 21 Oct P3: Tao's
 * cheer was under 1 s, a puzzle was caught once). */
export const REACTION_HOLD_MS = 1500;
const REACTIONS: ReadonlySet<FriendState | undefined> = new Set<FriendState | undefined>(['cheering', 'puzzled', 'encouraging']);
/** The stage friend's state with each reaction held REACTION_HOLD_MS: a new reaction shows at once; a calmer state waits. */
/** The rule: `wait` 0 means show `next` now; otherwise the held reaction stays `wait` ms more. `since`: when it began. */
export function holdStep(held: FriendState | undefined, next: FriendState | undefined, since: number, now: number): { wait: number } {
  if (REACTIONS.has(next) || !REACTIONS.has(held)) return { wait: 0 };
  return { wait: Math.max(0, REACTION_HOLD_MS - (now - since)) };
}
export function useHeldReaction(state: FriendState | undefined): FriendState | undefined {
  const [held, setHeld] = useState(state); const since = useRef(0);
  useEffect(() => {
    const { wait } = holdStep(held, state, since.current, Date.now());
    if (!wait) { setHeld(state); if (REACTIONS.has(state)) since.current = Date.now(); return; }
    const timer = setTimeout(() => setHeld(state), wait);
    return () => clearTimeout(timer);
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps -- `held` is read, not watched
  return held;
}
