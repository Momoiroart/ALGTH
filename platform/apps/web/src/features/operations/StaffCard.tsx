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
  const section = useRef<HTMLElement>(null);
  useEffect(() => { title.current?.focus(); }, [card]);
  // Print marks this card only, so it prints alone: never beside another card, and never instead of the pupils' cards
  // (Claude 30 Sep 08:39 P2). The mark goes when printing ends.
  const print = () => {
    const node = section.current;
    if (!node) return;
    node.setAttribute('data-print', '');
    const done = () => { node.removeAttribute('data-print'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
  };
  return <section ref={section} className="ops-cards staff-card" aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`} ref={title} tabIndex={-1}>{heading}</h3>
    <p>{help}</p>
    <div><article><strong>{labels.email}</strong><span>{card.email}</span><strong>{labels.password}</strong><code>{card.temporary_password}</code></article></div>
    <p className="staff-card-actions">
      <button type="button" onClick={print}>{labels.print}</button>
      <button type="button" onClick={onClear}>{labels.clear}</button>
    </p>
  </section>;
}
