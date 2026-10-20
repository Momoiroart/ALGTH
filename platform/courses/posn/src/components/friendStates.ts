// Which pose Wun takes in each player (Student v2 P2 "Friends"). The old look keeps exactly the poses it had; the new
// look (per device, html[data-look=v2]) adds encouraging (a hint, Show me how, the 2nd wrong try, a failed hand-in) and
// watching while a Run starts. Every pose is one of the five shared states (MOOD_STATE).
import type { WunMood } from '@algorithmics/lantern-art/friendState';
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
}

/** The Python step player and its code steps: one pose for the header Wun, the verdict, the flat cast and the 3D meadow. */
export function pyFriendState({ actor, replay, verdict, wrong, completed, past, shown, hinted, running, look }: PyFriendInput): WunMood {
  // A replay acts over the verdict and the lesson's glow to its last line (Relief 08:37 P2 2).
  if (replay && actor.kind !== 'idle') return actor.kind === 'print' ? 'speak' : actor.kind === 'error' || (actor.kind === 'test' && !actor.ok) ? 'puzzled' : actor.kind === 'test' ? 'cheer' : 'watch';
  if (look && shown && !completed && !past) return 'encouraging';
  if (completed || verdict?.correct || past) return 'glow';
  if (verdict) return !look ? 'lean' : wrong >= 2 || hinted ? 'encouraging' : 'puzzled';
  if (look && hinted) return 'encouraging';
  if (replay || (look && running)) return 'watch';
  return 'idle';
}

/** The C trace player's header Wun: Hints open leans in, a saved pass glows; the new look encourages after a failed
 * hand-in or a shown answer. */
export function traceFriendState({ glow, hintsOpen, failedSend, revealed, look }: { glow: boolean; hintsOpen: boolean; failedSend: boolean; revealed: boolean; look: boolean }): WunMood {
  return glow ? 'glow' : look && (failedSend || revealed) ? 'encouraging' : hintsOpen ? 'lean' : 'idle';
}
