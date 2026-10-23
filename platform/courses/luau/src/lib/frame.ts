import type { Part, PartId, SceneState } from '../types';

// Student v2, the same frame on the Luau player (A4, Owner 21 Oct 10:54 / 13:45; frames luau, luau-failed, luau-right in
// docs/student-v2/figcraft/same-frame-2026-10-21): a lesson map, one focus card, the scene beside. The new look only; the
// old look keeps its four panes. Everything here is read from the lesson and the run's own result.

/** The card's three steps, as the map lists them: Guess, the lesson's own step (Fix, Complete, …), Try a change. */
export type FrameStep = 'guess' | 'code' | 'adapt';

/**
 * The step a visit opens on: Try a change once the lesson is passed (when it has one), the lesson's step once a guess is
 * picked or a run was made, else Guess. A guess stays optional: the map's next chip opens the code step at once.
 */
export function firstStep(state: { passed: boolean; hasAdapt: boolean; predicted: boolean; attempts: number }): FrameStep {
  if (state.passed && state.hasAdapt) return 'adapt';
  return state.predicted || state.attempts > 0 ? 'code' : 'guess';
}

/** A goal's state on the mission line: not run yet, not yet (✗), or done (✓). Never colour alone: the page says the word. */
export type GoalState = 'none' | 'fail' | 'pass';
export const goalState = (checked: boolean, passed: boolean): GoalState => (!checked ? 'none' : passed ? 'pass' : 'fail');

/** What the Explorer lists, as the practice game holds it: Workspace > Bridge > Platform, Platform2; Gate in Workspace. */
export const EXPLORER: readonly { name: string; depth: number; part?: PartId }[] = [
  { name: 'Workspace', depth: 0 }, { name: 'Bridge', depth: 1 }, { name: 'Platform', depth: 2, part: 'Platform' },
  { name: 'Platform2', depth: 2, part: 'Platform2' }, { name: 'Gate', depth: 1, part: 'Gate' },
];

/**
 * The name the code typed that the game could not find, from the runtime's own error ("Cannot find Platfrom inside
 * Bridge. Check Explorer."), so the Explorer can set it beside the real names. Null for any other error.
 */
export function missingName(error: string | null | undefined): string | null {
  const found = error?.match(/Cannot find (\S+) inside (\S+)\./);
  return found ? found[1] : null;
}

/** Each value the run changed on a part, before → after (the lesson's scene against the run's final one), in Part order. */
export function changedValues(initial: SceneState, final: SceneState, part: PartId): { property: keyof Part; before: Part[keyof Part]; after: Part[keyof Part] }[] {
  return (Object.keys(initial[part]) as (keyof Part)[])
    .filter(property => initial[part][property] !== final[part][property])
    .map(property => ({ property, before: initial[part][property], after: final[part][property] }));
}
