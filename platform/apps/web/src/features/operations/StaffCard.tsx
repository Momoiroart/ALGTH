import { useEffect, useId, useRef } from 'react';
import type { StaffCard } from './staffCards';
import './staffCard.css';

type Labels = { email: string; password: string; print: string; clear: string };

/**
 * A teacher's sign-in card, shown once (provision-teacher or reset-staff-password). It prints alone (staffCard.css):
 * the guides say to print it at the branch printer, never to PDF, and to seal it in an envelope. The caller keeps it
 * in component state only, and Clear forgets it. The heading takes focus when a card appears, so it is announced.
 */
export function StaffCardView({ card, heading, help, labels, onClear }: { card: StaffCard; heading: string; help: string; labels: Labels; onClear: () => void }) {
  const id = useId();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus(); }, [card]);
  return <section className="ops-cards staff-card" aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`} ref={title} tabIndex={-1}>{heading}</h3>
    <p>{help}</p>
    <div><article><strong>{labels.email}</strong><span>{card.email}</span><strong>{labels.password}</strong><code>{card.temporary_password}</code></article></div>
    <p className="staff-card-actions">
      <button type="button" onClick={() => window.print()}>{labels.print}</button>
      <button type="button" onClick={onClear}>{labels.clear}</button>
    </p>
  </section>;
}
