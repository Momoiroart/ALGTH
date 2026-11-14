import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { holdStep, pyFriendState, REACTION_HOLD_MS, stageFriendState, traceFriendState, type PyFriendInput } from './friendStates.ts';
import { FRIEND_CLIPS } from './scenes/cast3d.ts';

type Actor = PyFriendInput['actor'];
const quiet: PyFriendInput = { actor: { kind: 'idle' }, replay: false, verdict: null, wrong: 0, completed: false, past: false, shown: false, hinted: false, running: false, look: false };
const py = (over: Partial<PyFriendInput>) => pyFriendState({ ...quiet, ...over });

describe('Wun in the Python players', () => {
  it('the old look keeps every pose it had', () => {
    expect(py({})).toBe('idle');
    expect(py({ replay: true, actor: { kind: 'print' } as Actor })).toBe('speak');
    expect(py({ replay: true, actor: { kind: 'test', ok: false } as Actor })).toBe('puzzled');
    expect(py({ replay: true, actor: { kind: 'test', ok: true } as Actor })).toBe('cheer');
    expect(py({ replay: true, actor: { kind: 'var', slime: 0 } as Actor })).toBe('watch');
    expect(py({ verdict: { correct: true } })).toBe('glow');
    expect(py({ verdict: { correct: false }, wrong: 3, hinted: true })).toBe('lean');
    expect(py({ shown: true, hinted: true, running: true })).toBe('idle');
    expect(py({ replay: true })).toBe('watch');
  });
  it('the new look: puzzled on the 1st wrong try, encouraging from the 2nd, after a hint or Show me how; watching a Run start', () => {
    const look = true;
    expect(py({ look, verdict: { correct: false }, wrong: 1 })).toBe('puzzled');
    expect(py({ look, verdict: { correct: false }, wrong: 2 })).toBe('encouraging');
    expect(py({ look, verdict: { correct: false }, wrong: 1, hinted: true })).toBe('encouraging');
    expect(py({ look, hinted: true })).toBe('encouraging');
    expect(py({ look, shown: true, verdict: { correct: true } })).toBe('encouraging');
    expect(py({ look, verdict: { correct: true }, hinted: true })).toBe('glow');
    expect(py({ look, running: true })).toBe('watch');
    // P2 checker: a code step's finished Run gives way to the verdict, Show me how and a hint; while it steps it acts.
    const ended = { look, replay: true, replayEnd: true, actor: { kind: 'print' } as Actor };
    expect(py({ ...ended, verdict: { correct: false }, wrong: 2 })).toBe('encouraging');
    expect(py({ ...ended, verdict: { correct: true } })).toBe('glow');
    expect(py({ ...ended, hinted: true })).toBe('encouraging');
    expect(py({ ...ended, replayEnd: false, verdict: { correct: false }, wrong: 2 })).toBe('speak');
    expect(py({ ...ended, look: false, verdict: { correct: false } })).toBe('speak');
    expect(py({ look, shown: true, past: true })).toBe('glow');
  });
  it('card 6 M3b: the step after Predict answers the guess (a cheer, or a lean-in); a replay, a hint or a verdict comes first', () => {
    for (const look of [false, true]) {
      expect(py({ look, guess: true })).toBe('cheer');
      expect(py({ look, guess: false })).toBe('lean');
      expect(py({ look, guess: true, replay: true, actor: { kind: 'var', slime: 0 } as Actor })).toBe('watch');
    }
    expect(py({ look: true, guess: false, hinted: true })).toBe('encouraging');
  });
});

describe('Wun in the C trace player', () => {
  const base = { glow: false, hintsOpen: false, failedSend: false, revealed: false, look: false };
  it('keeps Hints-open as lean and a saved pass as glow; encourages only under the new look', () => {
    expect(traceFriendState(base)).toBe('idle');
    expect(traceFriendState({ ...base, hintsOpen: true })).toBe('lean');
    expect(traceFriendState({ ...base, glow: true, failedSend: true, look: true })).toBe('glow');
    expect(traceFriendState({ ...base, failedSend: true, revealed: true, hintsOpen: true })).toBe('lean');
    expect(traceFriendState({ ...base, failedSend: true, look: true })).toBe('encouraging');
    // P2 checker: Hints open keeps watching over the encouraging pose.
    expect(traceFriendState({ ...base, failedSend: true, hintsOpen: true, look: true })).toBe('lean');
    expect(traceFriendState({ ...base, revealed: true, hintsOpen: true, look: true })).toBe('lean');
    expect(traceFriendState({ ...base, revealed: true, look: true })).toBe('encouraging');
  });
});

describe('the friend in GameStage scenes', () => {
  const base = { phase: 'idle', verdict: null, cheering: false, failed: false, look: true };
  it('follows the beat: the act watches, fits cheers, look puzzles, saved and own-pattern stay idle', () => {
    expect(stageFriendState(base)).toBe('idle');
    expect(stageFriendState({ ...base, phase: 'highlight' })).toBe('watching');
    expect(stageFriendState({ ...base, phase: 'act' })).toBe('watching');
    expect(stageFriendState({ ...base, phase: 'react', verdict: 'fits' })).toBe('cheering');
    expect(stageFriendState({ ...base, phase: 'react', verdict: 'look' })).toBe('puzzled');
    expect(stageFriendState({ ...base, phase: 'react', verdict: 'soft-saved' })).toBe('idle');
    expect(stageFriendState({ ...base, phase: 'react', verdict: 'soft-pattern' })).toBe('idle');
    expect(stageFriendState({ ...base, cheering: true, phase: 'react', verdict: 'look' })).toBe('cheering');
  });
  it('encourages after a failed hand-in under the new look only, below a puzzle', () => {
    expect(stageFriendState({ ...base, failed: true })).toBe('encouraging');
    expect(stageFriendState({ ...base, failed: true, phase: 'act' })).toBe('encouraging');
    expect(stageFriendState({ ...base, failed: true, phase: 'react', verdict: 'look' })).toBe('puzzled');
    expect(stageFriendState({ ...base, failed: true, look: false })).toBe('idle');
  });
});

describe('the 3D clip map', () => {
  const clips = (dir: string, file: string): string[] => {
    const entry = JSON.parse(readFileSync(new URL(`./scenes/${dir}/provenance.json`, import.meta.url), 'utf8'));
    const listed = (entry.files ?? entry)[file].clips;
    return Array.isArray(listed) ? listed : Object.keys(listed);
  };
  const shipped: Record<string, string[]> = { wun: clips('island-assets', 'wun.glb'), young: clips('island-assets', 'young.glb'), tao: clips('island-assets', 'tao.glb'), tumtum: clips('garden-assets', 'tumtum.glb') };
  it('gives every friend all five states, each ending in a clip its model ships', () => {
    for (const [friend, states] of Object.entries(FRIEND_CLIPS)) {
      expect(Object.keys(states).sort(), friend).toEqual(['cheering', 'encouraging', 'idle', 'puzzled', 'watching']);
      for (const [state, names] of Object.entries(states)) expect(shipped[friend], `${friend} ${state}`).toContain(names.at(-1));
    }
  });
});

describe('a reaction holds before a calmer state (Relief 21 Oct P3)', () => {
  it('a new reaction shows at once; a calmer state waits out the hold; nothing waits after it', () => {
    expect(holdStep('watching', 'cheering', 0, 100)).toEqual({ wait: 0 });
    expect(holdStep('cheering', 'puzzled', 0, 100)).toEqual({ wait: 0 });
    expect(holdStep('cheering', 'watching', 1000, 1400)).toEqual({ wait: REACTION_HOLD_MS - 400 });
    expect(holdStep('puzzled', undefined, 1000, 1000 + REACTION_HOLD_MS)).toEqual({ wait: 0 });
    expect(holdStep('idle', 'watching', 0, 10)).toEqual({ wait: 0 });
  });
});
