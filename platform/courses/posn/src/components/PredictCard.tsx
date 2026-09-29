// Predict first (never blocks): pass / more / unsure, changeable until the first hand-in, then locked.
// In the wide side panel it is compact, and once locked it shrinks to one line so the result fits below.
// The card moves between the page and the side panel at the wide breakpoint; it reports where focus is (a
// choice, '' for the card, null when focus left it) so the player can put focus back after the move.
import type { FocusEvent, RefObject } from 'react';
import { fill } from '../trace-core.ts';
import { Prose } from './Prose.tsx';
import type { PlayerCopy } from './shared.ts';

export type Prediction = 'pass' | 'more' | 'unsure';
const choices: Prediction[] = ['pass', 'more', 'unsure'];

export function PredictCard({ t, question, prediction, locked, compact, firstRef, boxRef, onFocusChange, onPredict }: {
  t: PlayerCopy; question: string; prediction: Prediction | null; locked: boolean; compact: boolean;
  firstRef: RefObject<HTMLButtonElement | null>; boxRef?: RefObject<HTMLFieldSetElement | null>;
  onFocusChange?: (where: string | null) => void; onPredict: (value: Prediction) => void;
}) {
  const box = {
    ref: boxRef, tabIndex: -1,
    onFocus: (event: FocusEvent<HTMLFieldSetElement>) => onFocusChange?.((event.target as HTMLElement).dataset.choice ?? ''),
    // Focus moving to another element outside the card clears it; a removed element (the move itself) does not.
    onBlur: (event: FocusEvent<HTMLFieldSetElement>) => { const next = event.relatedTarget as Node | null; if (next && !event.currentTarget.contains(next)) onFocusChange?.(null); },
  };
  if (compact && locked) {
    return (
      <fieldset className="trace-predict" data-compact="" {...box}>
        <legend>{t.predictTitle}</legend>
        <p className="trace-help">{prediction ? fill(t.predictSaved, { choice: t[prediction] }) : t.predictNone}</p>
      </fieldset>
    );
  }
  return (
    <fieldset className="trace-predict" data-compact={compact || undefined} {...box}>
      <legend>{t.predictTitle}</legend>
      <p><Prose text={question}/></p>
      <div className="trace-row">
        {choices.map((choice, i) => (
          <button key={choice} ref={i === 0 ? firstRef : undefined} type="button" className="trace-btn" data-choice={choice} aria-pressed={prediction === choice}
            disabled={locked} onClick={() => onPredict(choice)}>{t[choice]}</button>
        ))}
      </div>
      <p className="trace-help">{locked ? t.predictLocked : t.predictHelp}</p>
    </fieldset>
  );
}
