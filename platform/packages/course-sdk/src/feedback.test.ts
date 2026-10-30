import { describe, expect, it } from 'vitest';
import { reactionOf } from './index.ts';

describe('a world’s reaction to a judged run (shared by every course)', () => {
  it('a pass celebrates, a goal met fits, anything else looks again', () => {
    expect((['pass', 'goal', 'fail'] as const).map(reactionOf)).toEqual(['celebrate', 'fits', 'look']);
  });
});
