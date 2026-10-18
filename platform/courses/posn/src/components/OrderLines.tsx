// The Order panel (the Owner 18 Oct): under shown code, each line that mixes operators written again with brackets for what
// Python works out first (pysteps/order.ts). Spans only, so it also sits inside a pick-the-program option's <label>.
// Not under a code step's editor or Run: that code is the child's own, and its starter code is left out on purpose
// (bracketing a fix step's starter would give the bug away).
// `lines: false` (inside a pick-the-program option, whose code has no line numbers): the rows without their 'Line n' label.
import { useMemo } from 'react';
import { fill } from '../trace-core.ts';
import { orderLines } from '../pysteps/order.ts';
import type { PyCopy } from '../pysteps/copy.ts';

export function OrderLines({ code, t, lines = true }: { code: string; t: PyCopy; lines?: boolean }) {
  const rows = useMemo(() => orderLines(code), [code]);
  if (!rows.length) return null;
  return (
    <span className="py-order" role="group" aria-label={t.order}>
      <span className="py-order-title" aria-hidden="true">{t.order}</span>
      {rows.map(row => (
        <span key={row.line} className="py-order-row">
          {lines && <span className="py-order-line">{fill(t.orderLine, { n: row.line })}</span>}
          <code translate="no" lang="en" dir="ltr">{row.text}</code>
        </span>
      ))}
    </span>
  );
}
