// The run log of "Run my answers" (the Owner, 10 Oct 14:22: "give back the console log too, so they know how and why
// it is not working"; like the replay's debug view): one line per step with the round, the code line, the child's own
// values it reads and what the child wrote, then ✓, saved or ✗ look again. Never the value the code gives (Relief's
// guard): at a look again the child works it out from the values shown. It scrolls on its own and follows the run.
import { useEffect, useRef } from 'react';
import type { PlayerCopy } from '../copy.ts';
import type { RunLogLine } from '../stage/scene.ts';
import type { StageRecipe } from '../stage/model.ts';
import { fill } from '../trace-core.ts';
import { cellName } from './CodeStage.tsx';
import { EmptyState } from './EmptyState.tsx';

export function RunLog({ id, t, recipe, lines, lineOf, onRun }: {
  id: string; t: PlayerCopy; recipe: StageRecipe; lines: readonly RunLogLine[];
  /** The printed line number of a column's code, or 0 when no single line writes it (a row-start or row-end box). */
  lineOf: (col: number) => number;
  onRun: () => void;
}) {
  const box = useRef<HTMLOListElement>(null);
  useEffect(() => { const list = box.current; if (list) list.scrollTop = list.scrollHeight; }, [lines.length]);
  const code = (text: string) => <code translate="no" lang="en" dir="ltr">{text}</code>;
  return (
    <section className="trace-runlog" aria-labelledby={`${id}-runlog`}>
      <h3 id={`${id}-runlog`}>{t.runLogTitle}</h3>
      {!lines.length ? <EmptyState vignette="leap" text={t.runLogEmpty} action={t.runMine} onAction={onRun}/> : (
        <ol ref={box} className="trace-runlog-lines" tabIndex={0} aria-label={t.runLogTitle}>
          {lines.map(line => {
            const cell = recipe.cells[line.col]; const round = fill(t.round, { n: line.row + 1 }); const n = lineOf(line.col);
            return (
              <li key={`${line.row}-${line.col}`} data-mark={line.mark}>
                <span>{round}</span>
                <span>{n ? fill(t.line, { n }) : cellName(t, cell, round)}</span>
                {cell?.text && <span>{code(cell.text)}</span>}
                {line.inputs.length > 0 && <span>{line.inputs.map((input, k) => (
                  <span key={input.name}>{k > 0 && ', '}{(input.before ? t.runLogWas : t.runLogIs).split(/(\{name\}|\{value\})/).map((part, j) =>
                    part === '{name}' ? <code key={j} translate="no" lang="en" dir="ltr">{input.name}</code> : part === '{value}' ? <code key={j} translate="no" lang="en" dir="ltr">{input.value || '?'}</code> : part)}</span>
                ))}</span>}
                <span>{line.target ? <>{t.runLogWrote} {code(`${line.target} = ${line.wrote}`)}</> : <>{t.runLogPrinted} {code(line.wrote)}</>}</span>
                <b className="trace-runlog-mark">{line.mark === 'fits' ? `✓ ${t.stageFits}` : line.mark === 'look' ? `✗ ${t.stageLook}` : t.runLogSaved}</b>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
