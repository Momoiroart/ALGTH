// Hints are open from the start: two hints, then "Show one answer" (confirmed; costs the no-hint bonus).
import type { RefObject } from 'react';
import { Eye, Lightbulb, Play } from 'lucide-react';
import { fill } from '../trace-core.ts';
import { ComputerTable } from './ComputerTable.tsx';
import { Prose } from './Prose.tsx';
import type { Ctx } from './shared.ts';

export function HelpPanel({ ctx, hints, revealed, facts, hintRounds, mine, workedRef, onReveal, onAskAnswer, onWatchHint, onWatchAll }: {
  ctx: Ctx; hints: number; revealed: boolean; facts: Record<string, string | number>;
  /** The round each hint's replay reaches (1-based). */
  hintRounds: number[]; mine: string[][]; workedRef: RefObject<HTMLHeadingElement | null>;
  onReveal: () => void; onAskAnswer: () => void; onWatchHint: (index: number) => void; onWatchAll: () => void;
}) {
  const { id, t, lesson, locale } = ctx; const locked = hints < 2;
  return (
    <section className="trace-hints" aria-labelledby={`${id}-hints`}>
      <h3 id={`${id}-hints`}>{t.hintsTitle} <small>{fill(t.hintsUsed, { n: hints })}</small></h3>
      <p className="trace-help">{t.hintCost}</p>
      {lesson.hints.slice(0, hints).map((hint, i) => (
        <div key={i} className="trace-hint">
          <h4><Lightbulb size={18} aria-hidden="true"/>{fill(t.hintN, { n: i + 1 })}</h4>
          <p><Prose text={hint[locale]}/></p>
          <button type="button" className="trace-btn" onClick={() => onWatchHint(i)}><Play size={18} aria-hidden="true"/>{fill(t.watchRound, { round: hintRounds[i] })}</button>
        </div>
      ))}
      <div className="trace-row">
        {hints < 2 && <button type="button" className="trace-btn" onClick={onReveal}><Lightbulb size={18} aria-hidden="true"/>{fill(t.revealHint, { n: hints + 1 })}</button>}
        {!revealed && (
          <button type="button" className="trace-btn" aria-disabled={locked || undefined} aria-describedby={locked ? `${id}-answer-locked` : undefined}
            onClick={locked ? undefined : onAskAnswer}><Eye size={18} aria-hidden="true"/>{t.showAnswer}</button>
        )}
      </div>
      {!revealed && locked && <p id={`${id}-answer-locked`} className="trace-help">{t.showAnswerLocked}</p>}
      {revealed && (
        <div className="trace-worked">
          <h4 tabIndex={-1} ref={workedRef}>{t.workedTitle}</h4>
          <p><Prose text={fill(lesson.worked[locale], facts)}/></p>
          <ComputerTable ctx={ctx} at={ctx.trace.steps.length} mine={mine} flag={null} caption={t.computerTable}/>
          <button type="button" className="trace-btn" onClick={onWatchAll}><Play size={18} aria-hidden="true"/>{t.watchComputer}</button>
        </div>
      )}
    </section>
  );
}
