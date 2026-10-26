// After a pass: watch the whole trace, compare the paper, then the review cards (M6): "Keep this idea", the trap card
// (idea 6), the exam habits beside this question's example, Try at home and the term chips.
import { useState, type RefObject } from 'react';
import { BookOpenCheck, Play, RotateCcw, Star } from 'lucide-react';
import { before, fill, show } from '../trace-core.ts';
import type { TrapCard } from '../trapCard.ts';
import { CodeView } from './CodeView.tsx';
import { Prose } from './Prose.tsx';
import type { Ctx } from './shared.ts';
import { TermChips } from './TermChips.tsx';
import { TrapTiles } from './TrapCard.tsx';

const exampleKeys = ['did', 'changed'] as const;

export function Explain({ ctx, facts, same, card, headingRef, onWatch, onPractise, practiseWaits = false }: {
  ctx: Ctx; facts: Record<string, string | number>; same: number;
  /** The lesson's trap card (trapCard.ts), or null when it has none. Explain shows only after a pass, so the card does too. */
  card: TrapCard | null;
  headingRef: RefObject<HTMLHeadingElement | null>; onWatch: () => void; onPractise: () => void;
  /** A hand-in is being saved: Practise again waits for it, as Hand in does (aria-disabled, still focusable). */
  practiseWaits?: boolean;
}) {
  const { id, t, lesson, locale, rounds, trace, memory, code } = ctx;
  // The sheet holds at most table.maxRows rounds; only those are compared (same counts the same rounds).
  const rows = Math.min(rounds.rows.length, lesson.table.maxRows);
  const [beforeTest, setBeforeTest] = useState(false);
  const recap = (key: keyof typeof lesson.recap) => fill(lesson.recap[key][locale], facts);
  const notes = Object.entries(lesson.lineNotes).flatMap(([line, note]) => (note ? [{ line: Number(line), text: fill(note[locale], facts) }] : []));
  // M6b: each table variable before the table's loop is first checked and when the program ends, where the two differ.
  const loopAt = trace.steps.findIndex(step => step.line === lesson.table.round.line);
  // A value is the program's own (a char such as 'A' too), so it is code: never translated, and not Thai copy.
  const value = (text: string) => (text === '?' ? t.noValue : <code translate="no" lang="en">{text}</code>);
  const changes = loopAt < 0 ? [] : [...new Set(lesson.table.columns.map(column => column.var).filter(Boolean))]
    .map(name => ({ name, from: show(before(memory, loopAt)[name]), to: show(memory.at(-1)?.[name]) }))
    .filter(({ from, to }) => from !== to);
  return (
    <section className="trace-explain" id={`${id}-explain`} aria-labelledby={`${id}-explain-title`}>
      <h2 id={`${id}-explain-title`} tabIndex={-1} ref={headingRef}>{t.steps[3]}</h2>
      <div className="trace-row">
        <button type="button" className="trace-btn" data-primary="" onClick={onWatch}><Play size={18} aria-hidden="true"/>{t.watchComputer}</button>
      </div>
      <p>{rows < rounds.rows.length
        ? fill(t.paperVsComputerPart, { same, rows, total: rounds.rows.length })
        : fill(t.paperVsComputer, { same, rows })}</p>
      <div className="trace-row">
        <button type="button" className="trace-btn" aria-pressed={beforeTest} aria-describedby={beforeTest ? `${id}-before-test` : undefined} onClick={() => setBeforeTest(on => !on)}><BookOpenCheck size={18} aria-hidden="true"/>{t.beforeTest}</button>
      </div>
      {/* Mounted empty and filled on the switch, so screen readers announce it (Relief M6a minor 1). */}
      <p id={`${id}-before-test`} role="status">{beforeTest && t.beforeTestOn}</p>
      {/* M6 (§9): the review as cards. Remember and the trap come first, so "before a test" keeps just those two. */}
      <div className="review-cards">
        <div className="review-card" data-kind="remember"><h3><Star size={20} aria-hidden="true"/>{t.recapTitle}</h3><p><Prose text={recap('bigIdea')}/></p></div>
        {card && (
          <div className="trace-trap" role="group" aria-labelledby={`${id}-trap-title`}>
            <h3 id={`${id}-trap-title`}>{t.trapTitle}</h3>
            <TrapTiles card={card}/>
          </div>
        )}
        {!beforeTest && <>
          <div className="review-pair">
            <div className="review-card" data-kind="rule">
              <h3>{t.habitsTitle}</h3>
              {/* The habit the card shows as its rule is not listed again right under it (Relief's P3, 5 Oct). */}
              <ul className="trace-habits">{lesson.habits.map((habit, i) => (i === card?.habit ? null : <li key={i}><Prose text={fill(habit[locale], facts)}/></li>))}</ul>
            </div>
            <div className="review-card" data-kind="example">
              <h3>{t.exampleTitle}</h3>
              <dl className="trace-recap">{exampleKeys.map(key => <div key={key}><dt>{t[key]}</dt><dd><Prose text={recap(key)}/></dd></div>)}</dl>
            </div>
          </div>
          {(notes.length > 0 || changes.length > 0) && <div className="review-pair">
            {notes.length > 0 && <div className="review-card" data-kind="code">
              <h3>{t.codeNotesTitle}</h3>
              {/* The trap's line carries the arrow, so the code and the trap card point at the same place. */}
              <CodeView lines={code} firstLine={lesson.firstLine} active={card?.line ?? 0} label={t.codeLabel} currentLabel={t.trapLabel} labelLang={locale}/>
              <ul className="review-notes">{notes.map(note => <li key={note.line}><b>{fill(t.trapLine, { n: note.line })}</b> <Prose text={note.text}/></li>)}</ul>
            </div>}
            {changes.length > 0 && <div className="review-card" data-kind="values">
              <h3 id={`${id}-values`}>{t.valuesTitle}</h3>
              <table className="review-values" aria-labelledby={`${id}-values`}>
                <thead><tr><th scope="col">{t.valueName}</th><th scope="col">{t.valueBefore}</th><th scope="col">{t.valueAfter}</th></tr></thead>
                <tbody>{changes.map(({ name, from, to }) => <tr key={name}><th scope="row"><code translate="no" lang="en">{name}</code></th><td>{value(from)}</td><td>{value(to)}</td></tr>)}</tbody>
              </table>
            </div>}
          </div>}
          <div className="review-card" data-kind="home"><h3>{t.tryAtHome}</h3><p><Prose text={recap('tryAtHome')}/></p></div>
          <TermChips id={id} texts={[...Object.values(lesson.recap), ...lesson.habits, ...(card ? [card.trap, card.rule] : [])].map(copy => fill(copy.en, facts))}/>
        </>}
      </div>
      <div className="trace-row">
        {/* While it waits, it points at Hand in, which then reads "Handing in…": the reason, with no new words. */}
        <button type="button" className="trace-btn" aria-disabled={practiseWaits || undefined} aria-describedby={practiseWaits ? `${id}-hand-in` : undefined} onClick={onPractise}><RotateCcw size={18} aria-hidden="true"/>{t.practiseAgain}</button>
      </div>
    </section>
  );
}
