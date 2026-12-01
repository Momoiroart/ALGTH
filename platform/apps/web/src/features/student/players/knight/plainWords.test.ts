import { describe, expect, it } from 'vitest';
import { knightCopy } from './copy';
import { oasisCopy } from './copy-oasis';
import { caveCopy } from './copy-cave';
import { planCopy } from './copy-plan';
import { guardianCopy } from './copy-guardians';

// IMP-001: small steps inside a lesson must not use the rejected Stage/Level labels.
const copies = { desert: knightCopy, oasis: oasisCopy, cave: caveCopy, plan: planCopy, guardians: guardianCopy };
describe('70a315a0 plain learner navigation', () => {
  for (const [name, copy] of Object.entries(copies)) for (const locale of ['en', 'th'] as const) {
    it(`${name} ${locale} distinguishes lesson completion from its steps`, () => {
      const text = copy[locale];
      expect(text.taskOf(1, 12)).toBe(locale === 'en' ? 'Step 1 of 12' : 'ขั้นที่ 1 จาก 12');
      expect(text.nextTask).toBe(locale === 'en' ? 'Next step' : 'ขั้นต่อไป');
      expect([text.trail, text.reset, text.finish, text.replay, text.say.allDone].join(' ')).not.toMatch(/\bstages?\b|\blevel\b|ด่าน/iu);
    });
  }
});
