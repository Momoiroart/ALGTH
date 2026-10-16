// The choice card (fastx phase 1): pick the output, tick every true sentence, pick the program, or fill one tile. It
// knows the options, never which is right: the answer goes to the server, and each judged option then shows its note.
import { Prose } from './Prose.tsx';
import { fill } from '../trace-core.ts';
import type { Locale } from '../types.ts';
import type { PyCopy } from '../pysteps/copy.ts';
import type { PyAsk } from '../pysteps/types.ts';

type Choice = Extract<PyAsk, { kind: 'choice' }>;

/** The answer as the server hashes it: one id, or the ticked ids sorted and joined by commas. */
export const choiceAnswer = (picked: ReadonlySet<string>) => [...picked].sort().join(',');

export function ChoiceCard({ id, ask, picked, onPick, judged, locale, t, disabled }: {
  id: string; ask: Choice; picked: ReadonlySet<string>; onPick: (next: Set<string>) => void; judged: boolean; locale: Locale; t: PyCopy; disabled: boolean;
}) {
  const many = !!ask.many;
  const howMany = many && ask.count ? fill(t.pickCount, { n: ask.count }) : many ? t.pickMany : t.pickOne;
  const toggle = (option: string) => {
    if (!many) return onPick(new Set([option]));
    const next = new Set(picked); if (next.has(option)) next.delete(option); else next.add(option); onPick(next);
  };
  return (
    <fieldset className="py-choice" data-mode={ask.mode} disabled={disabled}>
      <legend className="trace-sr">{howMany}</legend>
      <p className="trace-help" aria-hidden="true">{howMany}</p>
      <ul>
        {ask.options.map(option => {
          const on = picked.has(option.id);
          return (
            <li key={option.id} data-picked={on || undefined}>
              <label>
                <input type={many ? 'checkbox' : 'radio'} name={`${id}-choice`} checked={on} onChange={() => toggle(option.id)}/>
                {option.code ? <code translate="no" lang="en" dir="ltr">{option.code}</code>
                  : ask.mode === 'output' || ask.mode === 'tile' ? <code translate="no" lang="en" dir="ltr">{option.text?.[locale]}</code>
                  : <span><Prose text={option.text?.[locale] ?? ''}/></span>}
              </label>
              {judged && on && <p className="py-note"><Prose text={option.note[locale]}/></p>}
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
