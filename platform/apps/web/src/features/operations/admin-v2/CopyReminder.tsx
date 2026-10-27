import { useEffect, useId, useRef, useState } from 'react';
import { Copy } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { rpc } from '../useOps';
import { logPageEn, logPageTh } from './log-audit.i18n';
import { reminderFacts, reminderText, type ReminderFacts } from './reportReminderModel';

/** Card 13: each press reads the facts again, so every copy is audited by the server; the text never leaves this row. */
export function CopyReminder({ teacherId }: { teacherId: string }) {
  const auth = useAuth(), lp = auth.locale === 'en' ? logPageEn : logPageTh, id = useId();
  const [facts, setFacts] = useState<ReminderFacts | null>(null), [lang, setLang] = useState<'en' | 'th'>(auth.locale);
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [error, setError] = useState(false);
  const text = useRef<HTMLTextAreaElement>(null), trigger = useRef<HTMLButtonElement>(null);
  const address = `${window.location.origin}/teach/logs`;
  // Only when the clipboard fails: the text is focused and selected so copying by hand works.
  useEffect(() => { if (error && facts) { text.current?.focus(); text.current?.select(); } }, [facts, error]);
  const copy = async () => {
    if (busy) return;
    setBusy(true); setMessage(''); setError(false);
    try {
      const r = await rpc('report_reminder', { p_teacher: teacherId });
      if (r.error) throw r.error;
      const next = reminderFacts(r.data);
      setFacts(next);
      try { await navigator.clipboard.writeText(reminderText(lang, next, address)); setMessage(lp.reminderCopied); }
      catch { setError(true); setMessage(lp.reminderSelect); }
    } catch (reason) {
      const code = (reason as { code?: unknown } | null)?.code;
      // A failed Copy again must not leave the old text on show as if it were current.
      setFacts(null); setError(true); setMessage(code === '55000' ? lp.reminderOff : code === '42501' ? lp.reminderDenied : lp.reminderFailed);
    } finally { setBusy(false); }
  };
  const close = () => { setFacts(null); setMessage(''); setError(false); trigger.current?.focus(); };
  return <div className="report-reminder">
    {/* Busy shows in the label, never as a fade (the house rule in LoadFailed.test). */}
    <button ref={trigger} type="button" aria-disabled={busy} aria-busy={busy || undefined} aria-expanded={!!facts} aria-controls={facts ? `${id}-panel` : undefined}
      onClick={() => void copy()}>
      <Copy size={16} aria-hidden="true" />{busy ? lp.copyBusy : facts ? lp.copyAgain : lp.copyReminder}</button>
    {message && <p role={error ? 'alert' : 'status'} className={error ? 'ops-flag' : undefined}>{message}</p>}
    {facts && <div id={`${id}-panel`} className="report-reminder-panel" onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
      <p className="ops-muted">{lp.reminderHelp}</p>
      <div className="admin-segments" role="group" aria-label={lp.textIn}>
        {(['en', 'th'] as const).map(l => <button key={l} type="button" lang={l} aria-pressed={lang === l}
          onClick={() => { if (l !== lang) { setLang(l); setError(false); setMessage(lp.reminderLanguage); } }}>{l === 'en' ? 'English' : 'ไทย'}</button>)}
      </div>
      <label htmlFor={`${id}-text`}>{lp.reminderLabel}</label>
      <textarea id={`${id}-text`} ref={text} readOnly lang={lang} rows={Math.min(facts.lines.length + 4, 12)} value={reminderText(lang, facts, address)} />
      <button type="button" onClick={close}>{lp.close}</button>
    </div>}
  </div>;
}
