// "Crack the pattern" (Owner, 9 Oct 05:17: "make it easier to use ... children can self learn too"; 05:25: "use thoose
// visual breake down fron thoose video ... so it can be easier to crack the code"). A card on the lesson page itself,
// between the working table and the scratch paper, linked from the question's header. It draws the learner's own paper
// (the example rows and the rows they wrote) as bars whose height is the value: example rows outlined, the learner's
// filled. Under each bar is the change from the row before, there is a live "fib in Round 5: 8" display, the column's
// code line and every loop check that ends rows, and a "?" for the next row that opens a scratch-paper line to work it
// out. Short "Look closely" questions guide a child working alone.
//
// It reads only the paper (crack.ts), never the computer's later rows, so it shows no answer, no rule and no pass count
// while the learner works (Relief U and V). Once the lesson is passed it adds the computer's whole run with each
// column's rule (PatternStrips, named), so the learner can check that their pattern held.
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { ArrowRight, ChartColumnIncreasing } from 'lucide-react';
import { lineList, whenText } from '../copy.ts';
import { changes, changeText, defaultColumn, nextRound, paperStrips, sayValue } from '../crack.ts';
import { barScale } from '../patternStrips.ts';
import { fill, loopChain } from '../trace-core.ts';
import { keepNewestInView, PatternStrips, stripNames } from './PatternStrips.tsx';
import { Boxed, Prose } from './Prose.tsx';
import { columnLine, type Ctx, type PlayerCopy } from './shared.ts';
import type { Locale, TraceTable } from '../types.ts';

/**
 * The check lines that end rows, and what to say about them (Relief 9 Oct, review of 7b4cb18c): a plain loop ends the
 * table at its check; with an outer loop (E13) the inner check ends one pass of the outer loop only; with loops in
 * sequence (E15) each loop's check hands over to the next loop; with event rows (E3) the check runs on every pass, not
 * once a row. Naming the wrong loop here would lead a child into the very trap these questions set (stopping early).
 * It never names which loop the next row belongs to, so it tells nothing about how many rows each loop makes (V).
 */
export function loopChecks(t: PlayerCopy, locale: Locale, table: TraceTable, round: string): { lines: number[]; say: string } {
  if (table.rowsWhen?.length) return { lines: [table.round.line], say: fill(t.crackCheckRows, { n: table.round.line, when: whenText(locale, table.rowsWhen.map(check => check.line)) }) };
  if (table.outer) return { lines: [table.round.line, table.outer.line], say: fill(t.crackCheckOuter, { n: table.round.line, m: table.outer.line }) };
  if (table.then) {
    const lines = loopChain(table).map(loop => loop.line);
    return { lines, say: fill(t.crackCheckThen, { lines: lineList(locale, lines) }) };
  }
  return { lines: [table.round.line], say: fill(t.crackCheck, { n: table.round.line, round }) };
}

export function CrackPattern({ ctx, mine, focusColumn, whole, headingRef, paperFull, onWorkOut, openSignal = 0 }: {
  ctx: Ctx; mine: readonly (readonly string[])[]; focusColumn: number | null;
  /** The lesson is passed and its answer was not shown: the computer's whole run may be seen. */
  whole: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>; paperFull: boolean; onWorkOut: () => void;
  /** Changes whenever the header's link is followed: the card opens if it was hidden. */
  openSignal?: number;
}) {
  const { id, t, lesson, trace, code, locale } = ctx; const table = lesson.table;
  const [picked, setPicked] = useState(() => focusColumn ?? defaultColumn(table));
  // The card follows the column being typed in, and keeps it after the box loses focus.
  useEffect(() => { if (focusColumn !== null) setPicked(focusColumn); }, [focusColumn]);
  const [open, setOpen] = useState(true); const [twice, setTwice] = useState(false);
  useEffect(() => { if (openSignal) setOpen(true); }, [openSignal]);
  const strips = useMemo(() => paperStrips(lesson, trace, mine), [lesson, trace, mine]);
  const names = useMemo(() => stripNames(t, table.columns), [t, table]);
  const at = Math.min(picked, strips.length - 1);
  const col = strips[at]; const column = table.columns[at];
  const next = nextRound(mine);
  // Bars up to the last row with anything written, then the "?" for the row after it: the numbers always run 1, 2, 3 …
  // and the "?" (Relief's review: a fresh sheet read 1 2 3 then "?" 2). A blank row inside the run stays a dashed slot.
  const values = col.values.slice(0, next - 1);
  const known = values.filter((value): value is number => value !== null);
  const scale = barScale(known, col.letters);
  const steps = changes(values); const steps2 = changes(steps);
  const R = (n: number) => fill(t.round, { n });
  const name = names[col.id] ?? column.var;
  const lastAt = values.reduce<number>((last, value, k) => (value === null ? last : k), -1);
  const own = columnLine(lesson, code, column);
  const checks = loopChecks(t, locale, table, R(next));
  const lines = [...new Set([own.line, ...checks.lines])];
  const scroller = useRef<HTMLDivElement>(null); const [scrolls, setScrolls] = useState(false);
  useEffect(() => (scroller.current && open ? keepNewestInView(scroller.current, setScrolls) : undefined), [values.length, at, open, twice]);
  const bodyId = `${id}-crack-body`;
  const sayStep = (step: number | null, k: number) => (step === null ? '' : `, ${step === 0 ? fill(t.crackSameSays, { prev: R(k) }) : fill(t.crackChangeSays, { change: changeText(step), prev: R(k) })}`);
  return (
    <section className="trace-crack" aria-labelledby={`${id}-crack`}>
      <header>
        <h3 id={`${id}-crack`} ref={headingRef} tabIndex={-1}><ChartColumnIncreasing size={22} aria-hidden="true"/><Prose text={t.crackTitle}/></h3>
        <button type="button" className="trace-btn" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)}>{open ? t.crackHide : t.crackShow}</button>
      </header>
      <div id={bodyId} className="trace-crack-body" hidden={!open}>
        <p className="trace-help"><Prose text={t.crackWhy}/> <Prose text={t.crackMine}/></p>
        {strips.length > 1 && (
          <div className="trace-crack-pick" role="group" aria-labelledby={`${id}-crack-pick`}>
            <span id={`${id}-crack-pick`}>{t.crackPick}</span>
            {strips.map((strip, k) => (
              <button key={strip.id} type="button" className="trace-btn" aria-pressed={k === at} onClick={() => setPicked(k)}><Prose text={names[strip.id] ?? ''}/></button>
            ))}
          </div>
        )}
        <figure className="trace-crack-figure" data-active={focusColumn === at || undefined}>
          <figcaption>
            {col.text ? <Prose text={t.crackNoBars}/>
              : lastAt >= 0 ? <Prose text={fill(t.crackLatest, { var: name, round: R(lastAt + 1), value: sayValue(values[lastAt] as number, col.letters) })}/>
                : <Prose text={name}/>}
            {/* Changes need two values in rows next to each other; a column that skips rows (E2) may have none yet. */}
            {!col.text && steps.every(step => step === null) && <span className="trace-crack-empty"><Prose text={t.crackEmpty}/></span>}
          </figcaption>
          <div className="trace-crack-scroll" ref={scroller} role="group" aria-label={fill(t.crackStrip, { var: name })} tabIndex={scrolls ? 0 : undefined}>
            <ol className="trace-crack-bars">
              {values.map((value, k) => {
                const given = k < table.example; const step = steps[k]; const step2 = twice ? steps2[k] : null;
                // An example row's blank cell is a line that did not run (E2), not a value still to come.
                const said = `${R(k + 1)}: ${value !== null ? sayValue(value, col.letters) : given ? t.didNotRun : t.noValue}${given ? ` (${t.example})` : ''}`
                  + sayStep(step, k) + (step2 === null ? '' : `, ${fill(t.crackTwiceSays, { change: changeText(step2) })}`);
                return (
                  <li key={k} data-given={given || undefined} data-none={value === null || undefined}>
                    <span className="trace-crack-value" aria-hidden="true" translate="no">{value === null ? '' : sayValue(value, col.letters)}</span>
                    <span className="trace-crack-track" aria-hidden="true">{value !== null && <span className="trace-crack-bar" style={{ ['--s' as string]: scale(value) }}/>}</span>
                    <span className="trace-crack-n" aria-hidden="true">{k + 1}</span>
                    <span className="trace-crack-chip" aria-hidden="true" data-none={step === null || undefined}>{step === null ? '' : changeText(step)}</span>
                    {twice && <span className="trace-crack-chip" data-twice="true" aria-hidden="true" data-none={step2 === null || undefined}>{step2 === null ? '' : changeText(step2)}</span>}
                    <span className="trace-sr"><Prose text={said}/></span>
                  </li>
                );
              })}
              {/* The "?" has a bar's shape and place: the same value row, track height, number row and chip rows. */}
              <li className="trace-crack-next">
                <span className="trace-crack-value" aria-hidden="true"/>
                <button type="button" className="trace-crack-q" aria-label={fill(t.crackNextLabel, { round: R(next) })}
                  aria-disabled={paperFull || undefined} aria-describedby={paperFull ? `${id}-crack-full` : undefined} onClick={paperFull ? undefined : onWorkOut}>?</button>
                <span className="trace-crack-n" aria-hidden="true">{next}</span>
                <span className="trace-crack-chip" aria-hidden="true" data-none="true"/>
                {twice && <span className="trace-crack-chip" data-twice="true" aria-hidden="true" data-none="true"/>}
              </li>
            </ol>
          </div>
          {twice && <p className="trace-help"><Prose text={t.crackTwiceKey}/></p>}
          {paperFull ? <p id={`${id}-crack-full`} className="trace-help"><Prose text={t.crackPaperFull}/></p>
            : <p className="trace-help" aria-hidden="true"><Prose text={fill(t.crackNextHint, { round: R(next) })}/></p>}
        </figure>
        <button type="button" className="trace-btn" aria-pressed={twice} onClick={() => setTwice(!twice)}>{t.crackChanges2}</button>
        {/* The code beside the bars: the line that writes this column, and every loop check that ends rows. */}
        <div className="trace-crack-code">
          {lines.map(line => (
            <p key={line}>
              {line === own.line && focusColumn === at && <ArrowRight size={18} aria-hidden="true"/>}
              <span>{fill(t.line, { n: line })}</span>{' '}
              <code translate="no" lang="en" dir="ltr"><Boxed text={(code[line - 1] ?? '').trim()} locale={locale}/></code>
            </p>
          ))}
          <p className="trace-help"><Prose text={checks.say}/></p>
        </div>
        <h4>{t.crackAskTitle}</h4>
        <ol className="trace-crack-ask">
          <li><Prose text={t.crackAsk1}/></li>
          <li><Prose text={t.crackAsk2}/></li>
          {strips.length > 1 && <li><Prose text={t.crackAsk3}/></li>}
          <li><Prose text={fill(t.crackAsk4, { first: R(1), fifth: R(5) })}/></li>
        </ol>
        {whole && <PatternStrips ctx={ctx} at={trace.steps.length} named heading="h4" title={t.crackComputer} help={t.crackComputerHelp}/>}
      </div>
    </section>
  );
}
