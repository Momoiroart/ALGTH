// First same-frame slice: Q1 only. The four-column worksheet remains the saved source of truth.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, X } from 'lucide-react';
import { before, cellMatches, fill, show } from '../trace-core.ts';
import { focusCopy } from '../focus-copy.ts';
import { CodeView } from './CodeView.tsx';
import { LessonMap } from './LessonMap.tsx';
import { Prose } from './Prose.tsx';
import { WunHelper } from './WunHelper.tsx';
import type { Ctx } from './shared.ts';
import './trace-focus.css';

export const focusColumns = [0, 3, 2] as const;
export const sameCheckedRow = (snapshot: readonly string[], values: readonly string[]) => snapshot.length === values.length && snapshot.every((value, c) => value === values[c]);
export function checkedRound(ctx: Ctx, row: number, values: readonly string[]) {
  return focusColumns.map(c => cellMatches(values[c], ctx.rounds.rows[row]?.cells[ctx.lesson.table.columns[c].id]));
}
export function roundExplanation(ctx: Ctx, row: number) {
  const { trace, rounds, memory } = ctx;
  return trace.steps.flatMap((step, at) => at >= rounds.rows[row].start && at < rounds.rows[row].end && step.set && [8, 9, 10].includes(step.line)
    ? Object.keys(step.set).map(name => ({ at, line: step.line, text: `${name}: ${show(before(memory, at)[name])} → ${show(memory[at][name])}` })) : []);
}
export function TraceFocus({ ctx, rows, onEdit, onAdd, prediction, predicted, answer, tools, stage, result, submitted, focusRequest, onFocusColumn, topLink, toolsOpen, predictionRequest }: {
  ctx: Ctx; rows: string[][]; onEdit: (row: number, col: number, value: string) => void; onAdd: () => void;
  prediction: ReactNode; predicted: boolean; submitted: boolean; answer: ReactNode; tools: ReactNode; result: ReactNode;
  stage: (row: number, checked: boolean, explanation: string) => ReactNode;
  focusRequest?: { row: number; col: number } | null;
  onFocusColumn?: (column: number | null) => void; topLink?: ReactNode; toolsOpen?: boolean; predictionRequest?: number;
}) {
  const { id, locale, lesson, rounds, code } = ctx; const t = focusCopy[locale];
  const [phase, setPhase] = useState(submitted ? 2 : predicted ? 1 : 0);
  useEffect(() => { if (submitted) setPhase(2); }, [submitted]);
  useEffect(() => { if (predictionRequest) setPhase(0); }, [predictionRequest]);
  const [row, setRow] = useState(lesson.table.example);
  const [checks, setChecks] = useState<Record<number, { values: string[]; marks: boolean[] }>>({});
  const [why, setWhy] = useState<number | null>(null);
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
    if (target.col === 1 && intermediate.current) intermediate.current.setAttribute('open', '');
    const box = document.getElementById(`${id}-r${target.row}-c${target.col}`);
    if (box) { pendingFocus.current = null; box.focus(); }
  });
  const values = rows[row - lesson.table.example] ?? lesson.table.columns.map(() => '');
  const saved = checks[row];
  const checked = saved && sameCheckedRow(saved.values, values) ? saved : null;
  const correct = !!checked?.marks.every(Boolean);
  const events = roundExplanation(ctx, row);
  useEffect(() => {
    if (row >= rows.length + lesson.table.example) { setRow(lesson.table.example); setWhy(null); setChecks({}); }
  }, [rows.length, row, lesson.table.example]);
  const explanation = checked && why !== null ? events[why] : null;
  const pick = (next: number) => { setPhase(next); setWhy(null); };
  const selectRow = (next: number) => { setRow(next); setWhy(null); };
  const edit = (col: number, value: string) => { setChecks(old => { const next = { ...old }; delete next[row]; return next; }); setWhy(null); onEdit(row - lesson.table.example, col, value); };
  const nextRound = () => { if (row + 1 >= rounds.rows.length) { pick(2); return; } if (row + 1 >= rows.length + lesson.table.example) onAdd(); selectRow(row + 1); };
  return <div className="trace-focus" lang={locale}>
    <LessonMap items={[{ name: t.guess, count: 1, done: predicted, reach: true, star: false }, { name: t.trace, count: rounds.rows.length, done: false, reach: true, star: false }, { name: t.handIn, count: 1, done: false, reach: true, star: false }]} current={phase} viewed={phase} q={phase === 1 ? row + 1 : 1} label={t.map} hardest="" questions={n => fill(t.count, { n })} line={phase === 1 ? fill(t.round, { n: row + 1, total: rounds.rows.length }) : [t.guess, t.trace, t.handIn][phase]} onPick={pick}/>
    <div className="trace-focus-layout">
      <section className="trace-focus-card" aria-labelledby={`${id}-focus-title`}>
        <div className="trace-sheet-label">{topLink}</div>
        <h2 id={`${id}-focus-title`}>{lesson.title[locale]}</h2>
        <p className="trace-instruction"><Prose text={lesson.prompt[locale]}/></p>
        <div hidden={phase !== 0}>{prediction}</div>
        {phase === 0 ? <><CodeView lines={code} firstLine={lesson.firstLine} active={0} label={ctx.t.codeLabel} currentLabel={ctx.t.currentLine} labelLang={locale}/><button className="trace-btn primary" onClick={() => pick(1)}>{t.trace}</button></> : phase === 2 ? null : <>
          <p>{fill(t.prompt, { n: row + 1 })}</p>
          <div className="trace-focus-work" data-tour="table">
            <div data-tour="code"><CodeView lines={code} firstLine={lesson.firstLine} active={explanation?.line ?? 0} label={ctx.t.codeLabel} currentLabel={ctx.t.currentLine} labelLang={locale}/></div>
            <div>
              {rounds.rows.slice(0, row).map((round, r) => {
                const given = r < lesson.table.example; const previous = rows[r - lesson.table.example]; const record = checks[r];
                const done = given || !!record?.marks.every(Boolean) && record.values.every((v, c) => v === previous?.[c]);
                return done && <button type="button" className="trace-focus-fold" key={r} disabled={given} onClick={() => selectRow(r)}><Check size={16} aria-hidden="true"/>{fill(t.roundShort, { n: r + 1 })} · {focusColumns.map(c => `${lesson.table.columns[c].var} ${given ? round.cells[lesson.table.columns[c].id].value : previous[c]}`).join(' · ')}</button>;
              })}
              <h3>{fill(t.round, { n: row + 1, total: rounds.rows.length })}</h3>
              {explanation ? <div className="trace-focus-why"><p>{t.afterCheck}</p>{events.map((event, i) => <p key={event.at} aria-current={i === why ? 'step' : undefined}><code>{code[event.line - 1].trim()}</code>{i <= why! && <strong>{event.text}</strong>}</p>)}</div> : <>
                <div className="trace-focus-cells">{focusColumns.map((c, i) => <label key={c}>{lesson.table.columns[c].var}<input id={`${id}-r${row}-c${c}`} data-tour-first-empty={c === focusColumns.find(column => !values[column].trim()) || undefined} value={values[c]} inputMode="numeric" maxLength={12} autoComplete="off" aria-invalid={checked ? !checked.marks[i] : undefined} onFocus={() => onFocusColumn?.(c)} onBlur={e => { if (!e?.relatedTarget?.closest?.('.trace-focus-work')) onFocusColumn?.(null); }} onChange={e => edit(c, e.target.value)}/>{checked && (checked.marks[i] ? <Check aria-label={t.right}/> : <X aria-label={t.notYet}/>)}</label>)}</div>
                <details ref={intermediate} className="trace-focus-intermediate"><summary>{t.intermediate}</summary><p>{t.intermediateNote}</p><label>y · {lesson.table.columns[1].code}<input id={`${id}-r${row}-c1`} value={values[1]} inputMode="numeric" maxLength={12} onFocus={() => onFocusColumn?.(1)} onBlur={e => { if (!e?.relatedTarget?.closest?.('.trace-focus-work')) onFocusColumn?.(null); }} onChange={e => edit(1, e.target.value)}/></label></details>
              </>}
            </div>
          </div>
          <div role="status" className="trace-focus-verdict" data-result={checked ? correct ? 'right' : 'wrong' : undefined}>{checked && <><strong>{correct ? t.right : t.notYet}</strong><p>{correct ? t.fit : t.reason}</p></>}</div>
          <div className="trace-focus-actions">
            {explanation ? <><button className="trace-btn primary" disabled={why === events.length - 1} onClick={() => setWhy(n => (n ?? 0) + 1)}>{t.nextLine}</button><button className="trace-btn" onClick={() => setWhy(null)}>{t.back}</button></> : <>
              {!checked ? <button className="trace-btn primary" disabled={!focusColumns.every(c => values[c].trim())} onClick={() => setChecks(old => ({ ...old, [row]: { values: [...values], marks: checkedRound(ctx, row, values) } }))}>{t.check}</button>
                : correct ? <button className="trace-btn primary" onClick={nextRound}>{t.next}</button> : <button className="trace-btn primary" onClick={() => { setChecks(old => { const next = { ...old }; delete next[row]; return next; }); document.getElementById(`${id}-r${row}-c${focusColumns[checked.marks.indexOf(false)]}`)?.focus(); }}>{t.retry}</button>}
              {checked && <button className="trace-btn" onClick={() => setWhy(0)}>{t.why}</button>}
            </>}
          </div>
        </>}
        <div hidden={phase !== 2}>{answer}{result}</div>
        <details className="trace-focus-tools" open={toolsOpen || undefined}><summary>{t.tools}</summary>{tools}</details>
      </section>
      <aside className="trace-focus-stage" data-tour="game"><WunHelper step={row} mood={correct ? 'glow' : checked ? 'lean' : 'idle'}/>{stage(row, !!checked, explanation?.text ?? '')}</aside>
    </div>
  </div>;
}
