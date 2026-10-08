// Pattern strips under the computer's table in the replay (Owner, 8 Oct): for a loop of more than 10 passes, each
// column is a strip with one bar per pass (taller for a bigger value) and the rule its values follow so far, in words.
// The table stays the full, accessible record; the strips only make the shape of the values visible at a glance.
import { useMemo } from 'react';
import { fill } from '../trace-core.ts';
import { PATTERN_MIN_PASSES, type Pattern } from '../patterns.ts';
import { columnPatterns, type ColumnStrip } from '../patternStrips.ts';
import type { PlayerCopy } from '../copy.ts';
import { Prose } from './Prose.tsx';
import type { Ctx } from './shared.ts';

const BAR = 7; const GAP = 2; const BREAK = 8; const HEIGHT = 44;

/** A value as the learner reads it: the letter for a letter column, else the number. */
const say = (strip: ColumnStrip, value: number) => (strip.letters ? String.fromCharCode(value) : String(value));

/** The rule in words (Prose marks the variable names as code). */
export function ruleText(t: PlayerCopy, strip: ColumnStrip, pattern: Pattern | null, within = false): string {
  const name = strip.label;
  if (!pattern) return fill(t.patternNone, { var: name });
  const rule = (() => {
    switch (pattern.kind) {
      case 'same': return within ? fill(t.patternSameWithin, { var: name }) : fill(t.patternSame, { var: name, value: say(strip, pattern.value) });
      case 'step': return strip.letters
        ? fill(pattern.by > 0 ? t.patternLettersUp : t.patternLettersDown, { var: name, by: Math.abs(pattern.by) })
        : fill(pattern.by > 0 ? t.patternUp : t.patternDown, { var: name, by: Math.abs(pattern.by) });
      case 'adds': return fill(t.patternAdds, { var: name, other: pattern.column });
      case 'growing': return fill(t.patternGrowing, { var: name, first: pattern.first, second: pattern.first + pattern.change, third: pattern.first + 2 * pattern.change, change: pattern.change });
      case 'times': return fill(t.patternTimes, { var: name, by: pattern.by });
      case 'cycle': return fill(t.patternCycle, { var: name, period: pattern.period, values: pattern.values.map(value => say(strip, value)).join(', ') });
    }
  })();
  // The outer variable's own "stays" inside each pass says nothing new; it is shown without the prefix.
  return within && pattern.kind !== 'same' ? fill(t.patternWithin, { rule }) : rule;
}

function Strip({ t, strip }: { t: PlayerCopy; strip: ColumnStrip }) {
  const known = strip.values.filter((value): value is number => value !== null);
  const low = Math.min(0, ...known), high = Math.max(1, ...known);
  let x = 0;
  const bars = strip.values.map((value, k) => {
    if (strip.breaks[k]) x += BREAK;
    const left = x; x += BAR + GAP;
    if (value === null) return <rect key={k} x={left} y={HEIGHT - 2} width={BAR} height={2} className="trace-pattern-empty"/>;
    const h = Math.max(3, Math.round(((value - low) / (high - low || 1)) * (HEIGHT - 4)) + 3);
    return <rect key={k} x={left} y={HEIGHT - h} width={BAR} height={h} rx={1.5} className="trace-pattern-bar" data-last={k === strip.values.length - 1 || undefined}/>;
  });
  const text = ruleText(t, strip, strip.pattern, strip.within);
  return (
    <figure className="trace-pattern" data-rule={strip.pattern?.kind ?? 'none'}>
      <figcaption><Prose text={text}/></figcaption>
      <div className="trace-pattern-scroll">
        <svg width={Math.max(x, 1)} height={HEIGHT} viewBox={`0 0 ${Math.max(x, 1)} ${HEIGHT}`} role="img" aria-label={fill(t.patternStrip, { var: strip.label })}>{bars}</svg>
      </div>
    </figure>
  );
}

/** The strips for the replay at step `at`; nothing for a loop of 10 passes or fewer. */
export function PatternStrips({ ctx, at }: { ctx: Ctx; at: number }) {
  const { t, lesson, trace, rounds } = ctx;
  const strips = useMemo(() => columnPatterns(lesson, trace, rounds, at), [lesson, trace, rounds, at]);
  if (rounds.rows.length < PATTERN_MIN_PASSES || !strips.some(strip => strip.values.some(value => value !== null))) return null;
  return (
    <section className="trace-patterns" aria-label={t.patternsTitle}>
      <h3><Prose text={t.patternsTitle}/></h3>
      <p className="trace-help"><Prose text={t.patternsHelp}/></p>
      {strips.map(strip => <Strip key={strip.id} t={t} strip={strip}/>)}
    </section>
  );
}
