// The computer's own table, filled from the compiled trace up to the replay step. Where the learner's
// sheet has a different value it says "yours X"; the first difference gets a flag.
import { useId, useState } from 'react';
import { ChevronDown, ChevronUp, Flag } from 'lucide-react';
import { DID_NOT_RUN, fill, isCharVar, isDash, norm, quoteIf, roundOver, visibleRounds } from '../trace-core.ts';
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
  const row = (round: (typeof visible)[number], r: number) => (
    <tr key={round.start}>
      <th scope="row">{fill(t.round, { n: r + 1 })}</th>
      {table.columns.map((column, c) => {
        const cell = round.cells[column.id]; const shown = !!cell && cell.revealAt < at;
        // E2: the column's line did not run in this round, and the round is over: "—" (read as "did not run").
        const skipped = !cell && roundOver(round, at);
        const yours = norm(mine[r]?.[c]); const flagged = !!flag && flag.round === r && flag.col === c;
        const differs = yours !== '' && ((shown && yours !== cell.value) || (skipped && !isDash(yours)) || flagged);
        // The cell keeps the bare letter; the learner's letter in "yours 'I'" is quoted, so it never reads as a word.
        return (
          <td key={column.id} data-flag={flagged || undefined}>
            {skipped
              ? <span className="trace-skipped"><span aria-hidden="true">{DID_NOT_RUN}</span><span className="trace-sr">{t.didNotRun}</span></span>
              : <span translate="no">{shown ? cell.value : ''}</span>}
            {differs && <span className="trace-yours">{flagged && <Flag size={14} aria-hidden="true"/>}{fill(t.yours, { mine: quoteIf(isCharVar(trace, column.var), yours) })}{flagged && <span className="trace-sr"> ({t.firstDifference})</span>}</span>}
          </td>
        );
      })}
    </tr>
  );
  return (
    <table className="trace-table trace-ctable">
      <caption>{caption}</caption>
      <colgroup><col className="trace-col-round"/>{table.columns.map(column => <col key={column.id}/>)}</colgroup>
      <thead>
        <tr><td/>{table.columns.map(column => <th key={column.id} scope="col"><Prose text={columnName(t, column)}/></th>)}</tr>
      </thead>
      <tbody id={foldable ? bodyId : undefined}>
        {foldable ? <>
          {visible.slice(0, HEAD).map((round, r) => row(round, r))}
          {/* One button in one place (after the first rows), so focus stays on it when it opens or closes the rest. */}
          <tr className="trace-fold">
            <td colSpan={table.columns.length + 1}>
              <button type="button" className="trace-btn" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(value => !value)}>
                {open ? <ChevronUp size={18} aria-hidden="true"/> : <ChevronDown size={18} aria-hidden="true"/>}
                {open ? t.showFewerRows : fill(t.showAllRows, { n: visible.length })}
              </button>
            </td>
          </tr>
          {(open ? visible.slice(HEAD) : visible.slice(-TAIL)).map((round, i) => row(round, open ? HEAD + i : visible.length - TAIL + i))}
        </> : visible.map((round, r) => row(round, r))}
      </tbody>
    </table>
  );
}
