import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

it('keeps the worksheet metadata correction aligned with the L10 and L11 check IDs', () => {
  const sql = readFileSync(new URL('../../../../../../../supabase/migrations/20261125120000_fix_coding_knight_worksheet_check_ids.sql', import.meta.url), 'utf8');
  for (const slug of ['ck-l10', 'ck-l11'] as const) {
    const row = sql.split('\n').find(line => line.includes(`'${slug}'`));
    const checks = row?.match(/'\[[^\]]*\]'::jsonb/g);
    expect(checks, slug).toHaveLength(2);
    expect(JSON.parse(checks![1].slice(1, -8)), slug).toEqual(worksheetLessons[slug].steps.map(step => step.id));
  }
});
import { isWorksheetComplete, worksheetLessons } from './tasks-worksheets';

describe('Coding Knight Module 3 worksheets', () => {
  it.each([
    ['ck-l9', [['movement'], ['movement'], ['movement'], ['looks'], ['looks'], ['looks'], ['control'], ['control'], ['control']]],
    ['ck-l10', [['show'], ['right'], ['wait'], ['grow']]],
    ['ck-l11', [['hop-thrice'], ['right-twice-then-wait']]],
    ['ck-l12', [['start', 'show', 'right', 'wait', 'grow']]],
  ] as const)('%s completes only with all steps correct', (id, answers) => {
    const lesson = worksheetLessons[id];
    const entries = lesson.steps.map((step, index) => [step.id, answers[index]!] as const);
    expect(lesson.steps).toHaveLength(answers.length);
    expect(new Set(entries.map(([key]) => key)).size).toBe(entries.length);
    expect(isWorksheetComplete(lesson, Object.fromEntries(entries))).toBe(true);
    for (const [key, answer] of entries) {
      const partial = Object.fromEntries(entries.filter(([id]) => id !== key));
      expect(isWorksheetComplete(lesson, partial)).toBe(false);
      const step = lesson.steps.find((candidate) => candidate.id === key)!;
      const wrong = answer.length > 1 ? [...answer].reverse() : [step.options.find((option) => option.id !== answer[0])!.id];
      expect(isWorksheetComplete(lesson, { ...partial, [key]: wrong })).toBe(false);
      expect(isWorksheetComplete(lesson, { ...partial, [key]: [...answer, answer[0]!] })).toBe(false);
    }
  });

  it('provides Thai and English titles, prompts, hints and choices', () => {
    for (const lesson of Object.values(worksheetLessons)) {
      for (const copy of [lesson.title, ...lesson.steps.flatMap((step) => [step.prompt, step.hint, ...step.options.map((option) => option.label)])]) {
        expect(copy.en.trim()).not.toBe('');
        expect(copy.th).toMatch(/[ก-๙]/);
      }
    }
  });
});
