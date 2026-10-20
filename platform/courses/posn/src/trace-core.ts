// Pure logic for the POSN written-test player: no React, no DOM, no network.
// Everything the learner is shown or marked against is derived from the compiled trace plus the
// lesson's table config; no value is typed by hand.
import type { CValue, CheckRef, CompiledTrace, TraceColumn, TraceLesson, TraceStep, TraceTable, Worksheet } from './types.ts';

export type State = Record<string, CValue>;

/**
 * The replay budget for one lesson's trace (E7): at most this many steps, and this many bytes of JSON (UTF-8), so
 * the lazy trace chunk stays small and the replay stays quick on a phone. trace-build refuses a trace over either,
 * trace-data.test checks every lesson, and scripts/check-lesson-chunks.mjs checks the built chunks (640 KB).
 */
export const MAX_TRACE_STEPS = 8000;
/** A box value as a child reads it: Python's "<function down at 0x…>" becomes "function down" (Relief 11:25 P3: the
 * address is noise, and changes every run). */
export const shownValue = (value: string) => value.replace(/^<function ([\w.<>]+) at 0x[0-9a-fA-F]+>$/, 'function $1').replace(/^<(?:[\w.]+\.)?(\w+) object at 0x[0-9a-fA-F]+>$/, '$1 object').replace(/^<class '(?:[\w.]+\.)?(\w+)'>$/, 'class $1');
export const MAX_TRACE_BYTES = 600_000;

/**
 * revealAt: the step that shows the value in the computer's table. pauseAt (E13 exit cells, E15 end cells and E16
 * printed cells only): a wrong or empty cell pauses the paper replay before this step, which is never after revealAt
 * (see deriveRounds).
 */
export interface Cell { value: string; revealAt: number; pauseAt?: number }
/**
 * band: with table.outer (E13), the pass of the outer loop (0-based index into Rounds.bands) the row belongs to.
 * loop: with table.then (E15), the loop whose pass made the row (0 = table.round, k = table.then[k - 1]).
 */
export interface Round { start: number; end: number; cells: Record<string, Cell>; band?: number; loop?: number }
/** E13: one pass of table.outer: its TRUE check, and the outer variable there. */
export interface Band { start: number; value: string }
/** bands: only with table.outer, one per TRUE check of it (a band may hold no rows, e.g. with event rows). */
export interface Rounds { rows: Round[]; exit: { at: number; value: string } | null; bands?: Band[] }

/** A Python float as Python prints it: 32.0, not 32. */
const pyFloat = (v: number) => (Number.isInteger(v) && Math.abs(v) < 1e16 ? v.toFixed(1) : String(v));
/** A value as Python writes it inside a list or a sentence: a str quoted ('ab'), the rest as print() shows it. */
const pyRepr = (value: CValue): string => (value.t === 'str' ? `'${value.v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'` : show(value));
/**
 * How a learner would write a value: digits for ints, the letter for chars, "?" while unset, □ while hidden (E21); a
 * Python value as print() shows it (32.0, True, the text of a str, [1, 'a'] for a list).
 */
export const show = (value: CValue | undefined): string => {
  if (!value || value.t === 'unset') return '?';
  switch (value.t) {
    case 'hidden': return '□';
    case 'char': return String.fromCharCode(value.v);
    case 'float': return pyFloat(value.v);
    case 'bool': return value.v ? 'True' : 'False';
    case 'str': return value.v;
    case 'list': return `[${value.v.map(pyRepr).join(', ')}]`;
    default: return String(value.v);
  }
};
/** A value as the code writes it inside sentences: a char as a C literal ('A', '['), a Python str quoted, else show(). */
export const literal = (value: CValue | undefined): string => (value?.t === 'char' ? `'${show(value)}'` : value?.t === 'str' ? pyRepr(value) : show(value));
/** A letter the learner wrote (already read by norm), quoted like C when its column holds a char: I -> 'I'. */
export const quoteIf = (char: boolean, text: string) => (char && text !== '' ? `'${text}'` : text);

/** The trace stores this variable as a char (a letter): the learner writes the letter, e.g. A (or 'A'). */
export const isCharVar = (trace: CompiledTrace, name: string) => trace.steps.some(step => step.set?.[name]?.t === 'char');
/** The keyboard for a working-space column: its own setting, else text for a char variable, else numeric. */
export const columnInput = (trace: CompiledTrace, column: TraceColumn): 'numeric' | 'text' =>
  column.input ?? (column.at === 'out' || isCharVar(trace, column.var) || isWordVar(trace, column.var) ? 'text' : 'numeric');
/** The trace holds this Python variable as a str, bool or list: the learner writes words or brackets, not only digits. */
export const isWordVar = (trace: CompiledTrace, name: string) => trace.steps.some(step => ['str', 'bool', 'list'].includes(step.set?.[name]?.t ?? ''));
/**
 * The keyboard for each working-space column (columnInput), but when a number below 0 is in the rows a learner writes
 * (belowZero: not the example rows, so 2567m Q1 keeps its number pad) every number column without its own setting takes
 * the text keyboard: a phone's number pad has no minus key, and a text keyboard on that column alone would say it goes
 * below 0 (Relief's 00:23 and 01:40 P3s: 2566m Q1's a, 2564 Q4's i, 2566e Q6's sum).
 */
export function columnInputs(trace: CompiledTrace, rounds: Rounds, table: TraceTable): ('numeric' | 'text')[] {
  const negative = belowZero(rounds, table);
  return table.columns.map(column => (negative && !column.input ? 'text' : columnInput(trace, column)));
}
/**
 * A number below 0 in the rows a learner writes (the example rows are given: 2567m Q1's negatives are all in them). The
 * lesson's keyboards follow it, a quiz's too, never one answer's sign (Relief's 01:40 P3: 2566e Q6's quiz expects -1).
 */
export const belowZero = (rounds: Rounds, table: TraceTable) =>
  rounds.rows.slice(table.example).some(round => Object.values(round.cells).some(cell => /^-\d/.test(cell.value)));

/** Every variable after each step: states[i] is the memory right AFTER steps[i] ran. */
export function states(trace: CompiledTrace): State[] {
  const now: State = {};
  return trace.steps.map(step => { Object.assign(now, step.set ?? {}); return { ...now }; });
}
/** Memory before steps[i] ran. */
export const before = (all: State[], i: number): State => (i > 0 ? all[i - 1] : {});
/**
 * E16: the variables a printed column's printf prints as they are, the arguments that are one name each:
 * printf("%c  ",ch1) prints ch1. An argument that computes (ch+x+y, 'B'+x) holds no variable's value as it is.
 */
export function printedVars(code: string): string[] {
  const call = code.match(/^\s*printf\s*\(\s*"(?:[^"\\]|\\.)*"\s*((?:,\s*[^,()]+)*)\)\s*;?\s*$/);
  return call ? call[1].split(',').map(arg => arg.trim()).filter(arg => /^[A-Za-z_]\w*$/.test(arg)) : [];
}

/**
 * The code by PRINTED line number: index line - 1 holds printed line `line`. A paper that numbers its code from
 * `first` (E5, e.g. 8) gets first - 1 empty entries in front, so every lookup by a printed number stays code[line - 1].
 */
export const codeLines = (code: string, first = 1) => [...Array.from({ length: Math.max(first - 1, 0) }, () => ''), ...code.replace(/\r\n?/g, '\n').split('\n')];
/** The lesson's code by printed line number (TraceLesson.firstLine): use this, never codeLines(lesson.code). */
export const lessonLines = (lesson: Pick<TraceLesson, 'code' | 'firstLine'>) => codeLines(lesson.code, lesson.firstLine);
export const hlText = (code: string[], step: TraceStep) => (code[step.line - 1] ?? '').slice(step.hl[0], step.hl[1]);

/** x++ / ++x / x-- / --x, alone (a trailing ; allowed): recorded as an 'update' step (E8). */
export const INCREMENT = /^\s*(?:(?:\+\+|--)\s*[A-Za-z_]\w*|[A-Za-z_]\w*\s*(?:\+\+|--))\s*;?\s*$/;
/** lhs op= rhs (+= -= *= /= %=), a trailing ; allowed: [, lhs, op, rhs]. Never ==, <=, >=, !=. Also an 'update' step (E8). */
export const COMPOUND = /^\s*([A-Za-z_]\w*(?:\s*\[[^\]]*\])?)\s*([-+*/%])=(?!=)\s*(.+?)\s*;?\s*$/;

/** The step is this check: a 'cond' step on the same printed line with exactly this checked text. */
export const isCheckOf = (code: string[], step: TraceStep, check: CheckRef) => step.kind === 'cond' && step.line === check.line && hlText(code, step) === check.hl;

/** The loops whose passes make the table's rows, in running order: table.round, then table.then's (E15). */
export const loopChain = (table: TraceTable): readonly TraceTable['round'][] => (table.then ? [table.round, ...table.then] : [table.round]);
/** The loop whose pass made this row: table.round, or with table.then (E15) the row's own loop. */
export const rowLoop = (table: TraceTable, round: Round) => loopChain(table)[round.loop ?? 0] ?? table.round;
/** E15: the column has a cell in this row's loop (a column without `loops` is in every loop's rows). */
export const holds = (column: TraceColumn, round: Round) => !column.loops || column.loops.includes(round.loop ?? 0);

/**
 * Rounds of the table's loop. A round starts at a TRUE check of table.round and ends before the next
 * check. A cell holds its variable right after the LAST run of its column's line in that round (or, for
 * at:'start', the value when the round starts). revealAt = the step that first makes that value visible:
 * never before its round starts, so a variable written once before the loop (x = 2) does not show every
 * round of the computer's table (and the round count) at step 1. A column whose line did not run in a round has
 * no cell in it (E2, TraceColumn.sparse).
 * With table.rowsWhen (E3 event rows) a row starts at the first TRUE row check inside a round of the loop and ends
 * where that round ends (before the loop's next check); a round with no TRUE row check makes no row. The loop's
 * FALSE check is the exit either way.
 * An at: 'exit' column (E13) holds its variable at the FALSE check of its inner loop in the round (the last one).
 * Its value was written a few steps before that check (2560 Q4: sum = sum -1, then x++, then x<=20 is false), so the
 * paper replay pauses earlier, at pauseAt: the step that put the final value in the variable (the first step of the
 * round after which it holds that value up to the check; a later write of the same value comes after it). A round
 * that leaves the variable as it was (2562 Q8 when A++ never runs) pauses at round.start + 1: the round has started
 * (the paper has the row), nothing in it has run, and the value in memory is the one the paper's previous row holds.
 * With table.outer (E13 bands) each TRUE outer check starts a band (Rounds.bands) and each row notes its band; the
 * outer loop's FALSE check is the exit, and the FALSE checks of table.round only end a round.
 * With table.then (E15 sequential loops) the loops of loopChain take turns: a TRUE check of any of them starts a row
 * (with rowsWhen, opens a pass in which a TRUE row check starts one) and each row notes its loop (Round.loop); a FALSE
 * check ends that loop only, and the last loop's FALSE check is the exit. Steps between two loops belong to no row.
 * A column for some loops only (TraceColumn.loops) has no cell in the other loops' rows. An at: 'end' column holds its
 * variable after the row's last step; it shows from the step that wrote that value in the row, and a wrong or blank
 * one pauses there (pauseAt). A row that leaves it as it was shows it once the row is over, and pauses before the step
 * that wrote it since the row before (a line between two loops), or at round.start + 1 when the row before held it.
 * An at: 'out' column (E16) holds what its line prints in the row, ends trimmed; it shows once printed, and a wrong or
 * blank one pauses before the line's first print in the row. A printf that prints a variable (printedVars: ch1 in
 * printf("%c  ",ch1)) shows its value in memory from the step that wrote it, which may be in the row before (2567m Q6's
 * ch1 = ch1+1 after the print), so its cell pauses at the first step of that value's run up to the print, looking back
 * no further than the column's last print (Relief's 23:52 P2 2). When the value is known (the column's last print
 * printed it too, or a declaration states it: char ch2 = 'Z';, which the code shows from the start), it pauses at the
 * print, or before a step that writes the value again on the way there, whose narration would say it.
 */
export function deriveRounds(trace: CompiledTrace, table: TraceTable, code: string[]): Rounds {
  const all = states(trace); const rows: Round[] = []; let exit: Rounds['exit'] = null; let current: Round | null = null;
  const events = table.rowsWhen; const outer = table.outer; const bands: Band[] = []; let inLoop = false;
  const chain = loopChain(table); let loop = 0;
  // E16: what each at: 'out' column's line has printed so far in the row (its cell holds it with the ends trimmed).
  let printed: Record<string, string> = {};
  const lastWrite = (name: string, upTo: number) => { for (let i = upTo; i >= 0; i--) if (trace.steps[i].set?.[name]) return i; return -1; };
  // E16: the step of each at: 'out' column's last print in a row so far; a printed variable's value counts from there.
  const lastPrint: Record<string, number> = {};
  // The step is a declaration that gives the variable a value the code states: char ch2 = 'Z'; or int m = 5;. Not an
  // assignment: whether m = 0; runs in a pass is for the learner to trace (2566m Q1's line 17).
  const statesLiteral = (at: number, name: string) => {
    const step = trace.steps[at];
    if (step?.kind !== 'decl' || !step.set?.[name]) return false;
    const text = (code[step.line - 1] ?? '').slice(step.hl[0], step.hl[1]);
    return new RegExp(`(?:^|\\W)${name}\\s*=\\s*(?:'(?:[^'\\\\]|\\\\.)'|-?\\d+)\\s*(?:[,;]|$)`).test(text);
  };
  // The first step in [from, to) that writes the variable, else to.
  const writes = (name: string, from: number, to: number) => { for (let k = from; k < to; k++) if (trace.steps[k].set?.[name]) return k; return to; };
  // Where a printed cell's value first shows (see the doc above). When it is known, only a step that writes it again
  // before the print shows it (its narration says the value), else the print itself.
  const printedFrom = (column: TraceColumn, i: number) => {
    const floor = lastPrint[column.id] ?? -1;
    return Math.min(i, ...printedVars(column.code).map(name => {
      const value = show(all[i][name]); let held = i - 1;
      while (held > floor && show(all[held][name]) === value) held--;
      const from = held + 1;
      if (from === floor + 1 && floor >= 0 && show(all[floor][name]) === value) return writes(name, from, i);
      return statesLiteral(from, name) ? writes(name, from + 1, i) : from;
    }));
  };
  const open = (i: number) => {
    const round: Round = { start: i, end: i, cells: {} }; printed = {};
    if (outer) round.band = bands.length - 1;
    if (table.then) round.loop = loop;
    for (const column of table.columns) if (column.at === 'start' && holds(column, round)) round.cells[column.id] = { value: show(all[i][column.var]), revealAt: Math.max(lastWrite(column.var, i), i) };
    return round;
  };
  // A row that never changes the value: where it was written since the row before ended (a line between two loops, as
  // 2566 end-of-camp Q6's line 15 resets sum before the last loop), else round.start + 1 (the row before holds it).
  const keptFrom = (name: string, value: string, start: number) => {
    const floor = rows.at(-1)?.end ?? -1; let at = start;
    while (at - 1 > floor && show(all[at - 1][name]) === value) at--;
    // `at` is the step that wrote it when that came after the row before (at > floor + 1, or the row before ended
    // holding something else); otherwise the row before already held it.
    return at > floor + 1 || (floor >= 0 && show(all[floor][name]) !== value) ? at : start + 1;
  };
  const close = () => {
    if (!current) return;
    for (const column of table.columns) {
      if (column.at !== 'end' || !holds(column, current)) continue;
      // The first step of the row after which the variable holds its final value; none when the row never changed it.
      const value = show(all[current.end][column.var]); let held = current.end;
      while (held >= current.start && show(all[held][column.var]) === value) held--;
      const wrote = held + 1 > current.start;
      current.cells[column.id] = wrote ? { value, revealAt: held + 1, pauseAt: held + 1 }
        : { value, revealAt: Math.max(current.end, current.start + 1), pauseAt: keptFrom(column.var, value, current.start) };
    }
    rows.push(current); current = null;
  };
  trace.steps.forEach((step, i) => {
    if (outer && isCheckOf(code, step, outer)) {
      close(); inLoop = false;
      if (step.cond) bands.push({ start: i, value: show(all[i][outer.var]) });
      else exit = { at: i, value: show(all[i][outer.var]) };
      return;
    }
    const k = chain.findIndex(check => isCheckOf(code, step, check));
    if (k >= 0) {
      close(); inLoop = !!step.cond;
      if (!step.cond) { if (!outer && k === chain.length - 1) exit = { at: i, value: show(all[i][chain[k].var]) }; return; }
      loop = k;
      // Event rows: this round of the loop makes a row only when one of the row checks is TRUE in it.
      if (!events) current = open(i);
      return;
    }
    if (events && !current && inLoop && step.cond && events.some(check => isCheckOf(code, step, check))) { current = open(i); return; }
    if (!current) return;
    current.end = i;
    for (const column of table.columns) {
      if (!holds(column, current)) continue;
      const written = step.set?.[column.var];
      if (!column.at && step.line === column.line && written) current.cells[column.id] = { value: show(written), revealAt: i };
      // E13: the value when the inner loop ends, shown once its FALSE check has run; the paper pauses where it was written.
      else if (column.at === 'exit' && step.cond === false && isCheckOf(code, step, { line: column.line, hl: column.code })) {
        const value = show(all[i][column.var]); let held = i - 1;
        while (held >= current.start && show(all[held][column.var]) === value) held--;
        current.cells[column.id] = { value, revealAt: i, pauseAt: Math.max(held + 1, current.start + 1) };
      }
      // E16: what the line prints in the row, shown once printed; a wrong or blank one pauses before its first print,
      // or where the variable it prints took that value (printedFrom).
      else if (column.at === 'out' && step.kind === 'out' && step.line === column.line) {
        printed[column.id] = (printed[column.id] ?? '') + (step.out ?? '');
        current.cells[column.id] = { value: printed[column.id].trim(), revealAt: i, pauseAt: current.cells[column.id]?.pauseAt ?? printedFrom(column, i) };
        lastPrint[column.id] = i;
      }
    }
  });
  close();
  return outer ? { rows, exit, bands } : { rows, exit };
}

/**
 * The computer's table after `at` steps: a row appears only once its round has started (its TRUE check has run)
 * and one of its cells is revealed, so the table never shows more rows than the rounds played so far.
 */
export const visibleRounds = (rounds: Rounds, table: TraceTable, at: number): Round[] =>
  rounds.rows.filter(round => round.start < at && (table.columns.some(column => (round.cells[column.id]?.revealAt ?? Infinity) < at) || roundOver(round, at)));
/** The round has played to its end: a column with no cell in it did not run there (E2), so the table can say so. */
export const roundOver = (round: Round, at: number) => round.end < at;
/**
 * Where a row starts to give its values away: its start, or earlier when a cell's value is written before the row
 * starts (an at: 'end' cell, Cell.pauseAt): 2567m Q3's line 14 adds that pass's x before the row's check on line 15.
 * The gates and a 'missing' pause stop here, so they never show the next row's value (Relief's 22:29 P3).
 */
export const opens = (round: Round) => Math.min(round.start, ...Object.values(round.cells).map(cell => cell.pauseAt ?? round.start));
/**
 * How far a replay limit reaches into the table: how many rows have started (as the hint buttons count them), and
 * whether the last of them is cut short (its last step not played). A printed cell's value may be written at the end
 * of the row before (2567m Q5, 2567m Q6, 2562 Q3: the letter changes after its print), and a limit stops before that
 * step (opens), so "up to the end of row 3" would not be true there (Relief's 01:40 P3).
 */
export function reach(rounds: Rounds, limit: number): { round: number; cut: boolean } {
  const started = rounds.rows.filter(round => round.start < limit); const last = started.at(-1);
  return { round: started.length, cut: !!last && limit <= last.end };
}
/** E17: the box's stop comes before the table's last row starts: a box in an inner loop's bound (2567m Q8). */
export const boxBeforeLastRow = (rounds: Rounds, boxAt = -1) => boxAt >= 0 && boxAt < (rounds.rows.at(-1)?.start ?? Infinity);
/**
 * E17: the box's stop leaves rows out of the comparison: it comes at or before the last row's start, so that row and
 * any after it are never compared (2567m Q4's stop is row 17's start; 2567m Q8's is an inner loop's bound). The card
 * says so (Relief's 10:04 P3); the replay's note and an extra row's card go by boxBeforeLastRow.
 */
export const boxLeavesRows = (rounds: Rounds, boxAt = -1) => boxAt >= 0 && boxAt <= (rounds.rows.at(-1)?.start ?? Infinity);

// ---- The answer box: marked like paper -------------------------------------------------------
/** CRLF -> LF; blank lines around the whole answer and spaces at line ENDS never count; spaces INSIDE a
 *  line do ("T  R"). 'edges-free' also forgives spaces at a line START; 'exact' counts them. */
export function lines(text: string, spacing: 'edges-free' | 'exact' = 'edges-free'): string[] {
  const kept = text.replace(/\r\n?/g, '\n').split('\n').map(line => (spacing === 'exact' ? line.replace(/[ \t]+$/, '') : line.trim()));
  while (kept.length && kept[0] === '') kept.shift();
  while (kept.length && kept[kept.length - 1] === '') kept.pop();
  return kept;
}
/** line: the printed line a check marks (null: the line count). part: E16, the sets part it marks (sets.ts). */
export interface OutputCheck { id: string; line: number | null; part?: number; test: (answer: string) => boolean }
/** One check per printed line, then "no missing or extra lines". Ids `${lessonId}:${i}` = the seed's check_ids. */
export function outputChecks(lessonId: string, stdout: string, spacing: 'edges-free' | 'exact' = 'edges-free'): OutputCheck[] {
  const want = lines(stdout, spacing);
  return [
    ...want.map((line, i) => ({ id: `${lessonId}:${i}`, line: i + 1, test: (answer: string) => lines(answer, spacing)[i] === line })),
    { id: `${lessonId}:${want.length}`, line: null, test: (answer: string) => lines(answer, spacing).length === want.length },
  ];
}
/** Exactly what record_lesson_run and complete_lesson receive (no volatile fields: complete_lesson compares jsonb). */
export const serverResult = (checks: { id: string; passed: boolean }[]) => ({ checks: checks.map(({ id, passed }) => ({ id, passed })), runtimeError: null });

// ---- The learner's paper against the computer -------------------------------------------------
/** How the checker reads one working-space cell: trimmed, a leading + dropped, 'c' read as c (also ‘c’, as a phone's smart punctuation types it). */
export const norm = (value: string | undefined) => String(value ?? '').trim().replace(/^\+(?=\d)/, '').replace(/^['\u2018\u2019](.)['\u2018\u2019]$/, '$1');
/** What the computer's table shows for a cell whose line did not run in that round (E2). */
export const DID_NOT_RUN = '—';
/** A learner's "this line did not run" mark, already read by norm: -, – or —. */
export const isDash = (value: string) => /^[-–—]$/.test(value);
/**
 * One working-space cell against the computer's: equal to its value; where the column's line did not run in that
 * round (no cell, E2), a blank or a dash matches and anything else is a difference.
 */
/**
 * The table's marks once the answer has been sent (the Owner 14 Oct, twice: "after i send the answer ... not checking it
 * right or wrong", then "still saved? ... even run with the answer"): every written box, as it stands now, compared with
 * the real run as Explain compares it; a row the run never had is false; null for an example or a blank box. Used only
 * for every box since the Owner's 07:13 word ("make you can check all"). `now`: the paper's rows, examples first.
 */
export function sentMarks(rounds: Rounds, table: TraceTable, now: readonly (readonly string[])[]): (boolean | null)[][] {
  const real = rounds.rows.slice(0, table.maxRows);
  return now.map((row, r) => table.columns.map((column, c) => {
    const value = norm(row[c]);
    if (r < table.example || value === '') return null;
    return r < real.length ? cellMatches(row[c], real[r]!.cells[column.id]) : false;
  }));
}
export const cellMatches = (mine: string | undefined, cell: Cell | undefined) => {
  const value = norm(mine);
  return cell ? value === cell.value : value === '' || isDash(value);
};
/** Examples (from the trace) followed by the learner's rows: one string per column. */
export const paperRows = (rounds: Rounds, table: TraceTable, rows: string[][]): string[][] =>
  [...rounds.rows.slice(0, table.example).map(round => table.columns.map(column => round.cells[column.id]?.value ?? '')), ...rows];

export type Pause =
  | { kind: 'wrong'; round: number; col: number; mine: string }
  | { kind: 'empty'; round: number; col: number }
  | { kind: 'missing'; round: number }
  // line: the check that ends the loop, which the card names (the replay may stop earlier, before a guard's write).
  // early: it does, so the stop is not where the paper and the computer differ (Relief's 01:40 P3).
  | { kind: 'extra'; round: number; line: number; early?: true }
  // line: the printf that prints the first text the answer lacks (the replay may stop earlier, before a guard's write:
  // early, as for 'extra').
  | { kind: 'output'; line: number; early?: true }
  | { kind: 'blank' }
  // E17: extra, an extra row on the paper, stopped at the box's stop and told without its row number (paperLimit).
  | { kind: 'box'; extra?: true }
  | null;
/**
 * How far the replay of a handed-in paper may play (exclusive step index; it costs hint 1), and why it stops.
 * It never plays a step that shows something not already on the paper: a written cell that differs,
 * a guard cell (sum) or a printed cell (E16 at: 'out') that is empty, a round the paper does not have, the loop exit
 * when the paper has an extra round, or printed text the answer does not already contain. Other blanks (x, y) play.
 * A cell whose line did not run in that round (E2) matches a blank or a dash; a value written there differs, and
 * the replay then stops when that round is over (it has shown that the line did not run).
 * A wrong or empty E13 exit cell stops at its pauseAt, before the step that wrote its value (not at the FALSE check).
 * Printed text that differs outside every row stops the replay no later than the first step after the last finished
 * row that writes a guard's variable: 2566e Q6's line 12 (E15), between two loops, before the printf that differs;
 * 2565 Q3's line 12 in the passes after its last row, before line 20 prints ch3 and ch4. Inside a row it stops at the
 * print: the row's own cells are on the paper.
 * answerIsPrinted false (E16: the answer box holds sets, not the printed text): printed text never stops the replay;
 * the lesson's at: 'out' columns stop it before a line prints what the paper lacks.
 * boxAt (E17, box.ts boxStop): where the replay stops so that it never gives the box's value away ('box'), even when
 * the paper is right. A paper with an extra row stops there too, told without its row number (that would count the
 * computer's rows): { kind: 'box', extra: true }.
 */
export function paperLimit(trace: CompiledTrace, rounds: Rounds, table: TraceTable, paper: string[][], answer: string, spacing: 'edges-free' | 'exact' = 'edges-free', answerIsPrinted = true, boxAt = -1): { limit: number; pause: Pause } {
  let best: { at: number; pause: Pause } = { at: trace.steps.length, pause: null };
  const offer = (at: number, pause: Pause) => { if (at < best.at) best = { at, pause }; };
  const written = (row?: string[]) => !!row && row.some(cell => norm(cell) !== '');
  rounds.rows.forEach((round, r) => {
    const mine = paper[r];
    if (!written(mine)) { offer(opens(round), { kind: 'missing', round: r }); return; }
    table.columns.forEach((column, c) => {
      const cell = round.cells[column.id];
      if (!cell) { if (!cellMatches(mine[c], cell)) offer(round.end + 1, { kind: 'wrong', round: r, col: c, mine: norm(mine[c]) }); return; }
      if (cell.revealAt < 0) return;
      const value = norm(mine[c]); const at = cell.pauseAt ?? cell.revealAt;
      if (value !== '' && value !== cell.value) offer(at, { kind: 'wrong', round: r, col: c, mine: value });
      // A blank printed cell (E16) is like a blank guard: its line would print what the paper lacks.
      else if (value === '' && (column.guard || (column.at === 'out' && cell.value !== ''))) offer(at, { kind: 'empty', round: r, col: c });
    });
  });
  // Steps outside every row may write a guard's variable before the printf that differs (a line between two loops, or
  // passes after the last event row): stop before the first of them (Relief's 22:29 P2 1 and 23:52 P2 3).
  const guards = table.columns.filter(column => column.guard && column.var).map(column => column.var);
  const outputStop = (i: number) => {
    if (!guards.length || rounds.rows.some(round => round.start <= i && i <= round.end)) return i;
    const ended = rounds.rows.filter(round => round.end < i).at(-1)?.end ?? -1;
    for (let k = ended + 1; k < i; k++) if (guards.some(name => trace.steps[k].set?.[name])) return k;
    return i;
  };
  // An extra row stops at the loop exit, looking back the same way (2565 Q3's passes after its last row); offered
  // before any output stop, it wins a tie there. Its card names the exit check's line, not the line at the stop
  // (Relief's 01:40 P2).
  // E17: a box's stop before the table's last row starts (an inner loop's bound, 2567m Q8) gives every paper the plain
  // box text, an extra row's too: "your paper goes on after the loop" would count the computer's rows (Relief's 01:03 P2).
  const extra = paper.findIndex((row, r) => r >= rounds.rows.length && written(row));
  const boxEarly = boxBeforeLastRow(rounds, boxAt);
  if (extra >= 0 && rounds.exit && !boxEarly) {
    const exit = rounds.exit.at; const at = boxAt >= 0 ? boxAt : outputStop(exit);
    offer(at, boxAt >= 0 ? { kind: 'box', extra: true } : { kind: 'extra', round: extra, line: trace.steps[exit].line, ...(at < exit ? { early: true as const } : {}) });
  }
  if (boxAt >= 0) offer(boxAt, { kind: 'box' });
  const mine = lines(answer, spacing); let printed = '';
  trace.steps.forEach((step, i) => {
    if (step.kind !== 'out' || !answerIsPrinted) return;
    printed += step.out ?? '';
    const done = lines(printed, spacing); const open = !printed.endsWith('\n');
    const whole = open ? done.slice(0, -1) : done;
    if (!whole.every((line, k) => mine[k] === line) || (open && !(mine[done.length - 1] ?? '').startsWith(done[done.length - 1] ?? ''))) {
      const at = outputStop(i);
      offer(at, { kind: 'output', line: step.line, ...(at < i ? { early: true as const } : {}) });
    }
  });
  if (!paper.slice(table.example).some(written) && best.pause?.kind === 'missing') best = { at: best.at, pause: { kind: 'blank' } };
  return { limit: best.at, pause: best.pause };
}

/**
 * 'box' (E17): the replay of the handed-in paper, stopped before the step that gives the box's value away. 'match': the
 * handed-in paper has no difference and plays to the end, so the difference is in the answer (sets, a sum, a grid part).
 * 'early': the paper's replay stopped before its difference, ahead of a step outside every row that changes a guard's
 * value (an extra row or a printed line, Pause early).
 */
export type Reason = 'all' | 'example' | 'hint1' | 'hint2' | 'paper' | 'early' | 'box' | 'match';
type Gate = { limit: number; reason: Reason };
/** answerIsPrinted: false for an E16 sets answer or an E17 number answer; boxAt: E17's box stop (paperLimit). */
type GateInput = { hints: number; last: Worksheet['last']; spacing?: 'edges-free' | 'exact'; answerIsPrinted?: boolean; boxAt?: number };
function gateOptions(trace: CompiledTrace, rounds: Rounds, table: TraceTable, s: GateInput): Gate[] {
  const lastRound = rounds.rows.length - 1;
  const through = (r: number) => (rounds.rows[r + 1] ? opens(rounds.rows[r + 1]) : rounds.exit?.at ?? trace.steps.length);
  const paper = s.last ? paperLimit(trace, rounds, table, paperRows(rounds, table, s.last.rows), s.last.answer, s.spacing, s.answerIsPrinted ?? true, s.boxAt) : null;
  const slip = paper?.pause && 'round' in paper.pause ? paper.pause.round : table.example + 1;
  const options: Gate[] = [{ limit: through(table.example - 1), reason: 'example' }];
  if (s.hints >= 1) options.push({ limit: through(Math.min(table.example, lastRound - 1)), reason: 'hint1' });
  if (s.hints >= 2) options.push({ limit: through(Math.min(Math.max(table.example + 1, slip), lastRound - 1)), reason: 'hint2' });
  // Replaying the handed-in paper up to its first difference is help: it costs hint 1 (Owner, 28 Sep).
  const pause = paper?.pause;
  if (paper && s.hints >= 1) options.push({ limit: paper.limit, reason: pause?.kind === 'box' ? 'box' : pause && 'early' in pause && pause.early ? 'early' : pause ? 'paper' : 'match' });
  return options;
}
/**
 * E17: no gate plays past the box's stop (boxAt). A box in an inner loop's bound ends every inner loop (2567m Q8), so a
 * hint could otherwise reach a check that gives it away. A gate the stop cuts short says so ('box'); one that ends at
 * the stop on its own keeps its reason.
 */
const cutAtBox = (gate: Gate, boxAt = -1): Gate => (boxAt >= 0 && gate.limit > boxAt ? { limit: boxAt, reason: 'box' } : gate);
/**
 * The replay the learner may watch right now (exclusive step limit):
 *   passed or answer revealed -> everything;
 *   otherwise the largest of: the example round (free), hint 1 -> through the round after the example,
 *   hint 2 -> through max(example + 1, the last hand-in's first difference) but never the last round,
 *   and, once hint 1 is used, the replay of the last handed-in paper up to its first difference (paperLimit).
 * "Through a round" ends where the next row opens (opens): before the step that writes a value the next row holds.
 * With a box (E17, boxAt) no gate passes the box's stop (cutAtBox). Each option is cut at the box first, and on a tie
 * the later option wins: the paper's own reason (its card says the same), or the higher hint (Relief's 08:28 P3).
 */
export function replayLimit(trace: CompiledTrace, rounds: Rounds, table: TraceTable, s: { passed: boolean; revealed: boolean } & GateInput): Gate {
  if (s.passed || s.revealed) return { limit: trace.steps.length, reason: 'all' };
  return gateOptions(trace, rounds, table, s).map(option => cutAtBox(option, s.boxAt)).reduce((a, b) => (b.limit >= a.limit ? b : a));
}
/**
 * Where a jump in the replay lands (End, "Go to the pause", the slider). It never passes the limit, and a
 * forward jump stops ON an unanswered quiz stop (quiz steps that are open and inside the limit) instead of
 * skipping it. Backward jumps are free.
 */
export function seekTarget(at: number, target: number, limit: number, quizSteps: readonly number[], quizOpen: boolean): number {
  const clamped = Math.max(0, Math.min(target, limit));
  if (!quizOpen || clamped <= at) return clamped;
  const stops = quizSteps.filter(step => step >= at && step < clamped && step < limit);
  return stops.length ? Math.min(...stops) : clamped;
}
/** What one hint level opens on its own (0 = the example round), ignoring the paper, never past the box's stop: drives the hint's "watch" button. */
export function hintLimit(trace: CompiledTrace, rounds: Rounds, table: TraceTable, s: GateInput): number {
  const reason: Reason = s.hints >= 2 ? 'hint2' : s.hints === 1 ? 'hint1' : 'example';
  return cutAtBox(gateOptions(trace, rounds, table, s).find(option => option.reason === reason)!, s.boxAt).limit;
}

// ---- Templates ------------------------------------------------------------------------------
export const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all));
/**
 * Values for worked-answer and recap templates, all taken from the compiled trace. {series} is the column before
 * the guard column, {sums} the guard column, one value per round, and {total} the guard's last value (what a running
 * sum ends at, e.g. the number inside "SUM = 87"); a round where that column's line did not run adds nothing, and a
 * table with no guard (or a guard in the first column) gives '' instead of failing.
 * With table.outer (E13): {bands} = the outer loop's passes, {perBand} = rows in each band when every band has the
 * same number (else ''), and {exit} is the outer loop's exit. Without it both are ''.
 */
export function traceFacts(trace: CompiledTrace, rounds: Rounds, table: TraceTable) {
  const at = table.columns.findIndex(column => column.guard);
  const values = (column: TraceColumn | undefined) =>
    column ? rounds.rows.flatMap(round => (round.cells[column.id] ? [round.cells[column.id].value] : [])) : [];
  const guard = values(at >= 0 ? table.columns[at] : undefined);
  const perBand = new Set(rounds.bands?.map((_, b) => rounds.rows.filter(round => round.band === b).length));
  return {
    output: lines(trace.stdout).join(' / '),
    series: values(at > 0 ? table.columns[at - 1] : undefined).join(' + '),
    sums: guard.join(', '),
    total: guard.at(-1) ?? '',
    rounds: rounds.rows.length,
    exit: rounds.exit?.value ?? '',
    first: rounds.rows[0]?.cells[table.columns[0].id]?.value ?? '',
    last: rounds.rows.at(-1)?.cells[table.columns[0].id]?.value ?? '',
    bands: rounds.bands?.length ?? '',
    perBand: perBand.size === 1 ? [...perBand][0] : '',
  };
}
/**
 * An expression with each variable replaced by its value: 'sum + y' -> '2 + 4', "ch1 <= 'Z'" -> "'A' <= 'Z'".
 * A char value is written as a C literal; the program's own quoted literals ('B', "%c") are left as they are.
 */
export const substitute = (expression: string, memory: State) =>
  expression.replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|[A-Za-z_]\w*/g, (token: string, offset: number) => {
    if (/^['"]/.test(token) || !(token in memory)) return token;
    const value = literal(memory[token]);
    // A negative value right after an operator is bracketed, so it reads as one number: 0+(-1), not 0+-1.
    return value.startsWith('-') && /[-+*/%<>=!&|^]\s*$/.test(expression.slice(0, offset)) ? `(${value})` : value;
  });

// ---- The draft: total parser, small serializer ----------------------------------------------------
export const MAX_DRAFT = 20000; const CELL = 12; const ANSWER = 2000;
/** The scratch paper (Worksheet.calc): at most 12 lines of 60 characters (the worst case still fits MAX_DRAFT: test). */
export const CALC_LINES = 12; export const CALC_LINE = 60;
const blank = (count: number, width: number) => Array.from({ length: Math.max(count, 0) }, () => Array.from({ length: width }, () => ''));
export const emptyWorksheet = (table: TraceTable): Worksheet =>
  ({ v: 1, answer: '', rows: blank(table.startRows - table.example, table.columns.length), last: null, trap: '', watched: false });
export const serializeWorksheet = (sheet: Worksheet) => JSON.stringify(sheet);
const text = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');
function cleanRows(value: unknown, table: TraceTable): string[][] | null {
  if (!Array.isArray(value)) return null;
  return value.slice(0, table.maxRows - table.example).map(row => table.columns.map((_, c) => (Array.isArray(row) ? text(row[c], CELL) : '')));
}
/** Any input -> a valid sheet. Old coin-run Luau drafts, bad JSON, wrong shapes or oversize text give the starter. */
export function parseWorksheet(input: unknown, table: TraceTable): Worksheet {
  const empty = emptyWorksheet(table);
  if (typeof input !== 'string' || input.length > MAX_DRAFT) return empty;
  let raw: unknown; try { raw = JSON.parse(input); } catch { return empty; }
  if (!raw || typeof raw !== 'object' || (raw as { v?: unknown }).v !== 1) return empty;
  const w = raw as Record<string, unknown>;
  const rows = cleanRows(w.rows, table);
  const last = w.last && typeof w.last === 'object' ? { answer: text((w.last as Record<string, unknown>).answer, ANSWER), rows: cleanRows((w.last as Record<string, unknown>).rows, table) ?? [] } : null;
  // The scratch paper: kept only when a line has writing on it, so a blank paper adds nothing to the draft.
  const calc = Array.isArray(w.calc) ? w.calc.slice(0, CALC_LINES).map(line => text(line, CALC_LINE)) : [];
  return {
    v: 1, answer: text(w.answer, ANSWER), rows: rows && rows.length ? rows : empty.rows, last, trap: w.trap === 'ok' || w.trap === 'shown' ? w.trap : '', watched: w.watched === true,
    ...(calc.some(line => line.trim()) ? { calc } : {}),
  };
}
/** The sheet with these scratch-paper lines. Back to one empty line, the sheet has no calc key again (the starter's bytes). */
export function withCalc(sheet: Worksheet, calc: string[]): Worksheet {
  const next: Worksheet = { ...sheet, calc };
  if (calc.length === 1 && !calc[0]) delete next.calc;
  return next;
}
