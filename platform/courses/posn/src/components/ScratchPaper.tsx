// The scratch paper (กระดาษทด) under the working table (the Owner, 3 Oct: "a field for calculating ... like you're note
// and calculating by hand. under the table in the middle"). One input per line; at its end, C's answer to a calculation,
// ✓ or ✗ for an answer written after =, or a short reason a calculation does not work (scratch-calc.ts readLine). Any
// other line is a note. Never marked: the lines are saved with the lesson's work (Worksheet.calc).
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import { formatValue, readLine, type CalcError, type CalcNote, type CValue, type LineRead } from '../scratch-calc.ts';
import { CALC_LINE, CALC_LINES, fill } from '../trace-core.ts';
import { Prose } from './Prose.tsx';
import type { Ctx, PlayerCopy } from './shared.ts';

const ERRORS = {
  'divide-by-zero': 'calcDivideByZero', 'modulo-double': 'calcModuloDouble', 'octal-digit': 'calcOctalDigit', 'char-literal': 'calcCharLiteral',
  'shift-range': 'calcShiftRange', unsupported: 'calcUnsupported', incomplete: 'calcIncomplete', 'times-sign': 'calcTimesSign', decrement: 'calcDecrement',
} as const satisfies Record<CalcError, keyof PlayerCopy>;
const NOTES = { octal: 'calcOctal', overflow: 'calcOverflow', 'whole-division': 'calcWholeDivision' } as const satisfies Record<CalcNote, keyof PlayerCopy>;
/** How long the learner stops typing in a line before the announcer says its result (and "not finished" shows). */
export const SAY_AFTER = 600;
/** What a line shows while the learner is still typing in it: every result at once, except "not finished yet", which
 *  would flash on every half-typed line (17 %); it waits for the pause or for the learner to leave the line. */
export const shownRead = (read: LineRead, typing: boolean): LineRead | null => (typing && read.kind === 'error' ? null : read);

/** "Add a line" while the paper has room; "Remove the last line" while there is more than one line and the last is blank. */
export const canAddCalc = (lines: readonly string[]) => lines.length < CALC_LINES;
export const canRemoveCalc = (lines: readonly string[]) => lines.length > 1 && !lines[lines.length - 1].trim();

/** " (true)" / " (false)" after a comparison's 1 or 0. */
const truth = (t: PlayerCopy, value: CValue) => (value.logic ? ` (${value.value ? t.calcTrue : t.calcFalse})` : '');
const noteWords = (t: PlayerCopy, notes: readonly CalcNote[]) => notes.map(note => t[NOTES[note]]);
/** A line's result in words, as the announcer says it; '' for a note or an empty line. */
export function calcResult(t: PlayerCopy, read: LineRead): string {
  if (read.kind === 'answer') return [`= ${formatValue(read.value)}${truth(t, read.value)}`, ...noteWords(t, read.notes)].join(', ');
  if (read.kind === 'check') return [read.right ? t.calcRight : fill(t.calcWrong, { value: formatValue(read.value) }), ...noteWords(t, read.notes)].join(', ');
  if (read.kind === 'error') return t[ERRORS[read.error]];
  return '';
}
/** What the announcer says for line n (1-based) once the learner stops typing in it: "Line 2: = 2"; '' for a note. */
export function calcSays(t: PlayerCopy, n: number, text: string): string {
  const result = calcResult(t, readLine(text));
  return result ? fill(t.calcSays, { n, result }) : '';
}

function Notes({ t, notes }: { t: PlayerCopy; notes: readonly CalcNote[] }) {
  return notes.length ? <small className="trace-calc-note"><Prose text={noteWords(t, notes).join(', ')}/></small> : null;
}
/** The end of a line: values, = and ✓ / ✗ in the code font and never translated; a screen reader hears the words. */
function Result({ t, read }: { t: PlayerCopy; read: LineRead }) {
  if (read.kind === 'answer') return <><span translate="no" lang="en" dir="ltr">{`= ${formatValue(read.value)}`}</span>{truth(t, read.value)}<Notes t={t} notes={read.notes}/></>;
  if (read.kind === 'check') {
    const value = formatValue(read.value);
    return read.right
      ? <><Check size={20} strokeWidth={3} aria-hidden="true"/><span className="trace-sr">{t.calcRight}</span><Notes t={t} notes={read.notes}/></>
      : <><X size={20} strokeWidth={3} aria-hidden="true"/><span aria-hidden="true" translate="no" lang="en" dir="ltr">{`= ${value}`}</span><span className="trace-sr">{fill(t.calcWrong, { value })}</span><Notes t={t} notes={read.notes}/></>;
  }
  if (read.kind === 'error') return <Prose text={t[ERRORS[read.error]]}/>;
  return null;
}

export function ScratchPaper({ ctx, lines, onEdit, onAdd, onRemove }: {
  ctx: Ctx; lines: string[]; onEdit: (line: number, value: string) => void; onAdd: () => void; onRemove: () => void;
}) {
  const { id, t } = ctx;
  const lineId = (i: number) => `${id}-calc-${i}`;
  // One polite announcer for the whole paper: each output is aria-live="off", since it changes on every key. `typing` is
  // the line typed in until the pause; `kept` keeps what Enter said when the focus then leaves the line.
  const [said, setSaid] = useState(''); const [typing, setTyping] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined); const kept = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);
  // A line added (Enter on the last line, "Add a line") gets focus once it is rendered; so does the new last line when
  // "Remove the last line" goes away with the line it removed.
  const focusLine = useRef<number | null>(null);
  useEffect(() => {
    const at = focusLine.current;
    if (at === null) return;
    focusLine.current = null;
    document.getElementById(`${id}-calc-${at}`)?.focus();
  }, [lines.length, id]);
  // Says line i's result now: after the pause, on Enter, or when the learner leaves a line typed in.
  const say = (i: number, text: string) => { clearTimeout(timer.current); timer.current = undefined; setTyping(null); setSaid(calcSays(t, i + 1, text)); };
  const edit = (i: number, value: string) => {
    onEdit(i, value);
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
  const add = () => { if (!canAddCalc(lines)) return; focusLine.current = lines.length; onAdd(); };
  const remove = () => { if (!canRemoveCalc(lines)) return; if (!canRemoveCalc(lines.slice(0, -1))) focusLine.current = lines.length - 2; onRemove(); };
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
  return (
    <section className="trace-calc" aria-labelledby={`${id}-calc-title`}>
      <h3 id={`${id}-calc-title`}>{t.calcTitle}</h3>
      <p id={`${id}-calc-help`} className="trace-help"><Prose text={t.calcHelp}/></p>
      <ol className="trace-calc-lines" role="list">
        {lines.map((text, i) => {
          const read = shownRead(readLine(text), typing === i); const box = lineId(i);
          return (
            <li key={i}>
              <span className="trace-calc-n" aria-hidden="true">{i + 1}</span>
              <input id={box} value={text} maxLength={CALC_LINE} aria-label={fill(t.calcLine, { n: i + 1 })} aria-describedby={`${box}-out`} spellCheck={false} autoComplete="off"
                autoCorrect="off" autoCapitalize="off" enterKeyHint="next" inputMode="text" onChange={event => edit(i, event.target.value)} onBlur={() => leave(i)} onKeyDown={event => onKeyDown(event, i)}/>
              <output id={`${box}-out`} htmlFor={box} aria-live="off" className="trace-calc-out" data-kind={read?.kind ?? 'typing'} data-right={read?.kind === 'check' ? read.right : undefined}>{read && <Result t={t} read={read}/>}</output>
            </li>
          );
        })}
      </ol>
      <p className="trace-sr" role="status">{said}</p>
      <div className="trace-row">
        {canAddCalc(lines)
          ? <button type="button" id={`${id}-calc-add`} className="trace-btn" onClick={add}><Plus size={18} aria-hidden="true"/>{t.calcAdd}</button>
          : <p className="trace-help">{fill(t.calcMax, { n: CALC_LINES })}</p>}
        {canRemoveCalc(lines) && <button type="button" className="trace-btn" onClick={remove}><Minus size={18} aria-hidden="true"/>{t.calcRemove}</button>}
      </div>
    </section>
  );
}
