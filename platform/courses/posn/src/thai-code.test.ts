// Thai prose marks every Latin run as code (Prose.thaiPieces), and one run joins Latin tokens that only a space
// separates. So two code snippets need a Thai word between them: 'sum3 sum3' or "'A' ch1" would show as one code chip.
// A chip also ends at the last token with a letter, so 'ch_print = ch+((int)(y+(x-1)*5 - 1)%26)' is cut after "*5".
// Every Thai lesson text is filled as the player fills it and split as the player splits it.
import { describe, expect, it } from 'vitest';
import { thaiPieces, withoutLearner } from './components/Prose.tsx';
import { columnName, copyFor } from './components/shared.ts';
import { traceLessons } from './lessons.ts';
import { narrate } from './narrate.ts';
import { deriveRounds, fill, isCharVar, lessonLines, lines, literal, quoteIf, show, states, traceFacts } from './trace-core.ts';
import type { Copy } from './types.ts';

/** Ends in a C type or keyword: 'int x', 'for(int x' and 'else sum1++' are one statement, not two snippets. */
const KEYWORD = /(?:^|\W)(?:int|char|for|if|else|return|while|unsigned|long)$/;
/** A token that ends a value (a name, a number, a quoted letter or a bracket) / one that starts a name, number or quote. */
const ENDS_VALUE = /[\w'")\]]$/;
const STARTS_VALUE = /^[\w'"]/;
/** The Latin rest of an expression right after a chip: ' - 1' in 'y+(x-1)*5 - 1'. */
const REST = /^ +[-+*/%] *[\w(][^฀-๿]*/;
const count = (text: string, char: string) => text.split(char).length - 1;

/**
 * What is wrong with a Thai text's code chips:
 *  - cut: unbalanced brackets or quotes (an expression cut by a space inside it);
 *  - splits: a code line's expression whose end fell out of the chip ('y+(x-1)*5' + ' - 1');
 *  - joins: two snippets in one chip ('a b' where a ends a value and b starts one), unless the chip is printed as is in
 *    the code or the output, or a starts with a C type or keyword.
 */
export function codeProblems(text: string, code: readonly string[], printed: readonly string[]): string[] {
  const out: string[] = [];
  const pieces = thaiPieces(text);
  pieces.forEach((piece, i) => {
    if (!piece.code || printed.includes(piece.text)) return;
    // A cut or split expression is still part of a code line, so these come before the code-line exemption.
    if (count(piece.text, '(') !== count(piece.text, ')') || count(piece.text, "'") % 2 || count(piece.text, '"') % 2) { out.push(`cut «${piece.text}»`); return; }
    const rest = REST.exec(pieces[i + 1]?.text ?? '')?.[0].replace(/[\s(.?!,:;]+$/, '');
    if (rest && code.some(line => line.includes(piece.text + rest))) { out.push(`splits «${piece.text}|${rest}»`); return; }
    if (code.some(line => line.includes(piece.text))) return;
    // Spaces inside a string literal ("%d %d ") are part of it.
    const tokens = piece.text.replace(/"[^"]*"/g, '""').split(/ +/);
    const join = tokens.findIndex((token, k) => k > 0 && ENDS_VALUE.test(tokens[k - 1]) && STARTS_VALUE.test(token) && !KEYWORD.test(tokens[k - 1]));
    if (join > 0) out.push(`joins «${tokens[join - 1]} ${tokens[join]}» in «${piece.text}»`);
  });
  return out;
}

describe('the check itself', () => {
  const code = ['  int x,y,sum1,sum2 = 3,sum3;', '  printf("%c ",ch1);', '         ch_print = ch+((int)(y+(x-1)*5 - 1)%26);'];
  it('flags two snippets in one chip, and an expression cut or split by a space inside it', () => {
    expect(codeProblems('บรรทัด 14: ใส่ 45 ลงใน sum3 sum3 เก็บแค่ค่าของรอบล่าสุด', code, [])).toEqual(['joins «sum3 sum3» in «sum3 sum3»']);
    expect(codeProblems("ch เป็น 'A' ch1 จะเป็นอะไร", code, [])).toEqual(["joins «'A' ch1» in «'A' ch1»"]);
    expect(codeProblems('บรรทัด 12: ch_print = ch+((int)(y+(x-1)*5 - 1)%26) ทำงาน', code, [])).toEqual(['cut «ch_print = ch+((int)(y+(x-1)*5»']);
    expect(codeProblems('คิด y+(x-1)*5 - 1 ก่อน (คูณก่อนลบ)', code, [])).toEqual(['splits «y+(x-1)*5| - 1»']);
  });
  it('leaves one statement, a declaration, the printed code, a printed line and a value after = alone', () => {
    expect(codeProblems('บรรทัด 11 ทำ sum1 = sum1+sum2 แล้ว for(y = 1; y < x+1; y++) วน', code, [])).toEqual([]);
    expect(codeProblems('int x,y,sum1,sum2 = 3,sum3; ให้ค่า และ printf("%d %d ",A,B); พิมพ์ else sum1++ ทำงาน for(int x = 1; x < 6; x++) วน', code, [])).toEqual([]);
    expect(codeProblems('โปรแกรมพิมพ์ Sum = 1050 ออกมา และ x = 0 ก็นับ ตัวเลขเป็น y + 24', code, ['Sum = 1050'])).toEqual([]);
  });
});

/**
 * Known problems, pinned so that a fix makes this test fail until its entry is removed:
 *  - player: a quoted expression that ends in a number ('ch1 = ch1 + 1', 'y+(x-1)*5 - 1') stands alone between Thai
 *    words, but Prose.latinPart ends the chip at the last token with a letter; only the player can keep it whole.
 *  - owner: lessons outside batch 3b task C (theory2563, 2564, 2567m), reported for their owner to reword.
 *  - frozen: 2560 Q1's narration is pinned byte for byte in extensions.test.ts ("the 7 shipped lessons"); its line-10
 *    note ('sum ใช้ y …' after '… = 1') needs a Thai word first and that digest re-pinned in the same change.
 */
const PENDING: Record<string, string[]> = {
  // frozen
  'posn-2560-q1': ['narration line 10: joins «1 sum» in «y = 0+1 = 1 sum»'],
  // player
  'posn-2560-q9': ['habit 4: splits «ch1| + 1»', 'habit 4: splits «ch2| - 1»', 'quiz 1 prompt: splits «ch1 = ch1| + 1»'],
  'posn-2560-q4': ['habit 4: splits «sum = sum| % 26»', 'recap.bigIdea: splits «sum = sum| % 26»', 'quiz 1 prompt: splits «sum = sum| -1»'],
  'posn-2566m-q5': [
    'hint 1: splits «y+(x-1)*5| - 1»', 'worked: splits «y+(x-1)*5| - 1»', 'recap.tryAtHome: splits «y+(x-1)*5| - 1»',
    'quiz 1 prompt: cut «ch_print = ch+((int)(y+(x-1)*5»', 'quiz 1 why: splits «y+(x-1)*5| - 1»', 'quiz 1 notYet: splits «y+(x-1)*5| - 1»',
  ],
  // owner
  'posn-2567m-q1': ['worked: joins «5049 x» in «Sum = 5049 x»'],
  'posn-2567m-q7': ['worked: joins «807 for» in «sum = 807 for»', 'recap.changed: joins «x sum» in «x sum»'],
  'posn-2564-q2': ['narration line 3: joins «main x» in «main x»'],
  'posn-2564-q1': ['habit 4: cut «for(int i»'],
  'posn-2563-q2': ['habit 5: cut «printf("%c»', "narration line 9: joins «'B' printf» in «'B' printf»", 'narration line 12: joins «6 m» in «m = (6+0)%23 = 6 m»'],
  'posn-2563-q3': ['habit 2: cut «printf("»', "narration line 14: joins «'B' printf» in «'B' printf»", 'narration line 18: joins «6 m» in «m = (6+0)%23 = 6 m»'],
};

for (const lesson of traceLessons) {
  const trace = await lesson.trace();
  const code = lessonLines(lesson);
  const rounds = deriveRounds(trace, lesson.table, code);
  const memory = states(trace);
  const facts = traceFacts(trace, rounds, lesson.table);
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
  lesson.hints.forEach((hint, i) => raw(`hint ${i + 1}`, hint));
  withFacts('worked', lesson.worked);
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
  // Narration overrides and line notes as the replay says them: the note follows the step's own sentence.
  const narrated = new Map<string, string[]>();
  trace.steps.forEach((step, i) => {
    if (!lesson.lineNotes[step.line] && !(step.kind === 'decl' && lesson.narration.decl)) return;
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
    expect([...new Set(found)]).toEqual(PENDING[lesson.id] ?? []);
  });
}
