// The scratch paper (กระดาษทด) under the working table (the Owner, 3 Oct: "a field for calculating ... like you're note
// and calculating by hand. under the table in the middle"). One input per line; at its end, C's answer to a calculation,
// ✓ or ✗ for an answer written after =, or a short reason a calculation does not work (scratch-calc.ts readLine). Any
// other line is a note. Never marked: the lines are saved with the lesson's work (Worksheet.calc).
import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import { cue } from '@algorithmics/course-sdk';
import { scratchCue } from './feedback.ts';
import { formatValue, readLine, type CalcError, type CalcNote, type CValue, type LineRead } from '../scratch-calc.ts';
import { readLinePy } from '../stage/py.ts';
import { CALC_LINE, CALC_LINES, fill } from '../trace-core.ts';
import { EmptyState } from './EmptyState.tsx';
import { Prose } from './Prose.tsx';
import type { Ctx, PlayerCopy } from './shared.ts';

const ERRORS = {
  'divide-by-zero': 'calcDivideByZero', 'modulo-double': 'calcModuloDouble', 'octal-digit': 'calcOctalDigit', 'char-literal': 'calcCharLiteral',
  'shift-range': 'calcShiftRange', unsupported: 'calcUnsupported', incomplete: 'calcIncomplete', 'times-sign': 'calcTimesSign', decrement: 'calcDecrement', conversion: 'calcConversion',
  float: 'calcFloat',
} as const satisfies Record<CalcError, keyof PlayerCopy>;
const NOTES = { octal: 'calcOctal', overflow: 'calcOverflow', 'whole-division': 'calcWholeDivision' } as const satisfies Record<CalcNote, keyof PlayerCopy>;
/** How long the learner stops typing in a line before the announcer says its result (and a reason or a check shows). */
export const SAY_AFTER = 600;
/** What a line shows while the learner is still typing in it: answers, notes and blanks at once; a reason ("not finished
 *  yet" on 17 %) and a check wait for the pause or for the learner to leave the line, so no ✗ flashes while "= 1" is
 *  on its way to "= 14" (Relief, 4 Oct). */
export const shownRead = (read: LineRead, typing: boolean): LineRead | null => (typing && (read.kind === 'error' || read.kind === 'check') ? null : read);

/** "Add a line" while the paper has room; "Remove the last line" while there is more than one line and the last is blank. */
export const canAddCalc = (lines: readonly string[]) => lines.length < CALC_LINES;
export const canRemoveCalc = (lines: readonly string[]) => lines.length > 1 && !lines[lines.length - 1].trim();

/**
 * A paste into line `at` (Relief, 4 Oct: Chrome ran pasted lines together in one input, and maxLength cut them with no
 * word). The text replaces the selection [start, end); each pasted line after the first fills the blank lines below,
 * then new lines while the paper has room, so no written line is ever overwritten or pushed off. A line break at the
 * very end adds no empty line. What does not fit (past CALC_LINE characters, past the paper's last line) is left out and
 * `cut` says so. `last` and `caret`: the line the paste ends on and where in it.
 */
export function pasteLines(lines: readonly string[], at: number, start: number, end: number, text: string): { lines: string[]; last: number; caret: number; cut: boolean } {
  const before = lines[at].slice(0, start); const after = lines[at].slice(end);
  const pieces = text.split(/\r\n|\r|\n/);
  // A copied line ends in a line break: that is no extra line, whatever follows the caret (Relief, 4 Oct 02:19).
  if (pieces.length > 1 && !pieces[pieces.length - 1]) pieces.pop();
  let blank = 0;
  while (at + 1 + blank < lines.length && !lines[at + 1 + blank].trim()) blank++;
  const kept = pieces.slice(0, 1 + blank + CALC_LINES - lines.length);
  const fresh = kept.map((piece, i) => (i ? piece : before + piece));
  // What does not fit is cut from the pasted text, never from the learner's own text after the caret (Relief, 4 Oct
  // 02:19: a long paste had deleted it, and Ctrl+Z cannot bring it back).
  const lastAt = fresh.length - 1;
  // A cut never splits an emoji's surrogate pair (Relief, 4 Oct 02:39).
  const fit = (line: string, room: number) => { const kept = line.slice(0, room); return /[\uD800-\uDBFF]$/.test(kept) ? kept.slice(0, -1) : kept; };
  const fitted = fresh.map((line, i) => fit(line, i === lastAt ? CALC_LINE - after.length : CALC_LINE));
  const cut = kept.length < pieces.length || fitted.some((line, i) => line !== fresh[i]);
  const caret = fitted[lastAt].length;
  fitted[lastAt] += after;
  return { lines: [...lines.slice(0, at), ...fitted, ...lines.slice(at + 1 + Math.min(fitted.length - 1, blank))], last: at + fitted.length - 1, caret, cut };
}

/** " (true)" / " (false)" after a comparison's 1 or 0. */
const truth = (t: PlayerCopy, value: CValue) => (value.logic ? ` (${value.value ? t.calcTrue : t.calcFalse})` : '');
/** An int outside what an int holds: a ✗ never says "C gives" it (Relief, 4 Oct). */
const outsideInt = (value: CValue) => value.type === 'int' && (value.value > 2147483647 || value.value < -2147483648);
/** After an int overflow, the note says what compilers usually print (CValue.wrapped), which a check accepts too. */
const noteWords = (t: PlayerCopy, notes: readonly CalcNote[], value: CValue) =>
  notes.map(note => (note === 'overflow' && value.wrapped !== undefined ? fill(t.calcOverflowWrapped, { wrapped: value.wrapped }) : t[NOTES[note]]));
/** A ✗'s sentence: C's answer, or, after an overflow, what compilers usually print (or only that it is outside int).
 *  `overflow`: the sentence already says the overflow note. */
function wrongWords(t: PlayerCopy, value: CValue): { words: string; overflow: boolean } {
  if (value.wrapped !== undefined) return { words: fill(t.calcWrongWrapped, { wrapped: value.wrapped }), overflow: true };
  if (outsideInt(value)) return { words: t.calcWrongOutside, overflow: true };
  return { words: fill(t.calcWrong, { value: formatValue(value) }), overflow: false };
}
/** A line's result in words, as the announcer says it; '' for a note or an empty line. */
export function calcResult(t: PlayerCopy, read: LineRead): string {
  if (read.kind === 'answer') return [`= ${formatValue(read.value)}${truth(t, read.value)}`, ...noteWords(t, read.notes, read.value)].join(', ');
  if (read.kind === 'check') {
    const wrong = read.right ? null : wrongWords(t, read.value);
    const notes = wrong?.overflow ? read.notes.filter(note => note !== 'overflow') : read.notes;
    return [wrong ? wrong.words : t.calcRight, ...noteWords(t, notes, read.value)].join(', ');
  }
  if (read.kind === 'error') return t[ERRORS[read.error]];
  return '';
}
/** What the announcer says for line n (1-based) once the learner stops typing in it: "Line 2: = 2"; '' for a note. */
export function calcSays(t: PlayerCopy, n: number, text: string, read: (text: string) => LineRead = readLine): string {
  const result = calcResult(t, read(text));
  return result ? fill(t.calcSays, { n, result }) : '';
}

/** The notes after a result. `seenOnly`: a ✗ whose sentence has said the overflow note shows it without saying it twice. */
function Notes({ t, notes, value, seenOnly = false }: { t: PlayerCopy; notes: readonly CalcNote[]; value: CValue; seenOnly?: boolean }) {
  const said = seenOnly ? notes.filter(note => note !== 'overflow') : notes;
  return (
    <>
      {said.length > 0 && <small className="trace-calc-note"><Prose text={noteWords(t, said, value).join(', ')}/></small>}
      {seenOnly && notes.includes('overflow') && <small className="trace-calc-note" aria-hidden="true"><Prose text={noteWords(t, ['overflow'], value)[0]}/></small>}
    </>
  );
}
/** The end of a line: values, = and ✓ / ✗ in the code font and never translated; a screen reader hears the words. */
function Result({ t, read }: { t: PlayerCopy; read: LineRead }) {
  if (read.kind === 'answer') return <><span translate="no" lang="en" dir="ltr">{`= ${formatValue(read.value)}`}</span>{truth(t, read.value)}<Notes t={t} notes={read.notes} value={read.value}/></>;
  if (read.kind === 'check') {
    if (read.right) return <><Check size={20} strokeWidth={3} aria-hidden="true"/><span className="trace-sr">{t.calcRight}</span><Notes t={t} notes={read.notes} value={read.value}/></>;
    // After an overflow the screen shows the exact value with the note; the sentence says what compilers print instead.
    const wrong = wrongWords(t, read.value);
    return <><X size={20} strokeWidth={3} aria-hidden="true"/><span aria-hidden="true" translate="no" lang="en" dir="ltr">{`= ${formatValue(read.value)}`}</span><span className="trace-sr">{wrong.words}</span><Notes t={t} notes={read.notes} value={read.value} seenOnly={wrong.overflow}/></>;
  }
  if (read.kind === 'error') return <Prose text={t[ERRORS[read.error]]}/>;
  return null;
}

export function ScratchPaper({ ctx, lines, onEdit, onAdd, onRemove, onPaste }: {
  ctx: Ctx; lines: string[]; onEdit: (line: number, value: string) => void; onAdd: () => void; onRemove: () => void;
  /** All the lines at once after a paste of several lines (one save). */
  onPaste: (lines: string[]) => void;
}) {
  const { id, t } = ctx;
  // A Python lesson works its lines out with Python's rules (stage/py.ts), a C lesson with C's (scratch-calc.ts).
  const read = ctx.lesson.language === 'python' ? readLinePy : readLine;
  const lineId = (i: number) => `${id}-calc-${i}`;
  // One polite announcer for the whole paper: each output is aria-live="off", since it changes on every key. `typing` is
  // the line typed in until the pause; `kept` keeps what Enter (or a paste that moved on) said when the focus then
  // leaves the line. `cut`: the last paste did not all fit (shown under the lines too, until the next change).
  const [said, setSaid] = useState(''); const [typing, setTyping] = useState<number | null>(null); const [cut, setCut] = useState(false);
  // A line's settled ✓ or ✗ sounds once it shows (S2 hook); restoring saved work and plain notes stay quiet.
  const committed = useRef([...lines]);
  useEffect(() => {
    let feedback: ReturnType<typeof scratchCue> = null;
    lines.forEach((text, i) => {
      if (typing === i) return;
      if (committed.current[i] !== text) feedback = scratchCue(shownRead(read(text), false)) ?? feedback;
      committed.current[i] = text;
    });
    committed.current.length = lines.length;
    if (feedback) cue(feedback);
  }, [lines, typing]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined); const kept = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);
  // A line added (Enter on the last line, "Add a line") gets focus once it is rendered; so does the new last line when
  // "Remove the last line" goes away with the line it removed, and the line a paste ends on (with the caret after it).
  const focusLine = useRef<{ line: number; caret?: number } | null>(null);
  useEffect(() => {
    const at = focusLine.current;
    if (at === null) return;
    focusLine.current = null;
    const box = document.getElementById(`${id}-calc-${at.line}`) as HTMLInputElement | null;
    box?.focus();
    if (at.caret !== undefined) box?.setSelectionRange?.(at.caret, at.caret);
  }, [lines, id]);
  const quiet = () => { clearTimeout(timer.current); timer.current = undefined; setTyping(null); };
  // Says line i's result now: after the pause, on Enter, or when the learner leaves a line typed in.
  const say = (i: number, text: string) => { quiet(); setSaid(calcSays(t, i + 1, text, read)); };
  const edit = (i: number, value: string) => {
    onEdit(i, value); setCut(false);
    clearTimeout(timer.current); setTyping(i);
    timer.current = setTimeout(() => say(i, value), SAY_AFTER);
  };
  // Leaving a line: what it was still waiting to say is said at once; otherwise the announcer goes quiet (but not right
  // after Enter, whose focus move blurs the line it has just announced).
  const leave = (i: number) => {
    if (timer.current !== undefined) say(i, lines[i]);
    else if (kept.current) kept.current = false;
    else setSaid('');
  };
  const add = () => { if (!canAddCalc(lines)) return; focusLine.current = { line: lines.length }; setCut(false); onAdd(); };
  const remove = () => { if (!canRemoveCalc(lines)) return; if (!canRemoveCalc(lines.slice(0, -1))) focusLine.current = { line: lines.length - 2 }; setCut(false); onRemove(); };
  // Enter says the line's result at once, then goes to the next line, as on paper; on the last line it starts a new one
  // while there is room.
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>, i: number) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    say(i, lines[i]);
    const next = i + 1 < lines.length;
    kept.current = next || canAddCalc(lines);
    if (next) document.getElementById(lineId(i + 1))?.focus();
    else add();
  };
  // A paste that fits on the line is the browser's own; one with line breaks, or too long, goes line by line (pasteLines),
  // saved once, and says when some of it did not fit.
  const paste = (event: ClipboardEvent<HTMLInputElement>, i: number) => {
    const text = event.clipboardData.getData('text');
    const start = event.currentTarget.selectionStart ?? lines[i].length; const end = event.currentTarget.selectionEnd ?? start;
    if (!/[\r\n]/.test(text) && lines[i].length - (end - start) + text.length <= CALC_LINE) return;
    event.preventDefault();
    const pasted = pasteLines(lines, i, start, end, text);
    quiet(); setCut(pasted.cut); setSaid(pasted.cut ? t.calcPasteCut : '');
    focusLine.current = { line: pasted.last, caret: pasted.caret };
    kept.current = pasted.last !== i;
    onPaste(pasted.lines);
  };
  return (
    <section className="trace-calc" aria-labelledby={`${id}-calc-title`}>
      <h3 id={`${id}-calc-title`}>{t.calcTitle}</h3>
      <p id={`${id}-calc-help`} className="trace-help"><Prose text={t.calcHelp}/></p>
      {lines.every(line => !line.trim()) && <EmptyState vignette="paper" text={t.calcEmptyState} action={t.calcStart} onAction={() => document.getElementById(lineId(0))?.focus()}/>}
      <ol className="trace-calc-lines" role="list">
        {lines.map((text, i) => {
          const read_ = shownRead(read(text), typing === i); const box = lineId(i);
          // The line's result first, then the help (how = checks an answer; Relief, 4 Oct).
          return (
            <li key={i}>
              <span className="trace-calc-n" aria-hidden="true">{i + 1}</span>
              <input id={box} value={text} maxLength={CALC_LINE} aria-label={fill(t.calcLine, { n: i + 1 })} aria-describedby={`${box}-out ${id}-calc-help`} spellCheck={false} autoComplete="off"
                autoCorrect="off" autoCapitalize="off" enterKeyHint="next" inputMode="text" onChange={event => edit(i, event.target.value)} onBlur={() => leave(i)} onKeyDown={event => onKeyDown(event, i)}
                onPaste={event => paste(event, i)}/>
              <output id={`${box}-out`} htmlFor={box} aria-live="off" className="trace-calc-out" data-kind={read_?.kind ?? 'typing'} data-right={read_?.kind === 'check' ? read_.right : undefined}>{read_ && <Result t={t} read={read_}/>}</output>
            </li>
          );
        })}
      </ol>
      <p className="trace-sr" role="status">{said}</p>
      {cut && <p className="trace-help trace-calc-cut">{t.calcPasteCut}</p>}
      <div className="trace-row">
        {canAddCalc(lines)
          ? <button type="button" id={`${id}-calc-add`} className="trace-btn" onClick={add}><Plus size={18} aria-hidden="true"/>{t.calcAdd}</button>
          : <p className="trace-help">{fill(t.calcMax, { n: CALC_LINES })}</p>}
        {canRemoveCalc(lines) && <button type="button" className="trace-btn" onClick={remove}><Minus size={18} aria-hidden="true"/>{t.calcRemove}</button>}
      </div>
    </section>
  );
}
