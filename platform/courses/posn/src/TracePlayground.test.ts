import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PredictCard } from './components/PredictCard.tsx';
import { ToolsTray } from './components/ToolsTray.tsx';
import { codeWords, englishPieces, thaiPieces } from './components/Prose.tsx';
import { copyFor } from './components/shared.ts';
import { traceCopy } from './copy.ts';
import { posn2560q1 as lesson } from './lessons/theory2560.ts';
import { posn2566mq5, posn2566mq7 } from './lessons/theory2566m.ts';
import { TracePlayground, type TracePlaygroundProps } from './TracePlayground.tsx';
import { codeLines, deriveRounds, fill, serializeWorksheet } from './trace-core.ts';
import type { TraceLesson, Worksheet } from './types.ts';

// Server-rendered markup of the real player with the real lesson and compiled trace (no browser).
const trace = await lesson.trace();
const rounds = deriveRounds(trace, lesson.table, codeLines(lesson.code));
const grid = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id].value));
const render = (extra: Partial<TracePlaygroundProps> = {}) =>
  renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace, ...extra }));
/** Explain's "What the program changed" rows as text: name, before the loop, at the end. */
const valueRows = (table: string) => [...table.matchAll(/<tr><th scope="row">(.*?)<\/th><td>(.*?)<\/td><td>(.*?)<\/td><\/tr>/g)]
  .map(row => row.slice(1).map(cell => cell.replace(/<[^>]+>/g, '')));
const tag = (html: string, id: string) => html.match(new RegExp(`<[a-z]+[^>]*id="${id}"[^>]*>`))?.[0] ?? '';
// A careful learner who slipped once: round 5 (x = 4) says sum = 22, so the answer is 112.
const slipRows = grid.slice(lesson.table.example).map((row, i) => (i + lesson.table.example === 4 ? [row[0], row[1], '22', row[3]] : [...row]));
const slip: Worksheet = { v: 1, answer: '112', rows: slipRows, last: { answer: '112', rows: slipRows }, trap: '', watched: false };
/** Visible text with code and every translate="no" part removed, as a Thai reader who does not read code would see it. */
const prose = (html: string) => html
  .replace(/<(ol|textarea|output|code|span)\b[^>]*translate="no"[^>]*>[\s\S]*?<\/\1>/g, ' ')
  .replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;|&#\d+;/g, ' ');

describe('first open (EN)', () => {
  const html = render();
  it('shows the program exactly as printed, in a list that is never translated', () => {
    const code = html.match(/<ol[^>]*translate="no"[^>]*>[\s\S]*?<\/ol>/)?.[0] ?? '';
    expect(code).toContain('for(x=0;x&lt;=10;x++)');
    expect(code).toContain('getch();');
    expect(code.match(/<li/g)?.length).toBe(15);
  });
  it('has a real table: 4 column headers, the example row and 2 empty rows, each input named by row and column', () => {
    expect(html.match(/<th[^>]*scope="col"/g)?.length).toBe(4);
    expect(html.match(/<th[^>]*scope="row"/g)?.length).toBe(3);
    const inputs = html.match(/<input[^>]*id="posn-2560-q1-r\d+-c\d+"[^>]*>/g) ?? [];
    expect(inputs.length).toBe(8);
    for (const input of inputs) expect(input).toMatch(/aria-labelledby="posn-2560-q1-row-\d+ posn-2560-q1-col-\d"/);
  });
  it('shows faint formulas only in the first row after the example', () => {
    expect(tag(html, 'posn-2560-q1-r1-c1')).toContain('placeholder="x*2"');
    expect(tag(html, 'posn-2560-q1-r2-c1')).not.toContain('placeholder');
  });
  it('narrow by default (server render): the workspace zones in order: the code (trace), then the task (the sheet with Predict, working space, the deck with hints among its tabs, the answer)', () => {
    const order = ['data-zone="trace"', 'class="trace-code"', 'data-zone="task"', 'class="trace-sheet"', 'class="trace-predict"', 'class="trace-work"', 'class="trace-panel"', 'class="trace-tools"', 'class="trace-hints"', 'id="posn-2560-q1-answer"', 'data-zone="stage"'].map(part => html.indexOf(part));
    expect(order.every(at => at > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html).not.toContain('data-wide');
    expect(html).toContain('<summary>How it’s marked: 1 point</summary>');
  });
  it('starts at step 1 of 5 with hint 1 open and Show one answer locked', () => {
    expect(html).toContain('Step 1 of 5 · Predict');
    expect(html).toMatch(/<button type="button" class="trace-btn">(<svg[\s\S]*?<\/svg>)?Reveal hint 1 of 2<\/button>/);
    expect(html).toMatch(/<button[^>]*aria-disabled="true"[^>]*>(<svg[\s\S]*?<\/svg>)?Show one answer<\/button>/);
    expect(html).toContain('href="#posn-2560-q1-answer"');
  });
  it('never shows the answer before hint 2 (whose math is the full solution, the Owner, 3 Oct), and never 121', () => {
    for (const markup of [html, render({ initialHints: 1 })]) {
      expect(markup).not.toMatch(/\b110\b/);
      expect(markup).not.toMatch(/\b121\b/);
    }
    const both = render({ initialHints: 2 });
    expect(both).toMatch(/\b110\b/);
    expect(both).not.toMatch(/\b121\b/);
    expect(both).toContain('Watch up to the end of round 3');
  });
});

describe('restoring a saved lesson', () => {
  it('locks Predict after the first hand-in', () => {
    const html = render({ initialAttempts: 1, initialPrediction: 'more', initialCode: serializeWorksheet(slip) });
    expect(html.match(/<button[^>]*aria-pressed="(true|false)"[^>]*disabled=""/g)?.length).toBe(3);
    expect(html).toContain(traceCopy.en.predictLocked);
  });
  it('a failed hand-in before any hint offers the first difference for hint 1, and shows nothing of it yet', () => {
    const html = render({ initialAttempts: 1, initialPrediction: 'more', initialCode: serializeWorksheet(slip) });
    expect(html).toContain('Hand-in 1: Not yet');
    expect(html).toContain('0 of 1 point');
    expect(html).toMatch(/<button[^>]*aria-describedby="posn-2560-q1-diff-cost"[^>]*>(<svg[\s\S]*?<\/svg>)?Show where my paper first differs — uses hint 1<\/button>/);
    expect(html).toContain(traceCopy.en.diffCost);
    expect(html).not.toContain('id="posn-2560-q1-diff"');
    expect(html).not.toContain('Round 5, column');
    expect(html).not.toContain('First difference');
    expect(tag(html, 'posn-2560-q1-r4-c2')).not.toContain('aria-invalid');
  });
  it('after hint 1 the first difference is in words and the cell is flagged', () => {
    const html = render({ initialAttempts: 1, initialHints: 1, initialPrediction: 'more', initialCode: serializeWorksheet(slip) });
    expect(html).toContain('Round 5, column “line 9 → <code translate="no" lang="en" dir="ltr">sum</code>”: your paper says 22.');
    const cell = tag(html, 'posn-2560-q1-r4-c2');
    expect(cell).toContain('aria-invalid="true"');
    expect(cell).toContain('aria-describedby="posn-2560-q1-diff"');
    expect(html).toContain('id="posn-2560-q1-diff"');
    expect(html).toContain('First difference');
    expect(html).not.toContain(traceCopy.en.diffUnlock);
    expect(html).not.toMatch(/\b121\b/);
  });
  it('after an edit the flag is cleared and the sheet says it changed', () => {
    const edited: Worksheet = { ...slip, answer: '110' };
    const html = render({ initialAttempts: 1, initialHints: 1, initialCode: serializeWorksheet(edited) });
    expect(html).toContain(traceCopy.en.changedSince);
    expect(tag(html, 'posn-2560-q1-r4-c2')).not.toContain('aria-invalid');
  });
  it('a completed lesson shows Explain as review cards: Remember, Rule and example (habits and the example), Words and Try at home', () => {
    const html = render({ initialCompleted: true, initialAttempts: 2 });
    expect(html).toMatch(/<h2[^>]*>Explain<\/h2>/);
    expect(html).toMatch(new RegExp(`data-kind="remember"><h3>[\\s\\S]*?${traceCopy.en.recapTitle}</h3><p>[^<]`));
    expect(html).toContain(`<h3>${traceCopy.en.ruleTitle}</h3><ul class="trace-habits">`);
    expect(html).toContain(`<h4>${traceCopy.en.exampleTitle}</h4><dl class="trace-recap">`);
    expect(html.match(/<ul class="trace-habits">([\s\S]*?)<\/ul>/)?.[1].match(/<li>/g)?.length).toBe(4);
    expect(html.match(/<dl class="trace-recap">([\s\S]*?)<\/dl>/)?.[1].match(/<dt>/g)?.length).toBe(2);
    expect(html).toContain('runs 11 rounds');
    const home = html.match(/data-kind="home">([\s\S]*?)<\/div>/)?.[1];
    expect(home).toContain('change <code translate="no" lang="en" dir="ltr">x&lt;=10</code> to <code translate="no" lang="en" dir="ltr">x&lt;=4</code>');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain(`>${traceCopy.en.termsTitle}</h3>`);
  });
  it('M6b: the review adds the code with its line notes and what the program changed, before Try at home', () => {
    const html = render({ initialCompleted: true, initialAttempts: 2 });
    const notes = html.match(/<ul class="review-notes">([\s\S]*?)<\/ul>/)?.[1] ?? '';
    // Line 8's note is the trap card's own rule, so it is not said twice (Relief M6b minor 3).
    expect(notes).not.toContain('<b>Line 8</b>');
    expect(notes).toContain('<b>Line 10</b>');
    expect(notes).toContain('so this +1 does not reach');
    // The trap's line carries the arrow, as on the trap card.
    const code = html.match(/data-kind="code"><h3>[\s\S]*?<\/ol>/)?.[0] ?? '';
    expect(code.match(/<li[^>]*>/g)!.findIndex(li => li.includes('aria-current="step"')) + (lesson.firstLine ?? 1)).toBe(8);
    // x and y have no value before the loop starts; sum starts at 0. At the end: x 11, y 21 (the last y+1), sum 110.
    const table = html.match(/<table class="review-values"[\s\S]*?<\/table>/)?.[0] ?? '';
    expect(valueRows(table)).toEqual([['x', 'no value yet', '11'], ['y', 'no value yet', '21'], ['sum', '0', '110']]);
    expect(table).toContain('<td><code translate="no" lang="en">110</code></td>');
    const th = renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'th', trace, initialCompleted: true, initialAttempts: 2 }));
    expect(valueRows(th.match(/<table class="review-values"[\s\S]*?<\/table>/)?.[0] ?? '')[0]).toEqual(['x', traceCopy.th.noValue, '11']);
    const at = (mark: string) => html.indexOf(mark);
    // Card 8: the mock's numbered order, then Try at home.
    const order = ['data-kind="remember"', 'data-kind="rule"', 'data-kind="code"', 'data-kind="trap"', 'data-kind="terms"', 'data-kind="home"'].map(at);
    expect(order[0]).toBeGreaterThan(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    // The status region is there before the switch, empty, so a screen reader announces it when it fills.
    expect(html).toMatch(/<p id="[^"]*-before-test" role="status"><\/p>/);
  });
  it('M6b: values are taken before the outer loop, and char 0 shows its escape, not a blank (Relief M6b major 1, minor 2)', async () => {
    const done = async (use: TraceLesson, locale: 'en' | 'th' = 'en') =>
      renderToStaticMarkup(createElement(TracePlayground, { lesson: use, locale, trace: await use.trace(), initialCompleted: true, initialAttempts: 2 }));
    const values = (html: string) => html.match(/<table class="review-values"[\s\S]*?<\/table>/)?.[0] ?? '';
    const q5 = values(await done(posn2566mq5));
    // Q5's table loop is the inner for (line 10): y is set by the outer for, so it had no value before the loops either.
    expect(valueRows(q5)).toEqual([['y', 'no value yet', '6'], ['x', 'no value yet', '7'], ['ch_print', '\\0no letter (0)', 'D']]);
    // Q7's table rows are the if on line 6: x is set by the for on line 4.
    expect(valueRows(values(await done(posn2566mq7)))).toEqual([['x', 'no value yet', '100'], ['sum', '0', '315']]);
    expect(q5).toContain('<code translate="no" lang="en" dir="ltr" aria-hidden="true">\\0</code><span class="trace-sr">no letter (0)</span>');
    expect(valueRows(values(await done(posn2566mq5, 'th'))).at(-1)).toEqual(['ch_print', '\\0ไม่มีตัวอักษร (0)', 'D']);
  });
  it('M6b: a note the trap card says inside a longer sentence is not listed again, in EN and TH (Relief M6b fix minor 1)', async () => {
    for (const locale of ['en', 'th'] as const) {
      const html = renderToStaticMarkup(createElement(TracePlayground, { lesson: posn2566mq7, locale, trace: await posn2566mq7.trace(), initialCompleted: true, initialAttempts: 2 }));
      const notes = html.match(/<ul class="review-notes">([\s\S]*?)<\/ul>/)?.[1] ?? '';
      expect(notes, locale).not.toContain(`<b>${fill(traceCopy[locale].trapLine, { n: 7 })}</b>`);
      expect(notes, locale).toContain(`<b>${fill(traceCopy[locale].trapLine, { n: 6 })}</b>`);
      // The code card's name is its own, not the heading's and not the main code view's.
      expect(html, locale).toContain(`aria-label="${traceCopy[locale].codeNotesLabel}"`);
    }
  });
  it('an old Luau draft (the superseded coin-run lesson) opens the starter sheet', () => {
    const html = render({ initialCode: 'local basket = 0\nfor stop = 0, 3 do\nend\nprint(basket)' });
    expect(html.match(/<th[^>]*scope="row"/g)?.length).toBe(lesson.table.startRows);
    // None of the old draft's code shows (Wun's own drawing in the header has a "basket" part, so test the code itself).
    expect(html).not.toMatch(/local basket|print\(basket\)|>basket</);
  });
});

describe('Thai', () => {
  const english = [
    ...Object.values(traceCopy.en).flatMap(value => (Array.isArray(value) ? value : [value as string])),
    lesson.prompt.en, lesson.predict.en, lesson.notePrompt.en, lesson.source.en, ...lesson.hints.map(hint => hint.en),
  ].flatMap(text => text.split(/\{\w+\}/)).map(part => part.trim()).filter(part => /[A-Za-z]{3}/.test(part) && part.length >= 5);
  const pages = [
    render({ locale: 'th' }),
    render({ locale: 'th', initialAttempts: 1, initialPrediction: 'more', initialCode: serializeWorksheet(slip) }),
    render({ locale: 'th', initialHints: 2, initialAttempts: 1, initialPrediction: 'more', initialCode: serializeWorksheet(slip) }),
    render({ locale: 'th', initialHints: 2, initialAnswerRevealed: true, initialCompleted: true, initialAttempts: 2 }),
  ];
  it('shows no English copy outside code', () => {
    for (const page of pages) {
      const text = prose(page);
      for (const part of english) expect(text).not.toContain(part);
    }
  });
  it('shows no Latin word outside code except the allowed names', () => {
    const allowed = new Set(['MSVC', 'theory', 'pdf', 'Microsoft', 'C', 'XP']);
    for (const page of pages) {
      const words = prose(page).match(/[A-Za-z]+/g) ?? [];
      expect(words.filter(word => !allowed.has(word))).toEqual([]);
    }
  });
  it('sets lang on the player and marks code as not to be translated', () => {
    expect(pages[0]).toMatch(/<div class="trace-player" lang="th"[ >]/);
    expect(pages[0]).toContain('ขั้นที่ 1 จาก 5');
    expect(pages[0]).toContain('จงหาผลลัพธ์จากการทำงานของโปรแกรม');
  });
  it('marks Latin runs inside Thai prose as code, whole expressions included, keeping numbers and brand words as prose', () => {
    const code = (text: string) => thaiPieces(text).filter(piece => piece.code).map(piece => piece.text);
    expect(code('ตอนนี้ y เป็น 1 บรรทัด 8 ทำงาน: y = x*2 และ x เป็น 1 y จะเป็นเท่าไร?')).toEqual(['y', 'y = x*2', 'x', 'y']);
    expect(code('บรรทัด 9: sum = 2 + 4 = 6 แล้ว 3 รอบ')).toEqual(['sum = 2 + 4 = 6']);
    expect(code('เงื่อนไข x <= 20 และ y > -1 เป็นเท็จ printf(" ") พิมพ์')).toEqual(['x <= 20', 'y > -1', 'printf(" ")']);
    expect(code('(theory2560.pdf หน้า 2 ข้อ 1) ด้วย Microsoft C 19.51 ได้ XP และโปรแกรม C นี้ ภาษา C ตั้งค่า')).toEqual(['theory2560.pdf']);
    // A lone C is the language only after ภาษา / โปรแกรม; a letter C stays code like A and B.
    expect(code('str[3] เป็น C และตัวอักษร A, B, C')).toEqual(['str[3]', 'C', 'A', 'B', 'C']);
    expect(code('x เป็น 0, 1, 2 … แล้ว x<=10 จะเป็นเท็จ')).toEqual(['x', 'x<=10']);
  });
});

describe('code inside English prose', () => {
  it('marks the lesson snippets and comparisons on its variables, not ordinary words', () => {
    const words = codeWords(['x<=10', 'y = x*2;', 'y = x*2', 'x', 'y', 'sum', 'printf'], ['x', 'y', 'sum']);
    const code = (text: string) => englishPieces(text, words).filter(piece => piece.code).map(piece => piece.text);
    expect(code('Change x<=10 to x<=4, then y = x*2 runs; printf prints sum for you.')).toEqual(['x<=10', 'x<=4', 'y = x*2', 'printf', 'sum']);
    expect(code('Say yes to extra examples in any year.')).toEqual([]);
  });
});

describe('the learner’s display name (Thai direct address)', () => {
  const named = render({ locale: 'th', learnerName: '  น้องมิว  ', initialHints: 2 });
  const plain = render({ locale: 'th', initialHints: 2 });
  const name = '<span class="trace-name" translate="no">น้องมิว</span>';
  it('addresses the learner by name in the predict question, the hint and the notebook prompt', () => {
    expect(named).toContain(`ก่อนเริ่ม: ${name} คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?`);
    expect(named).toContain(`${name} ลองไล่ช้า ๆ ทีละรอบ`);
    expect(named).toContain(`ครั้งหน้า ${name} จะสังเกตอย่างไร?`);
  });
  it('without a name the sentences read without a pronoun', () => {
    expect(plain).toContain('ก่อนเริ่ม: คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?');
    expect(plain).toContain('บรรทัดไหนคือกับดัก และครั้งหน้าจะสังเกตอย่างไร?');
    expect(plain).not.toContain('trace-name');
    expect(render({ locale: 'th', learnerName: '   ' })).not.toContain('trace-name');
  });
  it('never leaves the slot in any page, and keeps English on "you"', () => {
    for (const page of [named, plain, render({ learnerName: 'Mew' }), render({ locale: 'th', initialCompleted: true, initialAttempts: 1, learnerName: 'น้องมิว' })]) expect(page).not.toContain('{learner}');
    expect(render({ learnerName: 'Mew', initialHints: 1 })).not.toContain('Mew');
  });
  it('treats the name as text: never HTML, and a Latin name does not count as English-only UI text', () => {
    expect(render({ locale: 'th', learnerName: '<b>x</b>' })).toContain('translate="no">&lt;b&gt;x&lt;/b&gt;</span>');
    const words = prose(render({ locale: 'th', learnerName: 'Demo Student Ready', initialHints: 2 })).match(/[A-Za-z]+/g) ?? [];
    expect(words.filter(word => !['MSVC', 'theory', 'pdf', 'Microsoft', 'C', 'XP'].includes(word))).toEqual([]);
  });
});

// Relief's 2 Oct 11:47 and 15:03 reviews, P1: a hand-in focuses the result heading and scrolls the card's top into view
// before the app's next step (finishSlot) arrives, so the step goes right under the score, near the card's top; at the
// card's foot it fell just below the screen edge.
describe('the app’s next step under a passed result', () => {
  const finishSlot = createElement('p', { className: 'synthetic-next-step' }, 'Next lesson (synthetic)');
  const card = (html: string) => html.match(/<section class="trace-result"[\s\S]*?<\/section>/)?.[0] ?? '';
  it('shows it right under the score, near the card’s top, once the lesson is passed', () => {
    const result = card(render({ initialCompleted: true, initialAttempts: 1, initialCode: serializeWorksheet(slip), finishSlot }));
    expect(result).toContain('<p class="synthetic-next-step">Next lesson (synthetic)</p>');
    const at = result.indexOf('synthetic-next-step');
    expect(at, 'after the score').toBeGreaterThan(result.indexOf('class="trace-score"'));
    expect(at, 'before the handed-in answer').toBeLessThan(result.indexOf('class="trace-echo-box"'));
    expect(result.indexOf('class="trace-score"'), 'the score is there').toBeGreaterThan(0);
  });
  it('not under a result while the lesson is not passed, and nothing extra without a slot', () => {
    expect(render({ initialAttempts: 1, initialPrediction: 'more', initialCode: serializeWorksheet(slip), finishSlot })).not.toContain('synthetic-next-step');
    expect(card(render({ initialCompleted: true, initialAttempts: 1, initialCode: serializeWorksheet(slip) }))).not.toContain('synthetic-next-step');
  });
  it('a passed lesson with no hand-in on the sheet (Practise again cleared it): the step stays, once, where the result was', () => {
    const page = render({ initialCompleted: true, initialAttempts: 1, finishSlot });
    expect(card(page), 'no result card').toBe('');
    expect(page).toContain('<div class="trace-finish"><p class="synthetic-next-step">Next lesson (synthetic)</p></div>');
    expect(page.match(/synthetic-next-step/g)).toHaveLength(1);
    // In the panel's deck (the Result tab, where the result was: the Owner 10 Oct 06:43), above the pinned answer box.
    const deck = page.slice(page.indexOf('class="trace-panel"'), page.indexOf('class="trace-answer'));
    expect(deck, 'in the panel deck, before the answer box').toContain('trace-finish');
    expect(deck).toMatch(/id="posn-2560-q1-tool-result" class="trace-tool-panel" role="tabpanel" aria-labelledby="posn-2560-q1-tab-result" tabindex="0">/);
    expect(render({ initialAttempts: 1, finishSlot }), 'not passed: nothing').not.toContain('synthetic-next-step');
  });
});

describe('the overhaul (the Owner, 9 Oct 20:40; audit P1-1, part 2 P1-2)', () => {
  it('opens one hint at a time: with both open, hint 2 shows and hint 1 waits behind its switch (both stay in the page)', () => {
    const page = render({ initialHints: 2 });
    expect(page).toContain('<div class="trace-hint-switch" role="group"');
    expect(page).toMatch(/<div id="posn-2560-q1-hint-0" class="trace-hint" hidden="">/);
    expect(page).toMatch(/<div id="posn-2560-q1-hint-1" class="trace-hint">/);
    // One hint: no switch.
    expect(render({ initialHints: 1 })).not.toContain('trace-hint-switch');
  });
  it('keeps the tools in one deck of tabs, one always open: Hints first, the others until their tab opens them (check 32)', () => {
    const page = render();
    expect(page).toContain('<div class="trace-tools-bar" role="tablist"');
    expect(page).toMatch(/role="tab" id="posn-2560-q1-tab-hints" class="trace-btn trace-tool" aria-selected="true" aria-controls="posn-2560-q1-tool-hints" tabindex="0"/);
    expect(page).toMatch(/<div id="posn-2560-q1-tool-hints" class="trace-tool-panel" role="tabpanel" aria-labelledby="posn-2560-q1-tab-hints" tabindex="0">/);
    for (const tool of ['result', 'jump', 'crack', 'scratch']) {
      expect(page).toMatch(new RegExp(`id="posn-2560-q1-tab-${tool}" class="trace-btn trace-tool" aria-selected="false" aria-controls="posn-2560-q1-tool-${tool}" tabindex="-1"`));
      expect(page).toMatch(new RegExp(`<div id="posn-2560-q1-tool-${tool}" class="trace-tool-panel" role="tabpanel" aria-labelledby="posn-2560-q1-tab-${tool}" tabindex="0" hidden="">`));
    }
    // No result yet: the Result tab says what fills it, with a way to the answer (brief 3.7, check 36).
    const result = page.slice(page.indexOf('id="posn-2560-q1-tool-result"'), page.indexOf('id="posn-2560-q1-tool-jump"'));
    expect(result).toContain('Hand in your answer to see the keeper’s reply.');
    expect(result).toMatch(/<button type="button" class="trace-btn">Go to my answer<\/button>/);
  });
  it('every empty tab has a vignette, one sentence and one enabled action (check 36)', () => {
    const page = render();
    for (const [tool, action] of [['result', 'Go to my answer'], ['run', 'Run my answers'], ['jump', 'Write the next round'], ['crack', 'Go to the table'], ['scratch', 'Start the first line'], ['hints', 'Reveal hint 1 of 2']]) {
      const panel = page.slice(page.indexOf(`id="posn-2560-q1-tool-${tool}"`));
      const empty = panel.slice(panel.indexOf('<div class="trace-empty">'), panel.indexOf('</div>', panel.indexOf('<div class="trace-empty">')));
      expect(empty, tool).toMatch(/<svg class="trace-empty-art"[^>]*width="40" height="40"/);
      expect(empty, tool).toMatch(/<p class="trace-empty-text">/);
      expect(empty, tool).toContain(`<button type="button" class="trace-btn">${action}</button>`);
    }
  });
});

describe('hidden means hidden (a closed tool, the hint not shown)', () => {
  it('the stylesheet never lets a class’s display show a hidden element', async () => {
    const { readFileSync } = await import('node:fs');
    expect(readFileSync(new URL('./trace.css', import.meta.url), 'utf8')).toContain('.trace-player [hidden]{display:none!important}');
  });
});

describe('the line strip keeps one shape (Relief 02:34 P2 9)', () => {
  it('wraps its label in a two-line box and gives its note a fixed height, focused or not', async () => {
    expect(render()).toContain('<span class="trace-strip-label">');
    const { readFileSync } = await import('node:fs');
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.trace-strip-label\{[^}]*-webkit-line-clamp:2;[^}]*height:3em\}/);
    expect(css).toMatch(/\.trace-focus-line \.trace-strip-note\{[^}]*height:3\.4em;/);
  });
});

describe('Jump ahead is never an empty tab (the Owner, 10 Oct 10:30)', () => {
  it('before three rounds are written it says what it needs', () => {
    const page = render();
    const jump = page.slice(page.indexOf('id="posn-2560-q1-tool-jump"'), page.indexOf('id="posn-2560-q1-tool-crack"'));
    expect(jump).toContain('class="trace-jump"');
    expect(jump).toContain('Write at least three rounds in the table first.');
    expect(jump).toMatch(/<button type="button" class="trace-btn">Write the next round<\/button>/);
  });
});

describe('the locked Predict card is never empty (brief B2, check 8)', () => {
  const card = (locale: 'en' | 'th') => renderToStaticMarkup(createElement(PredictCard, {
    t: copyFor(locale, lesson), question: 'q', prediction: 'pass', locked: true, compact: true, firstRef: { current: null }, onPredict: () => undefined }));
  it('folds to one line that says the guess and that it is locked', () => {
    expect(card('en')).toContain('data-folded=""');
    expect(card('en')).toMatch(/<p class="trace-help">Your guess: “[^”<]+” · Locked in<\/p>/);
    expect(card('th')).toMatch(/<p class="trace-help">คำทาย: “[^”<]+” · ล็อกแล้ว<\/p>/);
  });
});

describe('the phone sheet (brief 3.1, check 6)', () => {
  const tools = [{ key: 'hints' as const, label: 'Hints', content: 'h' }, { key: 'jump' as const, label: 'Jump ahead', content: 'j' }];
  const tray = (open: 'hints' | null) => renderToStaticMarkup(createElement(ToolsTray, { id: 'p', title: 'Tools', open, onOpen: () => undefined, tools, sheet: { closeLabel: 'Close', onClose: () => undefined } }));
  it('closed: every panel hidden, the first tab is the one tab stop; open: its panel has Close', () => {
    const closed = tray(null);
    expect(closed.match(/class="trace-tool-panel"[^>]*hidden=""/g)).toHaveLength(2);
    expect(closed).toMatch(/id="p-tab-hints"[^>]*aria-selected="false"[^>]*tabindex="0"/);
    const open = tray('hints');
    expect(open).toContain('data-sheet=""');
    expect(open).toMatch(/<div id="p-tool-hints"[^>]*><button type="button" class="trace-btn trace-sheet-close">[\s\S]*?Close<\/button>h<\/div>/);
  });
});

describe('the guided tour’s anchors (GPT S7 contract)', () => {
  it('five parts once each, the module on the root, every tab, and the first empty box', () => {
    const page = render();
    for (const part of ['game', 'code', 'table', 'tools', 'answer']) expect(page.match(new RegExp(`data-tour="${part}"`, 'g')), part).toHaveLength(1);
    expect(page).toContain('data-tour-module="posn-loops"');
    for (const tab of ['result', 'jump', 'crack', 'scratch', 'hints']) expect(page).toContain(`data-tour-tab="${tab}"`);
    expect(page.match(/data-tour-first-empty="true"/g)).toHaveLength(1);
    expect(page).toMatch(/<input id="posn-2560-q1-r1-c0" data-tour-first-empty="true"/);
  });
});

describe('a focused box clears the sticky headers on a phone (Relief, via GPT 15:38)', () => {
  it('while the game is pinned, the scroll margin uses the measured strip and headers, not a guessed height', () => {
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toContain('.trace-work[data-pinned] .trace-scratch .trace-table input{scroll-margin-top:calc(var(--trace-game-strip) + var(--trace-sticky,132px) + 8px)}');
    expect(css).not.toContain('var(--trace-strip,44px) + 56px');
  });
});

describe('the guided tour is the page’s only introduction (the Owner, 10 Oct 16:43)', () => {
  it('has no "How this page works" disclosure; the question’s instruction stays', () => {
    const page = render();
    expect(page).not.toContain('trace-howto');
    expect(page).not.toContain('How this page works');
    expect(page).toContain('<p class="trace-instruction">');
  });
});
