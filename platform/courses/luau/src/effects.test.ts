import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { collideWord, crossingReach, dyeOf, FAR_X, GATE_STOP_X, HOME_X, lineNote, luauFriendState, reactionOf, runnerX, verdictOf, type Verdict } from './lib/effects';
import type { SceneState } from './types';

// A7 (the Owner: "not just plain paper with code"; Relief 05:15): the world shows what the run really did, and no more.
const scene = (platform: boolean, platform2: boolean, gate: boolean): SceneState => ({
  Platform: { Transparency: 0, CanCollide: platform, Color: '#87aa76' },
  Platform2: { Transparency: 0.5, CanCollide: platform2, Color: '#87aa76' },
  Gate: { Transparency: 0, CanCollide: gate, Color: '#5e2036' },
});
const run = (passed: boolean, checks: boolean[], error: string | null = null) => ({ passed, checks: checks.map(each => ({ passed: each })), result: { error } });
const verdict = (kind: Verdict['kind']): Verdict => ({ kind, checks: [], error: false, run: 1 });

describe('the verdict the world hears', () => {
  it('is only what the run returned: its pass, its checks, whether it errored, and the attempt', () => {
    expect(verdictOf(null, false, 1)).toBeNull();
    expect(verdictOf(run(true, [true, true]), false, 3)).toEqual({ kind: 'pass', checks: [true, true], error: false, run: 3 });
    expect(verdictOf(run(false, [true, false]), false, 4)).toEqual({ kind: 'fail', checks: [true, false], error: false, run: 4 });
    expect(verdictOf(run(false, [false], 'attempt to index nil'), false, 5)).toMatchObject({ kind: 'fail', error: true });
    // A "Try a change" goal met is not the lesson's pass, and a pass stays a pass.
    expect(verdictOf(run(false, [false]), true, 6)?.kind).toBe('goal');
    expect(verdictOf(run(true, [true]), true, 7)?.kind).toBe('pass');
  });
  it('the explorer reacts by the verdict only', () => {
    expect([reactionOf(verdict('pass')), reactionOf(verdict('goal')), reactionOf(verdict('fail'))]).toEqual(['celebrate', 'fits', 'look']);
  });
  it('the new look\'s corner Wun: watches a run, cheers a pass or goal, puzzles once, then encourages', () => {
    const quiet = { verdict: null, running: false, helped: false };
    expect(luauFriendState(quiet)).toBe('idle');
    expect(luauFriendState({ ...quiet, running: true, verdict: verdict('fail') })).toBe('watching');
    expect(luauFriendState({ ...quiet, verdict: verdict('pass') })).toBe('cheering');
    expect(luauFriendState({ ...quiet, verdict: verdict('goal'), helped: true })).toBe('cheering');
    expect(luauFriendState({ ...quiet, verdict: verdict('fail') })).toBe('puzzled');
    expect(luauFriendState({ ...quiet, verdict: { ...verdict('fail'), run: 2 } })).toBe('encouraging');
    expect(luauFriendState({ ...quiet, verdict: verdict('fail'), helped: true })).toBe('encouraging');
    expect(luauFriendState({ ...quiet, helped: true })).toBe('encouraging');
    // A returning child (4 runs before this visit): the visit's first look again puzzles, its second encourages.
    expect(luauFriendState({ ...quiet, since: 4, verdict: { ...verdict('fail'), run: 5 } })).toBe('puzzled');
    expect(luauFriendState({ ...quiet, since: 4, verdict: { ...verdict('fail'), run: 6 } })).toBe('encouraging');
  });
});

describe('the crossing (never drawn unless the run supports it)', () => {
  it('a failed or errored run, a goal met, or no verdict shows no crossing, whatever the scene', () => {
    for (const each of [null, verdict('fail'), verdict('goal')]) expect(crossingReach(scene(true, true, false), each)).toBeNull();
  });
  it('a pass walks only over parts the final scene left solid, and a solid gate stops it', () => {
    expect(crossingReach(scene(true, true, false), verdict('pass'))).toBe(FAR_X);
    expect(crossingReach(scene(true, true, true), verdict('pass'))).toBe(GATE_STOP_X);
    expect(crossingReach(scene(false, true, false), verdict('pass'))).toBeNull();
    expect(crossingReach(scene(true, false, false), verdict('pass'))).toBeNull();
  });
  it('the learner\'s Transparency never decides it: a see-through solid part is walked, an opaque pass-through one is not', () => {
    const glass = scene(true, true, false); glass.Platform.Transparency = 1;
    expect(crossingReach(glass, verdict('pass'))).toBe(FAR_X);
  });
  it('an x still at home is no move: the runtime reports x after every run (Relief 13:01)', () => {
    expect(runnerX(undefined)).toBeUndefined();
    expect(runnerX({ health: 100 })).toBeUndefined();
    expect(runnerX({ health: 100, x: HOME_X, coins: 0, saved: 0 })).toBeUndefined();
    expect(runnerX({ x: 2 })).toBe(2);
    expect(runnerX({ x: FAR_X })).toBe(FAR_X);
  });
});

describe('the learner\'s colours on the explorer (step 4)', () => {
  it('a default colour dyes nothing, so the model keeps its own paint; a chosen colour dyes only its own part', () => {
    expect(dyeOf({ shirt: '#663bc4', pants: '#2f5b9c' })).toEqual({ shirt: null, pants: null });
    expect(dyeOf({ shirt: '#7652C8', pants: '#34415e' })).toEqual({ shirt: null, pants: null });
    expect(dyeOf({ shirt: '#e2574c', pants: '#34415e' })).toEqual({ shirt: '#e2574c', pants: null });
    expect(dyeOf({ shirt: 'red', pants: '#1f7a4d' })).toEqual({ shirt: null, pants: '#1f7a4d' });
  });
  it('the world samples GPT\'s mask as data at the base map\'s UV and never tints the whole material', () => {
    const world = readFileSync(new URL('./components/World.tsx', import.meta.url), 'utf8');
    expect(world).toContain('mask.colorSpace = THREE.NoColorSpace; mask.flipY = false; mask.minFilter = THREE.NearestFilter; mask.magFilter = THREE.NearestFilter; mask.generateMipmaps = false;');
    expect(world).toContain('texture2D( dyeMask, vMapUv ).rg * dyeOn');
    expect(world).not.toMatch(/explorer[^\n]*material\.color\.set/);
  });
});

describe('the same facts in words (Lite, reduced motion)', () => {
  it('CanCollide and the learner\'s line have words in both languages', () => {
    expect([collideWord('en', true), collideWord('en', false)]).toEqual(['solid', 'pass-through']);
    expect(collideWord('th', true)).not.toBe(collideWord('th', false));
    expect(lineNote('en', 3)).toBe('line 3'); expect(lineNote('th', 3)).toContain('3'); expect(lineNote('en', undefined)).toBe('');
  });
  it('the page shows them and hands the world the verdict only after the replay; the world draws CanCollide as a rim, not opacity', () => {
    const page = readFileSync(new URL('./LessonPlayground.tsx', import.meta.url), 'utf8');
    expect(page).toContain('verdictOf(checked,adaptMet&&edited,attempts)');
    expect(page).toContain('verdict:worldVerdict,running:busy}');
    expect(page).toContain("key==='CanCollide'&&");
    const world = readFileSync(new URL('./components/World.tsx', import.meta.url), 'utf8');
    expect(world).toContain('rim.solid.visible = part.CanCollide; rim.ghost.visible = !part.CanCollide;');
    expect(world).toContain('tweenWorldPart(pieces[id], part.Color, 1 - part.Transparency)');
    // Reduced motion: no reaction clip and no hop.
    expect(world).toContain('const react = (name: Shot, height: number, times = 1) => { if (motion.matches) return;');
  });
});
