import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// These pins were written for REVISE, which stays as the ?layout=revise fallback now that REWORK is the default (Owner 31 Oct 06:42).
vi.mock('./lessonLayout.ts', async importOriginal => ({ ...(await importOriginal<object>()), useLessonLayout: () => 'revise' }));
import { mathPieces, PyStepsPlayer, reachedPhase, seenSteps, seeProgram, type StepVerdict } from './PyStepsPlayer.tsx';
import { pyPrograms, pyStepLessons } from './pysteps/lessons.ts';
import { choiceAnswer, differingLines, outcomeCard, plainCard, shortCards } from './components/ChoiceCard.tsx';
import { reworkCopy } from './lessonReworkCopy.ts';
import { thaiPieces } from './components/Prose.tsx';
import { StepBar } from './components/StepBar.tsx';
import { Line, TaskCard } from './components/TaskCard.tsx';
import type { PlayerCopy } from './components/shared.ts';
import { traceCopy } from './copy.ts';
import { pyCopy } from './pysteps/copy.ts';
import { pyAnswerIntros } from './pysteps/intros.ts';
import { posnPy1L1 } from './pysteps/posn-py1-l1.ts';
import { posnPy1L3 } from './pysteps/posn-py1-l3.ts';
import { posnPy1L5 } from './pysteps/posn-py1-l5.ts';
import { hkicoPy1L1 } from './pysteps/hkico-py1-l1.ts';
import { hkicoSc1L1 } from './pysteps/hkico-sc1-l1.ts';
import type { PyLook, PyStep, PyStepsLesson, PyTask } from './pysteps/types.ts';

// fastx phase 1: the step player opens on the predict step, shows the program and the options with no right answer
// marked, and after a pass shows the recap, the trap card and the notebook.
const render = (props: Partial<Parameters<typeof PyStepsPlayer>[0]> = {}) => renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1L1, locale: 'en', ...props }));

describe('the Python step player', () => {
  it('opens on the predict step with its program and every option, none judged', () => {
    const page = render();
    expect(page).toContain('Step 1/6 · Predict · question 1 of');
    expect(page).toContain(`Question 1 of ${posnPy1L1.steps.length}`);
    expect(page).toContain('print(a + b)');
    for (const option of ['12', '57', '5 7']) expect(page).toContain(`>${option}</code>`);
    expect(page).not.toContain('py-note');
    expect(page).not.toContain('data-verdict');
  });
  it('carries on at the first step not yet right', () => {
    const code = JSON.stringify({ v: 1, answers: { predict: { answer: 'b', correct: true, points: 0 }, boxes: { answer: 'a', correct: false, points: 0 } } });
    expect(render({ initialCode: code })).toContain('Step 2/6 · Learn · question');
  });
  it('P1: the server v2 draft at fix with predict..name right resumes on Fix, with the Welcome back line (Thai pronoun-free)', () => {
    const right = ['predict', 'boxes', 'repeat', 'int-boxes', 'tile', 'name'];
    const draft = JSON.stringify({ v: 2, at: 'fix', answers: Object.fromEntries(right.map(id => [id, { answer: 'a', correct: true, awarded: 2 }])), seen: [], code: {}, wrong: {}, last: {} });
    const page = render({ initialCode: draft });
    expect(page).toContain('>Fix</h2>');
    expect(page).toContain('Question 7 of 9');
    expect(page).toContain('Welcome back: you were on Fix');
    expect(page).toContain('>Start from the beginning</button>');
    const th = render({ initialCode: draft, locale: 'th', learnerName: 'น้องมิว' });
    expect(th).toContain('กลับมาต่อที่ขั้น แก้บั๊ก');
    expect(th).toContain('>เริ่มใหม่ตั้งแต่ต้น</button>');
    // Step 1 and a finished lesson have no Welcome back line.
    expect(render()).not.toContain('Welcome back');
    expect(render({ initialCode: draft, initialCompleted: true })).not.toContain('Welcome back');
  });
  describe('Relief 12:31 P2: a reload during a Practise again round on a finished lesson', () => {
    const ids = posnPy1L1.steps.map(each => each.id);
    const rightAll = (list: string[]) => Object.fromEntries(list.map(id => [id, { answer: 'a', correct: true, awarded: 2 }]));
    const prev = { finishedAt: 1, answers: rightAll(ids), code: { write: 'print(1)' } };
    const round = (at: string, answers: string[], last = prev) => JSON.stringify({ v: 2, at, answers: rightAll(answers), seen: [], code: {}, wrong: {}, last: {}, prev: last });
    const carried = ['predict', 'boxes', 'repeat', 'int-boxes', 'tile', 'name'];
    it('coding-only round at Fix: opens Fix with Welcome back and Go to Write, not Done', () => {
      const page = render({ initialCompleted: true, initialCode: round('fix', carried) });
      expect(page).toContain('>Fix</h2>');
      expect(page).toContain('Welcome back: you were on Fix');
      expect(page).toContain('>Go to Write</button>');
      expect(page).not.toContain(pyCopy.en.doneTitle);
    });
    it('coding-only round at Write (right last round, Fix not yet right this round): opens Write', () => {
      const page = render({ initialCompleted: true, initialCode: round('write', carried) });
      expect(page).toContain('>Write</h2>');
      expect(page).toContain('Welcome back: you were on Write');
      expect(page).toContain('>Go to Fix</button>');
      expect(page).not.toContain(pyCopy.en.doneTitle);
    });
    it('whole-lesson round at a Learn step: opens that step', () => {
      const page = render({ initialCompleted: true, initialCode: round('boxes', ['predict']) });
      expect(page).toContain('Step 2/6 · Learn · question');
      expect(page).toContain('Welcome back: you were on Learn');
      expect(page).not.toContain(pyCopy.en.doneTitle);
    });
    it('no open round (the retry round passed, or never a retry): the Done card', () => {
      expect(render({ initialCompleted: true, initialCode: round('challenge', ids) })).toContain(pyCopy.en.doneTitle);
      expect(render({ initialCompleted: true, initialCode: JSON.stringify({ v: 2, at: 'fix', answers: rightAll(ids), seen: [], code: {}, wrong: {}, last: {} }) })).toContain(pyCopy.en.doneTitle);
    });
  });
  it('after a pass shows the recap, the trap card and the notebook, in Thai with the learner\'s name', () => {
    const page = render({ locale: 'th', initialCompleted: true, learnerName: 'น้องมิว' });
    expect(page).toContain('ทำได้แล้ว!');
    expect(page).toContain('ให้ค่าเป็นข้อความเสมอ');
    expect(page).toContain('trace-trap-tiles');
    expect(page).toContain('trace-notebook');
  });
  it('card 8: the done screen\'s review is the 5 numbered cards, Remember to Words, with the first hint only', () => {
    // hkico-py1-l1's Remember says "remainder", so it has a chip.
    const page = render({ lesson: hkicoPy1L1, initialCompleted: true });
    const cards = page.match(/<div class="review-cards">([\s\S]*?)<div class="trace-notebook">/)?.[1] ?? '';
    const kinds = [...cards.matchAll(/class="review-card[^"]*" data-kind="(\w+)"|data-kind="(terms)"/g)].map(match => match[1] ?? match[2]);
    expect(kinds).toEqual(['remember', 'rule', 'code', 'trap', 'terms']);
    for (const title of [traceCopy.en.recapTitle, traceCopy.en.ruleTitle, traceCopy.en.codeNotesTitle, traceCopy.en.watchOutTitle]) expect(cards).toContain(`>${title}</h3>`);
    // The rule is the lesson's first hint; the second walks the answer, so it stays out.
    expect(cards).toContain('If one side is a float');
    expect(cards).not.toContain('Part by part');
    expect(page).toContain(`>${traceCopy.en.beforeTest}</button>`);
    // Q-M6B-1 (a): Remember carries the game's still, here the friends' end pose (a Python lesson has no stage).
    const remember = cards.match(/data-kind="remember">([\s\S]*?)<div class="review-card" data-kind="rule">/)?.[1] ?? '';
    expect(remember).toContain('<div class="review-picture" data-kind="cast">');
  });
  it('card 8: a Scratch lesson\'s Remember carries its stage (the still loads lazily, so the server sends the frame)', () => {
    const cards = render({ lesson: hkicoSc1L1, initialCompleted: true }).match(/<div class="review-cards">([\s\S]*?)<div class="trace-notebook">/)?.[1] ?? '';
    const remember = cards.match(/data-kind="remember">([\s\S]*?)<div class="review-card" data-kind="rule">/)?.[1] ?? '';
    expect(remember).toContain('<div class="review-picture" data-kind="stage">');
    expect(remember).not.toContain('data-kind="cast"');
  });
  it('Look back and Practise again sit right under the result card, before the recap, the trap and the notebook (Relief 24 Oct row 8 F2)', () => {
    const page = render({ initialCompleted: true, onRetry: async () => true, finishSlot: createElement('p', { className: 'stub-card' }, 'card') });
    const at = (text: string) => page.indexOf(text);
    expect(at('stub-card')).toBeGreaterThan(-1);
    expect(at(pyCopy.en.lookBack)).toBeGreaterThan(at('stub-card'));
    expect(at(pyCopy.en.againWhole)).toBeGreaterThan(at(pyCopy.en.lookBack));
    expect(at(pyCopy.en.againWhole)).toBeLessThan(at(traceCopy.en.recapTitle));
    expect(at(traceCopy.en.recapTitle)).toBeLessThan(at('trace-notebook'));
  });
  it('review code wraps within narrow cards without clipping or a sideways scroll region', () => {
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toContain('.review-card .py-code{min-width:0;max-width:100%;overflow-x:visible}');
    expect(css).toContain('.review-card .py-code code{white-space:pre-wrap;overflow-wrap:anywhere}');
  });
  it('in one column the done screen drops the story and puts the scene under the result (Relief 24 Oct row 8 F3, phone)', () => {
    const css = readFileSync(new URL('./pysteps.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(css).toContain('@media (max-width:1023px){\n  .py-player[data-done] .py-story{display:none}\n  .py-player[data-done]>.py-scene{order:1}\n}');
    // The scene is a direct child of the player, so order moves it; the story stays on every step that is not done.
    const page = render({ initialCompleted: true });
    expect(page).toContain('data-done="true"');
    expect(page).toMatch(/<\/header><div[^>]*class="py-scene/);
    expect(render()).not.toContain('data-done');
  });
  it('under 1024 the 3D scene is as tall as the flat one, so the step card does not jump when the meadow draws (Relief 27 Oct 19:26)', () => {
    const css = readFileSync(new URL('./pysteps.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    // Flat: the cast keeps the scene's min-height and Wun's line takes its own row under it.
    expect(css).toContain('.py-player:not([data-kind=code]) .py-scene:not([data-three])>.py-scene-flat{min-height:inherit}');
    expect(css).toContain('.py-scene:not([data-three])>.py-say{margin:0 8px 8px}');
    // 3D: a spacer of the same min-height stands in for the cast, and the line sits in flow with the same margin.
    expect(css).toContain('@media (max-width:1023px){\n  .py-player:not([data-kind=code]) .py-scene[data-three]::before{content:"";flex:1 1 auto;min-height:inherit}\n  .py-player:not([data-kind=code]) .py-scene[data-three]>.py-say{position:relative;inset:auto;flex:none;margin:0 8px 8px}\n}');
  });
});

// The clarity pass (Relief's list 16 Oct) on a small synthetic lesson, so the lesson files can change under it.
const note = (text: string) => ({ en: `note ${text}`, th: `note ${text}` });
const choice = (id: string, phase: PyStep['phase'], extra: Partial<PyStep> = {}): PyStep => ({
  id, phase, points: 1, prompt: { en: `prompt ${id}`, th: `prompt ${id}` },
  ask: { kind: 'choice', mode: 'output', options: ['a', 'b'].map(option => ({ id: option, text: { en: `${id}-${option}`, th: `${id}-${option}` }, note: note(`${id}-${option}`) })) }, ...extra,
});
const ticks: PyStep['ask'] = { kind: 'choice', mode: 'true', many: true, count: 2, options: ['a', 'b', 'c', 'd'].map(option => ({ id: option, text: { en: `sentence ${option}`, th: `sentence ${option}` }, note: note(option) })) };
const lesson: PyStepsLesson = {
  ...posnPy1L1, id: 'clarity-test',
  steps: [
    choice('guess', 'predict', { intro: 'AT-1' }),
    choice('learn1', 'learn', { ask: ticks, hint: { en: 'Look at the quotes.', th: 'ดูเครื่องหมายคำพูด' } }),
    choice('practise1', 'practise'),
    choice('learn2', 'learn', { ask: ticks }),
    { ...choice('last', 'challenge'), ask: { kind: 'console' } },
  ],
};
const right = (...ids: string[]) => JSON.stringify({ v: 1, answers: Object.fromEntries(ids.map(id => [id, { answer: 'a', correct: true, awarded: 0 }])) });
const t = pyCopy.en;

describe('O14 Show me how on a Python typed step', () => {
  const typed: PyStepsLesson = { ...lesson, steps: lesson.steps.map(each => (each.id === 'practise1' ? { ...each, ask: { kind: 'console' as const } } : each)) };
  const yes = { answer: 'a', correct: true, awarded: 0 };
  const at = (practise1: object, locale: 'en' | 'th' = 'en') => renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: typed, locale,
    initialCode: JSON.stringify({ v: 2, at: 'practise1', answers: { guess: yes, learn1: yes, practise1 }, seen: ['R', 'AT-1'], code: {}, wrong: { practise1: 3 }, last: {} }) }));
  it('the right lines sit above the empty box with the line to type them; no verdict, no Next, no second Show me how', () => {
    const page = at({ answer: '', correct: false, awarded: 1, shown: true, marked: 'Hi\nthere' });
    expect(page).toContain(`<div class="py-marked-lines"><h3>${t.shownTab}</h3><pre translate="no" lang="en" dir="ltr">Hi\nthere</pre></div>`);
    expect(page.split('Hi\nthere').length).toBe(2);
    expect(page).toContain(t.typeMarked);
    expect(page).not.toContain('data-verdict=');
    // REVISE: Next stays on screen, locked.
    expect(page).toMatch(/data-testid="hkico-next-task" aria-disabled="true"/); expect(page).not.toContain(`>${t.showMe}</button>`);
  });
  it('typed and checked: the neutral shown tray with the half points, and Next', () => {
    const page = at({ answer: 'Hi\nthere', correct: true, awarded: 1, shown: true, marked: 'Hi\nthere' });
    expect(page).toContain('data-verdict="shown"'); expect(page).not.toContain(t.rightPlain);
    expect(page).toContain(t.shownPoints.replace('{n}', '1'));
    expect(page).not.toContain('py-marked-lines'); expect(page).toMatch(/data-testid="hkico-next-task"(?![^>]*aria-disabled)[^>]*><span>Next step<\/span>/);
  });
  it('Q-O14-1 (the Owner 26 Oct, b): a 1-point step pays 1 when shown (the server rounds half up), and the line says so in both languages', () => {
    const done = { answer: 'Hi\nthere', correct: true, awarded: 1, shown: true, marked: 'Hi\nthere' };
    expect(at(done)).toContain('+1 practice points (half, rounded up)');
    expect(at(done, 'th')).toContain('+1 คะแนนฝึก (ครึ่งหนึ่ง ปัดขึ้น)');
    expect(at(done, 'th')).toContain(pyCopy.th.shownLine);
  });
});

describe('the clarity pass', () => {
  it('the bar shows the furthest phase reached: a second Learn step after Practise keeps Practise, with the step counter', () => {
    expect(lesson.steps.map((_, at) => reachedPhase(lesson, at))).toEqual([0, 1, 2, 2, 3]);
    const page = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: right('guess', 'learn1', 'practise1') }));
    // The map's line names the step on screen (round 2): the second Learn step, question 2 of 2.
    expect(page).toContain('Step 2/4 · Learn · question 2 of 2');
    expect(page).toContain('Question 4 of 5');
    expect(page).toContain('>Learn</h2>');
  });
  it('an answer-type intro shows until the learner has met it, then only a "Show the intro again" button', () => {
    const title = pyAnswerIntros.find(intro => intro.id === 'AT-1')!.title.en;
    expect(renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en' }))).toContain(title);
    const again = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: JSON.stringify({ v: 1, answers: {}, seen: ['AT-1'] }) }));
    expect(again).not.toContain(title);
    expect(again).toContain(t.introAgain);
  });
  it('the console step shows the reminder once per lesson and a two-line placeholder', () => {
    const page = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: right('guess', 'learn1', 'practise1', 'learn2') }));
    expect(page).toContain(t.remind);
    expect(page).toContain('placeholder="line 1\nline 2"');
    const seen = JSON.stringify({ ...JSON.parse(right('guess', 'learn1', 'practise1', 'learn2')), seen: ['R'] });
    expect(renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: seen }))).not.toContain(t.remind);
  });
  it('an HKICO 5-card step letters its cards A-E like the paper; a POSN step (4 cards at most) has no letters', () => {
    const page = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: hkicoPy1L1, locale: 'th' }));
    expect(page.match(/class="py-option-letter"/g)).toHaveLength(5);
    for (const letter of 'ABCDE') expect(page).toContain(`translate="no">${letter}</span>`);
    expect(render()).not.toContain('py-option-letter');
  });
  it('REWORK (Relief 31 Oct 07:02): only answers that are all short values in both languages are tiles; the progress pills say Guess, Watch, Try, Fix, Star', () => {
    type Choice = Parameters<typeof shortCards>[0];
    const ask = (mode: Choice['mode'], texts: [string, string][], code?: string): Choice => ({ kind: 'choice', mode, options: texts.map(([en, th], i) => ({ id: `o${i}`, text: { en, th }, note: { en: '', th: '' }, ...(code ? { code } : {}) })) } as Choice);
    expect(shortCards(ask('output', [['12', '12'], ['15', '15'], ['20', '20'], ['8', '8'], ['None', 'ไม่มี']]))).toBe(true);
    expect(shortCards(ask('tile', [['3', '3'], ['odd', 'คี่']]))).toBe(true);
    // a long answer in either language, a program, a sentence card or a single option stays a card
    expect(shortCards(ask('output', [['12', '12'], ['Runtime Error', 'Runtime Error (เกิดข้อผิดพลาดตอนรัน)']]))).toBe(false);
    expect(shortCards(ask('output', [['12', '12'], ['15', 'สิบห้าครับนะ']]))).toBe(false);
    expect(shortCards(ask('program', [['A', 'A'], ['B', 'B']], 'print(1)'))).toBe(false);
    expect(shortCards(ask('true', [['yes', 'ใช่'], ['no', 'ไม่']]))).toBe(false);
    expect(shortCards(ask('output', [['12', '12']]))).toBe(false);
    expect(Object.values(reworkCopy.en.pill)).toEqual(expect.arrayContaining(['Guess', 'Watch', 'Try', 'Fix', 'Star']));
    expect(Object.keys(reworkCopy.th.pill).sort()).toEqual(Object.keys(reworkCopy.en.pill).sort());
  });
  it('Relief 20 Oct: an HKICO paper step is marked for its own layout, outcome cards are body text, the English question is prose in Thai', () => {
    const page = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: hkicoPy1L1, locale: 'th' }));
    expect(page).toMatch(/class="py-player trace-player"[^>]*data-paper="true"/);
    expect(page).toContain('class="py-choice" data-mode="output" data-paper="true"');
    expect(render()).not.toContain('data-paper');
    expect(['None of the above', 'Runtime Error', 'No Output', 'Error', 'Error: invalid syntax'].every(plainCard)).toBe(true);
    expect(['James', 't', '3.5 3.5 1', '(6.0, 16.0)', 'dnoB semaJ'].some(plainCard)).toBe(false);
    expect(outcomeCard({ en: 'Runtime Error', th: 'Runtime Error (เกิดข้อผิดพลาดตอนรัน)' })).toBe(true);
    expect(outcomeCard({ en: 'James', th: 'James' }) || outcomeCard(undefined)).toBe(false);
    const code = (text: string) => thaiPieces(text).filter(piece => piece.code).map(piece => piece.text);
    expect(code('จากข้อสอบ HKICO จริง! What is the output of the following code? เลือก 1 ข้อ')).toEqual([]);
    expect(code('ค่า 4 ค่าถูกแปลงเป็น True หรือ False What is the output of the following code? ')).toEqual(['True', 'False']);
    expect(code('What does expression ~~~~~~~6 evaluate to? เลือก')).toEqual(['~~~~~~~6']);
    expect(code('What is the value of  “Hello”.lower().capitalize() ? เลือก')).toEqual(['“Hello”.lower().capitalize()']);
    expect(code('ส่วน 3 > 2 == True ก็แปลว่า 3 > 2 and 2 == True เช่นกัน')).toEqual(['3 > 2 == True', '3 > 2 and 2 == True']);
    // Task clarity (Owner Q-3, 26 Oct): every exam stem kept above its Thai line reads as prose.
    for (const stem of ['What is the expected output?', 'What is the 5th expected output?', 'What is the Output of the following code?', 'What is the output?',
      'What is the output of the program?', 'Which of the following is the possible output of the program below?', 'Which of the following will be printed after the execution of the script?',
      'What is the output of the following nested loop', 'What is the output of the following function call', 'What is the output of the following variable assignment'])
      expect(thaiPieces(`${stem}\nผลลัพธ์ที่ได้คืออะไร`)[0]).toEqual({ text: stem, code: false });
    expect(code('What is the output of the add() function call\nเรียก')).toEqual(['add()']);
    expect(code('What is the output of the following displayPerson() function call\nเรียก')).toEqual(['displayPerson()']);
    expect(code('Which of the following is the value of variable ‘result’ in the program below?')).toEqual(['result']);
  });
  it('Relief 27 Oct: a value tile with a Thai gloss stays in the code font like the others (posn-py1-l5 q32)', () => {
    const q32 = posnPy1L5.steps.find(step => step.id === 'q32')!;
    const page = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: { ...posnPy1L5, steps: [q32, ...posnPy1L5.steps.filter(step => step !== q32)] }, locale: 'th' }));
    for (const tile of ['3 (คี่ บวก)', '0', '-4 (คู่ ลบ)', '4 (คู่ บวก)']) expect(page).toContain(`<code translate="no" lang="en" dir="ltr">${tile}</code>`);
    expect(page).not.toContain('py-option-plain');
  });
  it('a pick-the-program step highlights only the lines that differ', () => {
    expect([...differingLines(['n = 1\ns = s + k\nprint(s)', 'n = 1\ns = k\nprint(s)'])]).toEqual([1]);
  });
  it('a pick-several programs step (M4 decision 1): checkboxes, the programs help line, the ticked ids sorted', () => {
    const programs: PyStep['ask'] = { kind: 'choice', mode: 'program', many: true, count: 3, options: ['d', 'a', 'c', 'b'].map(option => ({ id: option, text: { en: `Program ${option}`, th: `โปรแกรม ${option}` }, code: `x = ${option === 'a' ? 1 : 2}\nprint(x)`, note: note(option) })) };
    const at = (locale: 'en' | 'th') => renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: { ...lesson, steps: [{ ...choice('pick', 'predict'), ask: programs }, ...lesson.steps.slice(1)] }, locale }));
    const page = at('en');
    expect(page.match(/type="checkbox"/g)).toHaveLength(4);
    expect(page).toContain('Tick the 3 right programs');
    expect(page).not.toContain('true sentences');
    expect(at('th')).toContain('ติ๊ก 3 โปรแกรมที่ถูก');
    expect(choiceAnswer(new Set(['c', 'a', 'b']))).toBe('a,b,c');
  });
  it('a hint\'s maths keeps each expression in one chip', () => {
    expect(mathPieces('square root of y = y ** (1/2)')).toEqual([{ text: 'square', code: false }, { text: 'root', code: false }, { text: 'of', code: false }, { text: 'y = y ** (1/2)', code: true }]);
    expect(mathPieces('รากที่สองของ y = y ** (1/2)').at(-1)).toEqual({ text: 'y = y ** (1/2)', code: true });
    expect(mathPieces('s = 1/1² + 1/2² + … + 1/1000² ≈ 1.6439')).toEqual([{ text: 's = 1/1² + 1/2² + … + 1/1000² ≈ 1.6439', code: true }]);
    expect(mathPieces('6*s**(1/2) ≈ 7.69: neither').slice(0, 2)).toEqual([{ text: '6*s**(1/2) ≈ 7.69', code: true }, { text: ':', code: false }]);
  });
});

// Interaction: the real player mounts into a few fake nodes (no DOM library, as in answer-after-pass.test.ts) and a
// control is used by calling the handler React gave it.
class Node {
  childNodes: Node[] = []; parentNode: Node | null = null; nodeValue: string | null = null;
  attributes: Record<string, string> = {}; style = { setProperty() {}, removeProperty() {} } as Record<string, unknown>;
  open = false; scrollLeft = 0; clientLeft = 0; offsetHeight = 0; readonly namespaceURI = 'http://www.w3.org/1999/xhtml';
  constructor(readonly nodeType: number, readonly nodeName: string, readonly ownerDocument: Doc | null) {}
  get tagName() { return this.nodeName; }
  get firstChild() { return this.childNodes[0] ?? null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] ?? null; }
  get nextSibling() { const siblings = this.parentNode?.childNodes; return siblings ? siblings[siblings.indexOf(this) + 1] ?? null : null; }
  appendChild(child: Node) { return this.insertBefore(child, null); }
  insertBefore(child: Node, before: Node | null) {
    child.parentNode?.removeChild(child);
    const at = before ? this.childNodes.indexOf(before) : -1;
    if (at < 0) this.childNodes.push(child); else this.childNodes.splice(at, 0, child);
    child.parentNode = this; return child;
  }
  removeChild(child: Node) { this.childNodes.splice(this.childNodes.indexOf(child), 1); child.parentNode = null; return child; }
  setAttribute(name: string, value: unknown) { this.attributes[name] = String(value); }
  removeAttribute(name: string) { delete this.attributes[name]; }
  getAttribute(name: string) { return this.attributes[name] ?? null; }
  addEventListener() {} removeEventListener() {} focus() {} blur() {} scrollIntoView() {}
  querySelector() { return null; } closest(_selector?: string): Node | null { return null; }
  getBoundingClientRect() { return { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 }; }
  get textContent(): string { return this.nodeType === 3 ? this.nodeValue ?? '' : this.childNodes.map(child => child.textContent).join(''); }
  set textContent(text: string) {
    for (const child of [...this.childNodes]) this.removeChild(child);
    if (text) { const node = new Node(3, '#text', this.ownerDocument); node.nodeValue = String(text); this.appendChild(node); }
  }
  all(): Node[] { return this.childNodes.flatMap(child => [child, ...child.all()]); }
}
class Doc extends Node {
  constructor() { super(9, '#document', null); }
  createElement(tag: string) { return new Node(1, tag.toUpperCase(), this); }
  createElementNS(_ns: string, tag: string) { return this.createElement(tag); }
  createTextNode(text: string) { const node = new Node(3, '#text', this); node.nodeValue = text; return node; }
}
const reactProps = (node: Node) => {
  const key = Object.keys(node).find(name => name.startsWith('__reactProps$'));
  if (!key) throw new Error('React has not rendered props on this node');
  return (node as unknown as Record<string, Record<string, (...args: unknown[]) => unknown>>)[key]!;
};

let root: Root | undefined; let page: Node;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('document', { activeElement: null, body: null, getElementById: () => null });
  vi.stubGlobal('window', { event: undefined, innerHeight: 800, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {} });
  vi.stubGlobal('requestAnimationFrame', () => 0); vi.stubGlobal('cancelAnimationFrame', () => {});
  page = new Doc().createElement('div');
  root = createRoot(page as unknown as HTMLElement);
});
afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; vi.unstubAllGlobals(); });

const mount = async (props: Partial<Parameters<typeof PyStepsPlayer>[0]>) => {
  await act(async () => { root!.render(createElement(PyStepsPlayer, { lesson, locale: 'en', ...props })); });
};
const button = (text: string) => {
  const found = page.all().find(node => node.nodeName === 'BUTTON' && node.textContent === text);
  if (!found) throw new Error(`no button "${text}"`);
  return found;
};
const press = async (node: Node) => { await act(async () => { await reactProps(node).onClick?.(); }); };
const tick = async (option: string) => {
  const box = page.all().find(node => node.nodeName === 'INPUT' && node.parentNode?.textContent === `sentence ${option}`)!;
  await act(async () => { reactProps(box).onChange?.(); });
};
const text = () => page.textContent;

// HKICO round 2, slice 2: the guess's meta line, the reason in the strip, Need a hint? and Wun's line.
describe('round 2: the strip, the hint and Wun\'s line', () => {
  const wrongAt = (id: string, answer: string) => JSON.stringify({ v: 1, answers: { guess: { answer: 'a', correct: true, awarded: 0 }, learn1: { answer: 'a,b', correct: true, awarded: 0 }, [id]: { answer, correct: false, awarded: 0 } }, wrong: { [id]: 1 } });
  it('a guess says it gives no points, and Wun says what to do', () => {
    const page = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en' }));
    expect(page).toContain(t.noPoints);
    expect(page).toContain(t.sayPick);
  });
  it('card 6 M3b (Relief 27 Oct 12:42): the step after Predict answers the first guess, not the right Check that opened Next', () => {
    const after = (wrong: Record<string, number>) => renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en',
      initialCode: JSON.stringify({ v: 2, at: 'learn1', answers: { guess: { answer: 'a', correct: true, awarded: 0 } }, seen: ['R', 'AT-1'], code: {}, wrong, last: {} }) }));
    const html = (line: string) => line.replace(/'/g, '&#x27;');
    expect(after({})).toContain(html(t.sayGuessRight));
    expect(after({ guess: 1 })).toContain(html(t.sayGuessWrong));
    expect(after({ guess: 1 })).not.toContain(html(t.sayGuessRight));
  });
  it('a wrong one-pick answer: its note is the reason in Wun\'s bubble (the card 5 panel), not under the card; Try again is the filled button', () => {
    const page = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: wrongAt('practise1', 'b') }));
    expect(page).toContain('data-plain="true"');
    expect(page).toContain(`${t.notYet}</p><div class="py-verdict-say">`);
    expect(page).toContain('<p class="py-verdict-bubble">note practise1-b</p>');
    expect(page).not.toContain('class="py-verdict-why"');
    expect(page).not.toContain('class="py-note"');
    expect(page).toContain('data-judged="wrong"');
    expect(page).toContain(`>${t.tryAgain}</button>`);
    expect(page).toContain('No problem.');
  });
  it('Need a hint? holds a step\'s own hint before any try', () => {
    const page = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: right('guess') }));
    expect(page).toContain(t.needHint);
    expect(page).toContain('Look at the quotes.');
  });
});

describe('the clarity pass, used', () => {
  it('a tick-many step: no notes on the 1st wrong try; from the 2nd the server\'s counts, the notes of the wrong ticks only, and the step hint', async () => {
    const replies: StepVerdict[] = [
      { correct: false, awarded: 0, tries: 1 },
      { correct: false, awarded: 0, tries: 2, rescue: { right: 1, wrongIds: ['b'], missing: 1 } },
    ];
    const asked: [string, string][] = [];
    await mount({ initialCode: right('guess'), onCheckStep: async (step, answer) => { asked.push([step, answer]); return replies.shift()!; } });
    await tick('a'); await tick('b');
    await press(button(t.check));
    // The Owner 27 Oct 21:15: the one-word Not yet, and Wun's kind line in the bubble while there is no note yet.
    expect(text()).toContain(`${t.notYet}${t.sayWrong}`);
    expect(text()).not.toContain('note b');
    expect(text()).not.toContain(t.rescueTitle);
    await press(button(t.tryAgain)); await press(button(t.check));
    expect(asked).toEqual([['learn1', 'a,b'], ['learn1', 'a,b']]);
    expect(text()).toContain('1 ticks are right, 2 need another look');
    expect(text()).toContain('note b');
    expect(text()).not.toContain('note a');
    expect(text()).toContain('Look at the quotes.');
  });
  it('G1 review: the Welcome back line hides on the first Check of the resumed step', async () => {
    await mount({ initialCode: right('guess'), onCheckStep: async () => ({ correct: false, awarded: 0, tries: 1 }) });
    expect(text()).toContain('Welcome back');
    await tick('a');
    await press(button(t.check));
    expect(text()).not.toContain('Welcome back');
  });
  it('M3 decisions 8 and 17: a card run that printed nothing says so without "yet"; a run that never stopped shows the timeout line', async () => {
    const replies: StepVerdict[] = [{ correct: false, awarded: 0, tries: 1, run: { out: '', error: null } }, { correct: false, awarded: 0, tries: 2, run: { out: '', error: 'timeout' } }];
    await mount({ initialCode: right('guess'), onCheckStep: async () => replies.shift()! });
    await tick('a');
    await press(button(t.check));
    expect(text()).toContain(t.noOutputDone);
    expect(text()).not.toContain(t.noOutput);
    expect(text()).not.toContain(t.runError);
    await press(button(t.tryAgain)); await press(button(t.check));
    expect(text()).toContain(t.timeout);
    expect(text()).not.toContain(`${t.runError}timeout`);
    expect([pyCopy.en.noOutputDone, pyCopy.th.noOutputDone]).toEqual(['(nothing on the screen)', '(ไม่มีอะไรขึ้นบนจอ)']);
  });
  describe('the Owner 21 Oct 17:45: a predict step\'s run (its output is the answer)', () => {
    const run = { out: 'printed', error: null };
    const fresh = JSON.stringify({ v: 2, answers: {}, seen: ['AT-1'] });
    const pick = async (option: string) => {
      const box = page.all().find(node => node.nodeName === 'INPUT' && node.parentNode?.textContent === `guess-${option}`)!;
      await act(async () => { reactProps(box).onChange?.(); });
    };
    it('is hidden after a wrong pick and shown after a right one', async () => {
      const replies: StepVerdict[] = [{ correct: false, awarded: 0, tries: 1, run }, { correct: true, awarded: 0, tries: 2, run }];
      await mount({ initialCode: fresh, onCheckStep: async () => replies.shift()! });
      await pick('b'); await press(button(t.check));
      expect(text()).not.toContain(t.runTitle);
      await press(button(t.tryAgain)); await pick('a'); await press(button(t.check));
      expect(text()).toContain('printed');
    });
    it('is shown after a wrong pick once Hint 2 is open', async () => {
      await mount({ initialCode: fresh, initialAnswerRevealed: true, onCheckStep: async () => ({ correct: false, awarded: 0, tries: 1, run }) });
      await pick('b'); await press(button(t.check));
      expect(text()).toContain('printed');
    });
  });
  it('a console step from the 2nd wrong try names the first wrong line and the screen\'s line count when it differs', async () => {
    const replies: StepVerdict[] = [{ correct: false, awarded: 0, tries: 1 }, { correct: false, awarded: 0, tries: 2, rescue: { line: 2, lines: 3 } }];
    await mount({ initialCode: JSON.stringify({ ...JSON.parse(right('guess', 'learn1', 'practise1', 'learn2')), seen: ['R'] }), onCheckStep: async () => replies.shift()! });
    const box = page.all().find(node => node.nodeName === 'TEXTAREA')!;
    await act(async () => { reactProps(box).onChange?.({ target: { value: 'x\ny' } }); });
    await press(button(t.check)); await press(button(t.tryAgain)); await press(button(t.check));
    expect(text()).toContain('Line 2 is not right yet');
    expect(text()).toContain('The screen shows 3 lines');
  });
  it('a screen of one line says "1 line", not "1 lines"', async () => {
    const replies: StepVerdict[] = [{ correct: false, awarded: 0, tries: 1 }, { correct: false, awarded: 0, tries: 2, rescue: { line: 2, lines: 1 } }];
    await mount({ initialCode: JSON.stringify({ ...JSON.parse(right('guess', 'learn1', 'practise1', 'learn2')), seen: ['R'] }), onCheckStep: async () => replies.shift()! });
    const box = page.all().find(node => node.nodeName === 'TEXTAREA')!;
    await act(async () => { reactProps(box).onChange?.({ target: { value: 'x\ny' } }); });
    await press(button(t.check)); await press(button(t.tryAgain)); await press(button(t.check));
    expect(text()).toContain(t.rescueLinesOne);
    expect(text()).not.toContain('1 lines');
    expect(pyCopy.th.rescueLinesOne).toBe('จอขึ้น 1 บรรทัด');
  });
  it('an answer-type intro is remembered in the saved draft once the learner presses Got it', async () => {
    const saves: string[] = [];
    await mount({ onProgress: value => { saves.push(value.code); } });
    const intro = pyAnswerIntros.find(each => each.id === 'AT-1')!;
    for (let k = 1; k < intro.panels.length; k++) await press(button(t.introNext));
    await press(button(t.introDone));
    expect(JSON.parse(saves.at(-1)!).seen).toEqual(['AT-1']);
    expect(text()).not.toContain(intro.title.en);
    expect(text()).toContain(t.introAgain);
  });
});

// The verdict tray (the Owner 21 Oct): right or not yet by the Check button, its reason folding to a chip and back.
describe('the verdict tray', () => {
  const pick = async (option: string) => {
    const box = page.all().find(node => node.nodeName === 'INPUT' && node.parentNode?.textContent?.includes(`practise1-${option}`))!;
    await act(async () => { reactProps(box).onChange?.(); });
  };
  const body = () => page.all().find(node => node.attributes.id === `py-${lesson.id}-tray`);
  it('a wrong pick: Not yet with its reason; the fold button keeps the chip, opens again, and a new verdict opens it', async () => {
    const focused: string[] = [];
    const spy = vi.spyOn(Node.prototype, 'focus').mockImplementation(function (this: Node) { focused.push(`${this.nodeName}.${this.attributes.class}`); });
    await mount({ initialCode: right('guess', 'learn1'), onCheckStep: async () => ({ correct: false, awarded: 0, tries: 1 }) });
    // No verdict: no reason, no fold button.
    expect(body()).toBeUndefined();
    expect(has(t.trayHide) || has(t.trayShow)).toBe(false);
    expect(text()).not.toContain('note practise1-b');
    await pick('b');
    await press(button(t.check));
    expect(text()).toContain(t.notYet);
    expect(text()).toContain('note practise1-b');
    const fold = button(t.trayHide);
    expect(fold.attributes['aria-expanded']).toBe('true');
    expect(fold.attributes['aria-controls']).toBe(`py-${lesson.id}-tray`);
    expect(body()!.attributes.hidden).toBeUndefined();
    // The fold button is not inside the live region, and a new verdict focuses the verdict, never the button.
    expect(focused.at(-1)).toBe('DIV.py-verdict');
    await press(fold);
    expect(button(t.trayShow).attributes['aria-expanded']).toBe('false');
    expect(body()!.attributes.hidden).toBeDefined();
    expect(text()).toContain(t.notYet);
    await press(button(t.trayShow));
    expect(body()!.attributes.hidden).toBeUndefined();
    await press(button(t.trayHide));
    await press(button(t.tryAgain)); await press(button(t.check));
    expect(button(t.trayHide).attributes['aria-expanded']).toBe('true');
    expect(body()!.attributes.hidden).toBeUndefined();
    expect(focused.at(-1)).toBe('DIV.py-verdict');
    spy.mockRestore();
  });
  it('sits on the actions by Try again, labelled in English and Thai', () => {
    const wrong = JSON.stringify({ v: 1, answers: { guess: { answer: 'a', correct: true, awarded: 0 }, learn1: { answer: 'a,b', correct: true, awarded: 0 }, practise1: { answer: 'b', correct: false, awarded: 0 } }, wrong: { practise1: 1 } });
    const en = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: wrong }));
    expect(en).toMatch(/<div class="py-actions"><div class="py-tray" data-verdict="look" data-react="kind" data-plain="true">/);
    expect(en.indexOf('class="py-tray"')).toBeLessThan(en.indexOf(`>${t.tryAgain}</button>`));
    expect(en).toContain(`aria-expanded="true" aria-controls="py-${lesson.id}-tray"`);
    const th = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'th', initialCode: wrong }));
    expect(th).toContain(`${pyCopy.th.trayHide}</button>`);
    expect([pyCopy.en.trayHide, pyCopy.en.trayShow, pyCopy.th.trayHide, pyCopy.th.trayShow]).toEqual(['Hide', 'Show details', 'ซ่อน', 'ดูรายละเอียด']);
  });
  // R2 (the Owner 23 Oct "retracable from side"), card 5 on Python (the Owner 27 Oct 21:15): from 1024 px the full-side
  // panel the work moves over for; pulled back, a slim tab.
  it('R2: from 1024 px a full-side panel whose Hide grip pulls it back to a tab with its word; Need a hint? goes inside Not yet', async () => {
    const player = Object.assign(new Node(1, 'DIV', null), { querySelectorAll: () => [] });
    (window as unknown as { innerWidth: number }).innerWidth = 1366;
    const spy = vi.spyOn(Node.prototype, 'closest').mockImplementation(function (this: Node, selector?: string) { return selector === '.py-player' && this.attributes.class === 'py-tray' ? player : null; });
    await mount({ initialCode: right('guess'), onCheckStep: async () => ({ correct: false, awarded: 0, tries: 1 }) });
    expect(text()).toContain('Look at the quotes.'); // before any try, in the task area
    await tick('a'); await press(button(t.check));
    const tray = () => page.all().find(node => node.attributes.class === 'py-tray')!;
    expect(tray().attributes['data-side']).toBe('true');
    expect(tray().attributes['data-place']).toBe('side');
    expect(player.attributes['data-dock']).toBeUndefined(); // A2: it floats over the stage; the page never shrinks
    const panel = page.all().find(node => node.attributes.id === `py-${lesson.id}-tray`)!;
    expect(panel.textContent).toContain('Look at the quotes.');
    expect(text().split('Look at the quotes.')).toHaveLength(2); // once, inside the panel
    await press(button(t.trayHide));
    expect(tray().attributes['data-folded']).toBe('true');
    expect(button(`${t.notYet} · ${t.trayShow}`).attributes['aria-expanded']).toBe('false');
    expect(page.all().some(node => node.attributes.class === 'party-paper')).toBe(false);
    spy.mockRestore();
  });
  it('R2: party paper falls on each Right!, a new piece set for each', async () => {
    await mount({ initialCode: right('guess'), onCheckStep: async () => ({ correct: true, awarded: 1, tries: 1 }) });
    expect(page.all().some(node => node.attributes.class === 'party-paper')).toBe(false);
    await tick('a'); await press(button(t.check));
    const paper = page.all().find(node => node.attributes.class === 'party-paper')!;
    expect(paper.attributes['aria-hidden']).toBe('true');
    expect(paper.childNodes).toHaveLength(36);
  });
});

// E2 (TEAM_CHAT 02:08, the Owner's approval and Relief's OK 02:11): go back to any step, look back with Answer again, and
// the last round.
const answered = (answers: Record<string, string>, extra: Record<string, unknown> = {}) => JSON.stringify({
  v: 2, answers: Object.fromEntries(Object.entries(answers).map(([id, answer]) => [id, { answer, correct: true, awarded: 1 }])), seen: ['AT-1', 'R'], ...extra,
});
const fieldsetOff = () => page.all().find(node => node.nodeName === 'FIELDSET')?.attributes.disabled !== undefined;
const has = (label: string) => page.all().some(node => node.nodeName === 'BUTTON' && node.textContent === label);

describe('E2: the step bar', () => {
  const bar = { ...t, steps: ['A', 'B', 'C'] } as unknown as PlayerCopy;
  it('has buttons only with onPick: the steps done and the current one, aria-current on the step on screen', () => {
    const plain = renderToStaticMarkup(createElement(StepBar, { t: bar, done: [true, false, false], fixNotNeeded: false }));
    expect(plain).not.toContain('<button');
    expect(plain).toContain('<li aria-current="step">');
    const picks = renderToStaticMarkup(createElement(StepBar, { t: bar, done: [true, false, false], fixNotNeeded: false, onPick: () => {}, viewed: 0 }));
    expect(picks.match(/<button/g)).toHaveLength(2);
    expect(picks.match(/aria-current="step"/g)).toHaveLength(1);
    expect(picks).toMatch(/data-viewed="true"><button type="button" class="trace-step-pick" aria-current="step">/);
    expect(picks).toMatch(/data-at="true"><button type="button" class="trace-step-pick">/);
  });
});

describe('the Order panel on a pick-the-program step (the Owner 18 Oct)', () => {
  it('held back before answering; shown when the answered step is looked back at', async () => {
    const brackets = posnPy1L3.steps.find(each => each.id === 'brackets')!;
    await mount({ lesson: { ...posnPy1L3, steps: [brackets, choice('after', 'learn')] }, initialCode: right('brackets') });
    expect(text()).toContain('prompt after');
    await press(button(t.stepBack));
    expect(text()).toContain(t.lookingBack);
    expect(text()).toContain(t.order);
    expect(text()).toContain('ans = ans * ((2 * i) + 1)');
  });
});

describe('E2: looking back, used', () => {
  it('a step looked back at is read-only and never checked until "Answer again"; a right re-check saves nothing and shows no points', async () => {
    const asked: string[] = []; const saves: string[] = [];
    await mount({ initialCode: answered({ guess: 'a', learn1: 'a,c' }), onProgress: value => { saves.push(value.code); },
      onCheckStep: async step => { asked.push(step); return { correct: true, awarded: 1, tries: 1 }; } });
    expect(text()).toContain('prompt practise1');
    await press(button(t.stepBack));
    expect(text()).toContain('prompt learn1');
    expect(text()).toContain(t.lookingBack);
    expect(text()).toContain('Look at the quotes.');
    expect(fieldsetOff()).toBe(true);
    expect(has(t.check)).toBe(false);
    await tick('b');
    expect(asked).toEqual([]);
    await press(button(t.answerAgain));
    expect(fieldsetOff()).toBe(false);
    expect(text()).toContain(t.againNote);
    await press(button(t.check));
    expect(asked).toEqual(['learn1']);
    expect(text()).toContain(t.rightPlain);
    expect(text()).not.toContain('+1 practice points');
    expect(saves).toEqual([]);
  });
  it('"Back to where I was" opens the current step as it was left, and focus goes to its heading', async () => {
    const focused: string[] = [];
    const spy = vi.spyOn(Node.prototype, 'focus').mockImplementation(function (this: Node) { focused.push(`${this.nodeName}:${this.textContent}`); });
    await mount({ initialCode: answered({ guess: 'a', learn1: 'a,c' }) });
    const pickB = () => page.all().find(node => node.nodeName === 'INPUT' && node.parentNode?.textContent === 'practise1-b')!;
    await act(async () => { reactProps(pickB()).onChange?.(); });
    await press(button(t.stepBack));
    expect(focused.at(-1)).toBe('H2:Learn');
    await press(button(t.backToNow));
    expect(text()).toContain('prompt practise1');
    expect(text()).not.toContain(t.lookingBack);
    expect(focused.at(-1)).toBe('H2:Practise');
    expect((pickB() as unknown as { checked: boolean }).checked).toBe(true);
    spy.mockRestore();
  });
  it('the bar opens a phase done at its first step and the current phase at the current step', async () => {
    await mount({ initialCode: answered({ guess: 'a', learn1: 'a,c', practise1: 'a' }) });
    expect(text()).toContain('prompt learn2');
    const pick = (name: string) => page.all().find(node => node.nodeName === 'BUTTON' && node.parentNode?.nodeName === 'LI' && node.textContent.includes(name))!;
    await press(pick('Predict'));
    expect(text()).toContain('prompt guess');
    await press(pick('Practise'));
    expect(text()).toContain('prompt learn2');
    expect(text()).not.toContain(t.lookingBack);
  });
  it('after Done every step stays reachable: "Look back through the lesson", Next through each step, back to Done', async () => {
    await mount({ initialCompleted: true, initialCode: answered({ guess: 'a', learn1: 'a,c', practise1: 'a', learn2: 'b,d', last: 'x' }) });
    await press(button(t.lookBack));
    expect(text()).toContain('prompt guess');
    expect(has(t.stepBack)).toBe(false);
    for (const id of ['learn1', 'practise1', 'learn2', 'last']) { await press(button(t.next)); expect(text()).toContain(`prompt ${id}`); }
    expect(page.all().find(node => node.nodeName === 'TEXTAREA')?.attributes.disabled).toBeDefined();
    await press(button(t.next));
    expect(text()).toContain(t.doneTitle);
  });
  it('the last round is read-only, labelled, with no Answer again or Check; turning it off comes back to this round', async () => {
    const asked: string[] = [];
    await mount({ initialCode: answered({ guess: 'a' }, { prev: { finishedAt: 1, answers: { guess: { answer: 'b', correct: true, awarded: 0 }, learn1: { answer: 'b,d', correct: true, awarded: 1 } }, code: {} } }),
      onCheckStep: async step => { asked.push(step); return { correct: true, awarded: 1, tries: 1 }; } });
    const toggle = () => button(t.seePrev);
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
    await press(toggle());
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    expect(text()).toContain(t.prevNote);
    expect(text()).toContain('prompt learn1');
    const on = (option: string) => (page.all().find(node => node.nodeName === 'INPUT' && node.parentNode?.textContent === `sentence ${option}`) as unknown as { checked: boolean }).checked;
    expect([on('a'), on('b'), on('c'), on('d')]).toEqual([false, true, false, true]);
    expect(fieldsetOff()).toBe(true);
    expect(has(t.answerAgain) || has(t.check)).toBe(false);
    await press(button(t.stepBack));
    expect(text()).toContain('prompt guess');
    await press(button(t.next)); await press(button(t.next));
    expect(text()).toContain('prompt practise1');
    await press(toggle());
    expect(text()).toContain('prompt learn1');
    expect(text()).not.toContain(t.prevNote);
    expect(has(t.check)).toBe(true);
    expect(asked).toEqual([]);
  });
  it('E2 review: the last round marks the step shown in the bar, takes focus to the heading, labels its points, and from Done comes back to Done', async () => {
    const focused: string[] = [];
    const spy = vi.spyOn(Node.prototype, 'focus').mockImplementation(function (this: Node) { focused.push(`${this.nodeName}:${this.textContent}`); });
    const prev = { finishedAt: 1, answers: { guess: { answer: 'b', correct: true, awarded: 0 }, learn1: { answer: 'b,d', correct: true, awarded: 2 } }, code: {} };
    await mount({ initialCode: answered({ guess: 'a' }, { prev }) });
    // The phase chip on screen (the question's dot is aria-current too, a NIT of Relief 30 Oct 18:45).
    const current = () => page.all().filter(node => node.attributes['aria-current'] === 'step' && node.attributes.role !== 'img').map(node => node.textContent);
    await press(button(t.seePrev));
    // The same step (learn1): focus still goes to its heading, not to the last round's verdict.
    expect(focused.at(-1)).toBe('H2:Learn');
    expect(text()).toContain('2 practice points earned in that round');
    expect(text()).not.toContain('+2 practice points');
    await press(button(t.stepBack));
    expect(current()).toHaveLength(1);
    expect(current()[0]).toContain('Predict');
    // Off again on the same step: this round's Predict step, focus on its heading.
    await press(button(t.seePrev));
    expect(text()).toContain(t.lookingBack);
    expect(focused.at(-1)).toBe('H2:Predict');
    spy.mockRestore();
    await act(async () => { root?.unmount(); }); root = createRoot(page as unknown as HTMLElement);
    await mount({ initialCompleted: true, initialCode: answered({ guess: 'a', learn1: 'a,c', practise1: 'a', learn2: 'b,d', last: 'x' }, { prev }) });
    await press(button(t.seePrev));
    expect(text()).toContain('prompt last');
    await press(button(t.seePrev));
    expect(text()).toContain(t.doneTitle);
  });
  it('E2 review: the current step comes back with its line runner where it was left', async () => {
    await mount({ lesson: posnPy1L1, initialCode: JSON.stringify({ v: 2, answers: { predict: { answer: 'b', correct: true, awarded: 0 } }, seen: ['AT-1', 'AT-2', 'R'] }) });
    expect(text()).toContain(t.phase.learn);
    const status = () => page.all().find(node => node.nodeName === 'P' && node.attributes.class === 'py-runner-now')!.textContent;
    await press(button(t.forward));
    const left = status();
    await press(button(t.stepBack));
    await press(button(t.backToNow));
    expect(status()).toBe(left);
  });
  it('speaks Thai: Back, the looking-back note, Back to where I was and Answer again, pronoun-free', async () => {
    await mount({ locale: 'th', initialCode: answered({ guess: 'a', learn1: 'a,c' }) });
    const th = pyCopy.th;
    await press(button(th.stepBack));
    for (const words of [th.lookingBack, th.backToNow, th.answerAgain]) expect(text()).toContain(words);
    expect([th.stepBack, th.lookingBack, th.backToNow, th.answerAgain, th.againNote, th.lookBack, th.seePrev, th.prevNote, th.reviewCases, th.pointsPrev].join(' ')).not.toMatch(/คุณ|หนู|เธอ|ผม|ฉัน/);
  });
});

describe('the cast acts every stepped line (the Owner 20 Oct P1)', () => {
  it('the guess runner: Back/Next set data-actor-beat and change the flat cast at each step (Relief 06:28: Wun and three slimes, a pose per line)', async () => {
    await mount({ lesson: posnPy1L1, initialCode: right('predict') });
    const scene = () => page.all().find(node => (node.attributes.class ?? '').startsWith('py-scene '))!;
    const cast = () => page.all().find(node => node.attributes.class === 'flat-cast' && node.parentNode?.attributes.class === 'py-scene-flat')!;
    const lifted = () => page.all().filter(node => node.attributes.class === 'flat-slime').findIndex(node => node.getAttribute('data-lifted') === 'true');
    expect(scene().getAttribute('data-actor-beat')).toBe('idle');
    expect(page.all().filter(node => node.attributes.class === 'flat-slime')).toHaveLength(3);
    const seen: string[] = [];
    for (let k = 0; k < 3; k++) {
      await press(button(t.forward));
      seen.push(`${scene().getAttribute('data-actor-beat')} ${cast().getAttribute('data-pose')} ${lifted()} ${cast().getAttribute('data-alt')}`);
    }
    // A box change: Wun watches while that box's slime lifts with its tag.
    expect(seen[0]).toMatch(/^var:\w+@0 watch 0 true$/);
    // consecutive stills differ (the pose or the side)
    expect(new Set(seen).size).toBe(seen.length);
    await press(button(t.back));
    expect(scene().getAttribute('data-actor-beat')).toBe(seen[1]!.split(' ')[0]);
  });
});

// axe heading-order (28 Oct): the page's h1 is above the player, so its headings start at h2 and never jump a level going
// down (h2 to h4 with no h3 between). Each pair that jumps is listed, so a failure names it.
const jumps = (levels: readonly number[]) => levels.flatMap((level, k) => {
  const before = k ? levels[k - 1]! : 1;
  return level > before + 1 ? [`h${before} then h${level}`] : [];
});
const markupLevels = (html: string) => [...html.matchAll(/<h([1-6])[\s>]/g)].map(match => Number(match[1]));
const pageLevels = () => page.all().filter(node => /^H[1-6]$/.test(node.nodeName)).map(node => Number(node.nodeName[1]));

describe('axe heading-order in the Python step player', () => {
  const ids = posnPy1L1.steps.map(each => each.id);
  const at = (k: number) => JSON.stringify({ v: 2, at: ids[k], answers: Object.fromEntries(ids.slice(0, k).map(id => [id, { answer: 'a', correct: true, awarded: 0 }])), seen: [], code: {}, wrong: {}, last: {} });
  it('every step of posn-py1-l1 (choice, line runner, console, code) and the done screen, in English and Thai', () => {
    const kinds = new Set<string>(); const seen = new Set<number>();
    for (const locale of ['en', 'th'] as const) {
      for (let k = 0; k < ids.length; k++) {
        const levels = markupLevels(render({ initialCode: at(k), locale }));
        kinds.add(posnPy1L1.steps[k]!.ask.kind);
        expect(levels[0], `${ids[k]} ${locale}`).toBe(2);
        for (const level of levels) seen.add(level);
        expect(jumps(levels), `${ids[k]} ${locale}`).toEqual([]);
      }
      expect(jumps(markupLevels(render({ initialCompleted: true, locale })))).toEqual([]);
    }
    expect([...kinds].sort()).toEqual(['choice', 'code', 'console']);
    expect([...seen].sort()).toEqual([2, 3, 4]); // not vacuous: the steps' h2s, their parts' h3s and the h4s under those
  });
  it('the step bar names its region with an h2 (Check your answer, ตรวจคำตอบ), so the tray\'s h3s sit under it', () => {
    expect([pyCopy.en.barTitle, pyCopy.th.barTitle]).toEqual(['Check your answer', 'ตรวจคำตอบ']);
    expect(render({ initialCode: at(1) })).toContain(`<div class="py-bar"><h2 class="trace-sr">${t.barTitle}</h2>`);
  });
  it('a shown answer\'s lines on a typed step (h3 under the step\'s h2)', () => {
    const typed: PyStepsLesson = { ...lesson, steps: lesson.steps.map(each => (each.id === 'practise1' ? { ...each, ask: { kind: 'console' as const } } : each)) };
    const yes = { answer: 'a', correct: true, awarded: 0 };
    const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: typed, locale: 'en',
      initialCode: JSON.stringify({ v: 2, at: 'practise1', answers: { guess: yes, learn1: yes, practise1: { answer: '', correct: false, awarded: 1, shown: true, marked: 'Hi' } }, seen: ['R', 'AT-1'], code: {}, wrong: { practise1: 3 }, last: {} }) }));
    expect(html).toContain('<div class="py-marked-lines"><h3>');
    expect(jumps(markupLevels(html))).toEqual([]);
  });
  it('a stuck tick-many step: the nudge and the rescue (h3) and its hint (h4)', async () => {
    const replies: StepVerdict[] = [{ correct: false, awarded: 0, tries: 1 }, { correct: false, awarded: 0, tries: 2, rescue: { right: 1, wrongIds: ['b'], missing: 1 } }];
    await mount({ initialCode: right('guess'), onCheckStep: async () => replies.shift()! });
    await tick('a'); await tick('b');
    await press(button(t.check)); await press(button(t.tryAgain)); await press(button(t.check));
    const levels = pageLevels();
    expect(levels).toEqual(expect.arrayContaining([3, 4]));
    expect(jumps(levels)).toEqual([]);
  });
  it('a stuck console step with its rescue lines', async () => {
    const replies: StepVerdict[] = [{ correct: false, awarded: 0, tries: 1 }, { correct: false, awarded: 0, tries: 2, rescue: { line: 2, lines: 3 } }];
    await mount({ initialCode: JSON.stringify({ ...JSON.parse(right('guess', 'learn1', 'practise1', 'learn2')), seen: ['R'] }), onCheckStep: async () => replies.shift()! });
    const box = page.all().find(node => node.nodeName === 'TEXTAREA')!;
    await act(async () => { reactProps(box).onChange?.({ target: { value: 'x\ny' } }); });
    await press(button(t.check)); await press(button(t.tryAgain)); await press(button(t.check));
    expect(text()).toContain(t.rescueTitle);
    expect(jumps(pageLevels())).toEqual([]);
  });
  it('a right predict pick with its run (h3)', async () => {
    await mount({ initialCode: JSON.stringify({ v: 2, answers: {}, seen: ['AT-1'] }), onCheckStep: async () => ({ correct: true, awarded: 0, tries: 1, run: { out: 'printed', error: null } }) });
    const pick = page.all().find(node => node.nodeName === 'INPUT' && node.parentNode?.textContent === 'guess-a')!;
    await act(async () => { reactProps(pick).onChange?.(); });
    await press(button(t.check));
    expect(text()).toContain(t.runTitle);
    expect(jumps(pageLevels())).toEqual([]);
  });
});

// Card 8 item 4 (the Owner 20:19): "Before a test" keeps Remember and Watch out, so the game's still goes with the rest,
// and a second press brings every card and the still back.
describe('card 8: Before a test on the Python review', () => {
  const kinds = () => page.all().flatMap(node => (/^review-card\b/.test(node.attributes.class ?? '') ? [node.attributes['data-kind']] : []));
  const picture = () => page.all().find(node => node.attributes.class === 'review-picture');
  it('hides the still with Rule, Your code explained and Words, then shows them again', async () => {
    await mount({ lesson: hkicoPy1L1, initialCompleted: true });
    expect([kinds(), picture()?.attributes['data-kind']]).toEqual([['remember', 'rule', 'code', 'trap', 'terms'], 'cast']);
    await press(button(traceCopy.en.beforeTest));
    expect([kinds(), picture()]).toEqual([['remember', 'trap'], undefined]);
    await press(button(traceCopy.en.beforeTest));
    expect([kinds(), picture()?.attributes['data-kind']]).toEqual([['remember', 'rule', 'code', 'trap', 'terms'], 'cast']);
  });
});

describe("See it run (Relief 17:31 GATE FAIL)", () => {
  it("runs a tile step with the picked tile filled in, never the program with the ____ blank (M6 L1, L2 and L5 always)", () => {
    const tiles = pyStepLessons.flatMap(lesson => lesson.steps.filter(step => step.ask.kind === 'choice' && step.ask.mode === 'tile' && step.program).map(step => [lesson, step] as const));
    expect(tiles.length).toBeGreaterThan(0);
    for (const [lesson, step] of tiles) {
      if (step.ask.kind !== 'choice') continue;
      for (const option of step.ask.options) {
        const run = seeProgram(pyPrograms[lesson.id] ?? {}, step, new Set([option.id]));
        // A recorded program with the tile filled in, or none (See it run hides); never the blank one.
        if (run) expect(Object.values(pyPrograms[lesson.id] ?? {}).map(each => each.code), `${lesson.id} ${step.id} ${option.id}`).toContain(run.code);
        expect(run?.code ?? '', `${lesson.id} ${step.id} ${option.id}`).not.toContain('____');
        if (lesson.id.startsWith('posn-py6-')) expect(run, `${lesson.id} ${step.id} ${option.id}`).toBeDefined();
      }
    }
  });
  it("adds the extra stop step only when the stopped run has a step to repeat", () => {
    expect(seenSteps([], true)).toEqual([]);
    expect(seenSteps([1, 2], true)).toEqual([1, 2, 2]);
    expect(seenSteps([1, 2], false)).toEqual([1, 2]);
    expect(seenSteps(undefined, true)).toBeUndefined();
  });
  it("on PC the 3D scene keeps Wun's line inside the stage, and only on PC (Relief 30 Oct 12:08 and 12:59)", () => {
    const css = readFileSync(new URL('./pysteps.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const rule = '.py-scene[data-three]>.py-say{inset:auto;margin:12px 12px 0}';
    expect(css).toContain(`@media (min-width:1024px){${rule}}`);
    // Said once, inside that query: a phone or tablet code step keeps its own placing.
    expect(css.split(rule)).toHaveLength(2);
  });
});

// B1 (Relief 18:46 S-7): the task card in the player: in place of the prompt, its fold after a Check and Look here's ring.
describe('B1: the task card in the step player', () => {
  const task = (look: PyLook): PyTask => ({ chip: { en: 'Practise · test', th: 'ฝึก · ทดสอบ' }, look, goal: { en: 'goal text', th: 'goal text' },
    steps: [{ en: 'step one', th: 'step one' }, { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' }], done: { en: 'done text', th: 'done text' }, why: { en: 'why text', th: 'why text' } });
  const carded = (look: PyLook): PyStepsLesson => ({ ...lesson, steps: lesson.steps.map(step => (step.id === 'practise1' ? { ...step, task: task(look) } : step)) });
  const ringed = () => page.all().filter(node => node.attributes['data-look-ring'] !== undefined);
  const look = () => page.all().find(node => node.nodeName === 'BUTTON' && node.attributes.class === 'pc-look')!;
  it('a step with a task shows the card in place of the prompt; a step without one keeps the prompt', () => {
    const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: carded('cards'), locale: 'en', initialCode: right('guess', 'learn1') }));
    expect(html).toContain('class="py-task-card"');
    expect(html).toContain(`<h3 class="py-task-card-goal" id="py-${lesson.id}-prompt">goal text</h3>`);
    expect(html).toContain(`${t.lookHere}: ${t.lookAt.cards}`);
    expect(html).toContain(`<span class="py-key">${t.check}</span>`);
    expect(html).toContain(t.cardWhy);
    expect(html).not.toContain('class="py-prompt"');
    const plain = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: right('guess', 'learn1') }));
    expect(plain).toContain(`<p class="py-prompt" id="py-${lesson.id}-prompt">`);
    expect(plain).not.toContain('py-task-card');
  });
  it('REVISE (the default layout, brief check 6): the card stays full after a wrong Check, with no Show the steps', async () => {
    await mount({ lesson: carded('cards'), initialCode: right('guess', 'learn1'), onCheckStep: async () => ({ correct: false, awarded: 0, tries: 1 }) });
    expect(page.all().some(node => node.attributes.class === 'py-task-card-steps')).toBe(true);
    const box = page.all().find(node => node.nodeName === 'INPUT' && node.parentNode?.textContent?.includes('practise1-b'))!;
    await act(async () => { reactProps(box).onChange?.(); });
    await press(button(t.check));
    expect(page.all().some(node => node.attributes.class === 'py-task-card-steps')).toBe(true);
    expect(page.all().some(node => node.attributes['data-folded'] !== undefined)).toBe(false);
    expect(page.all().some(node => node.nodeName === 'BUTTON' && node.textContent === t.cardSteps)).toBe(false);
    expect(text()).toContain('done text');
  });
  it('a folded card (REWORK and the base) keeps the goal and Done when; Show the steps is shut (aria-expanded false)', () => {
    const html = renderToStaticMarkup(createElement(TaskCard, { task: task('cards'), locale: 'en', t, folded: true, find: () => null, goalId: 'goal' }));
    expect(html).not.toContain('class="py-task-card-steps"');
    expect(html).toContain('done text');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain(t.cardSteps);
  });
  it('a step names the button by the words it shows on this screen (Relief 14 Nov P1 #1), in both languages', () => {
    for (const locale of ['en', 'th'] as const) {
      const c = pyCopy[locale];
      const rename = { [c.check]: c.flow.checkCode2, [c.runCode]: c.flow.runCode, [c.forward]: c.flow.nextLine };
      const html = renderToStaticMarkup(createElement(Line, { text: task('cards').steps[1]![locale], rename }));
      expect(html).toContain(`<span class="py-key">${c.flow.checkCode2}</span>`);
      expect(html).not.toContain('[');
      // Without a rename the chip keeps the lesson's own word.
      expect(renderToStaticMarkup(createElement(Line, { text: task('cards').steps[1]![locale] }))).toContain(`<span class="py-key">${c.check}</span>`);
    }
  });
  it('Look here rings the answer cards while it has the pointer or the focus, and holds the ring after a press', async () => {
    vi.stubGlobal('requestAnimationFrame', (go: () => void) => { go(); return 0; });
    await mount({ lesson: carded('cards'), initialCode: right('guess', 'learn1') });
    await act(async () => { reactProps(look()).onPointerEnter?.(); });
    expect(ringed()).toHaveLength(1);
    expect(ringed()[0]!.textContent).toContain('practise1-a');
    await act(async () => { reactProps(look()).onPointerLeave?.(); });
    expect(ringed()).toHaveLength(0);
    await act(async () => { reactProps(look()).onFocus?.(); });
    expect(ringed()).toHaveLength(1);
    await act(async () => { reactProps(look()).onBlur?.(); });
    expect(ringed()).toHaveLength(0);
    // A tap: the pointer leaves at once, the ring stays for the hold.
    await press(look());
    await act(async () => { reactProps(look()).onPointerLeave?.(); });
    expect(ringed()).toHaveLength(1);
  });
  it('the blocks ring the program, else the editor; Next line rings the replay controls', async () => {
    const program = new Node(1, 'DIV', null); const editor = new Node(1, 'DIV', null); const controls = new Node(1, 'DIV', null);
    let shown = ['.block-editor', '.py-runner-controls'];
    const spy = vi.spyOn(Node.prototype, 'querySelector').mockImplementation(((selector: string) => (!shown.includes(selector) ? null
      : selector === '.py-program' ? program : selector === '.block-editor' ? editor : controls)) as never);
    await mount({ lesson: carded('blocks'), initialCode: right('guess', 'learn1') });
    await act(async () => { reactProps(look()).onFocus?.(); });
    expect(editor.attributes['data-look-ring']).toBe('');
    await act(async () => { reactProps(look()).onBlur?.(); });
    shown = ['.py-program', '.block-editor', '.py-runner-controls'];
    await act(async () => { reactProps(look()).onFocus?.(); });
    expect(program.attributes['data-look-ring']).toBe('');
    expect(editor.attributes['data-look-ring']).toBeUndefined();
    await act(async () => { reactProps(look()).onBlur?.(); });
    await act(async () => { root!.unmount(); }); root = createRoot(page as unknown as HTMLElement);
    await mount({ lesson: carded('next'), initialCode: right('guess', 'learn1') });
    await act(async () => { reactProps(look()).onFocus?.(); });
    expect(controls.attributes['data-look-ring']).toBe('');
    spy.mockRestore();
  });
});