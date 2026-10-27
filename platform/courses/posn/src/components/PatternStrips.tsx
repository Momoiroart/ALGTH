// Pattern strips under the computer's table in the replay (Owner, 8 Oct): for a loop of more than 10 passes, each
// column is a strip with one bar per pass (taller for a bigger value). Once the whole loop has played (a pass, Show one
// answer, or the worked answer) each strip names the rule its values follow over the whole loop; before that it shows
// bars alone, so no caption can back a value the next pass breaks (Relief 8 Oct 23:50 U). The table stays the full,
// accessible record; the strips only make the shape of the values visible at a glance.
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { fill } from '../trace-core.ts';
import { PATTERN_MIN_PASSES, type Pattern } from '../patterns.ts';
import { barScale, columnPatterns, type ColumnStrip } from '../patternStrips.ts';
import type { PlayerCopy } from '../copy.ts';
import { Prose } from './Prose.tsx';
import './reaction.css';
import type { Ctx } from './shared.ts';
import type { TraceColumn } from '../types.ts';

// Card 6 M3: taller, wider bars so a strip's shape reads at a glance on a phone.
const BAR = 9; const GAP = 3; const BREAK = 10; const HEIGHT = 64;

/** A value as the learner reads it: the letter for a letter column, else the number. */
const say = (strip: ColumnStrip, value: number) => (strip.letters ? String.fromCharCode(value) : String(value));

/** The rule in words (Prose marks the variable names as code). `names` gives each strip its name (stripNames). */
export function ruleText(t: PlayerCopy, strip: ColumnStrip, pattern: Pattern | null, within = false, names: Record<string, string> = {}): string {
  const name = names[strip.id] ?? strip.label;
  // No rule: the name only, never "no simple rule" (Relief 9 Oct 00:30 P3 2 and 01:02).
  if (!pattern) return fill(t.patternBars, { var: name });
  const rule = (() => {
    switch (pattern.kind) {
      case 'same': return within ? fill(t.patternSameWithin, { var: name }) : fill(t.patternSame, { var: name, value: say(strip, pattern.value) });
      case 'step': return strip.letters
        ? fill(pattern.by > 0 ? t.patternLettersUp : t.patternLettersDown, { var: name, by: Math.abs(pattern.by) })
        : fill(pattern.by > 0 ? t.patternUp : t.patternDown, { var: name, by: Math.abs(pattern.by) });
      case 'adds': return fill(pattern.shift ? t.patternAddsBefore : t.patternAdds, { var: name, other: names[pattern.column] ?? pattern.column });
      case 'growing': return fill(pattern.change < 0 ? t.patternGrowingLess : t.patternGrowing, { var: name, first: pattern.first, second: pattern.first + pattern.change, third: pattern.first + 2 * pattern.change, change: Math.abs(pattern.change) });
      case 'times': return fill(t.patternTimes, { var: name, by: pattern.by });
      case 'cycle': return fill(t.patternCycle, { var: name, period: pattern.period, values: pattern.values.map(value => say(strip, value)).join(', ') });
    }
  })();
  // The outer variable's own "stays" inside each pass says nothing new; it is shown without the prefix.
  return within && pattern.kind !== 'same' ? fill(t.patternWithin, { rule }) : rule;
}

/**
 * A strip's name as the subject of a sentence: the variable alone, or "sum (line 9)" when the table has two columns of
 * one variable; a printed column is "Line 6's output" (Relief 9 Oct 00:30 P3 4).
 */
export function stripNames(t: PlayerCopy, columns: readonly TraceColumn[]): Record<string, string> {
  const count = (name: string) => columns.filter(column => column.at !== 'out' && column.var === name).length;
  return Object.fromEntries(columns.map(column => [column.id,
    column.at === 'out' ? fill(t.stripPrints, { n: column.line })
      : count(column.var) < 2 || column.at === 'start' || column.at === 'end' ? column.var
        : fill(column.at === 'exit' ? t.stripVarLoopEnd : t.stripVarLine, { var: column.var, n: column.line })]));
}

/**
 * Z: keep the newest bar in view: now, again when a folded table (a closed details on a phone) is opened, since a
 * hidden box cannot scroll, and when the window is resized. `onMeasure` hears whether the strip overflows its box,
 * so only an overflowing strip is a tab stop, as the replay's Screen does (Relief 9 Oct 01:58 P3). Returns the clean-up.
 */
export function keepNewestInView(box: Pick<HTMLElement, 'scrollLeft' | 'scrollWidth' | 'clientWidth' | 'closest'>, onMeasure?: (scrolls: boolean) => void): () => void {
  const toEnd = () => { box.scrollLeft = box.scrollWidth; onMeasure?.(box.scrollWidth > box.clientWidth); };
  toEnd();
  const fold = box.closest('details');
  fold?.addEventListener('toggle', toEnd);
  // A window resize (a turned tablet) can make a strip start or stop overflowing. No ResizeObserver here: the replay's
  // Screen is the one box it watches (draw.test.ts counts them).
  const view = typeof window === 'undefined' ? null : window;
  view?.addEventListener('resize', toEnd);
  return () => { fold?.removeEventListener('toggle', toEnd); view?.removeEventListener('resize', toEnd); };
}

function Strip({ t, strip, rule, names }: { t: PlayerCopy; strip: ColumnStrip; rule: ColumnStrip | null; names: Record<string, string> }) {
  const scroller = useRef<HTMLDivElement>(null); const [scrolls, setScrolls] = useState(false);
  // The named rule pops once as it unlocks, not again each time the card is opened.
  const [landed, setLanded] = useState(false);
  useEffect(() => (scroller.current ? keepNewestInView(scroller.current, setScrolls) : undefined), [strip.values.length]);
  const known = strip.values.filter((value): value is number => value !== null);
  // Letters scale from the lowest letter shown, so a run of letters is not drawn flat (Relief P3).
  const scale = barScale(known, strip.letters);
  let x = 0;
  const bars = strip.values.map((value, k) => {
    if (strip.breaks[k]) x += BREAK;
    const left = x; x += BAR + GAP;
    if (value === null) return <rect key={k} x={left} y={HEIGHT - 2} width={BAR} height={2} className="trace-pattern-empty"/>;
    const h = Math.max(3, Math.round(scale(value) * (HEIGHT - 4)) + 3);
    return <rect key={k} x={left} y={HEIGHT - h} width={BAR} height={h} rx={1.5} className="trace-pattern-bar" data-last={k === strip.values.length - 1 || undefined}/>;
  });
  // The rule comes from the whole loop, never from the passes shown so far.
  // No named rule (not yet, or none found): the bars and the name only, never "no simple rule" for a column that may
  // follow one the finder does not know (Relief P3 2).
  const text = rule?.pattern ? ruleText(t, rule, rule.pattern, rule.within, names) : fill(t.patternBars, { var: names[strip.id] ?? strip.label });
  return (
    <figure className="trace-pattern" data-rule={rule ? rule.pattern?.kind ?? 'none' : 'bars'}>
      <figcaption>{rule?.pattern && <h5 className={landed ? 'trace-pattern-rule' : 'trace-pattern-rule trace-pattern-new'} onAnimationEnd={() => setLanded(true)}>{t.patternRule}</h5>}<Prose text={text}/></figcaption>
      {/* A long strip overflows: the box is then a named, focusable group so a keyboard can scroll it back (Relief 9 Oct
          01:02, axe scrollable-region-focusable); a strip that fits is no tab stop (01:58). The bars stay aria-hidden;
          the caption carries the rule. */}
      <div className="trace-pattern-scroll" ref={scroller} tabIndex={scrolls ? 0 : undefined} role="group" aria-label={fill(t.patternStrip, { var: names[strip.id] ?? strip.label })}>
        <svg width={Math.max(x, 1)} height={HEIGHT} viewBox={`0 0 ${Math.max(x, 1)} ${HEIGHT}`} aria-hidden="true" focusable="false">{bars}</svg>
      </div>
    </figure>
  );
}

/**
 * The strips for the replay at step `at`. `named` is true only once the whole loop may be seen (the replay gate is
 * 'all', or the worked answer): then each strip names its rule over the whole loop. The section appears once more than
 * 10 passes are SHOWN, so its presence never tells how many passes the loop has (Relief V). Inside the lesson's "Crack
 * the pattern" card it is a sub-section (heading h4) with its own title and help.
 */
export function PatternStrips({ ctx, at, named, heading = 'h3', title, help }: {
  ctx: Ctx; at: number; named: boolean; heading?: 'h3' | 'h4'; title?: string; help?: string;
}) {
  const { t, lesson, trace, rounds } = ctx;
  const headingId = useId();
  const strips = useMemo(() => columnPatterns(lesson, trace, rounds, at), [lesson, trace, rounds, at]);
  const whole = useMemo(() => (named ? columnPatterns(lesson, trace, rounds, trace.steps.length) : null), [named, lesson, trace, rounds]);
  // Each strip's name: its variable, qualified by its line only when the table has two columns of it.
  const names = useMemo(() => stripNames(t, lesson.table.columns), [t, lesson]);
  const passes = strips[0]?.values.length ?? 0;
  const Heading = heading;
  if (passes < PATTERN_MIN_PASSES || !strips.some(strip => strip.values.some(value => value !== null))) return null;
  return (
    <section className="trace-patterns" aria-labelledby={headingId}>
      <Heading id={headingId}><Prose text={title ?? t.patternsTitle}/></Heading>
      <p className="trace-help"><Prose text={help ?? (named ? t.patternsHelp : t.patternsHelpWorking)}/></p>
      {strips.map((strip, k) => <Strip key={strip.id} t={t} strip={strip} rule={whole?.[k] ?? null} names={names}/>)}
    </section>
  );
}
