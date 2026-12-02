import { expect, it } from 'vitest';
import { circuitStageCopy } from './copy-ck8-world1';
import { knightCopy } from './copy';
it('names every new stage and lightning action in both languages', () => {
  for (let i = 1; i <= 12; i++) {
    const copy = circuitStageCopy(i);
    expect(copy.en.level).toBe(`Circuit Isle · Stage ${i} of 12`);
    expect(copy.th.level).toBe(`เกาะวงจร · ด่านที่ ${i} จาก 12`);
    expect(copy.en.keys.light).toBe('Lightning'); expect(copy.th.keys.light).toBe('สายฟ้า');
    expect(copy.en.lanterns(1, 3)).toContain('2 inactive');
    expect(copy.th.lanterns(1, 3)).toContain('เหลือ 2 จุด');
    expect(copy.en.reading(1, 2, 0, 1)).not.toContain('lantern');
    expect(copy.th.reading(1, 2, 0, 1)).not.toContain('ตะเกียง');
  }
});
it('preserves accepted camp copy', () => {
  circuitStageCopy(6);
  expect(knightCopy.en.level).toBe('Lesson 1 · Light the camp');
  expect(knightCopy.th.keys.light).toBe('จุดไฟ');
});
