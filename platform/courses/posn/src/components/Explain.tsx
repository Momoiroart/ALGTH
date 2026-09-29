// After a pass: watch the whole trace, compare the paper, exam habits and "Keep this idea".
import type { RefObject } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { fill } from '../trace-core.ts';
import { Prose } from './Prose.tsx';
import type { Ctx } from './shared.ts';

const recapKeys = ['did', 'changed', 'bigIdea', 'tryAtHome'] as const;

export function Explain({ ctx, facts, same, headingRef, onWatch, onPractise }: {
  ctx: Ctx; facts: Record<string, string | number>; same: number; headingRef: RefObject<HTMLHeadingElement | null>; onWatch: () => void; onPractise: () => void;
}) {
  const { id, t, lesson, locale, rounds } = ctx;
  // The sheet holds at most table.maxRows rounds; only those are compared (same counts the same rounds).
  const rows = Math.min(rounds.rows.length, lesson.table.maxRows);
  return (
    <section className="trace-explain" id={`${id}-explain`} aria-labelledby={`${id}-explain-title`}>
      <h2 id={`${id}-explain-title`} tabIndex={-1} ref={headingRef}>{t.steps[3]}</h2>
      <div className="trace-row">
        <button type="button" className="trace-btn" data-primary="" onClick={onWatch}><Play size={18} aria-hidden="true"/>{t.watchComputer}</button>
      </div>
      <p>{rows < rounds.rows.length
        ? fill(t.paperVsComputerPart, { same, rows, total: rounds.rows.length })
        : fill(t.paperVsComputer, { same, rows })}</p>
      <h3>{t.habitsTitle}</h3>
      <ul className="trace-habits">{lesson.habits.map((habit, i) => <li key={i}><Prose text={fill(habit[locale], facts)}/></li>)}</ul>
      <h3>{t.recapTitle}</h3>
      <dl className="trace-recap">
        {recapKeys.map(key => <div key={key}><dt>{t[key]}</dt><dd><Prose text={fill(lesson.recap[key][locale], facts)}/></dd></div>)}
      </dl>
      <div className="trace-row">
        <button type="button" className="trace-btn" onClick={onPractise}><RotateCcw size={18} aria-hidden="true"/>{t.practiseAgain}</button>
      </div>
    </section>
  );
}
