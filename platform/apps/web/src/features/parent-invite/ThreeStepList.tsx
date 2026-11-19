// P3 piece (GPT, own feature folder per OWNER APPROVAL 12:22): the three "how it works" lines on the welcome side.
// The step the parent is on is marked (aria-current="step") so the page always says where they are.
import { Check } from 'lucide-react';

export interface ThreeStepListProps {
  /** The group's name, read before the steps. */
  label: string;
  steps: readonly string[];
  /** The step the parent is on now (0-based); null when no step is current. */
  current: number | null;
  /** Mark the steps before `current` as done (true once the email link opened this page). */
  doneBefore?: boolean;
}

export function ThreeStepList({ label, steps, current, doneBefore = false }: ThreeStepListProps) {
  return <section className="pi-steps" aria-label={label}>
    <p className="pi-steps-label" aria-hidden="true">{label}</p>
    <ol className="pi-steps-list">
      {steps.map((step, index) => {
        const state = index === current ? 'now' : doneBefore && current !== null && index < current ? 'done' : 'todo';
        return <li className="pi-step" data-state={state} aria-current={state === 'now' ? 'step' : undefined} key={index}>
          <span className="pi-step-mark" aria-hidden="true">{state === 'done' ? <Check size={18} strokeWidth={2.75}/> : index + 1}</span>
          <span className="pi-step-text">{step}</span>
        </li>;
      })}
    </ol>
  </section>;
}
