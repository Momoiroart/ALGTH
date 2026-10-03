// The scratch paper (กระดาษทด) under the working table (the Owner, 3 Oct): where it sits, what each line shows, its
// buttons, and that it is saved with the lesson's work, never marked, and cleared by Practise again.
// The fake DOM must load before React DOM (it sets the window React DOM looks for).
import { dom, find, reactProps, removeDom, resetDom, settle } from '../../../apps/web/src/features/operations/payDialogTestDom';
import { act, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import type { LearningEvidence } from '@algorithmics/course-sdk';
import { calcResult, calcSays, canAddCalc, canRemoveCalc, SAY_AFTER } from './components/ScratchPaper.tsx';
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
    expect(output(html, 6)[1]).toBe('C cannot divide by 0');
    expect(output(html, 7)[1]).toBe(`${value('= 8')}<small class="trace-calc-note">base 8</small>`);
    expect(output(html, 8)[1]).toBe(value('= 12'));
    expect(output(html, 9)[1]).toBe(value('= 2'));
    expect(output(html, 10)[1]).toBe(`${value('= 2147483648')}<small class="trace-calc-note">too big for an int</small>`);
    expect(output(withLines(['3 > 4']), 0)[1]).toBe(`${value('= 0')} (false)`);
  });
  it('says the same in Thai, with the code in Thai words drawn as code', () => {
    const html = withLines(lines, { locale: 'th' });
    expect(output(html, 1)[1]).toContain('<span class="trace-sr">ถูก</span>');
    expect(output(html, 4)[1]).toContain('<span class="trace-sr">ยังไม่ถูก ภาษา C ได้ 6</span>');
    expect(output(html, 5)[1]).toContain('(จริง)');
    expect(output(html, 6)[1]).toBe('ภาษา C หารด้วย 0 ไม่ได้');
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
    expect(calcSays(tEn, 6, '7 % 2.0')).toBe('Line 6: % needs whole numbers in C');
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
    const prose = ['calcHelp', 'calcOctal', 'calcOverflow', 'calcDivideByZero', 'calcModuloDouble', 'calcOctalDigit', 'calcShiftRange', 'calcUnsupported', 'calcIncomplete'] as const;
    for (const each of traceLessons) {
      const words = lessonWords(each, await each.trace(), lessonLines(each));
      for (const key of prose) expect(englishPieces(tEn[key], words).filter(piece => piece.code), `${each.id} ${key}`).toEqual([]);
    }
    expect(thaiPieces(tTh.calcHelp).filter(piece => piece.code)).toEqual([]);
  }, 20_000);
});

// The player in a small fake DOM: typing in a line saves the draft through onProgress, as the table does.
describe('in the player', () => {
  type Proto = Record<string, unknown>;
  const proto = dom.FakeElement.prototype as unknown as Proto;
  Object.assign(proto, { querySelector: () => null, closest: () => null, scrollIntoView() {}, getBoundingClientRect: () => ({ top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }) });
  (dom.document as unknown as Proto).getElementById = (at: string) => find(element => element.getAttribute('id') === at);
  let root: Root | null = null;
  afterEach(async () => { await act(async () => root?.unmount()); root = null; resetDom(); });
  afterAll(removeDom);
  const byId = (at: string) => find(element => element.getAttribute('id') === at);
  const button = (text: string) => find(element => element.tagName === 'BUTTON' && element.textContent === text);
  const mount = async (extra: Partial<TracePlaygroundProps>) => {
    root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    await act(async () => { root!.render(createElement(TracePlayground, { lesson, locale: 'en', trace, ...extra })); await settle(); });
  };
  const type = async (at: string, value: string) => act(async () => { reactProps(byId(at)).onChange({ target: { value } }); await settle(); });
  const enter = async (at: string) => act(async () => { reactProps(byId(at)).onKeyDown({ key: 'Enter', preventDefault() {}, nativeEvent: { isComposing: false } }); await settle(); });
  const click = async (text: string) => act(async () => { reactProps(button(text)).onClick({ preventDefault() {} }); await settle(); });
  const saved = (onProgress: ReturnType<typeof vi.fn>) => JSON.parse(onProgress.mock.calls.at(-1)![0].code) as Worksheet;

  it('typing saves the line in the draft and shows its answer; the announcer says it after a pause; Enter adds and focuses a line', async () => {
    const onProgress = vi.fn();
    await mount({ onProgress });
    await type(`${id}-calc-0`, '17 % 5');
    expect(saved(onProgress).calc).toEqual(['17 % 5']);
    expect(byId(`${id}-calc-0-out`)!.textContent).toBe('= 2');
    const status = find(element => element.getAttribute('role') === 'status' && element.getAttribute('class') === 'trace-sr')!;
    expect(status.textContent).toBe('');
    await act(async () => { await new Promise(resolve => setTimeout(resolve, SAY_AFTER + 50)); });
    expect(status.textContent).toBe('Line 1: = 2');
    await act(async () => { reactProps(byId(`${id}-calc-0`)).onBlur(); await settle(); });
    expect(status.textContent).toBe('');
    await enter(`${id}-calc-0`);
    expect(saved(onProgress).calc).toEqual(['17 % 5', '']);
    expect(dom.document.activeElement?.getAttribute('id')).toBe(`${id}-calc-1`);
    await click(tEn.calcRemove);
    expect(saved(onProgress).calc).toEqual(['17 % 5']);
    expect(dom.document.activeElement?.getAttribute('id')).toBe(`${id}-calc-0`);
    await click(tEn.calcAdd);
    expect(dom.document.activeElement?.getAttribute('id')).toBe(`${id}-calc-1`);
    // Back to one empty line: the draft is the starter again.
    await click(tEn.calcRemove);
    await type(`${id}-calc-0`, '');
    expect(onProgress.mock.calls.at(-1)![0].code).toBe(lesson.starter);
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
    expect(dom.document.body.textContent).not.toContain(tEn.changedSince);
    await click(tEn.practiseAgain);
    await click(tEn.confirmPractiseYes);
    expect(saved(onProgress)).toEqual({ ...empty, watched: false });
    expect('calc' in saved(onProgress)).toBe(false);
    expect(reactProps(byId(`${id}-calc-0`)).value).toBe('');
    expect(find(element => element.tagName === 'INPUT' && (element.getAttribute('id') ?? '').startsWith(`${id}-calc-1`))).toBeNull();
  });
});
