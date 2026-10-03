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
  'shift-range': 'calcShiftRange', unsupported: 'calcUnsupported', incomplete: 'calcIncomplete',
} as const satisfies Record<CalcError, keyof PlayerCopy>;
const NOTES = { octal: 'calcOctal', overflow: 'calcOverflow' } as const satisfies Record<CalcNote, keyof PlayerCopy>;
/** How long the learner stops typing in a line before the announcer says its result. */
export const SAY_AFTER = 600;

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
  // One polite announcer for the whole paper: each output is aria-live="off", since it changes on every key.
  const [said, setSaid] = useState(''); const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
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
  const edit = (i: number, value: string) => {
    onEdit(i, value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaid(calcSays(t, i + 1, value)), SAY_AFTER);
  };
  const quiet = () => { clearTimeout(timer.current); setSaid(''); };
  const add = () => { if (!canAddCalc(lines)) return; focusLine.current = lines.length; onAdd(); };
  const remove = () => { if (!canRemoveCalc(lines)) return; if (!canRemoveCalc(lines.slice(0, -1))) focusLine.current = lines.length - 2; onRemove(); };
  // Enter goes to the next line, as on paper; on the last line it starts a new one while there is room.
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>, i: number) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (i + 1 < lines.length) document.getElementById(lineId(i + 1))?.focus();
    else add();
  };
  return (
    <section className="trace-calc" aria-labelledby={`${id}-calc-title`}>
      <h3 id={`${id}-calc-title`}>{t.calcTitle}</h3>
      <p id={`${id}-calc-help`} className="trace-help"><Prose text={t.calcHelp}/></p>
      <ol className="trace-calc-lines" role="list">
        {lines.map((text, i) => {
          const read = readLine(text); const box = lineId(i);
          return (
            <li key={i}>
              <span className="trace-calc-n" aria-hidden="true">{i + 1}</span>
              <input id={box} value={text} maxLength={CALC_LINE} aria-label={fill(t.calcLine, { n: i + 1 })} aria-describedby={`${box}-out`} spellCheck={false} autoComplete="off"
                autoCorrect="off" autoCapitalize="off" enterKeyHint="next" inputMode="text" onChange={event => edit(i, event.target.value)} onBlur={quiet} onKeyDown={event => onKeyDown(event, i)}/>
              <output id={`${box}-out`} htmlFor={box} aria-live="off" className="trace-calc-out" data-kind={read.kind} data-right={read.kind === 'check' ? read.right : undefined}><Result t={t} read={read}/></output>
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
