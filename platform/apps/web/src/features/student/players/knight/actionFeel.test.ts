import { describe, expect, it } from 'vitest';
import { actionCommitAt, actionHoldFor } from './actionFeel';

describe('Kit action timing', () => {
  it('plants the seed when the knee reaches the ground (frame 8 of 24 at 12 fps), and holds the whole strip', () => {
    expect(actionCommitAt('plant', false)).toBe(667);
    expect(actionHoldFor('plant', false)).toBe(2000);
  });
  it('scares the crab when the torch thrusts forward (frame 10), and holds the whole strip', () => {
    expect(actionCommitAt('torch', false)).toBe(833);
    expect(actionHoldFor('torch', false)).toBe(2000);
  });
  it('changes the world at once on a calm page, with no strip to wait out', () => {
    expect(actionCommitAt('plant', true)).toBe(0);
    expect(actionHoldFor('torch', true)).toBe(0);
  });
});
