// The scratch paper (กระดาษทด) under the working table (the Owner, 3 Oct): where it sits, what each line shows, its
// buttons, and that it is saved with the lesson's work, never marked, and cleared by Practise again.
// The fake DOM must load before React DOM (it sets the window React DOM looks for). The course's own (fix round 1, B6).
import { document as page, find, reactProps, removeDom, resetDom, settle } from './scratch-dom.test-helper.ts';
import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import type { LearningEvidence } from '@algorithmics/course-sdk';
import { calcResult, calcSays, canAddCalc, canRemoveCalc, SAY_AFTER, shownRead } from './components/ScratchPaper.tsx';
import { englishPieces, lessonWords, thaiPieces } from './components/Prose.tsx';
import { traceCopy } from './copy.ts';
import { traceLessons } from './lessons.ts';
import { posn2560q1 as lesson } from './lessons/theory2560.ts';
import { readLine } from './scratch-calc.ts';
import { answerChecks } from './sets.ts';
import { TracePlayground, type TracePlaygroundProps } from './TracePlayground.tsx';
import { CALC_LINE, CALC_LINES, emptyWorksheet, lessonLines, parseWorksheet, serializeWorksheet, withCalc } from './trace-core.ts';
import type { TraceResult, Worksheet } from './types.ts';

const trace = await lesson.trace();
const id = lesson.id; const table = lesson.table;
const empty = emptyWorksheet(table);
const render = (extra: Partial<TracePlaygroundProps> = {}) => renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace, ...extra }));
const withLines = (calc: string[], extra: Partial<TracePlaygroundProps> = {}) => render({ initialCode: serializeWorksheet({ ...empty, calc }), ...extra });
const tag = (html: string, at: string) => html.match(new RegExp(`<[a-z]+[^>]*id="${at}"[^>]*>`))?.[0] ?? '';
const output = (html: string, line: number) => html.match(new RegExp(`<output[^>]*id="${id}-calc-${line}-out"[^>]*>([\\s\\S]*?)</output>`)) ?? ['', ''];
const section = (html: string) => html.match(/<section class="trace-calc"[\s\S]*?<\/section>/)?.[0] ?? '';
const tEn = traceCopy.en; const tTh = traceCopy.th;

describe('where the scratch paper sits', () => {
  it.each(['en', 'th'] as const)('inside the middle column, right under the working table, before the answer panel (%s)', locale => {
    const html = render({ locale });
    const work = html.slice(html.indexOf('<div class="trace-work">'), html.indexOf('<div class="trace-panel">'));
    expect(work).toContain('<section class="trace-scratch"');
    // The table's section closes and the scratch paper opens straight after it, as the last thing in the column.
    expect(work).toMatch(/<\/table>[\s\S]*?<\/section><section class="trace-calc" aria-labelledby="posn-2560-q1-calc-title">[\s\S]*<\/section><\/div>$/);
    expect(work.indexOf('class="trace-calc"')).toBeGreaterThan(work.indexOf('class="trace-scratch"'));
    expect(html.match(/class="trace-calc"/g)).toHaveLength(1);
    const t = traceCopy[locale];
    expect(section(html)).toContain(`<h3 id="${id}-calc-title">${t.calcTitle}</h3>`);
    expect(section(html)).toContain(`<p id="${id}-calc-help" class="trace-help">`);
  });
});

describe('the lines', () => {
  it('an empty sheet shows one blank line, named and described for a screen reader, with the add button and no Remove', () => {
    const html = render(); const paper = section(html);
    expect(paper.match(/<input/g)).toHaveLength(1);
    const input = tag(html, `${id}-calc-0`);
    for (const part of ['value=""', `maxLength="${CALC_LINE}"`, 'aria-label="Line 1"', `aria-describedby="${id}-calc-0-out"`, 'spellCheck="false"', 'autoComplete="off"',
      'autoCorrect="off"', 'autoCapitalize="off"', 'enterKeyHint="next"', 'inputMode="text"']) expect(input).toContain(part);
    expect(input).not.toContain('dir=');
    expect(tag(html, `${id}-calc-0-out`)).toBe(`<output id="${id}-calc-0-out" for="${id}-calc-0" aria-live="off" class="trace-calc-out" data-kind="empty">`);
    expect(output(html, 0)[1]).toBe('');
    expect(paper).toContain('<p class="trace-sr" role="status"></p>');
    expect(paper).toMatch(new RegExp(`<button type="button" id="${id}-calc-add" class="trace-btn"><svg[\\s\\S]*?</svg>${tEn.calcAdd}</button>`));
    expect(paper).not.toContain(tEn.calcRemove);
    expect(paper).not.toContain('room for');
  });
  it('Thai names each line in Thai', () => {
    const html = render({ locale: 'th' });
    expect(tag(html, `${id}-calc-0`)).toContain('aria-label="บรรทัดที่ 1"');
    expect(section(html)).toContain(tTh.calcAdd);
  });

  const lines = ['17 % 5', '3 * 4 + 2 = 14', "'A' + 2", 'x goes up 2 each round', '20 / 3 = 6.67', '3 > 2', '1 / 0', '010', 'ผลรวม = 2 + 4 + 6', '17 % 5 =', '2147483647 + 1'];
  it('shows each line’s result at its end: answers, ✓, ✗ with C’s answer, notes, errors (EN)', () => {
    const html = withLines(lines);
    expect(section(html).match(/<input/g)).toHaveLength(lines.length);
    lines.forEach((text, i) => {
      expect(tag(html, `${id}-calc-${i}`)).toContain(`aria-label="Line ${i + 1}"`);
      expect(tag(html, `${id}-calc-${i}`)).toContain(`aria-describedby="${id}-calc-${i}-out"`);
      expect(tag(html, `${id}-calc-${i}-out`)).toContain(`data-kind="${readLine(text).kind}"`);
    });
    const value = (text: string) => `<span translate="no" lang="en" dir="ltr">${text}</span>`;
    expect(output(html, 0)[1]).toBe(value('= 2'));
    // ✓: the check icon, the word for a screen reader; ✗: the x icon, C's answer on screen, the sentence for a screen reader.
    expect(output(html, 1)[0]).toContain('data-right="true"');
    expect(output(html, 1)[1]).toMatch(/^<svg[^>]*class="lucide lucide-check[^"]*"[^>]*aria-hidden="true"[\s\S]*<\/svg><span class="trace-sr">right<\/span>$/);
    expect(output(html, 2)[1]).toBe(value('= 67 &#x27;C&#x27;'));
    expect(output(html, 3)[0]).toContain('data-kind="note"');
    expect(output(html, 3)[1]).toBe('');
    expect(output(html, 4)[0]).toContain('data-right="false"');
    expect(output(html, 4)[1]).toMatch(/^<svg[^>]*class="lucide lucide-x[^"]*"[^>]*aria-hidden="true"[\s\S]*<\/svg><span aria-hidden="true" translate="no" lang="en" dir="ltr">= 6<\/span><span class="trace-sr">not right: C gives 6<\/span>$/);
    expect(output(html, 5)[1]).toBe(`${value('= 1')} (true)`);
    expect(output(html, 6)[1]).toBe('Dividing by 0 gives C no number to work with');
    expect(output(html, 7)[1]).toBe(`${value('= 8')}<small class="trace-calc-note">base 8</small>`);
    expect(output(html, 8)[1]).toBe(value('= 12'));
    expect(output(html, 9)[1]).toBe(value('= 2'));
    expect(output(html, 10)[1]).toBe(`${value('= 2147483648')}<small class="trace-calc-note">outside what an int holds</small>`);
    expect(output(withLines(['3 > 4']), 0)[1]).toBe(`${value('= 0')} (false)`);
  });
  // Fix round 1 (B4): the evaluator's new kinds, and notes beside ✓ and ✗ as beside an answer.
  it('shows times written the school way, -- and ++, ÷ dropping a remainder, and notes on ✓ and ✗ lines (EN)', () => {
    const html = withLines(['3 x 4', '2(3)', '5--3', '99 ÷ 5', '99 ÷ 5 = 19.8', '10 × (10 + 1) ÷ 2 = 55', '8 = 010', '7 / 2']);
    const value = (text: string) => `<span translate="no" lang="en" dir="ltr">${text}</span>`;
    const note = (text: string) => `<small class="trace-calc-note">${text}</small>`;
    expect(output(html, 0)[0]).toContain('data-kind="error"');
    expect(output(html, 0)[1]).toBe('C writes times as *');
    expect(output(html, 1)[1]).toBe(tEn.calcTimesSign);
    expect(output(html, 2)[1]).toBe('C reads -- or ++ as one sign that changes one variable by 1: write it like 5 - -3 or 3 + +4');
    expect(output(html, 3)[1]).toBe(`${value('= 19')}${note('÷ read as C’s /: whole numbers drop the remainder')}`);
    expect(output(html, 4)[0]).toContain('data-right="false"');
    expect(output(html, 4)[1]).toMatch(new RegExp(`<span class="trace-sr">not right: C gives 19</span>${note(tEn.calcWholeDivision).replace(/[/*()]/g, '\\$&')}$`));
    expect(output(html, 5)[1]).toMatch(/^<svg[^>]*lucide-check[\s\S]*<span class="trace-sr">right<\/span>$/);
    expect(output(html, 6)[0]).toContain('data-right="true"');
    expect(output(html, 6)[1]).toMatch(new RegExp(`<span class="trace-sr">right</span>${note('base 8')}$`));
    expect(output(html, 7)[1]).toBe(value('= 3'));
    expect(calcSays(tEn, 5, '99 ÷ 5 = 19.8')).toBe(`Line 5: not right: C gives 19, ${tEn.calcWholeDivision}`);
    expect(calcSays(tEn, 7, '8 = 010')).toBe('Line 7: right, base 8');
    const th = withLines(['3 x 4', '5--3', '99 ÷ 5'], { locale: 'th' });
    expect(output(th, 0)[1]).toBe('ภาษา C ใช้ * เป็นเครื่องหมายคูณ');
    expect(output(th, 1)[1]).toBe(tTh.calcDecrement);
    expect(output(th, 2)[1]).toBe(`${value('= 19')}${note(tTh.calcWholeDivision)}`);
    const prose = section(withLines(['3 x 4', '5--3', '99 ÷ 5', '1 / 0', '7 % 2.0', '09', '2147483647 + 1'], { locale: 'th' }))
      .replace(/<(code|span)\b[^>]*translate="no"[^>]*>[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');
    expect((prose.match(/[A-Za-z]+/g) ?? []).filter(word => word !== 'C')).toEqual([]);
  });
  it('says the same in Thai, with the code in Thai words drawn as code', () => {
    const html = withLines(lines, { locale: 'th' });
    expect(output(html, 1)[1]).toContain('<span class="trace-sr">ถูก</span>');
    expect(output(html, 4)[1]).toContain('<span class="trace-sr">ยังไม่ถูก ภาษา C ได้ 6</span>');
    expect(output(html, 5)[1]).toContain('(จริง)');
    expect(output(html, 6)[1]).toBe('หารด้วย 0 แล้วภาษา C ไม่ได้ตัวเลขที่ใช้คิดต่อ');
    expect(output(html, 7)[1]).toContain('<small class="trace-calc-note">ฐาน 8</small>');
    expect(output(html, 10)[1]).toContain('<small class="trace-calc-note">เกินที่ <code translate="no" lang="en" dir="ltr">int</code> เก็บได้</small>');
    // As TracePlayground.test reads a Thai page: no Latin word outside code but the allowed names.
    const prose = section(html).replace(/<(code|span)\b[^>]*translate="no"[^>]*>[\s\S]*?<\/\1>/g, ' ').replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, ' ').replace(/<[^>]+>/g, ' ');
    expect((prose.match(/[A-Za-z]+/g) ?? []).filter(word => word !== 'C')).toEqual([]);
    expect(output(withLines(["'ab'"], { locale: 'th' }), 0)[1]).toBe('ใส่ตัวอักษรหรือสัญลักษณ์ 1 ตัวใน &#x27; &#x27; เช่น <code translate="no" lang="en" dir="ltr">&#x27;A&#x27;</code>');
  });
  it('the announcer’s words: the line and its result; nothing for a note or an empty line', () => {
    expect(calcSays(tEn, 1, '17 % 5')).toBe('Line 1: = 2');
    expect(calcSays(tEn, 2, '20 / 3 = 6.67')).toBe('Line 2: not right: C gives 6');
    expect(calcSays(tEn, 3, '3 * 4 + 2 = 14')).toBe('Line 3: right');
    expect(calcSays(tEn, 4, '3 > 2')).toBe('Line 4: = 1 (true)');
    expect(calcSays(tEn, 5, '010')).toBe('Line 5: = 8, base 8');
    expect(calcSays(tEn, 6, '7 % 2.0')).toBe('Line 6: % works on int values only (7, not 7.0)');
    expect(calcSays(tTh, 2, '3 * 4 + 2 = 14')).toBe('บรรทัดที่ 2: ถูก');
    for (const text of ['', '   ', 'x goes up 2 each round', 'sum = x + 1']) expect(calcSays(tEn, 1, text)).toBe('');
    expect(calcResult(tEn, { kind: 'error', error: 'shift-range' })).toBe(tEn.calcShiftRange);
  });
});

describe('Add a line and Remove the last line', () => {
  it('rules: add while there is room; remove while there is more than one line and the last is blank', () => {
    expect(canAddCalc([''])).toBe(true);
    expect(canAddCalc(Array(CALC_LINES - 1).fill('1'))).toBe(true);
    expect(canAddCalc(Array(CALC_LINES).fill(''))).toBe(false);
    expect(canRemoveCalc([''])).toBe(false);
    expect(canRemoveCalc(['1', ''])).toBe(true);
    expect(canRemoveCalc(['1', '  '])).toBe(true);
    expect(canRemoveCalc(['', '1'])).toBe(false);
  });
  it('the buttons follow them, and a full paper says how many lines it holds', () => {
    const blankLast = section(withLines(['1 + 1', '']));
    expect(blankLast).toContain(tEn.calcAdd);
    expect(blankLast).toMatch(new RegExp(`<button type="button" class="trace-btn"><svg[\\s\\S]*?</svg>${tEn.calcRemove}</button>`));
    expect(section(withLines(['1 + 1', '2']))).not.toContain(tEn.calcRemove);
    const full = section(withLines(Array.from({ length: CALC_LINES }, (_, i) => (i ? '' : '1'))));
    expect(full.match(/<input/g)).toHaveLength(CALC_LINES);
    expect(full).not.toContain(tEn.calcAdd);
    expect(full).toContain(`<p class="trace-help">The scratch paper has room for ${CALC_LINES} lines.</p>`);
    expect(full).toContain(tEn.calcRemove);
    expect(section(withLines(Array.from({ length: CALC_LINES }, (_, i) => (i ? '' : '1')), { locale: 'th' }))).toContain('<p class="trace-help">กระดาษทดมีที่สำหรับ 12 บรรทัด</p>');
  });
});

describe('saved with the lesson’s work (Worksheet.calc)', () => {
  const draft = (value: Record<string, unknown>) => JSON.stringify({ v: 1, answer: '', rows: empty.rows, last: null, trap: '', watched: false, ...value });
  it('keeps the lines, cleans them, and leaves out a blank paper', () => {
    expect(parseWorksheet(draft({ calc: ['17 % 5', '', 'note'] }), table).calc).toEqual(['17 % 5', '', 'note']);
    const clean = parseWorksheet(draft({ calc: ['ก'.repeat(80), 5, null, ...Array(20).fill('1')] }), table).calc!;
    expect(clean).toHaveLength(CALC_LINES);
    expect(clean.slice(0, 4)).toEqual(['ก'.repeat(CALC_LINE), '', '', '1']);
    for (const calc of [[], [''], ['  ', ''], [5, null], 'x', { 0: 'x' }, null]) expect('calc' in parseWorksheet(draft({ calc }), table), JSON.stringify(calc)).toBe(false);
  });
  it('old drafts and every starter parse exactly as before (no calc key)', () => {
    expect(serializeWorksheet(empty)).not.toContain('calc');
    expect('calc' in parseWorksheet(serializeWorksheet(empty), table)).toBe(false);
    for (const each of traceLessons) {
      expect(each.starter, each.id).not.toContain('calc');
      expect(serializeWorksheet(parseWorksheet(each.starter, each.table)), each.id).toBe(each.starter);
    }
  });
  it('withCalc: one empty line takes the key away again, so the draft is the starter’s bytes', () => {
    expect(withCalc(empty, ['1 + 1'])).toEqual({ ...empty, calc: ['1 + 1'] });
    expect(withCalc(empty, ['', ''])).toEqual({ ...empty, calc: ['', ''] });
    expect(serializeWorksheet(withCalc({ ...empty, calc: ['1'] }, ['']))).toBe(lesson.starter);
  });
});

describe('copy', () => {
  const keys = Object.keys(tEn).filter(key => key.startsWith('calc'));
  const slots = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
  it('every scratch-paper text is in English and Thai, with the same {placeholders}', () => {
    expect(keys.length).toBeGreaterThanOrEqual(19);
    for (const key of keys) {
      const th = (tTh as Record<string, unknown>)[key];
      expect(typeof th, key).toBe('string');
      expect(slots(th as string), key).toEqual(slots((tEn as Record<string, unknown>)[key] as string));
    }
  });
  it('the prose texts draw no lesson’s code by mistake (a lone "a" is a variable in 2566m Q1), and the Thai help no code at all', async () => {
    const prose = ['calcHelp', 'calcOctal', 'calcOverflow', 'calcWholeDivision', 'calcDivideByZero', 'calcModuloDouble', 'calcOctalDigit', 'calcShiftRange', 'calcUnsupported',
      'calcIncomplete', 'calcTimesSign', 'calcDecrement'] as const;
    for (const each of traceLessons) {
      const words = lessonWords(each, await each.trace(), lessonLines(each));
      for (const key of prose) expect(englishPieces(tEn[key], words).filter(piece => piece.code), `${each.id} ${key}`).toEqual([]);
    }
    expect(thaiPieces(tTh.calcHelp).filter(piece => piece.code)).toEqual([]);
  }, 20_000);
});

describe('what a line shows while the learner types (fix round 1, B1)', () => {
  // Recheck, 3 Oct: a reason shown on the keystroke made the row grow and shrink as it wrapped (5--3, 08).
  it('a reason waits for the pause; an answer, a check, a note and a blank line show at once', () => {
    const incomplete = readLine('17 %'); const answer = readLine('17 % 5');
    expect(incomplete).toEqual({ kind: 'error', error: 'incomplete' });
    for (const error of [incomplete, readLine('1 / 0'), readLine('5--3'), readLine('08')]) {
      expect(error.kind).toBe('error');
      expect(shownRead(error, true)).toBeNull();
      expect(shownRead(error, false)).toBe(error);
    }
    for (const read of [answer, readLine('3 * 4 = 13'), readLine('3 * 4 = 12'), readLine('note'), readLine('')]) expect(shownRead(read, true)).toBe(read);
  });
  // The stylesheet's part of a steady line (no browser here, so the rules themselves are pinned).
  it('every line has the same fixed result column, and on a phone an empty result keeps its row', () => {
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = (selector: string) => [...css.matchAll(new RegExp(`(?:^|[}\\s])${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\{([^}]*)\\}`, 'g'))].map(match => match[1]);
    const [wide, narrow] = rules('.trace-calc-lines li');
    // A width from the paper's own width only (never "auto", which follows what a result needs and moves the inputs).
    expect(wide).toMatch(/grid-template-columns:2\.5ch minmax\(0,1fr\) min\(\d+rem,\d+%\);/);
    expect(narrow).toMatch(/grid-template-columns:2\.5ch minmax\(0,1fr\);/);
    const [out, phoneOut] = rules('.trace-calc-out');
    expect(out).toContain('min-width:0;');
    expect(out).not.toMatch(/max-width/);
    expect(phoneOut).toMatch(/min-height:\d+px/);
    expect(css).toMatch(/@container \(max-width:419px\)\{\s*\.trace-calc-lines li/);
    expect(css).not.toMatch(/\.trace-calc-out:empty/);
  });
  it('the player tests use the course’s own fake DOM, not the apps/web one (fix round 1, B6)', () => {
    expect(readFileSync(new URL('./scratch-paper.test.ts', import.meta.url), 'utf8')).not.toMatch(/from '[^']*apps\/web/);
  });
});

// The player in a small fake DOM: typing in a line saves the draft through onProgress, as the table does.
describe('in the player', () => {
  let root: Root | null = null;
  afterEach(async () => { await act(async () => root?.unmount()); root = null; resetDom(); });
  afterAll(removeDom);
  const byId = (at: string) => find(element => element.getAttribute('id') === at);
  const button = (text: string) => find(element => element.tagName === 'BUTTON' && element.textContent === text);
  const inputs = () => { const out: string[] = []; for (let i = 0; byId(`${id}-calc-${i}`); i++) out.push(reactProps(byId(`${id}-calc-${i}`)).value); return out; };
  const status = () => find(element => element.getAttribute('role') === 'status' && element.getAttribute('class') === 'trace-sr')!.textContent;
  const focused = () => page.activeElement?.getAttribute('id');
  const mount = async (extra: Partial<TracePlaygroundProps>) => {
    root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
    await act(async () => { root!.render(createElement(TracePlayground, { lesson, locale: 'en', trace, ...extra })); await settle(); });
  };
  const mountLines = (calc: string[], extra: Partial<TracePlaygroundProps> = {}) => mount({ initialCode: serializeWorksheet({ ...empty, calc }), ...extra });
  const type = async (at: string, value: string) => act(async () => { reactProps(byId(at)).onChange({ target: { value } }); await settle(); });
  // Enter as React hands it over; isComposing is a Thai (or other) keyboard's Enter that ends a composition.
  const enter = async (at: string, isComposing = false) => {
    const prevented = vi.fn();
    await act(async () => { reactProps(byId(at)).onKeyDown({ key: 'Enter', preventDefault: prevented, nativeEvent: { isComposing } }); await settle(); });
    return prevented;
  };
  const blur = async (at: string) => act(async () => { reactProps(byId(at)).onBlur(); await settle(); });
  const pause = async () => act(async () => { await new Promise(resolve => setTimeout(resolve, SAY_AFTER + 50)); });
  const click = async (text: string) => act(async () => { reactProps(button(text)).onClick({ preventDefault() {} }); await settle(); });
  const saved = (onProgress: ReturnType<typeof vi.fn>) => JSON.parse(onProgress.mock.calls.at(-1)![0].code) as Worksheet;

  it('typing saves the line in the draft and shows its answer; the announcer says it after a pause; Enter adds and focuses a line', async () => {
    const onProgress = vi.fn();
    await mount({ onProgress });
    await type(`${id}-calc-0`, '17 % 5');
    expect(saved(onProgress).calc).toEqual(['17 % 5']);
    expect(byId(`${id}-calc-0-out`)!.textContent).toBe('= 2');
    expect(status()).toBe('');
    await pause();
    expect(status()).toBe('Line 1: = 2');
    await blur(`${id}-calc-0`);
    expect(status()).toBe('');
    await enter(`${id}-calc-0`);
    expect(saved(onProgress).calc).toEqual(['17 % 5', '']);
    expect(focused()).toBe(`${id}-calc-1`);
    await click(tEn.calcRemove);
    expect(saved(onProgress).calc).toEqual(['17 % 5']);
    expect(focused()).toBe(`${id}-calc-0`);
    await click(tEn.calcAdd);
    expect(focused()).toBe(`${id}-calc-1`);
    // Back to one empty line: the draft is the starter again.
    await click(tEn.calcRemove);
    await type(`${id}-calc-0`, '');
    expect(onProgress.mock.calls.at(-1)![0].code).toBe(lesson.starter);
  });

  it('B1: a half-typed calculation shows "not finished" only after the pause or on leaving the line, never while typing', async () => {
    await mount({});
    const out = () => byId(`${id}-calc-0-out`)!;
    await type(`${id}-calc-0`, '17 %');
    expect(out().getAttribute('data-kind')).toBe('typing');
    expect(out().textContent).toBe('');
    await pause();
    expect(out().getAttribute('data-kind')).toBe('error');
    expect(out().textContent).toBe(tEn.calcIncomplete);
    expect(status()).toBe(`Line 1: ${tEn.calcIncomplete}`);
    // Typing again hides it until the next pause; leaving the line shows it (and says it) at once.
    await type(`${id}-calc-0`, '17 % (');
    expect(out().textContent).toBe('');
    await blur(`${id}-calc-0`);
    expect(out().textContent).toBe(tEn.calcIncomplete);
    expect(status()).toBe(`Line 1: ${tEn.calcIncomplete}`);
    // Only the line being typed in waits: another line's "not finished" stays.
    await enter(`${id}-calc-0`);
    await type(`${id}-calc-1`, '2 +');
    expect(out().textContent).toBe(tEn.calcIncomplete);
    expect(byId(`${id}-calc-1-out`)!.textContent).toBe('');
  });

  it.each([['en', 'Line 1: = 2', 'Line 2: = 12'], ['th', 'บรรทัดที่ 1: = 2', 'บรรทัดที่ 2: = 12']] as const)(
    'B2: Enter right after typing says the result at once, then moves on; the blur that move causes keeps it (%s)', async (locale, first, second) => {
      await mount({ locale });
      await type(`${id}-calc-0`, '17 % 5');
      expect(status()).toBe('');
      await enter(`${id}-calc-0`);
      expect(status()).toBe(first);
      expect(focused()).toBe(`${id}-calc-1`);
      // The browser blurs line 1 as the focus moves: what Enter said stays, and the cancelled pause says nothing later.
      await blur(`${id}-calc-0`);
      expect(status()).toBe(first);
      await pause();
      expect(status()).toBe(first);
      // A later blur with nothing waiting clears it.
      await blur(`${id}-calc-1`);
      expect(status()).toBe('');
      // Leaving a line typed in says its result at once too, and only once.
      await type(`${id}-calc-1`, '3 * 4');
      await blur(`${id}-calc-1`);
      expect(status()).toBe(second);
      await pause();
      expect(status()).toBe(second);
    });

  it('B5: Enter on a middle line moves the focus and adds nothing; on the last of CALC_LINES it changes nothing; not while composing', async () => {
    const onProgress = vi.fn();
    await mountLines(['1 + 1', '2 + 2', '3 + 3'], { onProgress });
    expect(await enter(`${id}-calc-1`)).toHaveBeenCalledTimes(1);
    expect(focused()).toBe(`${id}-calc-2`);
    expect(inputs()).toEqual(['1 + 1', '2 + 2', '3 + 3']);
    expect(onProgress).not.toHaveBeenCalled();
    expect(status()).toBe('Line 2: = 4');
    // The Enter that ends a composition is not a new line, and says nothing.
    expect(await enter(`${id}-calc-2`, true)).not.toHaveBeenCalled();
    expect(focused()).toBe(`${id}-calc-2`);
    expect(inputs()).toHaveLength(3);
    expect(status()).toBe('Line 2: = 4');
    await act(async () => root?.unmount()); root = null; resetDom();
    const full = Array.from({ length: CALC_LINES }, (_, i) => `${i} + 1`);
    await mountLines(full, { onProgress });
    byId(`${id}-calc-${CALC_LINES - 1}`)!.focus();
    await enter(`${id}-calc-${CALC_LINES - 1}`);
    expect(inputs()).toEqual(full);
    expect(focused()).toBe(`${id}-calc-${CALC_LINES - 1}`);
    expect(onProgress).not.toHaveBeenCalled();
    expect(status()).toBe(`Line ${CALC_LINES}: = ${CALC_LINES}`);
    // The focus did not move, so leaving the line later clears what Enter said.
    await blur(`${id}-calc-${CALC_LINES - 1}`);
    expect(status()).toBe('');
  });

  it('B5: a Remove that leaves Remove on screen keeps the focus on it; the one that takes it away moves it to the last line', async () => {
    await mountLines(['1', '', '']);
    const remove = () => button(tEn.calcRemove)!;
    remove().focus();
    await click(tEn.calcRemove);
    expect(inputs()).toEqual(['1', '']);
    expect(page.activeElement).toBe(remove());
    await click(tEn.calcRemove);
    expect(inputs()).toEqual(['1']);
    expect(button(tEn.calcRemove)).toBeNull();
    expect(focused()).toBe(`${id}-calc-0`);
  });

  it('a hand-in keeps the lines in the draft but marks only the answer; `last` has no calc; Practise again clears the paper', async () => {
    const onProgress = vi.fn(); const runs: LearningEvidence<TraceResult>[] = [];
    await mount({ onProgress, initialPrediction: 'pass', onRun: evidence => { runs.push(evidence); } });
    await type(`${id}-calc-0`, '7 / 2 = 3.5');
    await type(`${id}-answer`, '110');
    await click(tEn.handIn);
    expect(runs).toHaveLength(1);
    const handed = JSON.parse(runs[0].code) as Worksheet;
    expect(handed.calc).toEqual(['7 / 2 = 3.5']);
    expect(handed.last).toEqual({ answer: '110', rows: handed.rows });
    expect(runs[0].passed).toBe(true);
    expect(runs[0].checks.map(check => check.id)).toEqual(answerChecks(lesson, trace).map(check => check.id));
    // Editing the paper after a hand-in is not a change to the handed-in work.
    await type(`${id}-calc-0`, '7 / 2 = 3');
    expect(saved(onProgress).calc).toEqual(['7 / 2 = 3']);
    expect(page.body.textContent).not.toContain(tEn.changedSince);
    await click(tEn.practiseAgain);
    await click(tEn.confirmPractiseYes);
    expect(saved(onProgress)).toEqual({ ...empty, watched: false });
    expect('calc' in saved(onProgress)).toBe(false);
    expect(reactProps(byId(`${id}-calc-0`)).value).toBe('');
    expect(find(element => element.tagName === 'INPUT' && (element.getAttribute('id') ?? '').startsWith(`${id}-calc-1`))).toBeNull();
  });
});
