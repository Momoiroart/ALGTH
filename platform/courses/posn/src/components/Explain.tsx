// After a pass: watch the whole trace, compare the paper, then the review cards (M6): "Keep this idea", the trap card
// (idea 6), the exam habits beside this question's example, Try at home and the term chips.
import { useState, type RefObject } from 'react';
import { BookOpenCheck, Play, RotateCcw, Star } from 'lucide-react';
import { before, fill, show } from '../trace-core.ts';
import type { TrapCard } from '../trapCard.ts';
import type { CValue } from '../types.ts';
import { CodeView } from './CodeView.tsx';
import { ControlChar, isControl } from './ControlChar.tsx';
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
  // A note that says what the trap card already says is not shown twice (Relief M6b minor 3), even when the card
  // says it inside a longer sentence (2566m Q7: "...: line 7 runs only when line 6 is true.").
  const plain = (text: string) => text.trim().replace(/[.。]$/u, '').toLocaleLowerCase();
  const onCard = card ? [card.trap[locale], card.rule[locale]].map(plain) : [];
  const notes = Object.entries(lesson.lineNotes).flatMap(([line, note]) => (note ? [{ line: Number(line), text: fill(note[locale], facts) }] : []));
  const newNotes = notes.filter(note => !onCard.some(text => text.includes(plain(note.text))));
  // M6b: each table variable before the table's loop is first checked and when the program ends, where the two differ.
  // The first of the table's loops to run: its round line may be an inner loop (2566m Q5) or an if inside a loop
  // (2566m Q7), so the outer loop and the lesson's loop checks count too (Relief M6b minor 2).
  const loopLines = new Set([lesson.table.round.line, lesson.table.outer?.line,
    ...(lesson.conditions ?? []).flatMap(check => (check.role === 'loop' ? [check.line] : []))]);
  const loopAt = trace.steps.findIndex(step => loopLines.has(step.line));
  // A value is the program's own (a char such as 'A' too), so it is code: never translated, and not Thai copy. A char
  // below 32 shows its escape (\0), as the replay's memory boxes do (Relief M6b major 1).
  const value = (cell: CValue | undefined) => (isControl(cell) ? <ControlChar t={t} code={cell.v}/>
    : show(cell) === '?' ? t.noValue : <code translate="no" lang="en">{show(cell)}</code>);
  const changes = loopAt < 0 ? [] : [...new Set(lesson.table.columns.map(column => column.var).filter(Boolean))]
    .map(name => ({ name, from: before(memory, loopAt)[name], to: memory.at(-1)?.[name] }))
    .filter(({ from, to }) => show(from) !== show(to));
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
          {(notes.length > 0 || changes.length > 0) && <div className="review-pair" data-kind="code">
            {notes.length > 0 && <div className="review-card" data-kind="code">
              <h3>{t.codeNotesTitle}</h3>
              {/* The trap's line carries the arrow, so the code and the trap card point at the same place. */}
              <CodeView lines={code} firstLine={lesson.firstLine} active={card?.line ?? 0} label={t.codeNotesLabel} currentLabel={t.trapLabel} labelLang={locale}/>
              {newNotes.length > 0 && <ul className="review-notes">{newNotes.map(note => <li key={note.line}><b>{fill(t.trapLine, { n: note.line })}</b> <Prose text={note.text}/></li>)}</ul>}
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
