import { useEffect, useId, useRef } from 'react';

/**
 * M6b: asks inside the row instead of the browser's confirm or prompt. The safe choice (or the field) takes focus,
 * Escape cancels. With `field`, the text labels an email field and its value goes to onOk.
 */
export function InlineAsk({ text, ok, cancel, field, danger, onOk, onCancel }: {
  text: string; ok: string; cancel: string; field?: boolean; danger?: boolean; onOk: (value: string) => void; onCancel: () => void;
}) {
  const id = useId(), input = useRef<HTMLInputElement>(null), safe = useRef<HTMLButtonElement>(null);
  useEffect(() => { (field ? input : safe).current?.focus(); }, [field]);
  return <form className="admin-inline-ask" aria-labelledby={id} onKeyDown={event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onCancel(); }
  }} onSubmit={event => { event.preventDefault(); onOk(field ? input.current!.value.trim() : ''); }}>
    {field ? <label id={id} className="ops-field">{text}<input ref={input} type="email" required maxLength={254} autoComplete="off" /></label> : <p id={id}>{text}</p>}
    {/* Focus lands on Cancel, so the buttons carry the question too; screen readers would otherwise read only "Cancel". */}
    <button type="submit" className={danger ? 'danger' : 'admin-classes-primary'} aria-describedby={field ? undefined : id}>{ok}</button>
    <button ref={safe} type="button" aria-describedby={field ? undefined : id} onClick={onCancel}>{cancel}</button>
  </form>;
}
