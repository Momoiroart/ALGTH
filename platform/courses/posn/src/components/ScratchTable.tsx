// The optional working space: one row per round of the loop, one column per loop line in running order.
// Never marked. Round 1 is a given example; the sheet starts with a few rows and is never pre-sized to
// the true round count (counting the rounds is the trap). For the same reason it never groups rows into the
// computer's bands (E13 table.outer) or loops (E15 table.then): that would show how many rows each pass of the outer
// loop, or each loop, makes.
import { useEffect, useMemo, useRef, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { ArrowRight, Flag, Minus, Play, Plus } from 'lucide-react';
import { cue } from '@algorithmics/course-sdk';
import { lineList } from '../copy.ts';
import { columnInputs, DID_NOT_RUN, fill, holds, isCharVar, loopChain } from '../trace-core.ts';
import type { TraceColumn } from '../types.ts';
import { Boxed, Prose } from './Prose.tsx';
import { columnLine, type Ctx } from './shared.ts';

export interface CellFlag { round: number; col: number; invalid: boolean }

export function ScratchTable({ ctx, rows, flag, focusColumn, canAdd, canRemove, onEdit, onFocusColumn, onLeaveCell, onFocusCell, stripNote, stripLabel, onWatchExample, onAdd, onRemove, colours, runRow = null }: {
  /** Each column's variable colour, as the game draws that variable (a stripe on its head). */
  colours?: readonly (string | undefined)[];
  /** The round "Run my answers" is showing (examples first): its row lights with a ▸ (never colour alone). */
  runRow?: number | null;
  ctx: Ctx; rows: string[][]; flag: CellFlag | null; focusColumn: number | null; canAdd: boolean; canRemove: boolean;
  onEdit: (row: number, col: number, value: string) => void; onFocusColumn: (col: number | null) => void;
  /** The focus moves straight to another table cell: settle the cell just left (its own render, so its commit beat plays) without leaving the table. */
  onLeaveCell?: () => void;
  /** The box the child is on (its row counts the examples), for "What the code does" (CodeStage). */
  onFocusCell?: (round: number, col: number) => void;
  /** What the chosen line does with the child's numbers, after the line in the strip that sticks above the table on phones. */
  stripNote?: ReactNode;
  /** The chosen cell's name and code, as the stage gives them (start, end and exit cells in words). */
  stripLabel?: { label: string; code: string } | null;
  onWatchExample: () => void; onAdd: () => void; onRemove: () => void;
}) {
  const { id, t, lesson, rounds, code, trace, locale } = ctx; const table = lesson.table; const width = table.columns.length;
  // A char column holds a letter: a text keyboard and "a letter" under its header (the cell reads 'A' as A). E15: a
  // column for some loops says which ("loop on line 4 only").
  const kinds = useMemo(() => {
    const chain = loopChain(table); const inputs = columnInputs(trace, rounds, table);
    return table.columns.map((column, c) => ({
      input: inputs[c], letter: isCharVar(trace, column.var),
      // A column of letters (a char, or a printed letter) starts a phone keyboard in capitals: every letter a learner
      // writes is one, and cells are compared letter for letter (Relief's 01:40 P3).
      capitals: rounds.rows.some(round => /[A-Za-z]/.test(round.cells[column.id]?.value ?? '')),
      loops: column.loops ? fill(t.loopOnly, { lines: lineList(locale, column.loops.map(k => chain[k]?.line ?? 0)) }) : '',
    }));
  }, [trace, rounds, table, t, locale]);
  // E2: a sparse column's box may stay blank (its line does not run in every round): the header and the help say so.
  const sparse = table.columns.some(column => column.sparse);
  const strip = focusColumn === null ? { line: table.round.line, hl: null } : columnLine(lesson, code, table.columns[focusColumn]);
  const stripCode = (code[strip.line - 1] ?? '').trim();
  const cellId = (round: number, col: number) => `${id}-r${round}-c${col}`;
  // What a screen reader hears for a column header (before "a letter" / "may be blank").
  const headText = (column: TraceColumn) =>
    column.at === 'start' ? `${column.var}, ${t.roundStart}`
    : column.at === 'end' ? `${column.var}, ${t.roundEnd}`
    : column.at === 'exit' ? fill(t.exitCell, { var: column.var, code: column.code, n: column.line })
    : column.at === 'out' ? `${fill(t.line, { n: column.line })}, ${column.code}, ${t.printsCell}`
    : `${fill(t.line, { n: column.line })}, ${column.code}, ${fill(t.writes, { var: column.var })}`;
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>, round: number, col: number) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    const next = document.getElementById(col + 1 < width ? cellId(round, col + 1) : cellId(round + 1, 0)) ?? document.getElementById(`${id}-answer`);
    // Enter at a round's last box steps to the next round (S2 hook); an IME's Enter only ends its composition.
    if (col + 1 === width && next) cue('step');
    // Enter moves the focus inside this handler, so the blur and the focus would land in one render and the commit's beat
    // would be lost: settle the cell first, in its own render (as the browser's own Tab does).
    flushSync(() => onLeaveCell?.());
    next?.focus();
  };
  // Below 760 px the "→ line N" strip and the column headers stick to the top of the screen (trace.css). Their measured
  // heights set --trace-strip (where the headers stick) and --trace-sticky (the scroll margin that keeps a focused box
  // clear of both).
  const sectionRef = useRef<HTMLElement>(null); const stripRef = useRef<HTMLDivElement>(null); const headRef = useRef<HTMLTableSectionElement>(null);
  useEffect(() => {
    const section = sectionRef.current; const strip = stripRef.current; const head = headRef.current;
    if (!section || !strip || !head || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      section.style.setProperty('--trace-strip', `${strip.offsetHeight}px`);
      section.style.setProperty('--trace-sticky', `${strip.offsetHeight + head.offsetHeight}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(strip); observer.observe(head);
    return () => observer.disconnect();
  }, []);
  // WCAG 2.4.11: focus moved up (Shift+Tab) can land a box under those sticky layers. After the browser's own scroll,
  // a box they still cover is scrolled back into view below them (its scroll-margin-top is the sticky height).
  const unobscure = (event: FocusEvent<HTMLElement>) => {
    const target = event.target; const strip = stripRef.current;
    if (!(target instanceof HTMLElement) || !strip) return;
    requestAnimationFrame(() => {
      if (document.activeElement !== target || getComputedStyle(strip).display === 'none') return;
      const head = headRef.current?.querySelector('th');
      const cover = Math.max(strip.getBoundingClientRect().bottom, head?.getBoundingClientRect().bottom ?? 0);
      if (target.getBoundingClientRect().top < cover) target.scrollIntoView({ block: 'nearest' });
    });
  };
  // The first empty box of the child's rows: where the guided tour hands focus back (GPT S7).
  const firstRow = rows.findIndex(row => row.some(cell => !cell.trim()));
  const firstEmpty = { row: firstRow, col: firstRow < 0 ? -1 : rows[firstRow].findIndex(cell => !cell.trim()) };
  return (
    <section ref={sectionRef} className="trace-scratch" aria-labelledby={`${id}-work-title`} onFocus={unobscure} data-tour="table">
      <h3 id={`${id}-work-title`}>{t.workingTitle}</h3>
      <p id={`${id}-work-help`} className="trace-help"><Prose text={t.workingHelp}/>{sparse && <>{' '}<Prose text={t.sparseHelp}/></>}</p>
      {/* Always shown, its note row always there (Relief 12:39 P2 5): focus and blur never move the table, so a click on a
          button below it is never lost. With no box chosen it names the round's loop line. */}
      <div ref={stripRef} className="trace-focus-line" aria-hidden="true" data-focused={focusColumn !== null || undefined}>
        <ArrowRight size={16} strokeWidth={2.5}/>{' '}
        {/* Two lines exactly, focused or not (Relief 02:34 P2 9): a label that wraps differently never moves the table. */}
        <span className="trace-strip-label">{focusColumn !== null && stripLabel
          ? <>{stripLabel.label}{stripLabel.code && <> · <code translate="no" lang="en" dir="ltr"><Boxed text={stripLabel.code} locale={locale}/></code></>}</>
          : <>{fill(t.line, { n: strip.line })} · <code translate="no" lang="en" dir="ltr"><Boxed text={stripCode} locale={locale}/></code></>}</span>
        <span className="trace-strip-note">{focusColumn !== null && stripNote}</span>
      </div>
      <table className="trace-table" aria-describedby={`${id}-work-help`}>
        <caption className="trace-sr">{t.workingCaption}</caption>
        <colgroup><col className="trace-col-round"/>{table.columns.map(column => <col key={column.id}/>)}</colgroup>
        <thead ref={headRef}>
          <tr>
            <td/>
            {table.columns.map((column, c) => (
              <th key={column.id} scope="col" id={`${id}-col-${c}`} data-coloured={colours?.[c] ? '' : undefined} style={colours?.[c] ? { ['--var-colour' as string]: colours[c] } : undefined}>
                <span className="trace-sr"><Prose text={headText(column) + (kinds[c].loops ? `, ${kinds[c].loops}` : '') + (kinds[c].letter ? `, ${t.letterCell}` : '') + (column.sparse ? `, ${t.sparseCell}` : '')}/></span>
                <span aria-hidden="true" className="trace-col-head">
                  {column.at === 'start' || column.at === 'end'
                    ? <><code translate="no" lang="en" dir="ltr">{column.var}</code><small>{column.at === 'start' ? t.roundStart : t.roundEnd}</small></>
                    : column.at === 'exit'
                      // E13: "x<=20 false → sum, when the loop ends". The check stays on narrow sheets: it names the loop.
                      ? <><code translate="no" lang="en" dir="ltr"><Boxed text={column.code} locale={locale}/></code><span>{t.exitFalse} → <code translate="no" lang="en" dir="ltr">{column.var}</code></span><small>{t.loopEnds}</small></>
                      : <><small>{fill(t.line, { n: column.line })}</small><code className="trace-col-code" translate="no" lang="en" dir="ltr"><Boxed text={column.code} locale={locale}/></code>
                        {/* E16: what the line prints, not a variable it writes. */}
                        <span>→ {column.at === 'out' ? t.printsCell : <code translate="no" lang="en" dir="ltr">{column.var}</code>}</span></>}
                  {kinds[c].loops && <small className="trace-col-kind"><Prose text={kinds[c].loops}/></small>}
                  {kinds[c].letter && <small className="trace-col-kind">{t.letterCell}</small>}
                  {column.sparse && <small className="trace-col-kind">{t.sparseCell}</small>}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rounds.rows.slice(0, table.example).map((round, r) => (
            <tr key={`example-${r}`} data-example="">
              <th scope="row">{fill(t.round, { n: r + 1 })}{' '}<small>{t.example}</small></th>
              {table.columns.map(column => {
                // E2: a sparse column's line did not run here; E15: the column is another loop's.
                const other = !holds(column, round);
                return (
                  <td key={column.id}>
                    {round.cells[column.id] || (!column.sparse && !other)
                      ? <span translate="no">{round.cells[column.id]?.value ?? ''}</span>
                      : <span className="trace-skipped"><span aria-hidden="true">{DID_NOT_RUN}</span><span className="trace-sr">{other ? t.notThisLoop : t.didNotRun}</span></span>}
                    <span className="trace-sr"> {t.given}</span>
                  </td>
                );
              })}
            </tr>
          ))}
          {rows.map((row, i) => {
            const round = i + table.example;
            return (
              <tr key={round} data-running={round === runRow || undefined}>
                <th scope="row" id={`${id}-row-${round}`}>{fill(t.round, { n: round + 1 })}</th>
                {row.map((value, c) => {
                  const flagged = !!flag && flag.round === round && flag.col === c;
                  return (
                    <td key={c} data-flag={flagged || undefined}>
                      <input id={cellId(round, c)} data-tour-first-empty={i === firstEmpty.row && c === firstEmpty.col || undefined} value={value} maxLength={12} inputMode={kinds[c].input} enterKeyHint="next" autoComplete="off" autoCorrect="off"
                        autoCapitalize={kinds[c].capitals ? 'characters' : 'off'} spellCheck={false} aria-labelledby={`${id}-row-${round} ${id}-col-${c}`}
                        placeholder={i === 0 ? table.columns[c].guide : undefined} title={i === 0 ? table.columns[c].guide : undefined}
                        aria-invalid={flagged && flag.invalid ? true : undefined} aria-describedby={flagged ? `${id}-diff` : undefined}
                        onChange={event => onEdit(i, c, event.target.value)} onFocus={() => { onFocusColumn(c); onFocusCell?.(round, c); }} onBlur={event => { if ((event?.relatedTarget as HTMLElement | null)?.closest?.('.trace-scratch table')) onLeaveCell?.(); else onFocusColumn(null); }}
                        onKeyDown={event => onKeyDown(event, round, c)}/>
                      {flagged && <span className="trace-flag"><Flag size={14} aria-hidden="true"/>{t.firstDifference}</span>}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="trace-row">
        <button type="button" className="trace-btn" onClick={onWatchExample}><Play size={18} aria-hidden="true"/>{t.watchExample}</button>
        {canAdd
          ? <button type="button" id={`${id}-add`} className="trace-btn" onClick={onAdd}><Plus size={18} aria-hidden="true"/>{t.addRound}</button>
          : <p className="trace-help">{fill(t.maxRounds, { n: table.maxRows })}</p>}
        {canRemove && <button type="button" className="trace-btn" onClick={onRemove}><Minus size={18} aria-hidden="true"/>{t.removeRound}</button>}
      </div>
    </section>
  );
}

