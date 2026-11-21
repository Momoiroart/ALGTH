// B1 (the 30 Oct lesson plan, section 6): every task card stays short, in both languages, and never names the learner (the
// Owner 30 Oct Q6: the name only in praise). Code in quotes counts as one word (EN) and is left out of the Thai count; a Thai
// count is its letters, without the marks over and under them and without spaces.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pyStepLessons } from './lessons.ts';
import { taskParts } from '../components/TaskCard.tsx';
import type { Copy } from '../types.ts';

// A quote is code only when it opens and closes a word ('go to x: 20'), so the apostrophe in button's is not one (S-7).
const code = /(?<!\w)'[^']*'(?!\w)|\[[^\]]+\]/g;
const words = (text: string) => text.replace(code, ' x ').split(/\s+/).filter(Boolean).length;
const letters = (text: string) => text.replace(code, '').replace(/[ัิ-ฺ็-๎\s]/g, '').length;
const fits = (copy: Copy, en: number, th: number) => words(copy.en) <= en && letters(copy.th) <= th;
const cards = pyStepLessons.flatMap(lesson => lesson.steps.flatMap(step => (step.task ? [{ at: `${lesson.id}/${step.id}`, task: step.task }] : [])));

describe('B1: the task cards', () => {
  it('the HKICO Scratch L1 pilot has a card on all 8 steps (B2)', () => {
    const l1 = pyStepLessons.find(lesson => lesson.id === 'hkico-sc1-l1');
    expect(l1?.steps.length).toBe(8);
    expect(l1?.steps.filter(step => step.task).length).toBe(8);
    // Relief 18:46 S-4: Done when on every card (a phone's code step shows the card's own, not the goal strip).
    expect(l1?.steps.filter(step => step.task?.done).length).toBe(8);
  });
  // The Owner 30 Oct 20:42 accepted the pilot: the next HKICO lessons get a card, with Done when, on every step.
  const covered = ['hkico-sc1-l2', 'hkico-sc1-l3', 'hkico-sc1-l4', 'hkico-bl1-l1', 'hkico-bl1-l2', 'hkico-bl1-l3', 'hkico-bl1-l4', 'hkico-py1-l1', 'hkico-py1-l2', 'hkico-py1-l3', 'hkico-py1-l4', 'hkico-py1-l5', 'hkico-py4-l2',
    // P5 (the overnight brief, 13 Nov): every HKICO Python lesson and module exam gets the card too.
    'hkico-py1-final', 'hkico-py2-l1', 'hkico-py2-l2', 'hkico-py2-l3', 'hkico-py2-l4', 'hkico-py2-final',
    'hkico-py3-l1', 'hkico-py3-l2', 'hkico-py3-l3', 'hkico-py3-l4', 'hkico-py3-l5', 'hkico-py3-final',
    'hkico-py4-l1', 'hkico-py4-l3', 'hkico-py4-l4', 'hkico-py4-l5', 'hkico-py4-final',
    'hkico-py5-l1', 'hkico-py5-l2', 'hkico-py5-l3', 'hkico-py5-l4', 'hkico-py5-l5', 'hkico-py5-final'];
  it.each(covered)('%s has a card with Done when on every step', id => {
    const lesson = pyStepLessons.find(each => each.id === id);
    expect(lesson?.steps.length).toBeGreaterThan(0);
    expect(lesson?.steps.filter(step => step.task?.done).length).toBe(lesson?.steps.length);
  });
  it.each(cards)('$at keeps to the word limits', ({ task }) => {
    expect(task.steps.length).toBeGreaterThanOrEqual(1);
    expect(task.steps.length).toBeLessThanOrEqual(3);
    expect(fits(task.goal, 12, 45)).toBe(true);
    for (const each of task.steps) expect(fits(each, 8, 30)).toBe(true);
    if (task.done) expect(fits(task.done, 8, 30)).toBe(true);
    expect(fits(task.why, 15, 55)).toBe(true);
    const shown = [task.goal, ...task.steps, ...(task.done ? [task.done] : [])];
    expect(shown.reduce((sum, each) => sum + words(each.en), 0)).toBeLessThanOrEqual(35);
    expect(shown.reduce((sum, each) => sum + letters(each.th), 0)).toBeLessThanOrEqual(130);
  });
  // Design brief 5 (Relief, 30 Oct night): the goal fits one line at 1024 and up (EN at most 44 characters, TH at most 40
  // wide: marks over and under the letters take no width, spaces and code do), and the Thai has no English sentence; a block
  // name in quotes is allowed.
  const width = (text: string) => text.replace(/[ัิ-ฺ็-๎]/g, '').length;
  const english = /[A-Za-z]{3,}(\s[A-Za-z]{3,}){2,}/;
  const thaiOnly = (text: string) => !english.test(text.replace(code, ' '));
  it('lets a quoted block name into the Thai, but not a bare English phrase', () => {
    expect(thaiOnly('ฝึก · \'create text with\'')).toBe(true);
    expect(thaiOnly('ฝึก · create text with')).toBe(false);
  });
  it.each(cards)('$at has a one-line goal and Thai with no English sentence', ({ task }) => {
    expect(task.goal.en.length).toBeLessThanOrEqual(44);
    expect(width(task.goal.th)).toBeLessThanOrEqual(40);
    for (const each of [task.chip, task.goal, ...task.steps, ...(task.done ? [task.done] : []), task.why]) expect(thaiOnly(each.th)).toBe(true);
  });
  it.each(cards)('$at never names the learner and has text in both languages', ({ task }) => {
    for (const each of [task.chip, task.goal, ...task.steps, ...(task.done ? [task.done] : []), task.why]) {
      expect(each.en.trim()).not.toBe('');
      expect(each.th.trim()).not.toBe('');
      expect(`${each.en} ${each.th}`).not.toMatch(/\{learner\}/);
    }
  });
  it('shows a button\'s name in [ ] as a chip', () => {
    expect(taskParts('Press [Run], then [Check].')).toEqual(['Press ', '[Run]', ', then ', '[Check]', '.']);
    expect(taskParts('Read the blocks.')).toEqual(['Read the blocks.']);
  });
  it('keeps the card\'s CSS after everything else, with a 40px Why and the orange Look here ring', () => {
    const css = readFileSync(new URL('../pysteps.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const b1 = css.slice(css.indexOf('/* B1 (the 30 Oct lesson plan, section 6)'));
    expect(css.indexOf('/* B1 (the 30 Oct lesson plan, section 6)')).toBeGreaterThan(css.indexOf('/* A5 (the 30 Oct lesson plan'));
    expect(b1).toMatch(/\.py-task-card-why>summary\{[^}]*min-height:48px/);
    expect(b1).toContain('.py-player [data-look-ring]{outline:4px solid #ea580c;');
  });
  it('rings only what Look here marks: no rule styles data-look, the blocks look (Relief 18:46 B-1)', () => {
    const css = readFileSync(new URL('../pysteps.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).not.toMatch(/\[data-look[\]=]/);
  });
  // Relief GATE P5 (13 Nov 07:42): three checks that would have caught earlier musts.
  // 1. [ ] is only for a button's name (it shows as a chip), never for a list, and EN and TH name the same buttons.
  const buttons = new Set(['[Run]', '[รัน]', '[Check]', '[ตรวจคำตอบ]', '[Next line]', '[บรรทัดถัดไป]', '[Hint 1]', '[คำใบ้ 1]']);
  const chipsIn = (text: string) => [...text.matchAll(/\[[^\]]*\]/g)].map(match => match[0]);
  it.each(cards)('$at puts only button names in [ ], the same in EN and TH', ({ task }) => {
    for (const each of [task.chip, task.goal, ...task.steps, ...(task.done ? [task.done] : []), task.why]) {
      for (const chip of [...chipsIn(each.en), ...chipsIn(each.th)]) expect(buttons.has(chip), chip).toBe(true);
      expect(chipsIn(each.th).length).toBe(chipsIn(each.en).length);
    }
  });
  // 2. An exam chip "question n of m" counts the questions in its own exam, in both languages.
  it.each(pyStepLessons.filter(lesson => lesson.steps.some(step => / of \d/.test(step.task?.chip.en ?? ''))).map(lesson => lesson.id))('%s numbers its questions n of m', id => {
    const steps = pyStepLessons.find(lesson => lesson.id === id)?.steps.filter(step => / of \d/.test(step.task?.chip.en ?? '')) ?? [];
    steps.forEach((step, at) => {
      expect(step.task?.chip.en).toMatch(new RegExp(`question ${at + 1} of ${steps.length}$`));
      expect(step.task?.chip.th).toMatch(new RegExp(`ข้อ ${at + 1} จาก ${steps.length}$`));
    });
  });
  // 3. A code step's Done when says what its visible example shows: every number and quoted piece in it comes from the
  // example's output (or its input, when the line starts "Enter"), and the Thai uses no other numbers. "list 2" or "a
  // list of 2" counts lists or items, so it is left out.
  const codeCards = pyStepLessons.flatMap(lesson => lesson.steps.flatMap(step => (step.task?.done && step.ask.kind === 'code' ? [{ at: `${lesson.id}/${step.id}`, done: step.task.done, cases: step.ask.visibleCases }] : [])));
  const numbers = (text: string): string[] => [...(text.match(/\d+/g) ?? [])];
  const quoted = (text: string) => [...text.matchAll(/(?<!\w)'([^']*)'(?!\w)/g)].map(match => match[1]);
  it.each(codeCards)('$at has a Done when that matches its visible example', ({ done, cases }) => {
    const shown = cases.flatMap(each => each.expected ?? []).join('\n');
    const typed = /^Enter /.test(done.en) ? cases.flatMap(each => each.input).join('\n') : '';
    const allowed = new Set([...numbers(shown), ...numbers(typed)]);
    for (const n of numbers(done.en.replace(/\b[Ll]ist (of )?\d\b(?!,)/g, ''))) expect(allowed.has(n), `${n} in "${done.en}"`).toBe(true);
    for (const piece of quoted(done.en)) expect(`${shown}\n${typed}`, piece).toContain(piece);
    for (const n of numbers(done.th)) expect(allowed.has(n) || numbers(done.en).includes(n), `${n} in "${done.th}"`).toBe(true);
  });
});
