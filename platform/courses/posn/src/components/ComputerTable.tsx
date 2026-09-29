// The computer's own table, filled from the compiled trace up to the replay step. Where the learner's
// sheet has a different value it says "yours X"; the first difference gets a flag.
import { Flag } from 'lucide-react';
import { DID_NOT_RUN, fill, isCharVar, isDash, norm, quoteIf, roundOver, visibleRounds } from '../trace-core.ts';
import { Prose } from './Prose.tsx';
import { columnName, type Ctx } from './shared.ts';

export function ComputerTable({ ctx, at, mine, flag, caption }: {
  ctx: Ctx; at: number; mine: string[][]; flag: { round: number; col: number } | null; caption: string;
}) {
  const { t, lesson, rounds, trace } = ctx; const table = lesson.table;
  // Only the rounds that have started: the table never shows the round count ahead of the replay.
  const visible = visibleRounds(rounds, table, at);
  return (
    <table className="trace-table trace-ctable">
      <caption>{caption}</caption>
      <colgroup><col className="trace-col-round"/>{table.columns.map(column => <col key={column.id}/>)}</colgroup>
      <thead>
        <tr><td/>{table.columns.map(column => <th key={column.id} scope="col"><Prose text={columnName(t, column)}/></th>)}</tr>
      </thead>
      <tbody>
        {visible.map((round, r) => (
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
        ))}
      </tbody>
    </table>
  );
}
