// After a pass: watch the whole trace, compare the paper, the trap card (idea 6), exam habits and "Keep this idea".
import type { RefObject } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { fill } from '../trace-core.ts';
import type { TrapCard } from '../trapCard.ts';
import { Prose } from './Prose.tsx';
import type { Ctx } from './shared.ts';
import { TrapTiles } from './TrapCard.tsx';

const recapKeys = ['did', 'changed', 'bigIdea', 'tryAtHome'] as const;

export function Explain({ ctx, facts, same, card, headingRef, onWatch, onPractise, practiseWaits = false }: {
  ctx: Ctx; facts: Record<string, string | number>; same: number;
  /** The lesson's trap card (trapCard.ts), or null when it has none. Explain shows only after a pass, so the card does too. */
  card: TrapCard | null;
  headingRef: RefObject<HTMLHeadingElement | null>; onWatch: () => void; onPractise: () => void;
  /** A hand-in is being saved: Practise again waits for it, as Hand in does (aria-disabled, still focusable). */
  practiseWaits?: boolean;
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
      {card && (
        <div className="trace-trap" role="group" aria-labelledby={`${id}-trap-title`}>
          <h3 id={`${id}-trap-title`}>{t.trapTitle}</h3>
          <TrapTiles card={card}/>
        </div>
      )}
      <h3>{t.habitsTitle}</h3>
      {/* The habit the card shows as its rule is not listed again right under it (Relief's P3, 5 Oct). */}
      <ul className="trace-habits">{lesson.habits.map((habit, i) => (i === card?.habit ? null : <li key={i}><Prose text={fill(habit[locale], facts)}/></li>))}</ul>
      <h3>{t.recapTitle}</h3>
      <dl className="trace-recap">
        {recapKeys.map(key => <div key={key}><dt>{t[key]}</dt><dd><Prose text={fill(lesson.recap[key][locale], facts)}/></dd></div>)}
      </dl>
      <div className="trace-row">
        {/* While it waits, it points at Hand in, which then reads "Handing in…": the reason, with no new words. */}
        <button type="button" className="trace-btn" aria-disabled={practiseWaits || undefined} aria-describedby={practiseWaits ? `${id}-hand-in` : undefined} onClick={onPractise}><RotateCcw size={18} aria-hidden="true"/>{t.practiseAgain}</button>
      </div>
    </section>
  );
}
