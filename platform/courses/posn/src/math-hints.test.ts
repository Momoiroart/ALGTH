// The Owner's math hints (3 Oct: "Full solution in hint 2"): each hint has numbered math steps under its sentence. Hint
// 1's give the idea, rule or formula and never the answer; hint 2's are the full solution, ending with the run's answer.
// Every result in them is filled from the compiled run, and every equation in them holds.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { boxed, numberAnswer } from './box.ts';
import { traceCopy } from './copy.ts';
import { traceLessons } from './lessons.ts';
import { answerFacts, expectedSets, setText } from './sets.ts';
import { TracePlayground } from './TracePlayground.tsx';
import { deriveRounds, fill, lessonLines, lines, show, states, traceFacts } from './trace-core.ts';
import type { Copy, Locale } from './types.ts';

const all = await Promise.all(traceLessons.map(async raw => {
  const original = await raw.trace(); const { lesson, trace } = boxed(raw, original);
  const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson));
  const facts: Record<string, string | number> = { ...traceFacts(trace, rounds, lesson.table), ...answerFacts(raw, original) };
  const steps = (k: 0 | 1, locale: Locale) => (raw.hints[k].math ?? []).map(step => fill(step[locale], facts));
  return { raw, original, facts, steps };
}));
/** Every lesson, done in three reviewed batches by topic module (the Owner, 3 Oct): Loops 1-16, Nested loops 17-26, then
 * Nested loops 27-36 and Arrays and strings 37. */
const done = all;
/** The text as a whole word or number (not part of a longer one). */
const word = (text: string) => new RegExp(`(^|[^\\w])${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\w]|$)`);
const decode = (text: string) => text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');

/** trace.css's white-space rules that the model in `keeps` follows: each must stay in the stylesheet. */
const KEPT = ['.trace-worked>p,.trace-say p,.trace-math li{white-space:pre-wrap}', '.trace-echo.trace-echo-parts,.trace-output.trace-worked-parts{list-style:none;white-space:normal;',
  '.trace-preview code{white-space:pre-wrap}', '.trace-screen{', '.trace-sr,.trace-skip:not(:focus){'];
type Element = { tag: string; classes: string[] };
/** Whether text in the innermost element of `path` keeps its spaces (white-space pre or pre-wrap), as trace.css sets it. */
function keeps(path: Element[]): boolean {
  for (let i = path.length - 1; i >= 0; i--) {
    const { tag, classes } = path[i]; const has = (name: string) => classes.includes(name);
    const above = (name: string) => path.slice(0, i).some(element => element.classes.includes(name));
    if (tag === 'pre' || tag === 'textarea') return true;
    if ((has('trace-output') && has('trace-worked-parts')) || (has('trace-echo') && has('trace-echo-parts'))) return false;
    if (has('trace-output') || has('trace-echo') || has('trace-code-lines') || has('trace-screen')) return true;
    if (has('trace-sr') || has('trace-skip') || has('trace-ctl-label')) return false;
    if (tag === 'p' && (path[i - 1]?.classes.includes('trace-worked') || above('trace-say'))) return true;
    if (tag === 'li' && above('trace-math')) return true;
    if (tag === 'code' && above('trace-preview')) return true;
    // Crack the pattern's code band keeps a printf's spaces, as the code box does (Relief's review of 7b4cb18c).
    if (tag === 'code' && above('trace-crack-code')) return true;
  }
  return false;
}
const INLINE = /^(a|abbr|b|code|em|i|kbd|label|mark|small|span|strong|sub|sup)$/;
const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;
/** The page's text as a browser shows it: tags dropped, entities read, runs of spaces collapsed except where kept. */
export function shown(html: string): string {
  const path: Element[] = []; let out = '';
  for (const [, close, name, attrs, text] of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*)>|([^<]+)/g)) {
    if (text !== undefined) { out += keeps(path) ? decode(text) : decode(text).replace(/\s+/g, ' '); continue; }
    const tag = name.toLowerCase();
    if (!INLINE.test(tag)) out += '\n';
    if (close) { path.pop(); continue; }
    if (!VOID.test(tag) && !attrs.trimEnd().endsWith('/')) path.push({ tag, classes: /\bclass="([^"]*)"/.exec(attrs)?.[1].split(/\s+/) ?? [] });
  }
  return out;
}
/** Every rule (its selector list and body, comments dropped) of every stylesheet a page can load: under apps/web/src and
 * each package's and course's src, paths from platform/. */
function stylesheetRules() {
  const platform = new URL('../../../', import.meta.url);
  const roots = ['apps/web/src/', ...['packages', 'courses'].flatMap(group => readdirSync(new URL(`${group}/`, platform), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && existsSync(new URL(`${group}/${entry.name}/src/`, platform))).map(entry => `${group}/${entry.name}/src/`))];
  return roots.flatMap(root => readdirSync(new URL(root, platform), { recursive: true }).map(file => root + String(file).replace(/\\/g, '/'))).filter(file => file.endsWith('.css'))
    .flatMap(file => [...readFileSync(new URL(file, platform), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}@;]+)\{([^{}]*)\}/g)]
      .map(match => ({ file, selector: match[1].trim().replace(/\s+/g, ' '), body: match[2] })));
}
/** Without "line 11" and the like: a wrong number answer that is also a line number is not that answer. */
const refs = (text: string) => text.replace(/\b[Ll]ines? \d+(?:\s*(?:–|-|to|and|or)\s*\d+)*/g, '').replace(/บรรทัด(?:ที่)?\s*\d+(?:\s*(?:–|-|ถึง|และ|หรือ)\s*\d+)*/g, '');

/** What a lesson's answer is, as text: each printed line, the number, each part's set, each part's value, the boxes. */
function answerTexts({ raw, original, facts }: (typeof all)[number]): string[] {
  const answer = raw.answer;
  if (!answer) return lines(original.stdout, raw.spacing).map(line => line.trim());
  if (answer.kind === 'sets') return expectedSets(answer, original).map(setText);
  // E21: the first box's value and the step the two boxes make ("ch = 'B'", "j − m = 1").
  if (answer.kind === 'boxes') {
    const first = (raw.boxes ?? []).findIndex(box => box.var === answer.first);
    return [`${answer.first} = ${facts[`box${first + 1}`]}`, `${answer.step[0]} − ${answer.step[1]} = ${facts.step}`];
  }
  const value = numberAnswer(raw, original);
  if (value !== null) return [String(value)];
  return Object.entries(facts).filter(([key]) => /^(part|row)\d+$/.test(key)).map(([, value]) => String(value));
}

/**
 * A run "a + b + … + z" of whole numbers with an even, non-zero step, written out in full ("0 + 1 + … + 10" is the eleven
 * terms; "20 + 18 + … + 2" goes down). A run it cannot write out ("5 + 5 + … + 5") keeps its "…".
 */
function expandRuns(text: string): string {
  return text.replace(/(-?\d+) \+ (-?\d+) \+ … \+ (-?\d+)/g, (run, a: string, b: string, z: string) => {
    const [first, second, last] = [Number(a), Number(b), Number(z)]; const step = second - first; const count = (last - first) / step;
    return step && Number.isInteger(count) && count >= 1 && count <= 10000 ? Array.from({ length: count + 1 }, (_, k) => first + k * step).join(' + ') : run;
  });
}
/**
 * The value of an arithmetic expression as the steps write it, or null: numbers, + − - × ÷ * / %, brackets and the runs
 * expandRuns writes out. As C reads it, / truncates toward 0 and % keeps the dividend's sign; ÷ is the math sign, exact.
 */
export function evaluate(expression: string): number | null {
  // A sentence's full stop is not part of the number ("= 55.").
  const text = expandRuns(expression.trim().replace(/\.$/, '').replace(/[−–]/g, '-'));
  if (!/\d/.test(text) || !/^[\d\s+\-*/%().×÷]+$/.test(text)) return null;
  let at = 0;
  const peek = () => { while (text[at] === ' ') at++; return text[at]; };
  const factor = (): number | null => {
    const char = peek();
    if (char === '-' || char === '+') { at++; const value = factor(); return value === null ? null : char === '-' ? -value : value; }
    if (char === '(') { at++; const value = sum(); if (peek() !== ')') return null; at++; return value; }
    const number = /^\d+(?:\.\d+)?/.exec(text.slice(at)); if (!number) return null;
    at += number[0].length; return Number(number[0]);
  };
  const product = (): number | null => {
    let value = factor();
    for (let char = peek(); value !== null && char && '*×/÷%'.includes(char); char = peek()) {
      at++; const right = factor(); if (right === null) return null;
      if (char === '*' || char === '×') value *= right;
      else if (right === 0) return null;
      else value = char === '÷' ? value / right : char === '/' ? Math.trunc(value / right) : value % right;
    }
    return value;
  };
  const sum = (): number | null => {
    let value = product();
    for (let char = peek(); value !== null && (char === '+' || char === '-'); char = peek()) {
      at++; const right = product(); if (right === null) return null;
      value = char === '+' ? value + right : value - right;
    }
    return value;
  };
  const value = sum();
  return value !== null && peek() === undefined && Number.isFinite(value) ? value : null;
}
const ARITH = /[\d\s+\-−–×÷*/%().…]/;
/**
 * Each `a = b` in a step whose sides are both arithmetic: the expression right before a lone '=' and the one right after
 * it, stopping at a bracket the side does not close or open itself. A run is part of its side ("0 + 1 + … + 10",
 * written out by expandRuns). A side glued to a word ("ch1 = …" would read 1) is a fragment, and is skipped; so is one
 * that does not evaluate ("= 7 × k", a run with no even step).
 */
export function equations(step: string): [string, string][] {
  const text = step.replace(/'(.)'/g, (_, char: string) => String(char.charCodeAt(0)));
  const parts = text.split(/(?<![=<>!])=(?!=)/);
  const out: [string, string][] = [];
  for (let k = 0; k + 1 < parts.length; k++) {
    const left = parts[k]; const right = parts[k + 1];
    // Scanning out from the '=', a bracket that the side never closes ends it: "67 (−2%5 = …" gives 67 to the '=' before.
    let s = left.length; const closes: number[] = [];
    while (s > 0 && ARITH.test(left[s - 1])) {
      const char = left[s - 1];
      if (char === ')') closes.push(s - 1); else if (char === '(') { if (!closes.length) break; closes.pop(); }
      s--;
    }
    if (closes.length) s = closes[0] + 1;
    let e = 0; const opens: number[] = [];
    while (e < right.length && ARITH.test(right[e])) {
      const char = right[e];
      if (char === '(') opens.push(e); else if (char === ')') { if (!opens.length) break; opens.pop(); }
      e++;
    }
    if (opens.length) e = opens[0];
    const glued = (char: string | undefined, beside: string | undefined) => !!char && /\w/.test(char) && beside !== undefined && beside !== ' ';
    const nearBefore = left.slice(0, s).trimEnd().at(-1); const nearAfter = right.slice(e).trimStart()[0];
    if (nearBefore === '…' || nearAfter === '…' || glued(left[s - 1], left[s]) || glued(right[e], right[e - 1])) continue;
    const a = left.slice(s).trim(); const b = right.slice(0, e).trim();
    if (/\d/.test(a) && /\d/.test(b)) out.push([a, b]);
  }
  return out;
}

describe('the math under each hint (the Owner, 3 Oct)', () => {
  it('every lesson has steps under both hints, in both languages, with every {slot} filled', () => {
    expect(done.length).toBe(38);
    expect([...new Set(done.map(({ raw }) => raw.module))].sort()).toEqual(['posn-arrays-strings', 'posn-loops', 'posn-nested-loops', 'posn-py-loops']);
    for (const { raw, steps, facts } of done) {
      expect([raw.hints[0].math?.length ?? 0, raw.hints[1].math?.length ?? 0].map(n => n >= 1), raw.id).toEqual([true, true]);
      expect(raw.hints[1].math!.length, raw.id).toBeGreaterThanOrEqual(2);
      for (const hint of raw.hints) for (const step of hint.math ?? []) expect([step.en.trim().length > 0, step.th.trim().length > 0], raw.id).toEqual([true, true]);
      // A slot is {name} with a small first letter; a set such as {Q} is part of the answer.
      for (const locale of ['en', 'th'] as const) for (const k of [0, 1] as const) for (const step of steps(k, locale)) expect(step, raw.id).not.toMatch(/\{[a-z]\w*\}/);
      // And it names a fact the run has: an empty one ('', undefined, NaN, or the strings "NaN", "null", "undefined") would
      // fill nothing or a word (Relief's 11:42 and 13:20 P3s).
      for (const hint of raw.hints) for (const step of hint.math ?? []) for (const locale of ['en', 'th'] as const) for (const [, name] of step[locale].matchAll(/\{([a-z]\w*)\}/g)) {
        const value = facts[name];
        expect(value === undefined || value === '' || (typeof value === 'number' && Number.isNaN(value)) || /^\s*(?:NaN|null|undefined)\s*$/.test(String(value)), `${raw.id}: {${name}}`).toBe(false);
      }
    }
  });
  it('no step has a pronoun or a {learner}, in any lesson (2560 Q1 too), and every Thai step is Thai: its English words are the code’s or the output’s (Relief’s 11:42 P3)', () => {
    for (const { raw, facts } of all) {
      // The code's names, the output's words, and a product's names as the paper writes them (2566m Q1's AB).
      const named = raw.answer?.kind === 'product' ? [raw.answer.name.en, raw.answer.left.name, raw.answer.right.name] : [];
      const known = new Set([...[...lessonLines(raw).join(' ').matchAll(/[A-Za-z_]\w*/g), ...String(facts.output).matchAll(/[A-Za-z]+/g)].map(match => match[0]), ...named]);
      for (const hint of raw.hints) for (const step of hint.math ?? []) {
        expect([step.en, step.th].some(text => text.includes('{learner}')), raw.id).toBe(false);
        expect(step.th, raw.id).not.toMatch(/คุณ|เธอ|นักเรียน|หนู|มัน/);
        const english = [...fill(step.th, facts).replace(/'.'/g, '').matchAll(/[A-Za-z_]\w*/g)].map(match => match[0]).filter(name => /[A-Za-z]{2}/.test(name) && !known.has(name));
        expect(english, `${raw.id}: ${step.th}`).toEqual([]);
      }
    }
  });
  it('hint 2’s steps are the full solution: they end with the run’s answer (EN and TH)', () => {
    for (const lesson of done) for (const locale of ['en', 'th'] as const) {
      const solution = lesson.steps(1, locale).join('\n');
      const answer = lesson.raw.answer;
      // An exact-spacing output (2563 Q3) as printed, row by row, a · for each space (Relief's 12:12 P2).
      if (!answer && lesson.raw.spacing === 'exact') for (const line of lines(lesson.original.stdout, 'exact')) expect(solution, lesson.raw.id).toContain(line.replace(/ /g, '·'));
      else if (!answer) expect(solution, lesson.raw.id).toContain(String(lesson.facts.output));
      else if (answer.kind === 'blank') expect(solution, lesson.raw.id).toContain(`□ = ${lesson.facts.box}`);
      else for (const text of answerTexts(lesson)) expect(solution, lesson.raw.id).toMatch(word(text));
    }
  });
  it('2564 Q7 counts ch at the passes where line 5 is true: 33 of the loop’s 67 (Relief’s 13:20 P3)', () => {
    const q7 = done.find(({ raw }) => raw.id === 'posn-2564-q7')!;
    const trueChecks = (line: number) => q7.original.steps.filter(step => step.kind === 'cond' && step.line === line && step.cond).length;
    expect([trueChecks(4), trueChecks(5), Number(q7.facts.rounds)]).toEqual([67, 33, 33]);
    expect(q7.steps(1, 'en')[0]).toContain('after each of the 33 passes where line 5 is true');
    expect(q7.steps(1, 'th')[0]).toContain('หลังการวน 33 ครั้งที่บรรทัด 5 เป็นจริง');
  });
  it('an exact-spacing lesson’s rows stand under their step as the worked answer shows them: one per line in the code font, a · for each space, EN and TH (Relief’s 13:20 P3)', () => {
    const exact = done.filter(({ raw }) => !raw.answer && raw.spacing === 'exact');
    expect(exact.map(({ raw }) => raw.id)).toEqual(['posn-2563-q3']);
    // The rows scroll inside their own block: the card, the list and its steps may shrink, or the rows widen the card past
    // its column on a phone (Relief's 16:54 P2, measured at 375 and 390 px).
    expect(readFileSync(new URL('./trace.css', import.meta.url), 'utf8')).toContain('.trace-hint,.trace-math,.trace-math>li{min-width:0}');
    // One {screen} per step, and only in a lesson with printed rows: the block shows them all, and a second marker would
    // be dropped (Relief's 16:54 P3).
    for (const { raw, original } of all) for (const hint of raw.hints) for (const step of hint.math ?? []) for (const locale of ['en', 'th'] as const) {
      const markers = step[locale].split('{screen}').length - 1;
      if (markers) expect([markers, raw.spacing === 'exact' && !raw.answer && lines(original.stdout, 'exact').length > 1], `${raw.id} ${locale}`).toEqual([1, true]);
    }
    for (const { raw, original } of exact) for (const locale of ['en', 'th'] as const) {
      const html = renderToStaticMarkup(createElement(TracePlayground, { lesson: raw, locale, trace: original, initialHints: 2 }));
      const rows = lines(original.stdout, 'exact').map(line => line.replace(/ /g, '·'));
      const hint2 = html.match(/<ol class="trace-math"[\s\S]*?<\/ol>/g)?.[1] ?? '';
      expect(hint2, `${raw.id} ${locale}`).toContain(`<pre class="trace-output" translate="no" lang="en" dir="ltr">${rows.join('\n')}</pre></li>`);
      // Not also run together in the sentence.
      expect(hint2.replace(/<pre[\s\S]*?<\/pre>/g, ''), `${raw.id} ${locale}`).not.toContain(rows[1]);
    }
  });
  it('hint 2’s last step states the result, not only the work before it (Relief’s 12:12 P3: 2567m Q5 ended with the group)', () => {
    for (const lesson of done) for (const locale of ['en', 'th'] as const) {
      const last = lesson.steps(1, locale).at(-1) ?? '';
      const exact = !lesson.raw.answer && lesson.raw.spacing === 'exact';
      const result = exact ? lines(lesson.original.stdout, 'exact').map(line => line.replace(/ /g, '·')).at(-1)! : answerTexts(lesson).at(-1)!;
      expect(last, `${lesson.raw.id} (${locale})`).toMatch(word(result));
    }
  });
  it('the steps Relief’s 12:12 review fixed say what the program does', () => {
    const step = (id: string, k: 0 | 1, locale: Locale) => done.find(({ raw }) => raw.id === id)!.steps(k, locale).join('\n');
    // A 3 × 3 determinant with the signs + − + is expanded along its first row: row 2's signs are − + −, and following the
    // step along row 2 gives 2567m Q9's known wrong 6.
    const along = done.flatMap(({ raw }) => [...raw.hints.flatMap(hint => hint.math ?? []), ...raw.habits]
      .filter(text => /determinant/.test(text.en) && /\balong\b/.test(text.en)).map(text => [raw.id, text] as const));
    expect(along.map(([id]) => id)).toEqual(['posn-2566m-q2', 'posn-2567m-q9', 'posn-2567m-q9']);
    for (const [id, text] of along) { expect(text.en, id).toContain('along the first row'); expect(text.th, id).toContain('ตามแถวแรก'); }
    // 2560 Q4: line 18 replaces sum with its remainder (0 after y = 3 and 6); a sum left untouched gives 413, not 231.
    expect(step('posn-2560-q4', 0, 'en')).toContain('only line 18 replaces it, with that remainder');
    expect(step('posn-2560-q4', 0, 'th')).toContain('มีแค่บรรทัด 18 ที่แทนที่ sum ด้วยเศษนั้น');
    for (const locale of ['en', 'th'] as const) expect(step('posn-2560-q4', 0, locale)).not.toMatch(/nothing resets|ไม่มีอะไรตั้งค่าใหม่/);
    // 2563 Q2: printf gets the letter ch1 had before the ++; the ++ itself is done before printf runs.
    expect(step('posn-2563-q2', 0, 'en')).toContain('gets the letter ch1 had before the ++');
    expect(step('posn-2563-q2', 0, 'th')).toContain('ได้ตัวอักษรที่ ch1 มีอยู่ก่อน ++');
    // 2567m Q5: the x in 'A' + x is the row just printed.
    expect(step('posn-2567m-q5', 0, 'en')).toContain('where x is the number of the row just printed');
    expect(step('posn-2567m-q5', 0, 'th')).toContain('โดย x คือลำดับของแถวที่เพิ่งพิมพ์จบ');
    // Thai: a matrix's column is หลัก and 2566m Q1's product is A × B, as the rest of those lessons say; 2564 Q2's
    // cycle of four rounds is a ชุด; 2564 Q4's new letters are told apart with Thai words.
    for (const id of ['posn-2566m-q1', 'posn-2566m-q2', 'posn-2567m-q9']) for (const k of [0, 1] as const) expect(step(id, k, 'th'), id).not.toContain('คอลัมน์');
    for (const k of [0, 1] as const) expect(step('posn-2566m-q1', k, 'th')).not.toMatch(/\bAB\b/);
    for (const k of [0, 1] as const) expect(step('posn-2564-q2', k, 'th')).not.toContain('รอบวน');
    expect(step('posn-2564-q4', 1, 'th')).toContain('และเมื่อ y = 4 ได้');
  });
  it('hint 1’s steps give the idea, never the answer (EN and TH)', () => {
    for (const lesson of done) for (const locale of ['en', 'th'] as const) {
      const idea = lesson.steps(0, locale).join('\n');
      // A printed line that is only a one- or two-digit number or one character is checked as part of the whole output,
      // as in lessons.test: the code shows such numbers and letters anyway (2561 Q5 prints 4, 6 and 8, and line 10 reads
      // %4; 2560 Q4 prints H, A, A and H, and line 19 reads 'A' + sum).
      const hidden = lesson.raw.answer ? answerTexts(lesson) : [...answerTexts(lesson).filter(line => !/^(?:\d{1,2}|.)$/.test(line)), String(lesson.facts.output)];
      for (const text of hidden) expect(idea, `${lesson.raw.id}: ${text}`).not.toMatch(word(text));
      for (const wrong of lesson.raw.forbidden) expect(idea, lesson.raw.id).not.toMatch(word(wrong));
      // Nor a number the program prints, on its own, unless the code shows it anyway: a bare "15 × 21 = 315" gives
      // 2566m Q7's answer away as surely as "SUM = 315" (Relief's 11:42 P3).
      if (!lesson.raw.answer) {
        const code = lessonLines(lesson.raw).join('\n');
        // "line 13" is a place in the code, not 2566m Q6's printed 13.
        for (const number of new Set(String(lesson.facts.output).match(/\d{2,}/g) ?? [])) if (!word(number).test(code)) expect(refs(idea), `${lesson.raw.id}: ${number}`).not.toMatch(word(number));
      }
    }
  });
  it('a boxes answer’s hint 1 uses none of the values the masked replay hides: no {letter}, {code}, {step} or box, and no box’s line (Relief’s 11:42 P3)', () => {
    const boxes = done.filter(({ raw }) => raw.answer?.kind === 'boxes');
    expect(boxes.map(({ raw }) => raw.id)).toEqual(['posn-2562-q3']);
    for (const { raw, facts, steps } of boxes) for (const locale of ['en', 'th'] as const) {
      for (const step of raw.hints[0].math ?? []) expect(step[locale], raw.id).not.toMatch(/\{(letter|code|step|box\d+)\}/);
      const idea = steps(0, locale).join('\n');
      (raw.boxes ?? []).forEach((box, k) => expect(idea, `${raw.id}: ${box.var}`).not.toContain(`${box.var} = ${facts[`box${k + 1}`]}`));
      // Nor typed: the first letter quoted, its code, or the step as a result ("'C' − 'B' = 67 − 66 = 1"; Relief's 13:20
      // P3). Hint 1's own example, 'E' − 'A' = 69 − 65 = 4, uses none of them.
      expect(idea, raw.id).not.toContain(`'${facts.letter}'`);
      expect(idea, raw.id).not.toMatch(word(String(facts.code)));
      expect(idea, raw.id).not.toMatch(new RegExp(`=\\s*${facts.step}(?![\\d.])`));
    }
    // The check would have caught the step Relief typed into hint 1.
    expect(["'C' − 'B' = 67 − 66 = 1"].map(text => [text.includes("'B'"), word('66').test(text), /=\s*1(?![\d.])/.test(text)])).toEqual([[true, true, true]]);
  });
  it('every equation in the steps holds (EN and TH)', () => {
    let checked = 0;
    for (const lesson of done) for (const locale of ['en', 'th'] as const) for (const k of [0, 1] as const) {
      for (const step of lesson.steps(k, locale)) for (const [a, b] of equations(step)) {
        const [left, right] = [evaluate(a), evaluate(b)];
        if (left === null || right === null) continue;
        checked++;
        expect(Math.abs(left - right), `${lesson.raw.id}: ${a} = ${b} in "${step}"`).toBeLessThan(1e-9);
      }
    }
    expect(checked).toBeGreaterThan(440);
    // The reader skips fragments and reads chars as their codes.
    expect(equations("0 + 1 + … + 10 = 11 × 10 ÷ 2 = 55, and 'A' + 2 = 'C' (−2%5 = −2), ch1 = 'A' + 19 = 'T', y = 3 × x − 5"))
      .toEqual([['0 + 1 + … + 10', '11 × 10 ÷ 2'], ['11 × 10 ÷ 2', '55'], ['65 + 2', '67'], ['−2%5', '−2'], ['65 + 19', '84']]);
    // Runs are written out (Relief's 11:42 P3: 2560 Q1's 55 was typed beside a run the reader skipped); / and % are C's,
    // ÷ is exact.
    expect(['0 + 1 + … + 10', '20 + 18 + … + 2', '5 + 5 + … + 5', '7 / 2', '−7 / 2', '7 ÷ 2', '−7 % 3', '2 × (0 + 1 + … + 10)'].map(evaluate))
      .toEqual([55, 110, null, 3, -3, 3.5, -1, 110]);
  });
  it('each step stands on its own: none goes on from the step before ("= …"), and no step starts with a part’s number (Relief’s 11:42 P3)', () => {
    for (const { raw } of done) for (const hint of raw.hints) for (const step of hint.math ?? []) for (const locale of ['en', 'th'] as const) {
      expect(step[locale].trim(), raw.id).not.toMatch(/^[=+×÷−–-]/);
      expect(step[locale].trim(), raw.id).not.toMatch(/^\d+\.\d+\b/);
    }
  });
  it('the values a step types are the run’s: 2566e Q6’s sums, 2566m Q6’s A and B, 2564 Q7’s printing passes (Relief’s 11:42 P3)', () => {
    const find = (id: string) => done.find(({ raw }) => raw.id === id)!;
    const text = (id: string) => find(id).steps(1, 'en').join('\n');
    // 2566e Q6: sum as each loop ends (its check false), and after line 12 adds i.
    {
      const { original } = find('posn-2566e-q6'); const memory = states(original);
      const ends = original.steps.flatMap((step, i) => (step.kind === 'cond' && !step.cond ? [show(memory[i].sum)] : []));
      const line12 = original.steps.findIndex(step => step.line === 12 && step.set?.sum);
      expect([...ends, show(memory[line12].sum)]).toEqual(['9', '79', '189', '55', '209']);
      for (const value of ['= 9', '= 79', '= 189', '= 209']) expect(text('posn-2566e-q6')).toContain(value);
    }
    // 2566m Q6: A and B after each round (line 15 sets B, after line 14 has set A).
    {
      const { original } = find('posn-2566m-q6'); const memory = states(original);
      const rounds = original.steps.flatMap((step, i) => (step.set?.B && step.line === 15 ? [[show(memory[i].A), show(memory[i].B)]] : []));
      expect(rounds).toHaveLength(5);
      rounds.forEach(([a, b], x) => expect(find('posn-2566m-q6').steps(1, 'en').find(step => step.startsWith(`x = ${x}:`)), `x = ${x}`).toMatch(new RegExp(`A = ${a}, B = .* = ${b}$`)));
    }
    // 2564 Q7: the new x and ch at each print on line 11.
    {
      const { original } = find('posn-2564-q7'); const memory = states(original);
      const prints = original.steps.flatMap((step, i) => (step.kind === 'out' && step.line === 11 ? [[show(memory[i].x), show(memory[i].ch)]] : []));
      expect(text('posn-2564-q7')).toContain(`divide by 5: ${prints.map(([x]) => x).join(', ')}.`);
      expect(text('posn-2564-q7')).toContain(`ch at those passes: ${prints.map(([, ch]) => ch).join(', ')}.`);
    }
  });
  it('Reveal hint 2 says that hint 2 is the full solution, in a lesson whose hint 2 has math; the star stays (the Owner, 3 Oct 11:41)', () => {
    for (const { raw, original } of done.slice(0, 3)) for (const locale of ['en', 'th'] as const) {
      const page = (hints: number, lesson = raw) => renderToStaticMarkup(createElement(TracePlayground, { lesson, locale, trace: original, initialHints: hints }));
      expect(page(1), raw.id).toContain(`<p id="${raw.id}-hint2-full" class="trace-help">${traceCopy[locale].hint2Full}</p>`);
      expect(page(1), raw.id).toContain(`<button type="button" class="trace-btn" aria-describedby="${raw.id}-hint2-full">`);
      // Not while the button reveals hint 1, not once hint 2 is open, and not when hint 2 has no math.
      for (const hints of [0, 2]) expect(page(hints), `${raw.id} ${hints}`).not.toContain('-hint2-full');
      const plain = { ...raw, hints: [raw.hints[0], { en: raw.hints[1].en, th: raw.hints[1].th }] as typeof raw.hints };
      expect(page(1, plain), raw.id).not.toContain('-hint2-full');
    }
    expect([traceCopy.en.hint2Full, traceCopy.th.hint2Full]).toEqual(['Hint 2 shows the full solution, answer included.', 'คำใบ้ที่ 2 แสดงวิธีทำทั้งหมด รวมถึงคำตอบด้วย']);
    // The locked note under it names its button, so it never reads as if hint 2 opens after both hints (Relief's 13:20 P3).
    expect([traceCopy.en.showAnswerLocked, traceCopy.th.showAnswerLocked]).toEqual(['Show one answer opens after both hints.', 'ปุ่มดูตัวอย่างคำตอบจะเปิดได้หลังใช้คำใบ้ครบ 2 ข้อ']);
  }, 20_000);
  it('each hint-2 page, as a browser shows it, holds no known wrong answer: the steps keep their spaces (Relief’s 11:42 P2)', () => {
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    for (const rule of KEPT) expect(css, rule).toContain(rule);
    // keeps() models the stylesheets by hand, so the white-space rules it models are pinned: trace.css's own, and none
    // elsewhere on code or li but two scoped to other views (the robotics guide's code). A new rule
    // on the code chips (<code translate lang dir>) or the steps' li fails here first: one could show 2560 Q9's "T  R"
    // in a Thai chip as "T R" (Relief's 13:20 P3). The longhand white-space-collapse counts too (Relief's 16:54 P3).
    const spaces = stylesheetRules().filter(({ body }) => /(?:^|;)\s*white-space(?:-collapse)?\s*:/i.test(body));
    expect(spaces.filter(({ file }) => file === 'courses/posn/src/trace.css').map(({ selector }) => selector)).toEqual([
      '.trace-sr,.trace-skip:not(:focus)', '.trace-code-lines', '.trace-echo.trace-echo-parts,.trace-output.trace-worked-parts', '.trace-preview code',
      // A hint's equation side is one block (the Owner, 9 Oct): it wraps inside only when longer than the line, and keeps
      // its spaces as written (pre-wrap).
      '.trace-eq', '.trace-worked>p,.trace-say p,.trace-math li', '.trace-output,.trace-echo',
      // Card 8's narrow review code keeps indentation and wraps; it does not target hint chips or steps.
      '.review-card .py-code code', '.trace-screen', '.trace-ctl-label', '.trace-crack-code code',
      // The game's loop check stays on one line with an ellipsis (stage contract, 10 Oct 21:32): nowrap collapses spaces exactly
      // as the default does, and its full text is in the stage line and the clear view.
      '.trace-game-check',
      // Garden v3's coach line ("Fill i in Row 2", v3 plan §2.2): plain text, no code chip, one line with an ellipsis; nowrap
      // collapses spaces as the default does, and its full text is in the live region.
      '.trace-garden[data-three]>.garden-coach',
    ]);
    // A selector whose last compound could be a chip or a list item: code, li, * or no type at all (an attribute or a
    // pseudo-class alone).
    const reachesChip = (selector: string) => selector.split(',').some(part => /^(?:code|li|\*)?(?:[[:]|$)|^(?:code|li)\b/i.test(part.trim().split(/[\s>+~]+/).at(-1) ?? ''));
    expect(spaces.filter(({ file, selector }) => file !== 'courses/posn/src/trace.css' && reachesChip(selector)).map(({ file, selector }) => `${file}: ${selector}`)).toEqual([
      // An HKICO paper card's printed output stays on its one line (pre, Relief 20 Oct P1): spaces as printed.
      'courses/posn/src/pysteps-paper.css: .py-choice[data-paper] label>code',
      // The Python step player's code lines and choice codes keep every space too (pre / pre-wrap): printed output and code as written.
      'courses/posn/src/pysteps.css: .py-code code',
      'courses/posn/src/pysteps.css: .py-choice code',
      // E3 review: the run log's code and printed text keep repeated spaces (pre-wrap), as the code and the screen show them.
      'courses/posn/src/pysteps.css: .py-log code,.py-log span.py-log-part',
      // A pick-the-program option's code (pre) and a hint's maths chip (pre-wrap, one block): spaces as written (clarity pass).
      'courses/posn/src/pysteps.css: .py-option-program code',
      // The Order line under shown code (the Owner 18 Oct): pre-wrap, so it wraps on a phone and keeps its spaces.
      'courses/posn/src/pysteps.css: .py-order code,.py-option-program .py-order code',
      'courses/posn/src/pysteps.css: .py-hint-math code.py-chip',
      // D2: the evidence panel's screen lines (pre-wrap): the server compares spaces, so they show as printed.
      'courses/posn/src/pycode/pycode.css: .pc-ev-col code',
      // D2 review: the skeleton hint's code lines wrap (pre-wrap) so nothing is cut at 390; spaces as written.
      'courses/posn/src/pycode/pycode.css: .pc-hints .py-code code',
      // H1: the code step's hint tabs wrap the plan's long lines (pre-wrap) instead of cutting them; spaces as written.
      'courses/posn/src/pycode/pycode.css: .py-player[data-kind=code] .pc-hint-tab .py-code code',
      // HKICO round 2: the goal line's expected and got output (pre-wrap): spaces as printed, the server compares them.
      'courses/posn/src/pycode/pycode.css: .pc-goal code',
      // G2 item 5: the box sign over the lesson-flow scene wraps (pre-wrap) instead of being cut with "…"; spaces in a shown
      // value stay as the program holds them.
      'courses/posn/src/pysteps/lessonFlow.css: .py-player[data-flow][data-flow][data-flow] .lf-stage .beat-in .beat-sign code',
      // The meadow story's code line (R12) is pre-wrap: it keeps every space as written, the opposite of collapsing them.
      'courses/posn/src/components/scenes/meadowStory.css: .meadow-story code',
      'courses/robotics/src/course.css: .robot-course-guide pre,.robot-course-guide code',
    ]);
    expect(stylesheetRules().find(({ selector }) => selector === '.meadow-story code')?.body).toMatch(/white-space:\s*pre-wrap/);
    for (const { raw, original } of all) for (const locale of ['en', 'th'] as const) {
      const html = renderToStaticMarkup(createElement(TracePlayground, { lesson: raw, locale, trace: original, initialHints: 2 }));
      const browser = refs(shown(html.replace(/<span class="trace-ln">\d+<\/span>/g, '')));
      // A wrong answer is compared with its spaces collapsed too. In an exact-spacing lesson the spacing is the answer,
      // so the page is compared fully collapsed: 2563 Q3's rows without their leading spaces, in the body font, read like
      // its wrong answers (Relief's 12:12 P2); a · for each space keeps them apart.
      const page = raw.spacing === 'exact' ? browser.replace(/[ \t]+/g, ' ') : browser;
      for (const wrong of raw.forbidden) expect(page, `${raw.id} ${locale}: ${wrong}`).not.toMatch(word(wrong.replace(/ +/g, ' ')));
    }
    // A browser collapses the spaces of a plain paragraph, which showed 2566m Q6's 13  80 as the known wrong 13 80.
    expect([shown('<p>printf prints 13  80.</p>'), shown('<ol class="trace-math"><li>printf prints 13  80.</li></ol>')].map(text => text.trim()))
      .toEqual(['printf prints 13 80.', 'printf prints 13  80.']);
    // 74 pages: about half a second alone, but it once ran past the 5 s default beside a browser run (Relief's 16:54 P3).
  }, 20_000);
  it('the page shows each hint’s steps as a numbered list under its sentence, named for a screen reader', () => {
    for (const { raw, original } of done.slice(0, 4)) for (const locale of ['en', 'th'] as const) {
      const html = renderToStaticMarkup(createElement(TracePlayground, { lesson: raw, locale, trace: original, initialHints: 2 }));
      const lists = [...html.matchAll(/<ol class="trace-math" aria-label="([^"]+)">([\s\S]*?)<\/ol>/g)];
      expect(lists.map(match => match[1]), raw.id).toEqual(locale === 'en' ? ['The math for hint 1, step by step', 'The math for hint 2, step by step'] : ['คณิตศาสตร์ของคำใบ้ที่ 1 ทีละขั้น', 'คณิตศาสตร์ของคำใบ้ที่ 2 ทีละขั้น']);
      expect(lists.map(match => (match[2].match(/<li>/g) ?? []).length), raw.id).toEqual([raw.hints[0].math!.length, raw.hints[1].math!.length]);
      // Filled from the run: hint 2's list states the output, and no slot is left.
      const shown = lists[1][2].replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
      expect(shown, raw.id).toContain(String(done.find(entry => entry.raw.id === raw.id)!.facts.output));
      expect(shown, raw.id).not.toMatch(/\{[a-z]\w*\}/);
      // Hint 1 only: one list.
      const one = renderToStaticMarkup(createElement(TracePlayground, { lesson: raw, locale, trace: original, initialHints: 1 }));
      expect((one.match(/<ol class="trace-math"/g) ?? []).length, raw.id).toBe(1);
    }
  });
});

/** Every math step of a lesson, for the guards in other test files. */
export const mathSteps = (hints: readonly { math?: readonly Copy[] }[]): Copy[] => hints.flatMap(hint => hint.math ?? []);
