import { describe, expect, it } from 'vitest';
import { oasisCopy } from './copy-oasis';

describe('Level 2 "Bring the oasis back" copy', () => {
  it.each(['en', 'th'] as const)('has titles, level name and parts for %s', (locale) => {
    const t = oasisCopy[locale];
    expect(t.title).toContain('2');
    expect(t.level).toContain('2');
    expect(t.keys.plant).toBeDefined();
    expect(t.say.planted('palm', 0)).toBeDefined();
    expect(t.say.wellEarly(1)).toBeDefined();
    expect(t.say.noBed).toBeDefined();
  });
  it('uses polite and clear Thai instructions', () => {
    expect(oasisCopy.th.keys.plant).toBe('ปลูก');
    expect(oasisCopy.th.say.planted('palm', 0)).toContain('ต้นตาล');
    expect(oasisCopy.th.say.planted('flower', 0)).toContain('ดอกไม้');
    expect(oasisCopy.th.say.planted('well', 0)).toContain('บ่อน้ำ');
    expect(oasisCopy.th.say.wellEarly(2)).toContain('ต้องปลูกแปลงอื่นให้ครบก่อน');
  });
});
