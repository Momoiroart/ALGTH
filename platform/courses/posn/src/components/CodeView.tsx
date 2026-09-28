// The program exactly as printed on the paper. Never translated; the running line gets an arrow, a bar
// and aria-current, and the part that runs is underlined (<mark>).
import { ArrowRight } from 'lucide-react';

export function CodeView({ lines, active, hl, label, currentLabel, labelLang, around }: {
  lines: string[]; active: number; hl?: [number, number] | null; label: string; currentLabel: string; labelLang: string;
  /** Show only this many lines either side of the active line (phone replay). */
  around?: number;
}) {
  const first = around === undefined || !active ? 1 : Math.max(1, active - around);
  const last = around === undefined || !active ? lines.length : Math.min(lines.length, active + around);
  const shown = lines.slice(first - 1, last);
  return (
    <ol className="trace-code-lines" role="list" translate="no" lang="en" dir="ltr" tabIndex={0} aria-label={label}>
      {shown.map((text, i) => {
        const n = first + i; const current = n === active;
        return (
          <li key={n} data-current={current || undefined} aria-current={current ? 'step' : undefined}>
            <span className="trace-ln">{n}</span>
            <span className="trace-marker" aria-hidden="true">{current ? <ArrowRight size={16} strokeWidth={2.5}/> : null}</span>
            {current && <span className="trace-sr" lang={labelLang}>{currentLabel}: </span>}
            <code>{current && hl ? <>{text.slice(0, hl[0])}<mark>{text.slice(hl[0], hl[1])}</mark>{text.slice(hl[1])}</> : text || ' '}</code>
          </li>
        );
      })}
    </ol>
  );
}
