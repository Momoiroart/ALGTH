// Predict first (never blocks): pass / more / unsure, changeable until the first hand-in, then locked.
// In the wide side panel it is compact; once chosen it folds to one line with Change (the Owner, 9 Oct 18:50), and once
// locked it stays one line, so the answer and the result fit below.
// The card moves between the page and the side panel at the wide breakpoint; it reports where focus is (a
// choice, '' for the card, null when focus left it) so the player can put focus back after the move.
import { useEffect, useRef, useState, type FocusEvent, type RefObject } from 'react';
import { Stamp } from 'lucide-react';
import { cue } from '@algorithmics/course-sdk';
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
  const [changing, setChanging] = useState(false);
  // The guess locks at the first hand-in: its own sound once (S2 hook).
  // The wax seal stamps down with it, only at that moment (a reload shows the seal still); its motion is CSS (trace.css).
  const wasLocked = useRef(locked);
  const [stamped, setStamped] = useState(false);
  useEffect(() => { const before = wasLocked.current; wasLocked.current = locked; if (locked && !before && prediction) { cue('lock'); setStamped(true); } }, [locked, prediction]);
  const seal = locked && prediction ? <span className="trace-seal" data-stamped={stamped || undefined} aria-hidden="true"><Stamp size={16} strokeWidth={2.4}/></span> : null;
  // Folding or unfolding replaces the focused button: focus moves to what took its place (Change, or the first choice).
  const refocus = () => { if (compact) requestAnimationFrame(() => firstRef.current?.focus()); };
  const choose = (value: Prediction) => { cue('select'); setChanging(false); onPredict(value); refocus(); };
  if (compact && prediction && !locked && !changing) {
    return (
      <fieldset className="trace-predict" data-compact="" data-folded="" {...box}>
        <legend>{t.predictTitle}</legend>
        <div className="trace-predict-line">
          <p className="trace-help">{fill(t.predictSaved, { choice: t[prediction] })}</p>
          <button ref={firstRef} type="button" className="trace-btn" onClick={() => { cue('tap'); setChanging(true); refocus(); }}>{t.predictChange}</button>
        </div>
      </fieldset>
    );
  }
  if (compact && locked) {
    // Folded, so its one line shows (brief B2: the wide panel hides an unfolded card's help line).
    return (
      <fieldset className="trace-predict" data-compact="" data-folded="" data-locked="" data-sealed={!!seal || undefined} {...box}>
        <legend>{t.predictTitle}</legend>
        {seal}
        <p className="trace-help">{prediction ? fill(t.predictLockedLine, { choice: t[prediction] }) : t.predictNone}</p>
      </fieldset>
    );
  }
  return (
    <fieldset className="trace-predict" data-compact={compact || undefined} data-sealed={!!seal || undefined} {...box}>
      <legend>{t.predictTitle}</legend>
      {seal}
      <p><Prose text={question}/></p>
      <div className="trace-row">
        {choices.map((choice, i) => (
          <button key={choice} ref={i === 0 ? firstRef : undefined} type="button" className="trace-btn" data-choice={choice} aria-pressed={prediction === choice}
            disabled={locked} onClick={() => choose(choice)}>{t[choice]}</button>
        ))}
      </div>
      <p className="trace-help">{locked ? t.predictLocked : t.predictHelp}</p>
    </fieldset>
  );
}
