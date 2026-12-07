import { expect, it } from 'vitest';
import { createLanternCue } from './lanternCue';

// ART-019 contract (#7906 lantern-cue.test.mjs): one pulse per unlit→lit edge, reset clears, calm settles instantly.
it('pulses once on the unlit-to-lit edge, then settles, resets and honours calm motion', () => {
  const cue = createLanternCue();
  expect(cue(false, 0).light).toBe(0);
  expect(cue(false, 180).pose).toBe('idle');
  expect(cue(true, 200).pose).toBe('torch');
  expect(cue(true, 300).pulse).toBe(true);
  expect(cue(true, 300).light).toBeGreaterThan(7.5);
  expect(cue(true, 535).pose).toBe('idle');
  expect(cue(true, 620).pulse).toBe(false);
  expect(cue(true, 1200).light).toBe(7.5);
  expect(cue(false, 1201, { reset: true }).light).toBe(0);
  expect(cue(true, 1300).pose).toBe('torch');
  expect(cue(true, 1350, { calm: true }).pulse).toBe(false);
  expect(cue(true, 1400).pulse).toBe(false);
  expect(cue(false, 1500).lit).toBe(false);
  expect(cue(true, 1510, { calm: true }).pose).toBe('idle');
  expect(cue(true, 1700).pulse).toBe(false);
});

it('does not replay the pulse for a lantern that was already lit when the stage loaded', () => {
  expect(createLanternCue(true)(true, 0).pulse).toBe(false);
  expect(createLanternCue(false)(true, 0).pulse).toBe(true);
});
