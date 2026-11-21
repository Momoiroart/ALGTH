// The same-frame card (design 35940e14) for POSN C trace lessons on the new look. The worksheet stays the saved source of truth.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, X } from 'lucide-react';
import { lineList } from '../copy.ts';
import { before, cellMatches, columnInputs, DID_NOT_RUN, fill, loopChain, paperRows, show } from '../trace-core.ts';
import { focusText } from '../focus-copy.ts';
import type { TraceColumn, TraceTable } from '../types.ts';
import { CodeView } from './CodeView.tsx';
import { LessonMap } from './LessonMap.tsx';
import { Prose } from './Prose.tsx';
import { WunHelper } from './WunHelper.tsx';
import { columnName, type Ctx } from './shared.ts';
import './reaction.css';
import './trace-focus.css';

const columnKey = (column: TraceColumn) => (column.at === 'out' ? `out:${column.line}` : column.at ? `${column.at}:${column.var}` : column.var);
/**
 * The card's boxes. A line column whose variable a later line column (one that runs in every round) writes again is
 * optional working, like Q1's y after y = x*2; the others are checked, in the order their variable first appears.
 */
export function focusPlan(table: TraceTable) {
  const { columns } = table;
  const working = columns.flatMap((column, c) => (!column.at && columns.some((later, l) => l > c && !later.at && !later.sparse && !later.loops && later.var === column.var) ? [c] : []));
  const first = (c: number) => columns.findIndex(column => columnKey(column) === columnKey(columns[c]!));
  return { checked: columns.map((_, c) => c).filter(c => !working.includes(c)).sort((a, b) => first(a) - first(b)), working };
}
export const sameCheckedRow = (snapshot: readonly string[], values: readonly string[]) => snapshot.length === values.length && snapshot.every((value, c) => value === values[c]);
export function checkedRound(ctx: Ctx, row: number, values: readonly string[], columns: readonly number[]) {
  return columns.map(c => cellMatches(values[c], ctx.rounds.rows[row]?.cells[ctx.lesson.table.columns[c]!.id]));
}
/** See why: each value the round's lines change (before → after), and what a printed column's line prints. */
export function roundExplanation(ctx: Ctx, row: number) {
  const { trace, rounds, memory, lesson, t } = ctx; const round = rounds.rows[row];
  if (!round) return [];
  // Only a line the table has a column for: other prints can be the answer.
  const printed = (line: number) => lesson.table.columns.some(column => column.at === 'out' && column.line === line);
  return trace.steps.flatMap((step, at) => (at < round.start || at >= round.end ? [] : [
    ...Object.keys(step.set ?? {}).map(name => ({ line: step.line, text: `${name}: ${show(before(memory, at)[name])} → ${show(memory[at]![name])}` })),
    ...(step.out && printed(step.line) ? [{ line: step.line, text: `${fill(t.linePrints, { n: step.line })}: ${step.out.trim()}` }] : []),
  ]));
}
/** What the card's game reads (v2: checks wait): sent marks only for the checked boxes of rounds checked and unchanged since
 * (only a checked fit cheers; a box the code can check marks itself live). A checked round's blank box (optional working,
 * a sparse box) reads as a dash, so the round can be walked. */
export type FocusView = { sent: (boolean | null)[][]; rows: string[][]; col: number };
export function focusView(ctx: Ctx, rows: string[][], checks: Record<number, { values: string[]; marks: boolean[] }>, checked: readonly number[], col: number): FocusView {
  const { rounds, lesson: { table } } = ctx;
  const live = (r: number) => { const record = checks[r]; const mine = rows[r - table.example]; return r >= table.example && record && mine && sameCheckedRow(record.values, mine) ? record : null; };
  const paper = paperRows(rounds, table, rows);
  return {
    // An unchecked box is never marked by the check (Relief 27 Oct 11:41): one the child typed marks itself from the code
    // or not at all; only a blank one in a right round is a fitting dash, so the leader can still walk that round.
    sent: paper.map((_, r) => { const record = live(r); const right = !!record?.marks.every(Boolean); const mine = rows[r - table.example];
      return table.columns.map((_, c) => (!record ? null : checked.includes(c) ? record.marks[checked.indexOf(c)]! : right && !mine?.[c]?.trim() ? true : null)); }),
    rows: paper.map((cells, r) => (live(r) ? cells.map(value => value.trim() || DID_NOT_RUN) : cells)),
    col,
  };
}
export function TraceFocus({ ctx, rows, onEdit, onAdd, prediction, predicted, answer, tools, toolsLabel, stage, result, submitted, focusRequest, onFocusColumn, topLink, toolsOpen, predictionRequest, looks }: {
  ctx: Ctx; rows: string[][]; onEdit: (row: number, col: number, value: string) => void; onAdd: () => void;
  prediction: ReactNode; predicted: boolean; submitted: boolean; answer: ReactNode; tools: ReactNode; toolsLabel: string; result: ReactNode;
  stage: (row: number, checked: boolean, explanation: string, view: FocusView) => ReactNode;
  focusRequest?: { row: number; col: number } | null;
  onFocusColumn?: (column: number | null) => void; topLink?: ReactNode; toolsOpen?: boolean; predictionRequest?: number;
  /** The boxes of a round the stage marks look again (rowViews), for the same view the stage reads. */
  looks?: (row: number, view: FocusView) => number[];
}) {
  const { id, locale, lesson, rounds, code, trace } = ctx; const table = lesson.table; const columns = table.columns;
  const t = focusText(locale, table);
  const plan = useMemo(() => focusPlan(table), [table]);
  const inputs = useMemo(() => columnInputs(trace, rounds, table), [trace, rounds, table]);
  const chain = useMemo(() => loopChain(table), [table]);
  const [phase, setPhase] = useState(submitted ? 2 : predicted ? 1 : 0);
  useEffect(() => { if (submitted) setPhase(2); }, [submitted]);
  useEffect(() => { if (predictionRequest) setPhase(0); }, [predictionRequest]);
  const [row, setRow] = useState(table.example);
  const [checks, setChecks] = useState<Record<number, { values: string[]; marks: boolean[] }>>({});
  const [why, setWhy] = useState<number | null>(null);
  // The game stands at the box last typed in (a checked one), so Check flips the mark on that same box and its beat plays.
  const [lastBox, setLastBox] = useState<number | null>(null);
  // A right verdict pops once (Relief 27 Oct 11:41): coming back to that round, or See why and Back, keeps it still.
  const popped = useRef(new WeakSet<object>());
  const pendingFocus = useRef<{ row: number; col: number } | null>(null);
  const intermediate = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!focusRequest) return;
    pendingFocus.current = focusRequest;
    setPhase(1); setRow(focusRequest.row); setWhy(null);
  }, [focusRequest]);
  useEffect(() => {
    const target = pendingFocus.current;
    if (!target || phase !== 1 || row !== target.row || why !== null) return;
    if (plan.working.includes(target.col) && intermediate.current) intermediate.current.setAttribute('open', '');
    const box = document.getElementById(`${id}-r${target.row}-c${target.col}`);
    if (box) { pendingFocus.current = null; box.focus(); }
  });
  const values = rows[row - table.example] ?? columns.map(() => '');
  const saved = checks[row];
  const checked = saved && sameCheckedRow(saved.values, values) ? saved : null;
  const correct = !!checked?.marks.every(Boolean);
  const events = roundExplanation(ctx, row);
  useEffect(() => {
    if (row >= rows.length + table.example) { setRow(table.example); setWhy(null); setChecks({}); }
  }, [rows.length, row, table.example]);
  const explanation = checked && why !== null ? events[why] : null;
  // A variable's name, unless two checked boxes share it (2563 Q2's ch1 at the start and on line 11), or a print.
  const label = (c: number) => {
    const column = columns[c]!;
    if (column.var && plan.checked.filter(f => columns[f]!.var === column.var).length === 1) return column.var;
    return column.at === 'start' ? `${column.var} (${ctx.t.roundStart})` : columnName(ctx.t, column);
  };
  const note = (column: TraceColumn) => (column.loops ? fill(ctx.t.loopOnly, { lines: lineList(locale, column.loops.map(k => chain[k]?.line ?? 0)) }) : column.sparse ? ctx.t.sparseCell : '');
  const roundName = (n: number) => fill(ctx.t.round, { n: n + 1 });
  const roundOf = (n: number) => fill(t.round, { round: roundName(n), total: rounds.rows.length });
  // A sparse box may stay blank and a box for some loops may hold a dash, so only the others must be filled to Check.
  const ready = plan.checked.some(c => values[c]!.trim()) && plan.checked.every(c => columns[c]!.sparse || columns[c]!.loops || values[c]!.trim());
  const pick = (next: number) => { setPhase(next); setWhy(null); };
  const selectRow = (next: number) => { setRow(next); setWhy(null); setLastBox(null); };
  const view = focusView(ctx, rows, checks, plan.checked, lastBox !== null && plan.checked.includes(lastBox) ? lastBox : plan.checked.at(-1)!);
  // Relief 27 Oct 12:30 (2560 Q1): a right round whose typed working the stage marks look again keeps the path waiting, so
  // the verdict names those boxes.
  const off = correct && looks ? looks(row, view).filter(c => plan.working.includes(c)) : [];
  const edit = (col: number, value: string) => { setChecks(old => { const next = { ...old }; delete next[row]; return next; }); setWhy(null); onEdit(row - table.example, col, value); };
  const nextRound = () => { if (row + 1 >= rounds.rows.length) { pick(2); return; } if (row + 1 >= rows.length + table.example) onAdd(); selectRow(row + 1); };
  const leave = (e: { relatedTarget?: unknown } | undefined) => { if (!(e?.relatedTarget as HTMLElement | null)?.closest?.('.trace-focus-work')) onFocusColumn?.(null); };
  const box = (c: number, mark?: boolean) => <input id={`${id}-r${row}-c${c}`} value={values[c]} inputMode={inputs[c]} maxLength={12} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
    data-tour-first-empty={(mark !== undefined && c === plan.checked.find(column => !values[column]!.trim())) || undefined} aria-invalid={checked && mark !== undefined ? !mark : undefined}
    onFocus={() => { setLastBox(c); onFocusColumn?.(c); }} onBlur={leave} onChange={e => edit(c, e.target.value)}/>;
  return <div className="trace-focus" lang={locale}>
    <LessonMap items={[{ name: t.guess, count: 1, done: predicted, reach: true, star: false }, { name: t.trace, count: rounds.rows.length, done: false, reach: true, star: false }, { name: t.handIn, count: 1, done: false, reach: true, star: false }]} current={phase} viewed={phase} q={phase === 1 ? row + 1 : 1} label={t.map} hardest="" questions={n => fill(t.count, { n })} line={phase === 1 ? roundOf(row) : [t.guess, t.trace, t.handIn][phase]} onPick={pick}/>
    <div className="trace-focus-layout">
      <section className="trace-focus-card" aria-labelledby={`${id}-focus-title`}>
        <div className="trace-sheet-label">{topLink}</div>
        <h2 id={`${id}-focus-title`}>{lesson.title[locale]}</h2>
        <p className="trace-instruction"><Prose text={lesson.prompt[locale]}/></p>
        <div hidden={phase !== 0}>{prediction}</div>
        {phase === 0 ? <><CodeView lines={code} firstLine={lesson.firstLine} active={0} label={ctx.t.codeLabel} currentLabel={ctx.t.currentLine} labelLang={locale} zoom zoomLabels={{ zoom: ctx.t.zoom, close: ctx.t.zoomClose }}/><button className="trace-btn primary" onClick={() => pick(1)}>{t.trace}</button></> : phase === 2 ? null : <>
          <p>{fill(t.prompt, { round: locale === 'en' ? roundName(row).toLowerCase() : roundName(row) })}</p>
          <div className="trace-focus-work" data-tour="table">
            <div data-tour="code"><CodeView lines={code} firstLine={lesson.firstLine} active={explanation?.line ?? 0} label={ctx.t.codeLabel} currentLabel={ctx.t.currentLine} labelLang={locale} zoom zoomLabels={{ zoom: ctx.t.zoom, close: ctx.t.zoomClose }}/></div>
            <div>
              {rounds.rows.slice(0, row).map((round, r) => {
                const given = r < table.example; const previous = rows[r - table.example]; const record = checks[r];
                const done = given || !!record?.marks.every(Boolean) && record.values.every((v, c) => v === previous?.[c]);
                return done && <button type="button" className="trace-focus-fold" key={r} disabled={given} onClick={() => selectRow(r)}><Check size={16} aria-hidden="true"/>{roundName(r)} · {plan.checked.map(c => `${label(c)} ${(given ? round.cells[columns[c]!.id]?.value : previous![c]!.trim()) || DID_NOT_RUN}`).join(' · ')}</button>;
              })}
              <div className="trace-focus-round" key={row}>
              <h3>{roundOf(row)}</h3>
              {explanation ?<div className="trace-focus-why"><p>{t.afterCheck}</p>{events.map((event, i) => <p key={i} aria-current={i === why ? 'step' : undefined}><code>{code[event.line - 1]?.trim()}</code>{i <= why! && <strong>{event.text}</strong>}</p>)}</div> : <>
                <div className="trace-focus-cells">{plan.checked.map((c, i) => <label key={c}><span>{label(c)}{note(columns[c]!) && <small> · {note(columns[c]!)}</small>}</span>{box(c, checked?.marks[i] ?? true)}{checked && (checked.marks[i] ? <Check aria-label={t.right}/> : <X aria-label={t.notYet}/>)}</label>)}</div>
                {plan.working.length > 0 && <details ref={intermediate} className="trace-focus-intermediate"><summary>{fill(t.intermediate, { vars: plan.working.map(c => columns[c]!.var).join(', ') })}</summary><p>{t.intermediateNote}</p>{plan.working.map(c => <label key={c}>{columns[c]!.var} · {columns[c]!.code}{box(c)}</label>)}</details>}
              </>}
              </div>
            </div>
          </div>
          <div role="status" className="trace-focus-verdict" data-result={checked ? correct ? 'right' : 'wrong' : undefined}>{checked && <><strong data-pop={!popped.current.has(checked) || undefined} onAnimationEnd={() => popped.current.add(checked)}>{correct ? t.right : t.notYet}</strong><p>{!correct ? t.reason : off.length ? fill(t.workingOff, { vars: off.map(c => columns[c]!.var).join(t.and) }) : t.fit}</p></>}</div>
          <div className="trace-focus-actions">
            {explanation ? <><button className="trace-btn primary" disabled={why === events.length - 1} onClick={() => setWhy(n => (n ?? 0) + 1)}>{t.nextLine}</button><button className="trace-btn" onClick={() => setWhy(null)}>{t.back}</button></> : <>
              {!checked ? <button className="trace-btn primary" disabled={!ready} onClick={() => setChecks(old => ({ ...old, [row]: { values: [...values], marks: checkedRound(ctx, row, values, plan.checked) } }))}>{t.check}</button>
                : correct ? <button className="trace-btn primary" onClick={nextRound}>{ctx.t.nextRound}</button> : <button className="trace-btn primary" onClick={() => { setChecks(old => { const next = { ...old }; delete next[row]; return next; }); document.getElementById(`${id}-r${row}-c${plan.checked[checked.marks.indexOf(false)]}`)?.focus(); }}>{t.retry}</button>}
              {checked && events.length > 0 && <button className="trace-btn" onClick={() => setWhy(0)}>{t.why}</button>}
            </>}
          </div>
        </>}
        <div hidden={phase !== 2}>{answer}{result}</div>
        <details className="trace-focus-tools" open={toolsOpen || undefined}><summary>{toolsLabel}</summary>{tools}</details>
      </section>
      <aside className="trace-focus-stage" data-tour="game"><WunHelper step={row} mood={correct ? 'glow' : checked ? 'lean' : 'idle'}/>{stage(row, !!checked, explanation?.text ?? '', view)}</aside>
    </div>
  </div>;
}
