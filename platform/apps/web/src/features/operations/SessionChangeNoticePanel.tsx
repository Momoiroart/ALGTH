import { useEffect, useId, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { getSupabaseClient } from '../../lib/backend-client';
import { scheduleCopyEn } from '../../i18n/schedule-copy.en';
import { scheduleCopyTh } from '../../i18n/schedule-copy.th';
import { loadSessionChangeNotice, scheduleError, type ScheduleAction, type SchedulePreview } from './scheduleCopyModel';
import './schedule-copy.css';

/** Keyed by session in the caller. Notice text lives only here, never in a query cache. */
export function SessionChangeNoticePanel({ sessionId, disabled = false }: { sessionId: string; disabled?: boolean }) {
  const auth = useAuth(), t = auth.locale === 'en' ? scheduleCopyEn : scheduleCopyTh, id = useId();
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [preview, setPreview] = useState<SchedulePreview | null>(null);
  const [message, setMessage] = useState(''), [error, setError] = useState(false), [selectable, setSelectable] = useState(false);
  const [knownOff, setKnownOff] = useState(false);
  const generation = useRef(0), guard = useRef(false), live = useRef(true), heading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLButtonElement>(null), feedback = useRef<HTMLParagraphElement>(null), text = useRef<HTMLTextAreaElement>(null);
  const permitted = auth.roles.includes('admin') && auth.profile?.status === 'active';
  const clear = () => { generation.current++; guard.current = false; setBusy(false); setPreview(null); setSelectable(false); setMessage(''); setError(false); };
  useEffect(() => { live.current = true; return () => { live.current = false; generation.current++; }; }, []);
  useEffect(() => { if (!permitted || disabled) { clear(); setOpen(false); } }, [permitted, disabled]);
  useEffect(() => {
    const hidden = () => { if (document.hidden) { clear(); setOpen(false); } };
    document.addEventListener('visibilitychange', hidden);
    return () => document.removeEventListener('visibilitychange', hidden);
  }, []);
  useEffect(() => { if (!busy && open) { if (selectable) text.current?.focus(); else if (message) feedback.current?.focus(); else heading.current?.focus(); } }, [open, busy, selectable, message]);
  const request = async (action: ScheduleAction) => {
    if (!permitted || disabled || guard.current || (action !== 'preview' && !preview)) return;
    const expected = action === 'preview' ? null : preview!.snapshot;
    const token = ++generation.current; guard.current = true; setBusy(true); setOpen(true); setMessage(''); setError(false); setSelectable(false); setPreview(null);
    const current = () => live.current && token === generation.current;
    try {
      const result = await loadSessionChangeNotice(await getSupabaseClient(), sessionId, auth.locale, action, expected);
      if (!current()) return;
      setPreview(result); setKnownOff(false);
      if (result.changed) { setMessage(t.changed); return; }
      if (action === 'select' && result.released) { setSelectable(true); setMessage(t.noticeSelectable); }
      if (action === 'copy' && result.released) {
        try { await navigator.clipboard.writeText(result.text); if (current()) setMessage(t.noticeCopied); }
        catch { if (current()) { setError(true); setMessage(t.clipboard); } }
      }
    } catch (reason) {
      if (current()) {
        const code = scheduleError(reason);
        setKnownOff(code === 'disabled');
        setPreview(null);
        setSelectable(false);
        setError(true);
        setMessage(code === 'empty' ? t.noticeEmpty : t.errors[code]);
      }
    }
    finally { if (current()) { guard.current = false; setBusy(false); } }
  };
  if (!permitted) return null;
  return <div className="schedule-copy">
    {!open && <><button ref={trigger} type="button" disabled={disabled} aria-describedby={`${id}-availability`} onClick={() => void request('preview')}>{knownOff ? t.noticeNotEnabled : t.noticeOpen}</button><p className="ops-muted" id={`${id}-availability`}>{knownOff ? t.checkAgain : t.requiresSetup}</p></>}
    {open && <section aria-labelledby={`${id}-title`} aria-busy={busy}>
      <h4 ref={heading} tabIndex={-1} id={`${id}-title`}>{t.noticeTitle}</h4><p>{t.noticeHelp}</p>
      {busy && <p role="status">{t.noticeLoading}</p>}
      {preview && <><p className="ops-muted">{t.checked} {new Intl.DateTimeFormat(auth.locale, { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Asia/Bangkok' }).format(new Date(preview.checked_at))}</p>
        {selectable ? <label>{t.textLabel}<textarea ref={text} readOnly rows={6} value={preview.text} /></label>
          : <pre aria-label={t.previewLabel}>{preview.text}</pre>}<p className="ops-muted">{t.noticeUseCopy}</p></>}
      {message && <p ref={feedback} tabIndex={-1} role={error ? 'alert' : 'status'}>{message}</p>}
      <div className="schedule-copy-actions">
        {preview && <><button type="button" className="primary" disabled={busy || disabled} onClick={() => void request('copy')}>{t.noticeCopy}</button>
          <button type="button" disabled={busy || disabled} onClick={() => void request('select')}>{t.select}</button></>}
        <button type="button" disabled={busy || disabled} onClick={() => void request('preview')}>{t.refresh}</button>
        <button type="button" onClick={() => { clear(); setOpen(false); setTimeout(() => trigger.current?.focus(), 0); }}>{t.noticeClose}</button>
      </div>
    </section>}
  </div>;
}
