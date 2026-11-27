import { describe, expect, it, test } from 'vitest';
import { questMeta } from './questMeta';

// Course and unit titles as seeded (supabase/seed/20_learning.sql); Relief 30 Oct 12:59 read "HKICO Scratch · HKICO Scratch · …".
describe('questMeta', () => {
  test('says the course once when the unit title starts with it (HKICO Scratch, TH and EN)', () => {
    expect(questMeta('HKICO Scratch', 'HKICO Scratch · การเคลื่อนที่และเวที')).toBe('HKICO Scratch · การเคลื่อนที่และเวที');
    expect(questMeta('HKICO Scratch', 'HKICO Scratch · Motion and the stage')).toBe('HKICO Scratch · Motion and the stage');
  });
  test('drops a leading word the course title already says (POSN code tracing, POSN Python)', () => {
    expect(questMeta('POSN code tracing', 'POSN · Loops')).toBe('POSN code tracing · Loops');
    expect(questMeta('ฝึกไล่โค้ด สอวน.', 'สอวน. · ลูป')).toBe('ฝึกไล่โค้ด สอวน. · ลูป');
    expect(questMeta('POSN Python', 'POSN Python · Decisions')).toBe('POSN Python · Decisions');
    expect(questMeta('สอวน. Python', 'สอวน. Python · การตัดสินใจ')).toBe('สอวน. Python · การตัดสินใจ');
  });
  test('keeps a unit with its own name, and a unit named just like its course is said once', () => {
    expect(questMeta('Luau', 'Harbour basics')).toBe('Luau · Harbour basics');
    expect(questMeta('HKICO Scratch', 'HKICO Scratch')).toBe('HKICO Scratch');
    expect(questMeta('POSN', 'POSNext · Loops')).toBe('POSN · POSNext · Loops');
    expect(questMeta('', 'Loops')).toBe('Loops');
  });
});
describe('fix pass 5: the lesson is named once', () => {
  it('a unit part the lesson title already says is dropped', () => {
    expect(questMeta('Coding Knight', 'Module 1 · Light the camp', 'Lesson 1 · Light the camp')).toBe('Coding Knight · Module 1');
    expect(questMeta('อัศวินนักโค้ด', 'ชุดที่ 1 · จุดไฟให้แคมป์', 'บทที่ 1 · จุดไฟให้แคมป์')).toBe('อัศวินนักโค้ด · ชุดที่ 1');
  });
  it('without a lesson title nothing else changes', () => {
    expect(questMeta('Coding Knight', 'Module 1 · Light the camp')).toBe('Coding Knight · Module 1 · Light the camp');
  });
});
