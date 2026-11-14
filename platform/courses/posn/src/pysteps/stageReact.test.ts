import { describe, expect, it } from 'vitest';
import { nextCheck, noCheck, stageReact } from './stageReact';

const right = { correct: true };
const wrong = { correct: false };

describe('stageReact (Relief 14 Nov P2 #2, round 2 #7-8)', () => {
  it('plays the child\'s own last Check: cheer when right, look again when wrong', () => {
    const one = nextCheck(noCheck, right);
    expect(stageReact(right, one, 'Yes!', false)).toEqual({ key: 1, mood: 'right', line: 'Yes!' });
    const two = nextCheck(one, wrong);
    expect(stageReact(wrong, two, 'Look again.', false)).toEqual({ key: 2, mood: 'look', line: 'Look again.' });
  });
  it('gives two Checks with the same verdict two keys, so Pong plays both', () => {
    const one = nextCheck(noCheck, wrong);
    const two = nextCheck(one, wrong);
    expect(stageReact(wrong, one, 'Look again.', false)?.key).not.toBe(stageReact(wrong, two, 'Look again.', false)?.key);
  });
  it('plays nothing for a verdict put back by opening a step (no new Check)', () => {
    const last = nextCheck(noCheck, right);
    const reopened = { correct: true };
    expect(stageReact(reopened, last, 'Yes!', false)).toBeUndefined();
    expect(stageReact(null, last, 'Yes!', false)).toBeUndefined();
    expect(stageReact(right, last, '', false)).toBeUndefined();
    expect(stageReact(right, noCheck, 'Yes!', false)).toBeUndefined();
  });
  it('keeps Pong neutral on a shown answer, right or wrong', () => {
    const one = nextCheck(noCheck, wrong);
    expect(stageReact(wrong, one, 'Here it is.', true)?.mood).toBe('shown');
    const two = nextCheck(one, right);
    expect(stageReact(right, two, 'Here it is.', true)?.mood).toBe('shown');
  });
});
