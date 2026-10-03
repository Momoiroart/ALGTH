// The keyboards a phone gets (Relief's 08:28 P3s), in every lesson, from its compiled run: an answer box starts in
// capitals exactly when every letter it expects is one (as the working space's letter columns do), and no quiz whose
// answer is below 0 gets the number pad, which has no minus key on an iPhone.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { boxed } from './box.ts';
import { lessonWords, ProseContext } from './components/Prose.tsx';
import { ReplayDialog } from './components/ReplayDialog.tsx';
import { copyFor, type Ctx } from './components/shared.ts';
import { traceLessons } from './lessons.ts';
import { expectedSets } from './sets.ts';
import { TracePlayground } from './TracePlayground.tsx';
import { deriveRounds, lessonLines, show, states } from './trace-core.ts';

const capitalsOnly = (text: string) => /[A-Z]/.test(text) && !/[a-z]/.test(text);

it('a sets box or the printed answer starts a phone in capitals exactly when every letter it expects is one', async () => {
  const capitals: string[] = [];
  for (const lesson of traceLessons) {
    if (lesson.answer && lesson.answer.kind !== 'sets') continue;
    const trace = await lesson.trace();
    const html = renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace }));
    const box = html.match(new RegExp(`<(?:input|textarea) id="${lesson.id}-answer"[^>]*>`))?.[0] ?? '';
    const expected = lesson.answer?.kind === 'sets' ? expectedSets(lesson.answer, trace).flat().join('') : trace.stdout;
    if (capitalsOnly(expected)) capitals.push(lesson.id);
    expect(box, lesson.id).toContain(`autoCapitalize="${capitalsOnly(expected) ? 'characters' : 'off'}"`);
  }
  // Letters only in capitals: the sets questions and the lessons that print letters.
  expect(capitals.sort()).toEqual(CAPITALS);
}, 20_000);

it('no quiz whose answer is below 0 gets the number pad, in any lesson (the keyboard follows the lesson’s rule)', async () => {
  const negative: string[] = [];
  for (const raw of traceLessons) {
    const original = await raw.trace(); const { lesson, trace } = boxed(raw, original);
    const code = lessonLines(lesson); const rounds = deriveRounds(trace, lesson.table, code); const memory = states(trace);
    const ctx: Ctx = { id: lesson.id, locale: 'en', t: copyFor('en', lesson), lesson, trace, rounds, memory, code };
    for (const stop of lesson.quiz) {
      const html = renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale: 'en', words: lessonWords(lesson, trace, code), learner: '' } }, createElement(ReplayDialog, {
        ctx, gate: { limit: trace.steps.length, reason: 'hint1' }, start: stop.at, open: true, trap: '', mine: [], flag: null,
        onTrap: () => undefined, onWatched: () => undefined, onClose: () => undefined,
      })));
      const input = html.match(new RegExp(`<input id="${lesson.id}-quiz"[^>]*>`))?.[0] ?? '';
      expect(input, lesson.id).not.toBe('');
      if (show(memory[stop.at][stop.var]).startsWith('-')) {
        negative.push(lesson.id);
        expect(input, lesson.id).toContain('inputMode="text"');
      }
    }
  }
  expect(negative).toEqual(['posn-2566e-q6']);
}, 20_000);

const CAPITALS = [
  'posn-2560-q4', 'posn-2560-q9', 'posn-2563-q2', 'posn-2563-q3', 'posn-2564-q1', 'posn-2564-q2', 'posn-2564-q3', 'posn-2564-q4',
  'posn-2564-q7', 'posn-2566e-q6', 'posn-2566m-q4', 'posn-2566m-q5', 'posn-2566m-q7', 'posn-2567m-q6',
];
