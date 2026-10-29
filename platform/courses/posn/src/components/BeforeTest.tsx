// The review's "before a test" switch (M6), shared by the trace review (Explain) and the Python lessons' done screen:
// pressed, the review keeps only Remember and Watch out. Reads the language from ProseContext, as TermChips does.
import { useContext } from 'react';
import { BookOpenCheck } from 'lucide-react';
import { traceCopy } from '../copy.ts';
import { ProseContext } from './Prose.tsx';

export function BeforeTest({ id, on, onToggle }: { id: string; on: boolean; onToggle: () => void }) {
  const t = traceCopy[useContext(ProseContext).locale];
  return <>
    <div className="trace-row">
      <button type="button" className="trace-btn" aria-pressed={on} aria-describedby={on ? `${id}-before-test` : undefined} onClick={onToggle}><BookOpenCheck size={18} aria-hidden="true"/>{t.beforeTest}</button>
    </div>
    {/* Mounted empty and filled on the switch, so screen readers announce it (Relief M6a minor 1). */}
    <p id={`${id}-before-test`} role="status">{on && t.beforeTestOn}</p>
  </>;
}
