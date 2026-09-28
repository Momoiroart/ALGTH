// The marked hand-in: one heading (focused, so it is announced once), the checks in words and icons,
// and, when not yet right, where the paper and the computer first differ. Seeing that costs hint 1
// (Owner, 28 Sep): until a hint is used the card offers it with its cost instead.
import type { RefObject } from 'react';
import { Check, Crosshair, Lightbulb, Play, X } from 'lucide-react';
import { fill, type Pause } from '../trace-core.ts';
import { Prose } from './Prose.tsx';
import { columnName, pointsText, type Ctx } from './shared.ts';

export function diffText(ctx: Ctx, pause: NonNullable<Pause>, limit: number): string {
  const { t, lesson, trace } = ctx; const line = trace.steps[limit]?.line ?? '';
  switch (pause.kind) {
    case 'wrong': return fill(t.diffWrong, { round: pause.round + 1, column: columnName(t, lesson.table.columns[pause.col]), mine: pause.mine, line });
    case 'empty': return fill(t.diffEmpty, { round: pause.round + 1, column: columnName(t, lesson.table.columns[pause.col]), line });
    case 'missing': return fill(t.diffMissing, { rows: pause.round, line });
    case 'extra': return fill(t.diffExtra, { round: pause.round + 1, line });
    case 'output': return fill(t.diffOutput, { line });
    case 'blank': return t.diffBlank;
  }
}

export function ResultCard({ ctx, attempts, answer, checks, headingRef, paper, unlocked, diffRef, onUnlock, onWatch, onGoTo }: {
  ctx: Ctx; attempts: number; answer: string; checks: { label: string; passed: boolean }[]; headingRef: RefObject<HTMLHeadingElement | null>;
  paper: { limit: number; pause: Pause } | null;
  /** Hint 1 (or more) is used: the first difference is shown. */
  unlocked: boolean; diffRef: RefObject<HTMLHeadingElement | null>;
  onUnlock: () => void; onWatch: () => void; onGoTo: () => void;
}) {
  const { id, t, lesson } = ctx; const passed = checks.every(check => check.passed);
  return (
    <section className="trace-result" aria-labelledby={`${id}-result`} data-passed={passed || undefined}>
      <h3 id={`${id}-result`} tabIndex={-1} ref={headingRef}>{fill(t.resultTitle, { n: attempts })} <Prose text={passed ? t.exact : t.notYet}/></h3>
      <p className="trace-score">{fill(t.score, { got: passed ? lesson.points : 0, points: pointsText(t, lesson.points) })}</p>
      <p>{t.yourAnswer} <code className="trace-echo" translate="no" lang="en" dir="ltr">{answer.trim() ? answer : t.emptyAnswer}</code></p>
      <ul className="trace-checks">
        {checks.map(check => (
          <li key={check.label} data-passed={check.passed || undefined}>
            {check.passed ? <Check size={18} strokeWidth={3} aria-hidden="true"/> : <X size={18} strokeWidth={3} aria-hidden="true"/>}
            <span>{check.label}: <strong>{check.passed ? t.right : t.notYetShort}</strong></span>
          </li>
        ))}
      </ul>
      {paper?.pause && !unlocked && (
        <div className="trace-diff-locked">
          <button type="button" className="trace-btn" aria-describedby={`${id}-diff-cost`} onClick={onUnlock}><Lightbulb size={18} aria-hidden="true"/>{t.diffUnlock}</button>
          <p id={`${id}-diff-cost`} className="trace-help">{t.diffCost}</p>
        </div>
      )}
      {paper?.pause && unlocked && (
        <div id={`${id}-diff`} className="trace-diff">
          <h4 tabIndex={-1} ref={diffRef}>{t.diffTitle}</h4>
          <p><Prose text={diffText(ctx, paper.pause, paper.limit)}/></p>
          <p className="trace-help">{t.pauseRule}</p>
          <div className="trace-row">
            <button type="button" className="trace-btn" onClick={onWatch}><Play size={18} aria-hidden="true"/>{t.watchToThere}</button>
            <button type="button" className="trace-btn" onClick={onGoTo}><Crosshair size={18} aria-hidden="true"/>{t.goToBox}</button>
          </div>
          <p className="trace-help">{t.fixAgain}</p>
        </div>
      )}
    </section>
  );
}
