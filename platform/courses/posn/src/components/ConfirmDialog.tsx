// A native modal confirm (Esc or "No" cancels). The caller returns focus afterwards.
import { useEffect, useId, useRef } from 'react';

export function ConfirmDialog({ message, yes, no, onYes, onNo }: { message: string; yes: string; no: string; onYes: () => void; onNo: () => void }) {
  const ref = useRef<HTMLDialogElement>(null); const answer = useRef<'yes' | 'no'>('no'); const label = useId();
  useEffect(() => { const dialog = ref.current; if (dialog && !dialog.open) dialog.showModal(); }, []);
  const close = (value: 'yes' | 'no') => { answer.current = value; ref.current?.close(); };
  return (
    <dialog ref={ref} className="trace-confirm" aria-labelledby={label} onClose={() => (answer.current === 'yes' ? onYes() : onNo())}>
      <p id={label}>{message}</p>
      <div className="trace-row">
        <button type="button" className="trace-btn" data-primary="" onClick={() => close('yes')}>{yes}</button>
        <button type="button" className="trace-btn" autoFocus onClick={() => close('no')}>{no}</button>
      </div>
    </dialog>
  );
}
