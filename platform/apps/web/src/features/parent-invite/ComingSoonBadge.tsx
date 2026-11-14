// P3 piece (GPT, own feature folder per OWNER APPROVAL 12:22): says in words, not only colour, that a part is not on yet.
import { Clock } from 'lucide-react';

export function ComingSoonBadge({ label, id }: { label: string; id?: string }) {
  return <span className="pi-soon" id={id}><Clock size={14} strokeWidth={2.25} aria-hidden="true"/>{label}</span>;
}
