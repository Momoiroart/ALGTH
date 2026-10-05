import type { Change, Language, Part, SceneState } from '../types';
import { playgroundCopy } from '../copy';

// "Watch it build" (lesson idea 4): after a run, the world starts from the lesson's scene and takes the run's changes one
// at a time, numbered, before it shows the run's own final scene. Reduced motion, or no changes: the final scene at once.
export const REPLAY_STEP_MS = 400;
/** The step on screen (1 to total), or null when no replay is running. */
export type Replay = { step: number; total: number } | null;

/** The scene after each change, in order: scenes[i] has changes 0 to i applied to initial (which is never changed). */
export function stepScenes(initial: SceneState, changes: readonly Change[]): SceneState[] {
  const scenes: SceneState[] = [];
  let scene = initial;
  for (const change of changes) {
    scene = { ...scene, [change.object]: { ...scene[change.object], [change.property]: change.value } };
    scenes.push(scene);
  }
  return scenes;
}
export function startReplay(changes: number, reducedMotion: boolean): Replay {
  return changes > 0 && !reducedMotion ? { step: 1, total: changes } : null;
}
/** The next step, or null after the last one: the replay is over and the final scene stays. */
export function nextStep(replay: Replay): Replay {
  return replay && replay.step < replay.total ? { step: replay.step + 1, total: replay.total } : null;
}
/** What the world and the inspector show: a replay's step, and the run's own final scene on the last step and after it. */
export function shownScene(final: SceneState, scenes: readonly SceneState[], replay: Replay): SceneState {
  return replay && replay.step < replay.total ? scenes[replay.step - 1] ?? final : final;
}
/** The run's simulation (avatar position, health) waits until the replay ends, so its cause is built before its effect plays. */
export function shownMetrics(metrics: Record<string, number> | undefined, replay: Replay) {
  return replay ? undefined : metrics;
}
export function prefersReducedMotion() {
  try { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

/** A value as the learner writes it in Luau: a colour as Color3.fromRGB(r, g, b). */
export function luauValue(property: keyof Part, value: Change['value']) {
  if (property === 'Color' && typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) return `Color3.fromRGB(${[1, 3, 5].map(at => parseInt(value.slice(at, at + 2), 16)).join(', ')})`;
  return String(value);
}
export function stepCaption(locale: Language, replay: { step: number; total: number }, change: Change) {
  return `${playgroundCopy[locale].replayStep.replace('{n}', String(replay.step)).replace('{total}', String(replay.total))}: ${change.object}.${change.property} = ${luauValue(change.property, change.value)}`;
}
/** The two polite announcements: when a replay starts, and when it ends (its last step, or Skip). */
export function replayNote(locale: Language, kind: 'replayStart' | 'replayDone', total: number) {
  const t = playgroundCopy[locale];
  if (total === 1) return kind === 'replayStart' ? t.replayStartOne : t.replayDoneOne;
  return t[kind].replace('{total}', String(total));
}
