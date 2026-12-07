// The program strip under the stage, above the buttons (Owner #11777 CK 1ก: drag an icon into the strip is the main
// way; tapping still works; the strip blinks in the first lesson). Every step Kit takes lands here as an icon, so the
// learner sees the program grow. It is the drop target for a dragged key and never covers the scene.
import { useEffect, useRef, type ReactNode } from 'react';

export interface RibbonStep { id: string; icon: ReactNode; label: string; state?: 'done' | 'bump' }

export function StepRibbon({ steps, label, empty, drop, hint, count }: {
  steps: readonly RibbonStep[];
  /** The strip's name for assistive tech. */
  label: string;
  /** Shown in the empty strip: where to drop. */
  empty: string;
  drop?: 'ready' | 'over';
  /** Blink to show the strip takes drops (first lesson, nothing dropped yet). Calm keeps a still outline. */
  hint?: boolean;
  /** Read politely after each step (e.g. "3 steps"). */
  count: string;
}) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const strip = list.current;
    if (strip) strip.scrollLeft = strip.scrollWidth;
  }, [steps.length]);
  return <section className="stage-ribbon" aria-label={label} data-drop={drop} data-hint={hint && !steps.length ? '' : undefined}>
    <ol ref={list} className="stage-ribbon-steps">
      {steps.map((step, i) => <li key={step.id} data-state={step.state ?? 'done'} data-last={i === steps.length - 1 ? '' : undefined}>
        <span className="stage-ribbon-icon" aria-hidden="true">{step.icon}</span><span className="stage-ribbon-label">{step.label}</span>
      </li>)}
      <li className="stage-ribbon-slot" aria-hidden="true">{steps.length ? '' : empty}</li>
    </ol>
    <p className="stage-ribbon-count" aria-live="polite">{count}</p>
  </section>;
}
