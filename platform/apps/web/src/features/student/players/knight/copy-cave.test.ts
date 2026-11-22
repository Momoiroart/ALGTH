import { describe, expect, it } from 'vitest';
import { caveCopy } from './copy-cave';

describe('Level 3 "The crab cave" copy', () => {
  it.each(['en', 'th'] as const)('has the level, the torch key and every cave line for %s', (locale) => {
    const t = caveCopy[locale];
    expect(t.level).toContain('3');
    expect(t.keys.torch).toBeTruthy();
    expect(t.keys.light).toBeTruthy();
    expect(t.say.scared(0)).toBeTruthy();
    expect(t.say.scared(2)).toBeTruthy();
    expect(t.say.noCrab).toBeTruthy();
    expect(t.say.crab).toBeTruthy();
    expect(t.say.pit).toBeTruthy();
    expect(t.hint(1)).toBeTruthy();
  });
  it('speaks plainly in Thai and keeps the crab friendly (scared away, never hurt)', () => {
    expect(caveCopy.th.keys.torch).toBe('คบเพลิง');
    expect(caveCopy.th.say.scared(0)).toContain('ปู');
    expect(caveCopy.th.say.pit).toContain('จุดเริ่มต้น');
    expect(caveCopy.en.say.scared(1)).toMatch(/scuttle/i);
  });
});
