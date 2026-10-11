// Predict → Try → Fix → Explain → Done, with "Step n of 5" always in words.
import { Check } from 'lucide-react';
import { fill } from '../trace-core.ts';
import type { PlayerCopy } from './shared.ts';

export function StepBar({ t, done, fixNotNeeded }: { t: PlayerCopy; done: boolean[]; fixNotNeeded: boolean }) {
  const open = done.findIndex(step => !step);
  const at = open < 0 ? done.length - 1 : open;
  return (
    <div className="trace-steps">
      {/* The line under the dots fills with the steps done (motion plan §3, shell kit). */}
      <ol aria-label={t.stepsLabel} style={{ ['--trace-fill' as string]: done.filter(Boolean).length / done.length }}>
        {t.steps.map((name, i) => (
          <li key={name} aria-current={i === at ? 'step' : undefined} data-done={done[i] || undefined}>
            <span className="trace-step-dot" aria-hidden="true">{done[i] ? <Check size={16} strokeWidth={3}/> : i + 1}</span>
            <span className="trace-step-name">{name}{i === 2 && fixNotNeeded ? <small> · {t.notNeeded}</small> : null}</span>
            {done[i] && <span className="trace-sr"> ({t.stepDone})</span>}
          </li>
        ))}
      </ol>
      <p className="trace-step-now">{fill(t.stepOf, { n: at + 1, name: t.steps[at] })}</p>
    </div>
  );
}
