// Predict first (never blocks): pass / more / unsure, changeable until the first hand-in, then locked.
import type { RefObject } from 'react';
import { Prose } from './Prose.tsx';
import type { PlayerCopy } from './shared.ts';

export type Prediction = 'pass' | 'more' | 'unsure';
const choices: Prediction[] = ['pass', 'more', 'unsure'];

export function PredictCard({ t, question, prediction, locked, firstRef, onPredict }: {
  t: PlayerCopy; question: string; prediction: Prediction | null; locked: boolean;
  firstRef: RefObject<HTMLButtonElement | null>; onPredict: (value: Prediction) => void;
}) {
  return (
    <fieldset className="trace-predict">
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
