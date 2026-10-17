// E21 several boxes that set variables, and a boxes answer, on the lesson that has them: 2562 Q3 (theory2562.pdf page
// 4). The paper gives the output (B to V in a triangle) and prints a box over the value lines 6-8 give ch, m and j. Two
// rules read from the compiled run mark the answer: the first letter, and the step j - m (the Owner, 3 Oct: "j − m = 1
// only"; a pair that is right only because a char wraps around at 256 is not yet, with a note). Until the answer is right
// or shown, the replay hides the three values ("Hide the box values"). Every value below comes from the compiled run.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BOX, boxed, boxesRule, boxProblems, hidesBoxes, maskBoxes, readBoxNumber, readChar, readConstant } from './box.ts';
import { lessonWords, ProseContext } from './components/Prose.tsx';
import { ReplayDialog } from './components/ReplayDialog.tsx';
import { copyFor, type Ctx } from './components/shared.ts';
import { nameList, narrationCopy, traceCopy } from './copy.ts';
import { traceLessons } from './lessons.ts';
import { narrate } from './narrate.ts';
import { answerChecks, answerFacts, boxesDifference, boxesFirstWrap, boxesWrap } from './sets.ts';
import { checkLabel, TracePlayground } from './TracePlayground.tsx';
import { deriveRounds, fill, hlText, lessonLines, serializeWorksheet, states, type Reason } from './trace-core.ts';
import type { BoxesAnswer, Locale, TraceLesson, Worksheet } from './types.ts';

const lesson = traceLessons.find(entry => entry.id === 'posn-2562-q3')!;
const trace = await lesson.trace();
const answer = lesson.answer as BoxesAnswer;
const n = trace.steps.length;
const BOXED = ['ch', 'm', 'j'];
/** The player's view: the boxed lesson and trace (box.ts boxed), its rounds from the real run, as TracePlayground's Sheet. */
const shown = boxed(lesson, trace);
const code = lessonLines(shown.lesson);
const rounds = deriveRounds(shown.trace, shown.lesson.table, code);
const masked = maskBoxes(shown.lesson, shown.trace);
const ctxOf = (locale: Locale, hide = true): Ctx => {
  const view = hide ? masked : shown.trace;
  return { id: lesson.id, locale, t: copyFor(locale, shown.lesson), lesson: shown.lesson, trace: view, rounds, memory: states(view), code };
};
const renderReplay = (ctx: Ctx, at: number) => renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale: ctx.locale, words: lessonWords(ctx.lesson, ctx.trace, ctx.code), learner: '' } }, createElement(ReplayDialog, {
  ctx, gate: { limit: n, reason: 'all' as Reason }, start: at, open: false, trap: 'ok', mine: [], flag: null,
  onTrap: () => undefined, onWatched: () => undefined, onClose: () => undefined,
})));
/** The page's text with tags dropped and entities read (&lt; -> <). */
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
/** Visible prose with code and every translate="no" part dropped, as a Thai reader who does not read code sees it (lessons.test). */
const prose = (html: string) => html
  .replace(/<(ol|textarea|output|code|span|pre|strong)\b[^>]*translate="no"[^>]*>[\s\S]*?<\/\1>/g, ' ')
  .replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;|&#x?[0-9a-f]+;/gi, ' ');
const render = (extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace, ...extra } as Parameters<typeof TracePlayground>[0]));
const handIn = (written: string, locale: Locale = 'en', extra: Record<string, unknown> = {}) => {
  const sheet: Worksheet = { v: 1, answer: written, rows: [], last: { answer: written, rows: [] }, trap: '', watched: false };
  return render({ locale, initialAttempts: 1, initialCode: serializeWorksheet(sheet), ...extra });
};
const memoryBox = (html: string, name: string) => new RegExp(`<dt><code[^>]*>${name}</code></dt><dd>([\\s\\S]*?)</dd>`).exec(html)?.[1] ?? '';

describe('2562 Q3: the boxes and the rules come from the compiled run', () => {
  it('line 13 prints B to V, one letter a pass, each one more than the one before: the first letter B and the step 1', () => {
    expect(trace.stdout).toBe(' B\n C D\n E F G\n H I J K\n L M N O P\n Q R S T U V\n');
    expect(boxesRule(answer, trace)).toEqual({ first: 'B', step: 1 });
    expect(answerFacts(lesson, trace)).toEqual({ letter: 'B', code: '66', step: '1', box1: "'B'", box2: '0', box3: '1' });
    expect(boxProblems(lesson, trace)).toEqual([]);
  });
  it('the working help, always on screen, gives no reasoning of hint 1 (the step j − m; Relief’s 09:05 P3)', () => {
    for (const locale of ['en', 'th'] as const) expect(lesson.copy!.workingHelp![locale]).not.toMatch(/j\s*[−-]\s*m|line 14|บรรทัด 14/);
  });
  it('the code shows a box on lines 6, 7 and 8 in place of each value and its semicolon, and every step there points at it', () => {
    expect(code.slice(5, 8)).toEqual([`     char ch = ${BOX}`, `     m = ${BOX}`, `     j = ${BOX}`]);
    expect([1, 2, 3].map(i => hlText(code, shown.trace.steps[i]))).toEqual([`char ch = ${BOX}`, `m = ${BOX}`, `j = ${BOX}`]);
    expect(shown.lesson.code).not.toMatch(/'B'|= 0;|= 1;/);
  });
  it('boxesRule refuses a line that prints no single letters, or letters that do not step evenly', () => {
    expect(() => boxesRule({ line: 16 }, trace)).toThrow('line 16 does not print one letter at a time');
    const lastPrint = trace.steps.map(step => step.line).lastIndexOf(13);
    const uneven = { ...trace, steps: trace.steps.map((step, i) => (i === lastPrint ? { ...step, out: ' Z' } : step)) };
    expect(() => boxesRule(answer, uneven)).toThrow('the letters line 13 prints do not step evenly');
  });
});

describe('2562 Q3: marking (the Owner, 3 Oct: "j − m = 1 only")', () => {
  const marks = (written: string) => answerChecks(lesson, trace).map(check => check.test(written));
  it('two checks, the seed’s check ids: the first letter (on the box for ch) and the step', () => {
    expect(answerChecks(lesson, trace).map(check => [check.id, check.part])).toEqual([['posn-2562-q3:0', 0], ['posn-2562-q3:1', undefined]]);
  });
  it('the first box reads a letter with or without quotes (straight or curly), or its code, a semicolon after it not counting', () => {
    // A quote is only a frame, like the sets reader's: a stray one does not count either.
    for (const first of ["'B'", 'B', '‘B’', '66', "'B';", ' B ', '66;', "'B"]) expect(marks(`${first}\n0\n1`), first).toEqual([true, true]);
    for (const first of ["'A'", 'b', "'b'", '65', 'BB', '', '-']) expect(marks(`${first}\n0\n1`)[0], first).toBe(false);
    expect([readChar("'B';"), readChar('‘B’'), readChar('66'), readChar(''), readChar("'BB'"), readChar('6 6')]).toEqual([66, 66, 66, null, null, null]);
  });
  it('every box reads a C constant as C does: octal after a leading 0, hex, a char in single quotes (Relief’s 09:05 P3)', () => {
    // 0x42 and 0102 are 66, B; 066 is 54, '6'; "B" is a string, not a char.
    for (const first of ['0x42', '0102', "-'B'".slice(1)]) expect(marks(`${first}\n0\n1`)[0], first).toBe(true);
    for (const first of ['066', '"B"', '0x']) expect(marks(`${first}\n0\n1`)[0], first).toBe(false);
    // 07 and 010 are 7 and 8 (step 1); 010 and 11 are 8 and 11 (step 3); '0' and '1' are 48 and 49; 08 is no number.
    for (const [m, j] of [['07', '010'], ["'0'", "'1'"], ['0x10', '0x11'], ['-0', '1']]) expect(marks(`'B'\n${m}\n${j}`), `${m} ${j}`).toEqual([true, true]);
    for (const [m, j] of [['010', '11'], ['08', '9'], ['0', '"1"'], ['0', '0b1']]) expect(marks(`'B'\n${m}\n${j}`)[1], `${m} ${j}`).toBe(false);
    expect([readConstant('010'), readConstant('08'), readConstant("'0'"), readConstant('0x11'), readConstant('−010'), readConstant('+07;')]).toEqual([8, null, 48, 17, -8, 7]);
    expect(readChar('"B"')).toBeNull();
  });
  it('any pair with j − m = 1 is right, below 0 too and with a typographic minus; the difference must be exactly the step', () => {
    for (const [m, j] of [['0', '1'], ['5', '6'], ['-1', '0'], ['−1', '0'], ['0;', '1;'], ['99', '100'], ['+0', '+1']]) expect(marks(`'B'\n${m}\n${j}`), `${m} ${j}`).toEqual([true, true]);
    for (const [m, j] of [['1', '0'], ['0', '2'], ['0', '0'], ['0', '257'], ['300', '45'], ['0', ''], ['', '1'], ['0', 'x'], ['0', '1.0']]) expect(marks(`'B'\n${m}\n${j}`)[1], `${m} ${j}`).toBe(false);
    expect([readBoxNumber('0;'), readBoxNumber('−1'), readBoxNumber('1.0'), readBoxNumber(' 7 ')]).toEqual([0, -1, null, 7]);
    expect(boxesDifference(lesson, answer, "'B'\n0\n257")).toBe(257);
    expect(boxesDifference(lesson, answer, "'B'\n0\nx")).toBeNull();
  });
  it('the boxes are read in the order of lesson.boxes (ch, m, j): j − m, not m − j', () => {
    expect(lesson.boxes!.map(box => box.var)).toEqual(BOXED);
    expect(marks("'B'\n1\n0")).toEqual([true, false]);
  });
  it('a difference that is right only because ch wraps around at 256 (257, -255, 513) gets the note; any other wrong one does not', () => {
    expect(['0\n257', '300\n45', '0\n513', '0\n1', '0\n2', '1\n0', '0\nx', '0\n129'].map(pair => boxesWrap(lesson, trace, `'B'\n${pair}`))).toEqual([257, -255, 513, null, null, null, null, null]);
    expect(boxesWrap({ ...lesson, answer: undefined }, trace, "'B'\n0\n257")).toBeNull();
    // A first box that only wraps around to B (66 + 256, 66 − 256) gets its own note (Relief's 09:05 P3).
    expect(['322', '-190', "'B'", '67', 'x'].map(first => boxesFirstWrap(lesson, trace, `${first}\n0\n1`))).toEqual([322, -190, null, null, null]);
  });
  it('the check labels, in both languages', () => {
    const labels = answerChecks(lesson, trace).map(check => checkLabel(lesson, check));
    expect(labels).toEqual([
      { en: 'The value for ch prints the first letter', th: 'ค่าของ ch ทำให้พิมพ์ตัวอักษรตัวแรกได้ถูกต้อง' },
      { en: 'The values for j and m make each next letter', th: 'ค่าของ j และ m ทำให้ได้ตัวอักษรตัวถัดไปถูกต้องทุกตัว' },
    ]);
  });
});

describe('2562 Q3: the answer box, the card and the worked answer', () => {
  it('the question’s output is drawn under the prompt, from the run, as the program prints it', () => {
    const html = render();
    expect(html).toContain(`<figure class="trace-goal"><figcaption>${traceCopy.en.goalTitle}</figcaption><pre class="trace-output" translate="no" lang="en" dir="ltr">${trace.stdout.replace(/\n$/, '')}</pre></figure>`);
    expect(render({ locale: 'th' })).toContain(`<figcaption>${traceCopy.th.goalTitle}</figcaption>`);
  });
  it('one input per box, labelled like the paper’s answer lines; the char’s box starts a phone in capitals; every box takes the text keyboard', () => {
    const html = render();
    expect(html).toContain(`<legend>${traceCopy.en.answerLabelBoxes}</legend>`);
    const inputs = ['posn-2562-q3-answer', 'posn-2562-q3-answer-1', 'posn-2562-q3-answer-2'].map(id => html.match(new RegExp(`<input id="${id}"[^>]*>`))?.[0] ?? '');
    expect(inputs.map(input => input.includes('autoCapitalize="characters"'))).toEqual([true, false, false]);
    for (const input of inputs) expect(input).toContain('inputMode="text"');
    expect([...html.matchAll(/<label for="posn-2562-q3-answer(?:-\d)?"><code translate="no" lang="en" dir="ltr">(\w+)<\/code> =<\/label>/g)].map(match => match[1])).toEqual(BOXED);
    // Each box says what it takes (Relief's 09:05 P3): the char's in single quotes, the others a whole number. Each help
    // has its own id: the char's is not the fieldset's posn-2562-q3-answer-help (Relief's 10:04 P3).
    for (const [k, id] of ['posn-2562-q3-answer', 'posn-2562-q3-answer-1', 'posn-2562-q3-answer-2'].entries()) {
      expect(inputs[k]).toContain(`aria-describedby="${id}-read"`);
      expect(html).toContain(`<small id="${id}-read" class="trace-set-read">${(k ? traceCopy.en.answerHelpBoxNumber : traceCopy.en.answerHelpBoxChar).replace(/'/g, '&#x27;')}</small>`);
    }
    expect([...html.matchAll(/ id="posn-2562-q3-answer-help"/g)]).toHaveLength(1);
    expect(traceCopy.en.answerHelpBoxChar).toContain("single quotes ('X')");
    // The mark scheme is the Owner's rule: the first letter and the step, never a value that only wraps around.
    expect(text(html)).toContain('6 points when your values give the first letter and the step from one letter to the next, as the output shows. Many sets of values do that, and each one is right, except values that work only by wrapping around');
  });
  it('the card echoes each box after its variable, and a wrap-around difference gets its note (EN and TH), never a right one', () => {
    const wrapped = handIn("'B'\n0\n257");
    expect(text(wrapped.match(/<pre class="trace-echo"[^>]*>[\s\S]*?<\/pre>/)?.[0] ?? '')).toBe("ch = 'B'\nm = 0\nj = 257");
    expect(text(wrapped)).toContain('Your boxes make j − m = 257. ch holds only 256 values, so on this compiler 257 wraps around and moves each letter as far as the right step would.');
    // The step's note says nothing about the first letter, so it stays true when ch is wrong too; a ch that only wraps
    // around to B gets its own note.
    expect(text(handIn("'A'\n0\n257"))).toContain('257 wraps around and moves each letter as far as the right step would');
    expect(text(handIn("322\n0\n1"))).toContain('Your box for ch holds 322. ch holds only 256 values, so on this compiler 322 wraps around to the first letter. That depends on the compiler: give the letter itself, or its code (0 to 255).');
    // −190 is below 256 too, so the note asks for a code from 0 to 255, not "below 256" (Relief's 10:04 P3).
    expect(text(handIn('-190\n0\n1'))).toContain('Your box for ch holds -190.');
    expect(text(handIn('-190\n0\n1', 'th'))).toContain('ให้ใช้ตัวอักษรนั้นเอง หรือรหัสของตัวอักษรนั้น (0 ถึง 255)');
    expect(text(wrapped)).toContain('The values for j and m make each next letter: not yet');
    const th = handIn("'B'\n0\n257", 'th');
    expect(text(th)).toContain('ค่าที่เติมทำให้ j - m = 257 แต่ ch เก็บค่าได้แค่ 256 ค่า');
    expect((prose(th).match(/[A-Za-z]+/g) ?? []).filter(word => !['MSVC', 'theory', 'pdf', 'Microsoft', 'C', 'XP'].includes(word))).toEqual([]);
    for (const written of ["'B'\n0\n2", "'B'\n0\n1", "'B'\n1\n0"]) expect(handIn(written)).not.toContain('trace-wrap');
    expect(text(handIn("'B'\n\n1"))).toContain("ch = 'B'\nm = —\nj = 1");
  }, 20_000);
  it('a box written with a leading 0 says how C reads it, in base 8 (EN and TH), never on a right answer (Relief’s 10:04 P3)', () => {
    expect(text(handIn('066\n0\n1'))).toContain('Your box for ch holds 066. C reads numbers that start with 0 in base 8, so 066 is 54, not 66. Write it without the leading 0.');
    expect(text(handIn("'B'\n010\n11"))).toContain('Your box for m holds 010. C reads numbers that start with 0 in base 8, so 010 is 8, not 10.');
    expect(text(handIn("'B'\n09\n10"))).toContain('Your box for m holds 09. C reads numbers that start with 0 in base 8, which has no 8 or 9, so C cannot read 09.');
    expect(text(handIn("'B'\n0\n-012"))).toContain('Your box for j holds -012. C reads numbers that start with 0 in base 8, so -012 is -10, not -12.');
    expect(text(handIn('066\n0\n1', 'th'))).toContain('ค่าในกรอบของ ch คือ 066 ภาษา C อ่านตัวเลขที่ขึ้นต้นด้วย 0 เป็นเลขฐาน 8 ดังนั้น 066 คือ 54 ไม่ใช่ 66');
    // The Thai keeps a word between 9 and the box's value, and says what the English says (Relief's 12:12 P3).
    expect(text(handIn("'B'\n09\n10", 'th'))).toContain('ซึ่งไม่มีเลข 8 และ 9 ภาษา C จึงอ่าน 09 ไม่ได้');
    // 00 and 01 read the same in base 8; 010 and 011 make the right step all the same, so that card has no note.
    for (const written of ["'B'\n00\n01", "'B'\n010\n011", "'B'\n0\n1"]) expect(text(handIn(written)), written).not.toContain('base 8');
    expect(text(handIn("'B'\n010\n011"))).toContain('The values for j and m make each next letter: right');
  }, 20_000);
  it('the leading-0 note explains only a box whose own check fails, and that no wrap note explains (Relief’s 12:12 P2)', () => {
    for (const locale of ['en', 'th'] as const) {
      const note = (written: string) => (handIn(written, locale).match(/<p class="trace-help trace-wrap" role="note">[\s\S]*?<\/p>/g) ?? []).map(text);
      // 0102 is a right ch (66): its note would have said to write 102 ('f'). The step 0 → 2 is wrong, but has no 0 in front.
      expect(note('0102\n0\n2'), locale).toEqual([]);
      // 010 and 011 make the right step (8 and 9); only ch, written without a 0, is wrong.
      expect(note("'A'\n010\n011"), locale).toEqual([]);
      // ch is right, the step 010 → 12 is not: the note is m's.
      expect(note('0102\n010\n12'), locale).toEqual([locale === 'en' ? 'Your box for m holds 010. C reads numbers that start with 0 in base 8, so 010 is 8, not 10. Write it without the leading 0.'
        : 'ค่าในกรอบของ m คือ 010 ภาษา C อ่านตัวเลขที่ขึ้นต้นด้วย 0 เป็นเลขฐาน 8 ดังนั้น 010 คือ 8 ไม่ใช่ 10 ให้เขียนโดยไม่มี 0 นำหน้า']);
      // 0502 is 322, which only wraps around to B: the wrap note says so, alone.
      expect(note('0502\n0\n1'), locale).toHaveLength(1);
      expect(note('0502\n0\n1')[0], locale).toContain('322');
      // 0401 is 257, so j − m = 257 only wraps around to the right step: the wrap note says so, alone.
      expect(note("'B'\n0\n0401"), locale).toHaveLength(1);
      expect(note("'B'\n0\n0401")[0], locale).toContain('257');
      // 0257 is 175. Written as 257 it would only wrap around, so the note does not advise that (Relief's 13:20 P3); nor
      // for 0769, which base 8 cannot read, as 769 would wrap too.
      expect(note("'B'\n0\n0257"), locale).toEqual([locale === 'en' ? 'Your box for j holds 0257. C reads numbers that start with 0 in base 8, so 0257 is 175, not 257.'
        : 'ค่าในกรอบของ j คือ 0257 ภาษา C อ่านตัวเลขที่ขึ้นต้นด้วย 0 เป็นเลขฐาน 8 ดังนั้น 0257 คือ 175 ไม่ใช่ 257']);
      expect(note("'B'\n0\n0769"), locale).toEqual([locale === 'en' ? 'Your box for j holds 0769. C reads numbers that start with 0 in base 8, which has no 8 or 9, so C cannot read 0769.'
        : 'ค่าในกรอบของ j คือ 0769 ภาษา C อ่านตัวเลขที่ขึ้นต้นด้วย 0 เป็นเลขฐาน 8 ซึ่งไม่มีเลข 8 และ 9 ภาษา C จึงอ่าน 0769 ไม่ได้']);
      // The first box likewise (Relief's 16:54 P3): 0322 is 210, and 322 itself would only wrap around to B; -0190 cannot
      // be read in base 8, and -190 would only wrap around too.
      expect(note('0322\n0\n1'), locale).toEqual([locale === 'en' ? 'Your box for ch holds 0322. C reads numbers that start with 0 in base 8, so 0322 is 210, not 322.'
        : 'ค่าในกรอบของ ch คือ 0322 ภาษา C อ่านตัวเลขที่ขึ้นต้นด้วย 0 เป็นเลขฐาน 8 ดังนั้น 0322 คือ 210 ไม่ใช่ 322']);
      expect(note('-0190\n0\n1'), locale).toEqual([locale === 'en' ? 'Your box for ch holds -0190. C reads numbers that start with 0 in base 8, which has no 8 or 9, so C cannot read -0190.'
        : 'ค่าในกรอบของ ch คือ -0190 ภาษา C อ่านตัวเลขที่ขึ้นต้นด้วย 0 เป็นเลขฐาน 8 ซึ่งไม่มีเลข 8 และ 9 ภาษา C จึงอ่าน -0190 ไม่ได้']);
    }
  }, 20_000);
  it('the worked answer fills each box in its line (EN and TH)', () => {
    for (const locale of ['en', 'th'] as const) {
      const html = render({ locale, initialHints: 2, initialAnswerRevealed: true });
      expect(html).toContain(`<p id="posn-2562-q3-worked-boxes" class="trace-help">${traceCopy[locale].workedBoxes}</p>`);
      expect(text(html)).toContain("char ch = 'B';\nm = 0;\nj = 1;");
    }
    // {letter} is the first letter (answerFacts); {first} stays the loop's first value (traceFacts), no longer overridden
    // by the answer's facts (Relief's 11:42 P3).
    expect([answerFacts(lesson, trace).letter, answerFacts(lesson, trace).first]).toEqual(['B', undefined]);
    const worked = text(render({ initialHints: 2, initialAnswerRevealed: true }));
    expect(worked).toContain("so the first letter on the screen, B, is the value ch starts with: char ch = 'B';. A char holds its letter’s code (B is 66), so 66 works too.");
    expect(worked).toContain('So j − m must be 1: m = 0 and j = 1 works, and so does any other pair with the same difference.');
  });
});

describe('2562 Q3: the replay hides ch, m and j until the answer is right or shown (the Owner, 3 Oct)', () => {
  it('the player hides them for a lesson with boxes, before a pass or Show one answer only', () => {
    expect(hidesBoxes(lesson, { passed: false, revealed: false })).toBe(true);
    expect(hidesBoxes(lesson, { passed: true, revealed: false })).toBe(false);
    expect(hidesBoxes(lesson, { passed: false, revealed: true })).toBe(false);
    expect(hidesBoxes(traceLessons.find(entry => entry.id === 'posn-2567m-q8')!, { passed: false, revealed: false })).toBe(false);
  });
  it('the masked run: every value of ch, m and j is hidden; everything else, the prints too, is the run’s own', () => {
    const memory = states(masked); const real = states(shown.trace);
    expect(masked.steps.length).toBe(n);
    expect(masked.stdout).toBe(trace.stdout);
    masked.steps.forEach((step, i) => {
      const touched = Object.keys(step.set ?? {}).some(name => BOXED.includes(name));
      if (!touched) expect(step).toBe(shown.trace.steps[i]);
      for (const name of trace.vars) {
        if (BOXED.includes(name)) expect(memory[i][name]?.t ?? 'unset', `${name} at ${i}`).toMatch(/^(?:unset|hidden)$/);
        else expect(memory[i][name]).toEqual(real[i][name]);
      }
    });
    expect([memory[0].ch, memory[1].ch, memory[2].m, memory[3].j, memory[n - 1].ch]).toEqual([undefined, { t: 'hidden' }, { t: 'hidden' }, { t: 'hidden' }, { t: 'hidden' }]);
    expect(maskBoxes(traceLessons.find(entry => entry.id === 'posn-2567m-q8')!, trace)).toBe(trace);
    // Line 5 declares m and j with no value: "no value yet", as ch before line 6, not a box (Relief's 09:05 P3).
    expect([memory[0].m, memory[0].j, memory[1].m]).toEqual([{ t: 'unset' }, { t: 'unset' }, { t: 'unset' }]);
  });
  it('the narration never says their values: a step that sets one says it is hidden (EN and TH)', () => {
    const memory = states(masked);
    for (const locale of ['en', 'th'] as const) {
      const say = (i: number) => narrate(shown.lesson, masked, rounds, i, locale, memory);
      const sentences = masked.steps.map((_, i) => say(i));
      for (const [i, step] of masked.steps.entries()) {
        const name = Object.keys(step.set ?? {}).find(key => BOXED.includes(key));
        if (!name || step.kind === 'decl') continue;
        expect(sentences[i]).toBe(fill(narrationCopy[locale].hidden, { line: step.line, hl: hlText(code, step).replace(/;\s*$/, ''), var: name }));
      }
      // No char literal and, past the line number, no number in a sentence about a boxed variable.
      for (const sentence of sentences) expect(sentence).not.toMatch(/'[A-Za-z]'/);
      for (const i of [1, 2, 3, 9]) expect(sentences[i].replace(/^(?:Line|บรรทัด) \d+: /, '')).not.toMatch(/\d/);
    }
    expect(narrate(shown.lesson, masked, rounds, 2, 'en', states(masked))).toBe(`Line 7: m = ${BOX} changes m. Like the boxes in the code, its value stays hidden until your answer is right or shown.`);
    expect(narrate(shown.lesson, masked, rounds, 9, 'en', states(masked))).toBe('Line 14: ch = ch+(j-m) changes ch. Like the boxes in the code, its value stays hidden until your answer is right or shown.');
    // Unmasked (after a pass), the same steps say the values, as in every other lesson.
    expect(narrate(shown.lesson, shown.trace, rounds, 2, 'en', states(shown.trace))).toBe(`Line 7: m = ${BOX} puts 0 in m.`);
    expect(narrate(shown.lesson, shown.trace, rounds, 9, 'en', states(shown.trace))).toBe("Line 14: ch = 'B'+(1-0) = 'C'.");
  });
  it('at every step of the replay, the memory boxes for ch, m and j show the paper’s box (or no value yet), never a value', () => {
    const ctx = ctxOf('en');
    for (let at = 0; at <= n; at += 1) {
      const html = renderReplay(ctx, at);
      for (const name of BOXED) {
        const box = memoryBox(html, name);
        expect(box, `${name} at ${at}`).not.toContain('<span translate="no">');
        expect(box, `${name} at ${at}`).not.toContain('<small>');
        if (at > { ch: 1, m: 2, j: 3 }[name]!) expect(box, `${name} at ${at}`).toContain('<span class="trace-box">');
      }
      expect(memoryBox(html, 'y')).not.toContain('trace-box');
    }
    const late = renderReplay(ctx, n);
    expect(text(late)).toContain('The boxes in the code hide ch, m and j until your answer is right or shown.');
    expect(text(renderReplay(ctxOf('th'), n))).toContain('กรอบสี่เหลี่ยมซ่อนค่าของ ch, m และ j ไว้ จนกว่าคำตอบจะถูกหรือเปิดดูเฉลย');
    // The screen still shows what the program prints: the question gives it.
    expect(text(late)).toContain(' Q R S T U V');
    // 122 server renders of the dialog: about 1.3 s alone, more on a busy machine.
  }, 30_000);
  it('after a pass or Show one answer the replay shows the values, with no note', () => {
    const html = renderReplay(ctxOf('en', false), 4);
    expect(memoryBox(html, 'ch')).toContain('<span translate="no">B</span>');
    expect(memoryBox(html, 'm')).toContain('<span translate="no">0</span>');
    expect(memoryBox(html, 'j')).toContain('<span translate="no">1</span>');
    expect(html).not.toContain(traceCopy.en.hiddenNote.split('{')[0]);
  });
  it('names in a list: "ch, m and j" / "ch, m และ j"', () => {
    expect([nameList('en', ['ch']), nameList('en', ['m', 'j']), nameList('en', BOXED), nameList('th', BOXED), nameList('en', [])]).toEqual(['ch', 'm and j', 'ch, m and j', 'ch, m และ j', '']);
  });
});

describe('2562 Q3: lesson data a masked replay could not hide is refused (boxProblems)', () => {
  const variant = (change: Partial<TraceLesson>) => boxProblems({ ...lesson, ...change }, trace);
  it('a working-space column, a loop variable or a quiz on a boxed variable', () => {
    const column = { id: 'ch14', var: 'ch', line: 14, code: 'ch = ch+(j-m);', guide: '' };
    expect(variant({ table: { ...lesson.table, columns: [...lesson.table.columns, column] } })).toEqual(['column ch14 shows ch, which has a box']);
    expect(variant({ table: { ...lesson.table, round: { ...lesson.table.round, var: 'm' } } })).toEqual(['the loop on line 11 counts m, which has a box']);
    const quiz = [{ at: 9, var: 'ch', prompt: { en: 'x', th: 'x' }, why: { en: 'x', th: 'x' }, notYet: { en: 'x', th: 'x' } }];
    expect(variant({ quiz })).toEqual(['the quiz at step 9 asks for ch, which has a box']);
  });
  it('a variable set from a boxed one, whose memory box would show the boxed value (Relief’s 09:05 P3)', () => {
    expect(boxProblems(lesson, trace)).toEqual([]);
    // for(x=m; …) has the same length as for(x=0; …), so the run's steps still fit the code.
    expect(variant({ code: lesson.code.replace('for(x=0;', 'for(x=m;') })).toContain('step 6 sets x from m, which has a box');
  });
  it('a check that reads a boxed variable, whose rows would give its value away; once per line (Relief’s 10:04 P3)', () => {
    // y<=m has the same length as y<=5, so the run's steps still fit the code; the check runs seven times.
    const problems = variant({ code: lesson.code.replace('y<=5', 'y<=m') });
    expect(problems.filter(problem => problem.startsWith('the check'))).toEqual(['the check y<=m on line 9 reads m, which has a box']);
    expect(boxProblems(lesson, trace).filter(problem => problem.startsWith('the check'))).toEqual([]);
  });
  it('a rule on a variable with no box, a rule the run does not keep, a box not on its line, a box no step sets', () => {
    expect(variant({ answer: { ...answer, first: 'x' } })).toContain('x has no box');
    expect(variant({ answer: { ...answer, first: 'm' } })).toContain("the run's m does not start at B");
    expect(variant({ answer: { ...answer, step: ['m', 'j'] } })).toContain("the run's m − j is not 1");
    expect(variant({ boxes: [{ line: 6, text: "'C';", var: 'ch' }, ...lesson.boxes!.slice(1)] })).toContain(`box "'C';": not on line 6 exactly once`);
    expect(variant({ boxes: [lesson.boxes![0], { line: 7, text: '0;', var: 'j' }, lesson.boxes![2]] })).toContain('no step on line 7 sets j and covers its box');
    expect(variant({ answer: { ...answer, line: 16 } })).toContain('line 16 does not print one letter at a time');
  });
});
