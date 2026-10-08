// "Crack the pattern" (Owner, 9 Oct 05:17: "make it easier to use ... children can self learn too"; 05:25: "use thoose
// visual breake down fron thoose video ... so it can be easier to crack the code"). A card on the lesson page itself,
// between the working table and the scratch paper, linked from the question's header. Given rows are outlined bars,
// the learner's own rows filled ones. It draws the learner's own paper
// (the given rows and the rows they wrote) as bars whose height is the value, with the change from the row before under
// each bar, a live "fib in Round 5: 8" display, the column's code line and the loop's check, and a "?" for the next row
// that opens a scratch-paper line to work it out. Short "Look closely" questions guide a child working alone.
//
// It reads only the paper (crack.ts), never the computer's later rows, so it shows no answer, no rule and no pass count
// while the learner works (Relief U and V). Once the lesson is passed it adds the computer's whole run with each
// column's rule (PatternStrips, named), so the learner can check that their pattern held.
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { ArrowRight, ChartColumnIncreasing } from 'lucide-react';
import { changes, changeText, defaultColumn, nextRound, paperStrips, sayValue } from '../crack.ts';
import { barScale } from '../patternStrips.ts';
import { fill } from '../trace-core.ts';
import { keepNewestInView, PatternStrips, stripNames } from './PatternStrips.tsx';
import { Boxed, Prose } from './Prose.tsx';
import { columnLine, type Ctx } from './shared.ts';

export function CrackPattern({ ctx, mine, focusColumn, whole, headingRef, paperFull, onWorkOut }: {
  ctx: Ctx; mine: readonly (readonly string[])[]; focusColumn: number | null;
  /** The lesson is passed and its answer was not shown: the computer's whole run may be seen. */
  whole: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>; paperFull: boolean; onWorkOut: () => void;
}) {
  const { id, t, lesson, trace, code, locale } = ctx; const table = lesson.table;
  const [picked, setPicked] = useState(() => focusColumn ?? defaultColumn(table));
  // The card follows the column being typed in, and keeps it after the box loses focus.
  useEffect(() => { if (focusColumn !== null) setPicked(focusColumn); }, [focusColumn]);
  const [open, setOpen] = useState(true); const [twice, setTwice] = useState(false);
  const strips = useMemo(() => paperStrips(lesson, trace, mine), [lesson, trace, mine]);
  const names = useMemo(() => stripNames(t, table.columns), [t, table]);
  const col = strips[Math.min(picked, strips.length - 1)];
  const column = table.columns[Math.min(picked, table.columns.length - 1)];
  const known = col.values.filter((value): value is number => value !== null);
  const scale = barScale(known, col.letters);
  const steps = changes(col.values); const steps2 = changes(steps);
  const next = nextRound(mine);
  const R = (n: number) => fill(t.round, { n });
  const name = names[col.id] ?? column.var;
  const lastAt = col.values.reduce<number>((last, value, k) => (value === null ? last : k), -1);
  const own = columnLine(lesson, code, column);
  const lines = [own.line, ...(own.line === table.round.line ? [] : [table.round.line])];
  const scroller = useRef<HTMLDivElement>(null); const [scrolls, setScrolls] = useState(false);
  useEffect(() => (scroller.current && open ? keepNewestInView(scroller.current, setScrolls) : undefined), [col.values.length, picked, open]);
  const bodyId = `${id}-crack-body`;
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
              <button key={strip.id} type="button" className="trace-btn" aria-pressed={k === picked} onClick={() => setPicked(k)}><Prose text={names[strip.id] ?? ''}/></button>
            ))}
          </div>
        )}
        <figure className="trace-crack-figure" data-active={focusColumn === picked || undefined}>
          <figcaption>
            {col.text ? <Prose text={t.crackNoBars}/>
              : lastAt >= 0 ? <Prose text={fill(t.crackLatest, { var: name, round: R(lastAt + 1), value: sayValue(col.values[lastAt] as number, col.letters) })}/>
                : <Prose text={name}/>}
            {!col.text && known.length < 2 && <span className="trace-crack-empty"><Prose text={t.crackEmpty}/></span>}
          </figcaption>
          <div className="trace-crack-scroll" ref={scroller} role="group" aria-label={fill(t.patternStrip, { var: name })} tabIndex={scrolls ? 0 : undefined}>
            <ol className="trace-crack-bars">
              {col.values.map((value, k) => {
                const given = k < table.example; const step = steps[k]; const step2 = twice ? steps2[k] : null;
                const said = `${R(k + 1)}: ${value === null ? t.noValue : sayValue(value, col.letters)}${given ? ` ${t.given}` : ''}`
                  + (step === null ? '' : `, ${fill(t.crackChangeSays, { change: changeText(step), prev: R(k) })}`)
                  + (step2 === null ? '' : `, ${fill(t.crackTwiceSays, { change: changeText(step2) })}`);
                return (
                  <li key={k} data-given={given || undefined} data-none={value === null || undefined}>
                    <span className="trace-crack-value" aria-hidden="true" translate="no">{value === null ? '' : sayValue(value, col.letters)}</span>
                    <span className="trace-crack-track" aria-hidden="true"><span className="trace-crack-bar" style={{ ['--s' as string]: value === null ? 0 : scale(value) }}/></span>
                    <span className="trace-crack-n" aria-hidden="true">{k + 1}</span>
                    <span className="trace-crack-chip" aria-hidden="true" data-none={step === null || undefined}>{step === null ? '' : changeText(step)}</span>
                    {twice && <span className="trace-crack-chip" data-twice="true" aria-hidden="true" data-none={step2 === null || undefined}>{step2 === null ? '' : changeText(step2)}</span>}
                    <span className="trace-sr"><Prose text={said}/></span>
                  </li>
                );
              })}
              <li className="trace-crack-next">
                <button type="button" className="trace-crack-q" aria-label={fill(t.crackNextLabel, { round: R(next) })}
                  aria-disabled={paperFull || undefined} aria-describedby={paperFull ? `${id}-crack-full` : undefined} onClick={paperFull ? undefined : onWorkOut}>?</button>
                <span className="trace-crack-n" aria-hidden="true">{next}</span>
              </li>
            </ol>
          </div>
        </figure>
        <button type="button" className="trace-btn" aria-pressed={twice} onClick={() => setTwice(!twice)}>{t.crackChanges2}</button>
        {paperFull && <p id={`${id}-crack-full`} className="trace-help"><Prose text={t.crackPaperFull}/></p>}
        {/* The code beside the bars: the line that writes this column, and the loop's check (the videos' code band). */}
        <div className="trace-crack-code">
          {lines.map(line => (
            <p key={line}>
              {line === own.line && focusColumn === picked && <ArrowRight size={18} aria-hidden="true"/>}
              <span>{fill(t.line, { n: line })}</span>{' '}
              <code translate="no" lang="en" dir="ltr"><Boxed text={(code[line - 1] ?? '').trim()} locale={locale}/></code>
            </p>
          ))}
          <p className="trace-help"><Prose text={fill(t.crackCheck, { round: R(next) })}/></p>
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
