import { describe, expect, it } from 'vitest';
import { DRAFT_MAX, ERROR_MAX, OUT_MAX, emptyDraft, readDraft, resumeAt, serializeDraft, type Saved } from './pysteps/draft.ts';

// POSN Python E1: the step player's draft v2. Synthetic values only.
const bytes = (text: string) => new TextEncoder().encode(text).length;
const steps = ['guess', 'learn', 'fix', 'final'].map(id => ({ id }));

describe('draft v2', () => {
  it('reads a v1 draft as v2, keeping answers, seen, programs and wrong Checks, dropping junk', () => {
    const v1 = { v: 1, answers: { guess: { answer: 'a', correct: true, awarded: 1 }, bad: { answer: 3 } }, seen: ['AT-1', 7], code: { fix: 'print(1)', no: 5 }, wrong: { fix: 2, zero: 0, minus: -1 } };
    expect(readDraft(JSON.stringify(v1))).toEqual({ v: 2, answers: { guess: { answer: 'a', correct: true, awarded: 1 } }, seen: ['AT-1'], code: { fix: 'print(1)' }, wrong: { fix: 2 }, last: {} });
    for (const junk of ['', 'print(1)', 'null', '[]', '{"v":3,"answers":{}}', '{"v":2}']) expect(readDraft(junk)).toEqual(emptyDraft());
  });
  it('keeps the v2 fields, each of its own type, and drops wrong types', () => {
    const v2 = {
      v: 2, at: 'fix', savedAt: 5, seen: [], code: {}, wrong: {},
      answers: { learn: { answer: 'a,b', correct: false, awarded: 0, run: { out: '12', error: null }, shown: true, rescue: { right: 1, wrongIds: ['b'], missing: 1 } },
        fix: { answer: 'p', correct: true, awarded: 4, cases: { passed: 3, total: 3 }, run: { out: 1 }, rescue: { nonsense: true } } },
      last: { fix: { kind: 'error', out: 'x', error: 'NameError', line: 2 }, odd: { kind: 'unavailable', out: '', error: null, line: null } },
      prev: { finishedAt: 9, answers: { guess: { answer: 'b', correct: true, awarded: 0 } }, code: { fix: 'old' } },
    };
    expect(readDraft(JSON.stringify(v2))).toEqual({ ...v2, answers: { learn: v2.answers.learn, fix: { answer: 'p', correct: true, awarded: 4, cases: { passed: 3, total: 3 } } }, last: { fix: v2.last.fix } });
    expect(readDraft(JSON.stringify({ ...v2, at: 3, savedAt: 'x', prev: { finishedAt: 'x' } }))).not.toHaveProperty('prev');
  });
  it('no hidden case, expected line, model program or case list can enter the saved draft', () => {
    const hidden = 'HIDDEN-INPUT-7731'; const expected = 'EXPECTED-LINE-4410'; const model = 'MODEL-PROGRAM-9902';
    const state = {
      ...emptyDraft(), at: 'fix', code: { fix: 'print(input())' },
      answers: { fix: { answer: 'print(input())', correct: false, awarded: 0, cases: { passed: 1, total: 3, list: [{ id: 'h1', input: [hidden], expected: [expected] }] },
        model: [model], how: model, expected: [expected], hiddenCases: [{ input: [hidden], expected: [expected] }] } },
      last: { fix: { kind: 'ok', out: '1', error: null, line: null, steps: [{ out: hidden }], expected: [expected], model } },
      model: { lines: [model] }, cases: [{ id: 'h1', input: [hidden], expected: [expected] }], prev: { finishedAt: 1, answers: {}, code: {}, model },
    } as unknown as Saved;
    const json = serializeDraft(state, 1);
    for (const secret of [hidden, expected, model, '"list"', '"steps"', '"model"', '"how"', '"hiddenCases"']) expect(json).not.toContain(secret);
    expect(JSON.parse(json).answers.fix.cases).toEqual({ passed: 1, total: 3 });
    expect(JSON.parse(json).savedAt).toBe(1);
  });
  it('caps each screen at 2 KB, each error at 8 KB and the whole draft at 60000 bytes: previous round first, then screens, then runs', () => {
    const big = (n: number) => 'ก'.repeat(n);
    const one = JSON.parse(serializeDraft({ ...emptyDraft(), last: { fix: { kind: 'error', out: big(2000), error: big(5000), line: 1 } } }));
    expect(bytes(one.last.fix.out)).toBeLessThanOrEqual(OUT_MAX); expect(bytes(one.last.fix.error)).toBeLessThanOrEqual(ERROR_MAX);
    expect(one.last.fix.out).toMatch(/^ก+$/);
    const runs = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`s${i}`, { answer: 'a', correct: false, awarded: 0, run: { out: big(1000), error: null } }]));
    const lasts = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`c${i}`, { kind: 'ok' as const, out: big(1000), error: null, line: null }]));
    const prev = { finishedAt: 1, answers: {}, code: { fix: 'x'.repeat(20000) } };
    const full: Saved = { ...emptyDraft(), answers: runs, last: lasts, prev, code: { fix: 'y'.repeat(10000) } };
    const json = serializeDraft(full); const draft = JSON.parse(json);
    expect(bytes(json)).toBeLessThanOrEqual(DRAFT_MAX);
    expect(draft.prev).toBeUndefined(); expect(draft.last.c0.out).toBe(''); expect(draft.answers.s0.run).toBeUndefined();
    expect(draft.code.fix).toBe('y'.repeat(10000));
    // Under the cap, the previous round stays.
    expect(JSON.parse(serializeDraft({ ...emptyDraft(), prev })).prev).toEqual(prev);
  });
  it('E1 review: programs are cut last, so a draft never goes over the cap (two 40 KB programs, Thai and quotes too)', () => {
    const program = 'print("ก")\n'.repeat(3100); expect(bytes(program)).toBeGreaterThan(40000);
    const full: Saved = { ...emptyDraft(), code: { fix: program, write: 'x = 1\n'.repeat(7000) }, prev: { finishedAt: 1, answers: {}, code: { fix: program } },
      answers: { fix: { answer: '', correct: true, awarded: 3, cases: { passed: 2, total: 2 } } } };
    const json = serializeDraft(full); const draft = JSON.parse(json);
    expect(bytes(json)).toBeLessThanOrEqual(DRAFT_MAX);
    expect(draft.prev).toBeUndefined();
    expect(program.startsWith(draft.code.fix)).toBe(true); expect(draft.code.fix.length).toBeGreaterThan(10000);
    expect(draft.answers.fix).toEqual({ answer: '', correct: true, awarded: 3, cases: { passed: 2, total: 2 } });
    // One 40 KB program fits whole.
    expect(JSON.parse(serializeDraft({ ...emptyDraft(), code: { fix: program } })).code.fix).toBe(program);
  });
  it('E1 review: a last Run keeps starter only as true', () => {
    const last = { kind: 'ok', out: '1', error: null, line: null };
    expect(readDraft(JSON.stringify({ v: 2, answers: {}, last: { a: { ...last, starter: true }, b: { ...last, starter: 'yes' }, c: last } })).last)
      .toEqual({ a: { ...last, starter: true }, b: last, c: last });
  });
  it('round-trips unchecked test picks without correctness, awards, reveal or execution evidence', () => {
    const pick = { answer: 'a,c', unchecked: true as const, correct: true, awarded: 99, shown: true, marked: 'b', run: { out: 'not a run', error: null }, rescue: { right: 2, wrongIds: [], missing: 0 }, cases: { passed: 2, total: 2 } };
    const saved: Saved = { ...emptyDraft(), at: 'q2', answers: { q1: pick, q2: { answer: '', unchecked: true, correct: false, awarded: 0 } }, prev: { finishedAt: 1, answers: { q1: pick }, code: {} } };
    const restored = readDraft(serializeDraft(saved, 10));
    expect(restored.at).toBe('q2');
    expect(restored.answers.q1).toEqual({ answer: 'a,c', unchecked: true, correct: false, awarded: 0 });
    expect(restored.answers.q2).toEqual({ answer: '', unchecked: true, correct: false, awarded: 0 });
    expect(restored.prev?.answers.q1).toEqual(restored.answers.q1);
  });
  it('resumes at the saved step, never past the furthest step the child may open', () => {
    const right = (...ids: string[]) => Object.fromEntries(ids.map(id => [id, { answer: 'a', correct: true, awarded: 0 }]));
    expect(resumeAt(steps, { ...emptyDraft(), answers: right('guess', 'learn'), at: 'guess' })).toBe(0);
    expect(resumeAt(steps, { ...emptyDraft(), answers: right('guess'), at: 'final' })).toBe(1);
    expect(resumeAt(steps, { ...emptyDraft(), answers: right('guess', 'learn'), at: 'gone' })).toBe(2);
    expect(resumeAt(steps, { ...emptyDraft(), answers: right('guess', 'learn', 'fix', 'final') })).toBe(3);
  });
});
