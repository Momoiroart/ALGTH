// What Pong in the stage game plays when the child presses Check on a step (Relief 14 Nov P2 #2, round 2 #8).
// The game hears a Check only when it is the child's own latest Check: each Check is numbered, and the number is the
// reaction's key, so two Checks with the same verdict still play twice, and a verdict put back by opening a step (no new
// Check) plays nothing. Opening any step marks the last Check as heard (heardCheck): show() stashes the very verdict
// object a Check made and puts it back on return, so identity alone would replay it (Relief 14 Nov P2 r3 #2).
import type { LookupReact } from '@algorithmics/ui';

/** The verdict of the child's own last Check and how many Checks there have been. */
export interface LastCheck<V> { verdict: V | null; n: number }

export const noCheck: LastCheck<never> = { verdict: null, n: 0 };

/** A new Check: its verdict, numbered one after the last. */
export function nextCheck<V>(was: LastCheck<V>, verdict: V): LastCheck<V> {
  return { verdict, n: was.n + 1 };
}

/** The child moved on (opened a step): the last Check stays counted but is no longer the verdict on screen. */
export function heardCheck<V>(was: LastCheck<V>): LastCheck<V> {
  return was.verdict === null ? was : { verdict: null, n: was.n };
}

/** Pong's reaction for the verdict now on screen, or none: none when there is no verdict or line, or when the verdict on
 *  screen is not the last Check's (a step opened with its old verdict). A shown answer is neutral: Pong neither cheers
 *  nor asks to look again. */
export function stageReact<V extends { correct: boolean }>(verdict: V | null | undefined, last: LastCheck<V>, say: LookupReact['line'], shown: boolean): LookupReact | undefined {
  if (!verdict || !say || last.verdict !== verdict) return undefined;
  return { key: last.n, mood: shown ? 'shown' : verdict.correct ? 'right' : 'look', line: say };
}
