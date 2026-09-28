// Predict first (never blocks): pass / more / unsure, changeable until the first hand-in, then locked.
// In the wide side panel it is compact, and once locked it shrinks to one line so the result fits below.
import type { RefObject } from 'react';
import { fill } from '../trace-core.ts';
import { Prose } from './Prose.tsx';
import type { PlayerCopy } from './shared.ts';

export type Prediction = 'pass' | 'more' | 'unsure';
const choices: Prediction[] = ['pass', 'more', 'unsure'];

export function PredictCard({ t, question, prediction, locked, compact, firstRef, onPredict }: {
  t: PlayerCopy; question: string; prediction: Prediction | null; locked: boolean; compact: boolean;
  firstRef: RefObject<HTMLButtonElement | null>; onPredict: (value: Prediction) => void;
}) {
  if (compact && locked) {
    return (
      <fieldset className="trace-predict" data-compact="">
        <legend>{t.predictTitle}</legend>
        <p className="trace-help">{prediction ? fill(t.predictSaved, { choice: t[prediction] }) : t.predictNone}</p>
      </fieldset>
    );
  }
  return (
    <fieldset className="trace-predict" data-compact={compact || undefined}>
      <legend>{t.predictTitle}</legend>
      <p><Prose text={question}/></p>
      <div className="trace-row">
        {choices.map((choice, i) => (
          <button key={choice} ref={i === 0 ? firstRef : undefined} type="button" className="trace-btn" aria-pressed={prediction === choice}
            disabled={locked} onClick={() => onPredict(choice)}>{t[choice]}</button>
        ))}
      </div>
      <p className="trace-help">{locked ? t.predictLocked : t.predictHelp}</p>
    </fieldset>
  );
}
