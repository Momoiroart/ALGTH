// Thai prose marks every Latin run as code (Prose.thaiPieces), and one run joins Latin tokens that only a space
// separates. So two code snippets need a Thai word between them: 'sum3 sum3' or "'A' ch1" would show as one code chip.
// A chip runs from the first to the last token with a letter plus the operators and operands joined to it by spaces
// (Prose.latinPart), so 'Sum = 1050' and 'x <= 20' stay whole; the check below catches any expression it still cuts.
// Every Thai lesson text is filled as the player fills it and split as the player splits it.
import { describe, expect, it } from 'vitest';
import { thaiPieces, withoutLearner, type Piece } from './components/Prose.tsx';
import { columnName, copyFor } from './components/shared.ts';
import { traceLessons } from './lessons.ts';
import { narrate } from './narrate.ts';
import { answerChecks, answerFacts } from './sets.ts';
import { checkLabel } from './TracePlayground.tsx';
import { deriveRounds, fill, isCharVar, lessonLines, lines, literal, quoteIf, show, states, traceFacts } from './trace-core.ts';
import type { Copy } from './types.ts';

/** Ends in a C type or keyword: 'int x', 'for(int x' and 'else sum1++' are one statement, not two snippets. */
const KEYWORD = /(?:^|\W)(?:int|char|for|if|else|return|while|unsigned|long)$/;
/** A token that ends a value (a name, a number, a quoted letter or a bracket) / one that starts a name, number or quote. */
const ENDS_VALUE = /[\w'")\]]$/;
const STARTS_VALUE = /^[\w'"]/;
/** The Latin rest of an expression right after a chip: ' - 1' in 'y+(x-1)*5 - 1', ' <= 20' in 'x <= 20'. */
const REST = /^ +(?:[-+*/%]|==|!=|<=|>=|<|>|=) *[-\w('][^฀-๿]*/;
/** The math steps' operators with a value on the far side: an equation cut there ('sum = 2' | ' × 55'; Relief's 11:42 P3). */
const MATH_AFTER = /^ *[×÷−–∩∪→] *\(*[-−\w'…{]/;
const MATH_BEFORE = /[-\w'…})] *[×÷−–∩∪→] *$/;
const MATH_ONLY = /^ *[×÷−–∩∪→] *$/;
/** After an equation's chip, an operator that goes on with it, whatever its operand (Thai words: 'y = 2' | ' × (จำนวนรอบ)';
 * a signed number: 'sum = 0' | ' + (-1) = -1'), or more numbers of a list ('A = 1' | ' 2 3 4 / …'): the chip alone shows
 * a false value (Relief's 13:20 P3). */
const OPERATOR_AFTER = /^ *[-+*/%×÷−–] *\S/;
const MORE_NUMBERS = /^ +-?\d/;
/** A chip that starts with the last value of a list before it, then a new statement ('…, ' | '24 → A = {H, K, N}';
 * Relief's 13:20 P3). An item that is an expression stays ('2 × x, 2 × x − 1, …, 1'). */
const PULLED = /^-?\d+(?:\.\d+)? *(?:→|=(?!=))/;
const count = (text: string, char: string) => text.split(char).length - 1;

/**
 * What is wrong with a Thai text's code chips:
 *  - cut: unbalanced brackets or quotes (an expression cut by a space inside it);
 *  - splits: a code line's expression whose end fell out of the chip ('y+(x-1)*5' + ' - 1'), or an equation cut at an
 *    operator, before Thai words or a number list, or after a list's last value;
 *  - joins: two snippets in one chip ('a b' where a ends a value and b starts one), unless the chip is printed as is in
 *    the code or the output, or a starts with a C type or keyword.
 */
export function codeProblems(text: string, code: readonly string[], printed: readonly string[], split: (text: string) => Piece[] = thaiPieces): string[] {
  const out: string[] = [];
  const pieces = split(text);
  pieces.forEach((piece, i) => {
    if (!piece.code || printed.includes(piece.text)) return;
    // A cut or split expression is still part of a code line, so these come before the code-line exemption.
    if (count(piece.text, '(') !== count(piece.text, ')') || count(piece.text, '{') !== count(piece.text, '}') || count(piece.text, "'") % 2 || count(piece.text, '"') % 2) { out.push(`cut «${piece.text}»`); return; }
    const rest = REST.exec(pieces[i + 1]?.text ?? '')?.[0].replace(/[\s(.?!,:;]+$/, '');
    if (rest && code.some(line => line.includes(piece.text + rest))) { out.push(`splits «${piece.text}|${rest}»`); return; }
    const after = pieces[i + 1]?.text ?? ''; const before = pieces[i - 1]?.text ?? '';
    if (MATH_AFTER.test(after) || MATH_BEFORE.test(before) || (MATH_ONLY.test(after) && pieces[i + 2]?.code)) { out.push(`splits at an operator «${before.slice(-6)}|${piece.text}|${after.slice(0, 6)}»`); return; }
    // The prose after the chip, up to the next chip: Thai words and Latin marks come as separate pieces (' × (', 'จำนวน…').
    let prose = ''; for (let j = i + 1; j < pieces.length && !pieces[j].code; j++) prose += pieces[j].text;
    if (piece.text.includes('=') && (OPERATOR_AFTER.test(prose) || (/\d$/.test(piece.text) && MORE_NUMBERS.test(prose)))) { out.push(`splits before Thai or a list «${piece.text}|${prose.slice(0, 8)}»`); return; }
    if (/, *$/.test(before) && PULLED.test(piece.text)) { out.push(`pulls a list's value into «${piece.text}»`); return; }
    // A number right before the chip, with at most a bracket between ("แถวที่ 1 ('A' + 1 + 2 = 'D')", "4.1 A ∩ B"): Thai has
    // no word spaces, so the number reads as part of the code (Relief's 08:28 and 16:54 P3s). A paper's file after its year
    // ("2560 (theory2560.pdf") is a name, not code.
    if (/(?:^|[^\d.])\d+(?:\.\d+)? +\(?$/.test(before) && !/^\(?[\w-]+\.pdf\b/.test(piece.text)) { out.push(`a number before «${before.slice(-6)}|${piece.text}»`); return; }
    if (code.some(line => line.includes(piece.text))) return;
    // Spaces inside a string literal ("%d %d ") are part of it.
    const tokens = piece.text.replace(/"[^"]*"/g, '""').split(/ +/);
    const join = tokens.findIndex((token, k) => k > 0 && ENDS_VALUE.test(tokens[k - 1]) && STARTS_VALUE.test(token) && !KEYWORD.test(tokens[k - 1]));
    if (join > 0) out.push(`joins «${tokens[join - 1]} ${tokens[join]}» in «${piece.text}»`);
  });
  return out;
}

describe('the check itself', () => {
  const code = ['  int x,y,sum1,sum2 = 3,sum3;', '  printf("%c ",ch1);', '         ch_print = ch+((int)(y+(x-1)*5 - 1)%26);', '    for(x = 0; x <= 20; x++)'];
  /** A splitter that marks the [bracketed] parts as code: the detector is checked on its own, whatever Prose does. */
  const marked = (text: string): Piece[] => text.split(/(\[[^\]]*\])/).filter(Boolean).map(part => (part.startsWith('[') ? { text: part.slice(1, -1), code: true } : { text: part, code: false }));
  it('flags two snippets in one chip, and an expression cut or split by a space inside it', () => {
    expect(codeProblems('บรรทัด 14: ใส่ 45 ลงใน sum3 sum3 เก็บแค่ค่าของรอบล่าสุด', code, [])).toEqual(['joins «sum3 sum3» in «sum3 sum3»']);
    expect(codeProblems("ch เป็น 'A' ch1 จะเป็นอะไร", code, [])).toEqual(["joins «'A' ch1» in «'A' ch1»"]);
    expect(codeProblems('บรรทัด 12: [ch_print = ch+((int)(y+(x-1)*5] - 1)%26) ทำงาน', code, [], marked)).toEqual(['cut «ch_print = ch+((int)(y+(x-1)*5»']);
    expect(codeProblems('คิด [y+(x-1)*5] - 1 ก่อน (คูณก่อนลบ)', code, [], marked)).toEqual(['splits «y+(x-1)*5| - 1»']);
    expect(codeProblems('เงื่อนไข [x] <= 20 เป็นเท็จ', code, [], marked)).toEqual(['splits «x| <= 20»']);
  });
  it('the player keeps these whole: an expression ending in a number, a comparison, an output line', () => {
    expect(codeProblems('บรรทัด 12: ch_print = ch+((int)(y+(x-1)*5 - 1)%26) ทำงาน', code, [])).toEqual([]);
    expect(codeProblems('คิด y+(x-1)*5 - 1 ก่อน และ x<=20 กับ x <= 20 เป็นเท็จ', code, [])).toEqual([]);
    expect(thaiPieces('โปรแกรมพิมพ์ Sum = 1050 ออกมา').filter(piece => piece.code).map(piece => piece.text)).toEqual(['Sum = 1050']);
  });
  it('leaves one statement, a declaration, the printed code, a printed line and a value after = alone', () => {
    expect(codeProblems('บรรทัด 11 ทำ sum1 = sum1+sum2 แล้ว for(y = 1; y < x+1; y++) วน', code, [])).toEqual([]);
    expect(codeProblems('int x,y,sum1,sum2 = 3,sum3; ให้ค่า และ printf("%d %d ",A,B); พิมพ์ else sum1++ ทำงาน for(int x = 1; x < 6; x++) วน', code, [])).toEqual([]);
    expect(codeProblems('โปรแกรมพิมพ์ Sum = 1050 ออกมา และ x = 0 ก็นับ ตัวเลขเป็น y + 24', code, ['Sum = 1050'])).toEqual([]);
  });
  it('flags an equation cut before Thai words or a number list, or holding a list’s last value (Relief’s 13:20 P3)', () => {
    const kinds = (text: string) => codeProblems(text, code, []).map(problem => problem.split(' «')[0]);
    for (const text of ['ดังนั้น y = 2 × (จำนวนรอบ)', 'แต่ละลูปบวก: sum = sum + ค่านั้น', 'A = 1 2 3 4 / 2 3 4 5']) expect(kinds(text), text).toEqual(['splits before Thai or a list']);
    expect(codeProblems('บรรทัด 6: x = 6, 9, …, 24 → A = {H, K, N}', code, [])).toEqual(["pulls a list's value into «24 → A = {H, K, N}»"]);
    // The rewordings keep each equation whole, and a list of expressions stays.
    expect(kinds('ดังนั้น y = 2 × n โดย n คือจำนวนรอบ และ A ทีละแถว: 1 2 3 4 / 2 3 4 5 และ x = 6, 9, …, 24 จึงได้ A = {H, K, N}')).toEqual([]);
    expect(kinds('แล้ว y = 2 × x, 2 × x − 1, …, 1 รวม 2 × x รอบย่อย')).toEqual([]);
  });
  it('flags a number right before a chip, a bracket between or not, but not a paper’s file after its year (Relief’s 16:54 P3)', () => {
    const kinds = (text: string) => codeProblems(text, code, []).map(problem => problem.split(' «')[0]);
    for (const text of ["D เป็นตัวที่สามของแถวที่ 1 ('A' + 1 + 2 = 'D')", 'คำตอบ 4.1 A ∩ B ถูกต้องทุกตัว', 'แถวที่ 1 (y = 0)']) expect(kinds(text), text).toEqual(['a number before']);
    for (const text of ["D เป็นตัวที่สามของแถวที่ 1 (เพราะ 'A' + 1 + 2 = 'D')", 'คำตอบข้อ 4.1: A ∩ B ถูกต้องทุกตัว', 'สอวน. 2560 (theory2560.pdf · หน้า 2)']) expect(kinds(text), text).toEqual([]);
  });
  it('keeps a bracketed negative number in its equation: sum = 0 + (-1) = -1 (Relief’s 13:20 P3, 2566e Q6’s line 5)', () => {
    expect(thaiPieces('บรรทัด 5 ทำให้ sum = 0 + (-1) = -1 แล้ว').filter(piece => piece.code).map(piece => piece.text)).toEqual(['sum = 0 + (-1) = -1']);
    // Cut as 3651133 cut it, the check flags it.
    expect(codeProblems('บรรทัด 5 ทำให้ [sum = 0] + (-1) = -1 แล้ว', code, [], text => text.split(/(\[[^\]]*\])/).filter(Boolean).map(part => (part.startsWith('[') ? { text: part.slice(1, -1), code: true } : { text: part, code: false }))))
      .toEqual(['splits before Thai or a list «sum = 0| + (-1) »']);
  });
  it('flags an equation cut at its −, as Prose cut 2562 Q3’s steps before 3651133 (a chip read \'B\' = 67)', () => {
    const problems = codeProblems("แต่ละตัวอยู่ถัดจากตัวก่อนหน้าหนึ่งตัว: ['C'] − ['B' = 67] − [66 = 1]", code, [], marked);
    expect(problems).toHaveLength(2);
    for (const problem of problems) expect(problem).toMatch(/^splits at an operator/);
  });
});

for (const lesson of traceLessons) {
  const trace = await lesson.trace();
  const code = lessonLines(lesson);
  const rounds = deriveRounds(trace, lesson.table, code);
  const memory = states(trace);
  const facts = { ...traceFacts(trace, rounds, lesson.table), ...answerFacts(lesson, trace) };
  const printed = [...lines(trace.stdout).map(line => line.trim()), facts.output];
  const t = copyFor('th', lesson);

  /** Every Thai text the player shows for this lesson, filled as the player fills it, by where it comes from. */
  const texts: [string, string][] = [];
  const add = (where: string, text: string) => {
    // With a name the parts around {learner} are split separately; without one the slot is dropped (withoutLearner).
    if (!text.includes('{learner}')) { texts.push([where, text]); return; }
    text.split('{learner}').forEach((part, i) => texts.push([`${where} (part ${i + 1})`, part]));
    texts.push([where, withoutLearner(text)]);
  };
  const raw = (where: string, copy: Copy) => add(where, copy.th);
  const withFacts = (where: string, copy: Copy) => add(where, fill(copy.th, facts));
  raw('title', lesson.title); raw('prompt', lesson.prompt); raw('predict', lesson.predict); raw('notePrompt', lesson.notePrompt);
  raw('source', lesson.source); raw('citation', lesson.citation);
  lesson.hints.forEach((hint, i) => raw(`hint ${i + 1}`, hint));
  // The hints' math steps, filled as the player fills them (Relief's 11:42 P3). A step's printed rows ({screen}) stand in
  // a block of their own, so only the text around them is prose (Relief's 13:20 P3).
  lesson.hints.forEach((hint, i) => (hint.math ?? []).forEach((step, k) => step.th.split('{screen}').forEach(part => add(`hint ${i + 1} step ${k + 1}`, fill(part, facts)))));
  withFacts('worked', lesson.worked);
  // The result card's check labels ("คำตอบข้อ 4.1: A ∩ B ถูกต้องทุกตัว"; Relief's 16:54 P3).
  answerChecks(lesson, trace).forEach((check, i) => add(`check ${i + 1}`, checkLabel(lesson, check).th));
  lesson.habits.forEach((habit, i) => withFacts(`habit ${i + 1}`, habit));
  for (const [key, copy] of Object.entries(lesson.recap)) withFacts(`recap.${key}`, copy);
  lesson.quiz.forEach((stop, i) => {
    const before = memory[stop.at - 1] ?? {};
    const values = { ...Object.fromEntries(trace.vars.map(name => [name, show(before[name])])), before: show(before[stop.var]) };
    for (const part of ['prompt', 'why', 'notYet'] as const) add(`quiz ${i + 1} ${part}`, fill(stop[part].th, values));
  });
  // Player texts a lesson rewords, filled like the player: for each column ({column}, {mine}) with round 2's values.
  const second = rounds.rows[1];
  for (const [key, copy] of Object.entries(lesson.copy ?? {}) as [string, Copy][]) for (const column of lesson.table.columns) {
    const values = {
      n: 2, m: 9, round: 2, rows: 3, same: 2, total: rounds.rows.length, line: column.line, var: lesson.table.round.var,
      value: literal(memory[second.start][lesson.table.round.var]), column: columnName(t, column),
      mine: quoteIf(isCharVar(trace, column.var), second.cells[column.id]?.value ?? '9'), sentence: '',
    };
    add(`copy.${key}`, fill(copy.th, values));
  }
  // Every step's sentence as the replay says it, a line note after it (Relief's 13:20 P3: 2566e Q6's line 5 dropped
  // "+ (-1) = -1" from its chip, and only lines with a note were read).
  const narrated = new Map<string, string[]>();
  trace.steps.forEach((step, i) => {
    const where = `narration line ${step.line}`;
    narrated.set(where, [...(narrated.get(where) ?? []), narrate(lesson, trace, rounds, i, 'th', memory)]);
  });
  for (const [where, sentences] of narrated) for (const sentence of new Set(sentences)) texts.push([where, sentence]);

  it(`${lesson.id}: no Thai text joins two code snippets in one chip, or cuts or splits one`, () => {
    const found: string[] = []; const noted = new Set<string>();
    for (const [where, text] of texts) for (const problem of codeProblems(text, code, printed)) {
      // A line note repeats in every step of its line: its first problem is enough.
      if (where.startsWith('narration')) { if (noted.has(where)) continue; noted.add(where); }
      found.push(`${where.replace(/ \(part \d+\)$/, '')}: ${problem}`);
    }
    expect([...new Set(found)]).toEqual([]);
  });
  // 2562 Q3's steps write letters as their codes: cut at its −, an equation shows a false value in a chip ('B' = 67, or
  // m = 1 beside m = 0). Each stays one chip (Relief's 12:12 P3).
  if (lesson.id === 'posn-2562-q3') it(`${lesson.id}: each equation in the steps is one chip, so no chip shows a false value`, () => {
    const chips = texts.filter(([where]) => / step \d+$/.test(where)).flatMap(([, text]) => thaiPieces(text).filter(piece => piece.code).map(piece => piece.text));
    for (const whole of ["'E' − 'A' = 69 − 65 = 4", "'C' − 'B' = 67 − 66 = 1", "'V' − 'B' = 86 − 66 = 20", 'j − m = 1']) expect(chips).toContain(whole);
    for (const cut of ["'A' = 69", "'B' = 67", "'B' = 86", 'm = 1']) expect(chips).not.toContain(cut);
  });
}
