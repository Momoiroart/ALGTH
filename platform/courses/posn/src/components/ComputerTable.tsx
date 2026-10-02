// The computer's own table, filled from the compiled trace up to the replay step. Where the learner's
// sheet has a different value it says "yours X"; the first difference gets a flag. With table.outer (E13) its rows
// are grouped by the outer loop: one <tbody> per pass, headed "y = 2". With table.then (E15) they are grouped by the
// loop that made them, headed "The loop on line 7, while y > 0".
import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, Flag } from 'lucide-react';
import { DID_NOT_RUN, fill, holds, isCharVar, isDash, loopChain, norm, quoteIf, roundOver, visibleRounds, type Round } from '../trace-core.ts';
import { Prose } from './Prose.tsx';
import { columnName, type Ctx } from './shared.ts';

/** A folded table (the worked answer) with more rows than this shows its first HEAD and last TAIL rows until opened. */
export const FOLD_AT = 40; const HEAD = 5; const TAIL = 3;

export function ComputerTable({ ctx, at, mine, flag, caption, fold = false }: {
  ctx: Ctx; at: number; mine: string[][]; flag: { round: number; col: number } | null; caption: string;
  /** A long table (over FOLD_AT rows, e.g. 102 rounds) starts folded, with a button that opens the rest in place. */
  fold?: boolean;
}) {
  const { t, lesson, rounds, trace } = ctx; const table = lesson.table;
  const [open, setOpen] = useState(false); const bodyId = useId();
  // Only the rounds that have started: the table never shows the round count ahead of the replay.
  const visible = visibleRounds(rounds, table, at);
  const foldable = fold && visible.length > FOLD_AT;
  // E13: a band's header ("y = 2"); E15: a loop's header ("The loop on line 7, while y > 0"); null when the rows are
  // not grouped.
  const outer = table.outer; const bands = rounds.bands; const chain = loopChain(table);
  const bandName = outer && bands ? (b: number) => (
    <><code translate="no" lang="en" dir="ltr">{outer.var}</code> = <span translate="no">{quoteIf(isCharVar(trace, outer.var), bands[b]?.value ?? '')}</span></>
  ) : table.then ? (k: number) => <Prose text={fill(t.loopBand, { line: chain[k]?.line ?? '', hl: chain[k]?.hl ?? '' })}/> : null;
  const groupOf = (round: Round) => (outer ? round.band : round.loop) ?? -1;
  const row = (round: Round, r: number) => (
    <tr key={round.start}>
      <th scope="row">{fill(t.round, { n: r + 1 })}</th>
      {table.columns.map((column, c) => {
        const cell = round.cells[column.id]; const shown = !!cell && cell.revealAt < at;
        // E2: the column's line did not run in this round, and the round is over: "—" (read as "did not run"). E15: the
        // column is another loop's, which the row's band already shows: "—" (read as "not in this loop") at once.
        const other = !holds(column, round);
        const skipped = !cell && (other || roundOver(round, at));
        const yours = norm(mine[r]?.[c]); const flagged = !!flag && flag.round === r && flag.col === c;
        const differs = yours !== '' && ((shown && yours !== cell.value) || (skipped && !isDash(yours)) || flagged);
        // The cell keeps the bare letter; the learner's letter in "yours 'I'" is quoted, so it never reads as a word.
        return (
          <td key={column.id} data-flag={flagged || undefined}>
            {skipped
              ? <span className="trace-skipped"><span aria-hidden="true">{DID_NOT_RUN}</span><span className="trace-sr">{other ? t.notThisLoop : t.didNotRun}</span></span>
              : <span translate="no">{shown ? cell.value : ''}</span>}
            {differs && <span className="trace-yours">{flagged && <Flag size={14} aria-hidden="true"/>}{fill(t.yours, { mine: quoteIf(isCharVar(trace, column.var), yours) })}{flagged && <span className="trace-sr"> ({t.firstDifference})</span>}</span>}
          </td>
        );
      })}
    </tr>
  );
  // The rows shown (with their row numbers): all of them, or, folded, the first HEAD, then the rest or the last TAIL.
  const numbered = (from: number, list: Round[]) => list.map((round, i) => [round, from + i] as const);
  const head = foldable ? numbered(0, visible.slice(0, HEAD)) : numbered(0, visible);
  const tail = !foldable ? [] : open ? numbered(HEAD, visible.slice(HEAD)) : numbered(visible.length - TAIL, visible.slice(-TAIL));
  // E13: one <tbody> per band, headed by the outer variable ("y = 2") so a screen reader names each group. A band
  // shows once one of its rows does, so the replay never shows a pass of the outer loop ahead of time; a band cut by
  // the fold starts again with its header after it.
  const grouped = (list: (readonly [Round, number])[], name: (b: number) => ReactNode) => {
    const groups: { band: number; rows: (readonly [Round, number])[] }[] = [];
    for (const entry of list) {
      const band = groupOf(entry[0]); const last = groups.at(-1);
      if (last && last.band === band) last.rows.push(entry); else groups.push({ band, rows: [entry] });
    }
    return groups.map(group => (
      <tbody key={group.rows[0][0].start}>
        <tr className="trace-band">
          <th colSpan={table.columns.length + 1} scope="rowgroup">{name(group.band)}</th>
        </tr>
        {group.rows.map(([round, r]) => row(round, r))}
      </tbody>
    ));
  };
  // One button in one place (after the first rows), so focus stays on it when it opens or closes the rest.
  const foldRow = (
    <tr className="trace-fold">
      <td colSpan={table.columns.length + 1}>
        <button type="button" className="trace-btn" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(value => !value)}>
          {open ? <ChevronUp size={18} aria-hidden="true"/> : <ChevronDown size={18} aria-hidden="true"/>}
          {open ? t.showFewerRows : fill(t.showAllRows, { n: visible.length })}
        </button>
      </td>
    </tr>
  );
  return (
    // With bands the fold button controls the whole table (its rows are in several <tbody>s).
    <table className="trace-table trace-ctable" id={foldable && bandName ? bodyId : undefined}>
      <caption>{caption}</caption>
      <colgroup><col className="trace-col-round"/>{table.columns.map(column => <col key={column.id}/>)}</colgroup>
      <thead>
        <tr><td/>{table.columns.map(column => <th key={column.id} scope="col"><Prose text={columnName(t, column)}/></th>)}</tr>
      </thead>
      {bandName
        ? <>{grouped(head, bandName)}{foldable && <tbody>{foldRow}</tbody>}{grouped(tail, bandName)}</>
        : <tbody id={foldable ? bodyId : undefined}>
          {head.map(([round, r]) => row(round, r))}
          {foldable && foldRow}
          {tail.map(([round, r]) => row(round, r))}
        </tbody>}
    </table>
  );
}
