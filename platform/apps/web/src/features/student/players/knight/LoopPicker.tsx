import type { ReactNode } from 'react';
import './LoopPicker.css';

// Focus reveals the inline editor and reorder actions without obscuring the route.
export function LoopPicker({label,times,disabled,children}: {
  label: string; times: number; disabled: boolean; children: ReactNode;
}) {
  return <>
    <button type="button" className="ck-pick" aria-label={label + ' ×' + times} disabled={disabled}
      onClick={event => event.currentTarget.focus()}>
      {times > 1 && <b>×{times}</b>}
    </button>
    {children}
  </>;
}
