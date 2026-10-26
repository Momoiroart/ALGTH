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
  // The text shows selected, so copying by hand works when the clipboard does not.
  useEffect(() => { text.current?.select(); }, [facts, lang]);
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
      setError(true); setMessage(code === '55000' ? lp.reminderOff : code === '42501' ? lp.reminderDenied : lp.reminderFailed);
    } finally { setBusy(false); }
  };
  return <div className="report-reminder">
    <button ref={trigger} type="button" disabled={busy} aria-expanded={!!facts} onClick={() => void copy()}>
      <Copy size={16} aria-hidden="true" />{facts ? lp.copyAgain : lp.copyReminder}</button>
    {message && <p role={error ? 'alert' : 'status'}>{message}</p>}
    {facts && <div className="report-reminder-panel">
      <p className="ops-muted">{lp.reminderHelp}</p>
      <div className="admin-segments" role="group" aria-label={lp.textIn}>
        {(['en', 'th'] as const).map(l => <button key={l} type="button" lang={l} aria-pressed={lang === l}
          onClick={() => { setLang(l); setMessage(''); }}>{l === 'en' ? 'English' : 'ไทย'}</button>)}
      </div>
      <label htmlFor={`${id}-text`}>{lp.reminderLabel}</label>
      <textarea id={`${id}-text`} ref={text} readOnly lang={lang} rows={Math.min(facts.lines.length + 4, 12)} value={reminderText(lang, facts, address)} />
      <button type="button" onClick={() => { setFacts(null); setMessage(''); trigger.current?.focus(); }}>{lp.close}</button>
    </div>}
  </div>;
}
