// Predict → Try → Fix → Explain → Done, with "Step n of 5" always in words.
// E2: with onPick (the Python step player) the steps done and the current one are buttons that open that step; `viewed` is
// the step on screen (aria-current), the bar's own current step keeps its filled dot. The trace player passes neither.
import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { fill } from '../trace-core.ts';
import type { PlayerCopy } from './shared.ts';

// Relief 11:18: `reach` marks more steps that are buttons (passed in this or the last round) and `current` names the bar's
// current step when a step before it is not done (the child went straight to a later one).
export function StepBar({ t, done, fixNotNeeded, helper, onPick, viewed, reach, current }: {
  t: PlayerCopy; done: boolean[]; fixNotNeeded: boolean; helper?: ReactNode; onPick?: (i: number) => void; viewed?: number; reach?: boolean[]; current?: number;
}) {
  const open = done.findIndex(step => !step);
  const at = current ?? (open < 0 ? done.length - 1 : open);
  const looking = viewed ?? at;
  return (
    <div className="trace-steps">
      {/* Wun (decorative): beside the dots in the wide header row, at the start of "Step n of 5" when the steps stand alone. */}
      {helper}
      {/* The line under the dots fills with the steps done (motion plan §3, shell kit). */}
      <ol aria-label={t.stepsLabel} style={{ ['--trace-fill' as string]: done.filter(Boolean).length / done.length }}>
        {t.steps.map((name, i) => {
          const body = <>
            <span className="trace-step-dot" aria-hidden="true">{done[i] ? <Check size={16} strokeWidth={3}/> : i + 1}</span>
            <span className="trace-step-name">{name}{i === 2 && fixNotNeeded ? <small> · {t.notNeeded}</small> : null}</span>
            {done[i] && <span className="trace-sr"> ({t.stepDone})</span>}
          </>;
          const pick = !!onPick && (done[i] || i === at || !!reach?.[i]);
          return (
            <li key={name} aria-current={!pick && i === looking ? 'step' : undefined} data-done={done[i] || undefined}
              data-at={(onPick && i === at) || undefined} data-viewed={(onPick && i === looking && i !== at) || undefined}>
              {pick ? <button type="button" className="trace-step-pick" aria-current={i === looking ? 'step' : undefined} onClick={() => onPick(i)}>{body}</button> : body}
            </li>
          );
        })}
      </ol>
      <p className="trace-step-now">{helper}{fill(t.stepOf, { n: at + 1, total: t.steps.length, name: t.steps[at] })}</p>
    </div>
  );
}
