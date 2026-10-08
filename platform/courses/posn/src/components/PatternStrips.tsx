// Pattern strips under the computer's table in the replay (Owner, 8 Oct): for a loop of more than 10 passes, each
// column is a strip with one bar per pass (taller for a bigger value). Once the whole loop has played (a pass, Show one
// answer, or the worked answer) each strip names the rule its values follow over the whole loop; before that it shows
// bars alone, so no caption can back a value the next pass breaks (Relief 8 Oct 23:50 U). The table stays the full,
// accessible record; the strips only make the shape of the values visible at a glance.
import { useEffect, useId, useMemo, useRef } from 'react';
import { fill } from '../trace-core.ts';
import { PATTERN_MIN_PASSES, type Pattern } from '../patterns.ts';
import { columnPatterns, type ColumnStrip } from '../patternStrips.ts';
import type { PlayerCopy } from '../copy.ts';
import { Prose } from './Prose.tsx';
import { columnName, type Ctx } from './shared.ts';

const BAR = 7; const GAP = 2; const BREAK = 8; const HEIGHT = 44;

/** A value as the learner reads it: the letter for a letter column, else the number. */
const say = (strip: ColumnStrip, value: number) => (strip.letters ? String.fromCharCode(value) : String(value));

/** The rule in words (Prose marks the variable names as code). `names` gives each column its table header. */
export function ruleText(t: PlayerCopy, strip: ColumnStrip, pattern: Pattern | null, within = false, whole = false, names: Record<string, string> = {}): string {
  const name = names[strip.id] ?? strip.label;
  if (!pattern) return fill(whole ? t.patternNoneWhole : t.patternNone, { var: name });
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

function Strip({ t, strip, rule, names }: { t: PlayerCopy; strip: ColumnStrip; rule: ColumnStrip | null; names: Record<string, string> }) {
  // Z: the newest bar stays in view as the replay moves on.
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { const box = scroller.current; if (box) box.scrollLeft = box.scrollWidth; }, [strip.values.length]);
  const known = strip.values.filter((value): value is number => value !== null);
  // Letters scale from the lowest letter shown, so a run of letters is not drawn flat (Relief P3).
  const low = strip.letters && known.length ? Math.min(...known) - 1 : Math.min(0, ...known), high = Math.max(low + 1, ...known);
  let x = 0;
  const bars = strip.values.map((value, k) => {
    if (strip.breaks[k]) x += BREAK;
    const left = x; x += BAR + GAP;
    if (value === null) return <rect key={k} x={left} y={HEIGHT - 2} width={BAR} height={2} className="trace-pattern-empty"/>;
    const h = Math.max(3, Math.round(((value - low) / (high - low || 1)) * (HEIGHT - 4)) + 3);
    return <rect key={k} x={left} y={HEIGHT - h} width={BAR} height={h} rx={1.5} className="trace-pattern-bar" data-last={k === strip.values.length - 1 || undefined}/>;
  });
  // The rule comes from the whole loop, never from the passes shown so far.
  const text = rule ? ruleText(t, rule, rule.pattern, rule.within, true, names) : fill(t.patternBars, { var: names[strip.id] ?? strip.label });
  return (
    <figure className="trace-pattern" data-rule={rule ? rule.pattern?.kind ?? 'none' : 'bars'}>
      <figcaption><Prose text={text}/></figcaption>
      <div className="trace-pattern-scroll" ref={scroller}>
        <svg width={Math.max(x, 1)} height={HEIGHT} viewBox={`0 0 ${Math.max(x, 1)} ${HEIGHT}`} aria-hidden="true" focusable="false">{bars}</svg>
      </div>
    </figure>
  );
}

/**
 * The strips for the replay at step `at`. `named` is true only once the whole loop may be seen (the replay gate is
 * 'all', or the worked answer): then each strip names its rule over the whole loop. The section appears once more than
 * 10 passes are SHOWN, so its presence never tells how many passes the loop has (Relief V).
 */
export function PatternStrips({ ctx, at, named }: { ctx: Ctx; at: number; named: boolean }) {
  const { t, lesson, trace, rounds } = ctx;
  const headingId = useId();
  const strips = useMemo(() => columnPatterns(lesson, trace, rounds, at), [lesson, trace, rounds, at]);
  const whole = useMemo(() => (named ? columnPatterns(lesson, trace, rounds, trace.steps.length) : null), [named, lesson, trace, rounds]);
  // Each strip is named like its column in the table above it.
  const names = useMemo(() => Object.fromEntries(lesson.table.columns.map(column => [column.id, columnName(t, column)])), [t, lesson]);
  const passes = strips[0]?.values.length ?? 0;
  if (passes < PATTERN_MIN_PASSES || !strips.some(strip => strip.values.some(value => value !== null))) return null;
  return (
    <section className="trace-patterns" aria-labelledby={headingId}>
      <h3 id={headingId}><Prose text={t.patternsTitle}/></h3>
      <p className="trace-help"><Prose text={named ? t.patternsHelp : t.patternsHelpWorking}/></p>
      {strips.map((strip, k) => <Strip key={strip.id} t={t} strip={strip} rule={whole?.[k] ?? null} names={names}/>)}
    </section>
  );
}
