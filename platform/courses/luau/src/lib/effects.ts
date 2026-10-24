import type { Language, SceneState } from '../types';
import type { FriendState } from '@algorithmics/lantern-art/friendState';

// A7 (the Owner: "not just plain paper with code"): the world shows what the run really did. Everything here is read from
// the run's own result (its checks, its error, its final scene); nothing is worked out that the runner did not record.

/** The run's verdict as the world hears it, after "Watch it build" ends. `run` is the attempt number: a new run, a new beat. */
export type Verdict = { kind: 'pass' | 'goal' | 'fail'; checks: readonly boolean[]; error: boolean; run: number };
export type Reaction = 'celebrate' | 'fits' | 'look';

type Checked = { passed: boolean; checks: readonly { passed: boolean }[]; result: { error: string | null } };
/** `goalMet`: a "Try a change" goal met by an edited run that is not the lesson's own pass (the page's own rule). */
export function verdictOf(execution: Checked | null, goalMet: boolean, run: number): Verdict | null {
  if (!execution) return null;
  return { kind: execution.passed ? 'pass' : goalMet ? 'goal' : 'fail', checks: execution.checks.map(check => check.passed), error: !!execution.result.error, run };
}
/** The explorer's reaction, by the verdict only: every check passed celebrates; a goal met nods; anything else looks again. */
export const reactionOf = (verdict: Verdict): Reaction => (verdict.kind === 'pass' ? 'celebrate' : verdict.kind === 'goal' ? 'fits' : 'look');
/** The new look's corner Wun (Student v2 P2), from the same verdict: a run or its replay watches, a pass or a goal met
 * cheers, a look again puzzles on the 1st run and encourages from the 2nd or after a hint or the shown answer.
 * `since`: the attempts before this visit, so a returning child starts puzzled, not encouraged (Relief 21 Oct P3);
 * `helped` likewise means a hint or the answer opened in this visit. */
export const luauFriendState = ({ verdict, running, helped, since = 0 }: { verdict: Verdict | null; running: boolean; helped: boolean; since?: number }): FriendState => {
  if (running) return 'watching';
  const reaction = verdict && reactionOf(verdict);
  if (reaction && reaction !== 'look') return 'cheering';
  if ((reaction && verdict!.run - since >= 2) || helped) return 'encouraging';
  return reaction ? 'puzzled' : 'idle';
};

/** Where the islands stand: the explorer's home, the far island, and the last step before the gate. */
export const HOME_X = -9, FAR_X = 9, GATE_STOP_X = 5.6;
/**
 * How far the explorer walks after a run: only when the lesson's own checks passed in that run, and only over parts the
 * run's final scene left solid (CanCollide). A gate left solid stops the walk before it. A failed or errored run, or a
 * bridge with a pass-through part, shows no crossing (null: the explorer stays home).
 */
export function crossingReach(scene: SceneState, verdict: Verdict | null): number | null {
  if (verdict?.kind !== 'pass') return null;
  if (!scene.Platform.CanCollide || !scene.Platform2.CanCollide) return null;
  return scene.Gate.CanCollide ? GATE_STOP_X : FAR_X;
}
/**
 * The x a run's code moved the explorer to, or undefined. The practice runtime reports the root's x after every run
 * (runtime/services.mjs __finishSimulation), so an x still at home means the code did not move it.
 */
export function runnerX(metrics?: Record<string, number>): number | undefined {
  const x = metrics?.x;
  return x === undefined || x === HOME_X ? undefined : x;
}

/** The colours that mean "nothing chosen": the page's and the app's own defaults. A dye is drawn only for another colour. */
const PLAIN_SHIRTS = ['#663bc4', '#7652c8'], PLAIN_PANTS = ['#2f5b9c', '#34415e'];
/**
 * What to dye on the explorer model (step 4): the learner's shirt and pants colours as the page already holds them
 * (read only), or null for a default, so a learner with nothing chosen sees the model's own paint unchanged.
 */
export function dyeOf(cosmetics: { shirt: string; pants: string }): { shirt: string | null; pants: string | null } {
  const pick = (value: string, plain: readonly string[]) => (/^#[0-9a-f]{6}$/i.test(value) && !plain.includes(value.toLowerCase()) ? value : null);
  return { shirt: pick(cosmetics.shirt, PLAIN_SHIRTS), pants: pick(cosmetics.pants, PLAIN_PANTS) };
}

const words = {
  en: { solid: 'solid', ghost: 'pass-through', line: 'line {n}' },
  th: { solid: 'ทึบ เหยียบได้', ghost: 'ทะลุผ่านได้', line: 'บรรทัดที่ {n}' },
} as const;
/** CanCollide in words, beside its value: the same fact the world draws as a rim, for Lite and reduced motion too. */
export const collideWord = (locale: Language, value: boolean) => words[locale][value ? 'solid' : 'ghost'];
/** The learner's own line that made a replay step's change, when the runner knows it. */
export const lineNote = (locale: Language, line: number | undefined) => (line ? words[locale].line.replace('{n}', String(line)) : '');
