import { useId, useRef, useState } from 'react';
import { setupDraftsEn, setupDraftsTh } from '../../../i18n/setup-drafts';
import { InlineAsk } from './InlineAsk';
import { setupDraftSavedAt, setupDraftTitle, type SetupDraft } from './setupDraftModel';
import './setup-drafts.css';

/** "1 setup not finished": each saved setup with its step and saved time, Resume, and Delete draft (asked once, here). */
export function SetupDraftsCard({ drafts, locale, steps, disabled, loadFailed, onResume, onDelete }: {
  drafts: SetupDraft[]; locale: 'en' | 'th'; steps: number; disabled?: boolean; loadFailed?: boolean;
  onResume: (draft: SetupDraft) => void; onDelete: (id: string) => Promise<boolean>;
}) {
  const t = locale === 'en' ? setupDraftsEn : setupDraftsTh, id = useId();
  const [ask, setAsk] = useState<string | null>(null), [busy, setBusy] = useState(false), [note, setNote] = useState('');
  const heading = useRef<HTMLHeadingElement>(null), buttons = useRef(new Map<string, HTMLButtonElement>());
  if (loadFailed && !drafts.length) return <p className="ops-muted" role="status">{t.loadFailed}</p>;
  if (!drafts.length) return note ? <p className="ops-muted" role="status">{note}</p> : null;
  return <section className="setup-drafts" aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`} ref={heading} tabIndex={-1}>{t.title(drafts.length)}</h3>
    <ul>{drafts.map(draft => <li key={draft.id}>
      <p id={`${id}-${draft.id}`}><strong>{setupDraftTitle(draft, locale)}</strong> · {t.step(Math.min(draft.step, steps - 1) + 1, steps)} · {t.saved(setupDraftSavedAt(draft.savedAt, locale))}</p>
      <div className="setup-drafts-actions">
        <button type="button" className="setup-drafts-resume" disabled={disabled || busy} aria-describedby={`${id}-${draft.id}`} onClick={() => onResume(draft)}>{t.resume}</button>
        <button type="button" ref={node => { if (node) buttons.current.set(draft.id, node); else buttons.current.delete(draft.id); }} disabled={disabled || busy}
          aria-describedby={`${id}-${draft.id}`} aria-expanded={ask === draft.id} onClick={() => { setNote(''); setAsk(draft.id); }}>{t.remove}</button>
      </div>
      {ask === draft.id && <InlineAsk text={t.removeAsk(draft.payload.name)} ok={t.remove} cancel={t.keep} danger busy={busy}
        onCancel={() => { setAsk(null); buttons.current.get(draft.id)?.focus(); }}
        onOk={async () => {
          setBusy(true);
          const ok = await onDelete(draft.id);
          setBusy(false);
          if (ok) { setAsk(null); setNote(t.deleted); heading.current?.focus(); } else setNote(t.deleteFailed);
        }} />}
    </li>)}</ul>
    <p className="setup-drafts-note">{t.expiry}</p>
    {note && <p role="status">{note}</p>}
  </section>;
}
