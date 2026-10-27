// "Crack the pattern" (Owner, 9 Oct 05:17: "make it easier to use ... children can self learn too"; 05:25: "use thoose
// visual breake down fron thoose video ... so it can be easier to crack the code"). A card on the lesson page itself,
// between the working table and the scratch paper, linked from the question's header. It draws the learner's own paper
// (the example rows and the rows they wrote) as bars whose height is the value: example rows outlined, the learner's
// filled. Under each bar is the change from the row before, there is a live "fib in Round 5: 8" display, the column's
// code line and every loop check that ends rows, and a "?" for the next row: it moves to that row's box in the table, or,
// for a row past the table's end, starts a scratch-paper line for it. Short "Look closely" questions guide a child alone.
//
// It reads only the paper (crack.ts), never the computer's later rows, so it shows no answer, no rule and no pass count
// while the learner works (Relief U and V). Once the lesson is passed it adds the computer's whole run with each
// column's rule (PatternStrips, named), so the learner can check that their pattern held.
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { loadMotion, motionTokens } from '@algorithmics/course-sdk';
import { ArrowRight, ChartColumnIncreasing } from 'lucide-react';
import { whenText } from '../copy.ts';
import { BOX } from '../box.ts';
import { changes, changeText, defaultColumn, nextRound, paperStrips, sayValue } from '../crack.ts';
import { barScale } from '../patternStrips.ts';
import { fill, loopChain } from '../trace-core.ts';
import { keepNewestInView, PatternStrips, stripNames } from './PatternStrips.tsx';
import { EmptyState } from './EmptyState.tsx';
import { Boxed, Prose } from './Prose.tsx';
import { columnLine, type Ctx, type PlayerCopy } from './shared.ts';
import type { Locale, TraceLesson } from '../types.ts';

/** "4, 6, 10 and 16" / "4, 6, 10 และ 16": every loop has its own check, so the list joins with "and". */
const andList = (locale: Locale, lines: readonly (number | string)[]) =>
  lines.length < 2 ? String(lines[0] ?? '') : `${lines.slice(0, -1).join(', ')} ${locale === 'th' ? 'และ' : 'and'} ${lines.at(-1)}`;

/**
 * The check lines that end rows, and what to say about them (Relief 9 Oct reviews of 7b4cb18c and 4e18cc34). Two parts:
 * - which passes make rows: every pass, or with event rows (E3, and 2566m Q7 whose row line is itself an if) only the
 *   passes where the row check is true;
 * - how the table ends: a plain loop at its check; with an outer loop (E13) the inner check ends one pass of the outer
 *   loop only and the outer check ends the table; with loops in sequence (E15) each loop's check hands over to the next.
 * A check that holds the paper's box (E17) is not asked about: it says the box decides the count, never the count.
 * Naming the wrong loop would lead a child into the very trap these questions set (stopping early). It never names
 * which loop the next row belongs to, so it tells nothing about how many rows each loop makes (V).
 */
export function loopChecks(t: PlayerCopy, locale: Locale, lesson: Pick<TraceLesson, 'table' | 'conditions'>, code: readonly string[], round: string): { lines: number[]; say: string } {
  const table = lesson.table;
  const rowIsIf = lesson.conditions?.some(condition => condition.line === table.round.line && condition.role !== 'loop');
  // 2566m Q7: the row line is an if; the loop around it (the nearest loop check above it) is the real exit.
  const loop = rowIsIf ? [...(lesson.conditions ?? [])].filter(condition => condition.role === 'loop' && condition.line < table.round.line).sort((a, b) => b.line - a.line)[0] : undefined;
  const rows = table.rowsWhen?.length ? table.rowsWhen.map(check => check.line) : rowIsIf ? [table.round.line] : [];
  const exitLine = loop?.line ?? table.round.line;
  const only = rows.length ? `${fill(t.crackRowsOnly, { when: whenText(locale, rows) })} ` : '';
  if (table.outer) return { lines: [...rows, table.round.line, table.outer.line], say: only + fill(t.crackCheckOuter, { n: table.round.line, m: table.outer.line }) };
  if (table.then) {
    const lines = loopChain(table).map(each => each.line);
    // 2566m Q1 (Relief 07:33 A1): a loop in the chain may run inside its own outer loop (a loop check between it and the
    // chain loop before it). Its false check then only ends one pass of that outer loop, so both are named.
    const others = (lesson.conditions ?? []).filter(condition => condition.role === 'loop' && !lines.includes(condition.line)).map(condition => condition.line);
    const outerOf = lines.map((line, k) => others.filter(other => other < line && other > (k ? lines[k - 1] : 0)).sort((a, b) => b - a)[0]);
    if (outerOf.some(Boolean)) {
      const pairs = lines.map((line, k) => (outerOf[k] ? fill(t.crackInside, { inner: line, outer: outerOf[k] }) : String(line)));
      return { lines: [...rows, ...outerOf.flatMap((outer, k) => (outer ? [outer, lines[k]] : [lines[k]]))], say: only + fill(t.crackCheckThenOuter, { pairs: andList(locale, pairs) }) };
    }
    return { lines: [...rows, ...lines], say: only + fill(t.crackCheckThen, { lines: andList(locale, lines) }) };
  }
  if ((code[exitLine - 1] ?? '').includes(BOX)) return { lines: [...rows, exitLine], say: only + fill(t.crackCheckBox, { n: exitLine }) };
  if (rows.length) return { lines: [...rows, exitLine], say: only + fill(t.crackCheckEvery, { n: exitLine }) };
  return { lines: [exitLine], say: fill(t.crackCheck, { n: exitLine, round }) };
}

export function CrackPattern({ ctx, mine, focusColumn, whole, headingRef, paperFull, onWorkOut, onTable, openSignal = 0 }: {
  ctx: Ctx; mine: readonly (readonly string[])[]; focusColumn: number | null;
  /** The lesson is passed and its answer was not shown: the computer's whole run may be seen. */
  whole: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** The scratch paper has no blank line and cannot take another (only matters for a row past the table's end). */
  paperFull: boolean;
  /** The "?": the next row's 1-based number, the column picked, and the start of a scratch line for a row past the table. */
  onWorkOut: (row: number, column: number, line: string) => void;
  /** Focuses the first empty table box: the card's one action before two rounds are written (brief 3.7). */
  onTable: () => void;
  /** Changes whenever the header's link is followed: the card opens if it was hidden. */
  openSignal?: number;
}) {
  const { id, t, lesson, trace, code, locale } = ctx; const table = lesson.table;
  const [picked, setPicked] = useState(() => focusColumn ?? defaultColumn(table));
  // The card follows the column being typed in, and keeps it after the box loses focus.
  useEffect(() => { if (focusColumn !== null) setPicked(focusColumn); }, [focusColumn]);
  // Closed until asked for (the Owner 12:40: too much to look at); the header's link and this button open it.
  const [open, setOpen] = useState(false); const [twice, setTwice] = useState(false);
  // Pattern found pops once: opening the card again (display none to shown restarts a CSS animation) keeps it still.
  const [landed, setLanded] = useState(false);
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
  const checks = loopChecks(t, locale, lesson, code, R(next));
  const lines = [...new Set([own.line, ...checks.lines])];
  // The "?": a row the table can hold is filled in the table (Relief 06:38: the bars read only the table); a row past its
  // end is worked out on the scratch paper, on a line that starts with the row ("Round 25: fib =").
  const inTable = next <= table.maxRows; const blocked = !inTable && paperFull;
  const written = mine.slice(table.example).filter(row => row.some(cell => cell.trim() !== '')).length;
  const scroller = useRef<HTMLDivElement>(null); const [scrolls, setScrolls] = useState(false);
  useEffect(() => (scroller.current && open ? keepNewestInView(scroller.current, setScrolls) : undefined), [values.length, at, open, twice]);
  // The newest bar grows from the floor when the child writes it (audit part 2 P2-17: seeing it grow is the visual
  // moment); a calm or lite device shows it at once (loadMotion gives null and never fetches GSAP).
  const grown = useRef(lastAt);
  useEffect(() => {
    const was = grown.current; grown.current = lastAt;
    if (!open || lastAt <= was) return;
    const bar = scroller.current?.querySelectorAll('.trace-crack-bars>li')[lastAt]?.querySelector('.trace-crack-bar');
    if (!bar) return;
    // Stopped early (the child types on), a tween jumps to its end, so no bar is left half grown.
    let tween: { progress: (value: number) => { kill: () => void } } | null = null; let live = true;
    void loadMotion().then(gsap => { if (gsap && live) tween = gsap.from(bar, { scaleY: 0, transformOrigin: '50% 100%', duration: motionTokens.enter, ease: motionTokens.spring, clearProps: 'transform' }); });
    return () => { live = false; tween?.progress(1).kill(); };
  }, [lastAt, open]);
  const bodyId = `${id}-crack-body`;
  const sayStep = (step: number | null, k: number) => (step === null ? '' : `, ${step === 0 ? fill(t.crackSameSays, { prev: R(k) }) : fill(t.crackChangeSays, { change: changeText(step), prev: R(k) })}`);
  return (
    <section className="trace-crack" aria-labelledby={`${id}-crack`}>
      <header>
        <h3 id={`${id}-crack`} ref={headingRef} tabIndex={-1}><ChartColumnIncreasing size={22} aria-hidden="true"/><Prose text={t.crackTitle}/></h3>
        <button type="button" className="trace-btn" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)}>{open ? t.crackHide : t.crackShow}</button>
      </header>
      <div id={bodyId} className="trace-crack-body" hidden={!open}>
        {/* Card 6 M3: one lead line says the card's game; a passed lesson's whole run says the pattern is found, once. */}
        {whole ? <h4 className={landed ? 'trace-crack-lead' : 'trace-crack-lead trace-crack-found'} onAnimationEnd={() => setLanded(true)}>{t.crackFound}</h4> : <p className="trace-crack-lead">{t.crackLead}</p>}
        {written < 2 && <EmptyState vignette="lens" text={t.crackEmptyState} action={t.crackGoTable} onAction={onTable}/>}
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
            {!col.text && steps.every(step => step === null) && <span className="trace-crack-empty"><Prose text={written < 2 ? t.crackFew : t.crackEmpty}/></span>}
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
                {/* The name starts with what is seen ("?"), then says what it does. */}
                <button type="button" className="trace-crack-q" aria-disabled={blocked || undefined} aria-describedby={blocked ? `${id}-crack-full` : undefined}
                  onClick={blocked ? undefined : () => onWorkOut(next, at, `${R(next)}: ${column.var || name} = `)}>?<span className="trace-sr"> {fill(inTable ? t.crackNextLabelTable : t.crackNextLabel, { round: R(next) })}</span></button>
                <span className="trace-crack-n" aria-hidden="true">{next}</span>
                <span className="trace-crack-chip" aria-hidden="true" data-none="true"/>
                {twice && <span className="trace-crack-chip" data-twice="true" aria-hidden="true" data-none="true"/>}
              </li>
            </ol>
          </div>
          <p className="trace-help trace-crack-legend"><Prose text={t.crackMine}/></p>
          {twice && <p className="trace-help"><Prose text={t.crackTwiceKey}/></p>}
          {blocked ? <p id={`${id}-crack-full`} className="trace-help"><Prose text={t.crackPaperFull}/></p>
            : <p className="trace-help" aria-hidden="true"><Prose text={fill(inTable ? t.crackNextTable : t.crackNextHint, { round: R(next) })}/></p>}
        </figure>
        {/* Card 6 M3: the bars and the "?" are the card; the extra lenses wait behind "More" so the game reads first. */}
        <details className="trace-crack-more">
        <summary>{t.crackMore}</summary>
        <p className="trace-help"><Prose text={t.crackWhy}/></p>
        {/* The label says what a press does next, so it follows the state (Relief's P3). */}
        <button type="button" className="trace-btn" onClick={() => setTwice(!twice)}>{twice ? t.crackChanges2Hide : t.crackChanges2}</button>
        <h4>{t.crackAskTitle}</h4>
        <ol className="trace-crack-ask">
          <li><Prose text={t.crackAsk1}/></li>
          <li><Prose text={t.crackAsk2}/></li>
          {strips.length > 1 && <li><Prose text={t.crackAsk3}/></li>}
          <li><Prose text={fill(t.crackAsk4, { first: R(1), fifth: R(5) })}/></li>
        </ol>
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
        </details>
        {whole && <PatternStrips ctx={ctx} at={trace.steps.length} named heading="h4" title={t.crackComputer} help={t.crackComputerHelp}/>}
      </div>
    </section>
  );
}
