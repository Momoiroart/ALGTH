import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { useRegistrationCopy, type RegistrationCopy } from './copy';
import { getRegistrationInfo, submitRegistration } from './api';
import { MAX_CHILDREN, birthYears, draftErrors, emptyDraft, submitBody, type Outcome, type RegistrationDraft, type RegistrationInfo, type TimeBand } from './model';
import '../operations/operations.css';
import './registration.css';

declare global {
  interface Window { turnstile?: { render(el: HTMLElement, options: object): string; remove(id: string): void } }
}
let turnstileScript: Promise<void> | undefined;
const loadTurnstile = () => turnstileScript ??= new Promise<void>((resolve, reject) => {
  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; script.async = true;
  script.onload = () => resolve(); script.onerror = () => { turnstileScript = undefined; script.remove(); reject(new Error('turnstile')); };
  document.head.appendChild(script);
});

/** Cloudflare Turnstile (38f). Loaded only once the endpoint says the form is open. A token is single-use: a new resetKey gives a new check. */
function Turnstile({ siteKey, language, resetKey, onToken }: { siteKey: string; language: 'th' | 'en'; resetKey: number; onToken: (token: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id: string | undefined, live = true;
    onToken('');
    loadTurnstile().then(() => {
      if (live && box.current && window.turnstile) id = window.turnstile.render(box.current, { sitekey: siteKey, language, callback: onToken, 'expired-callback': () => onToken(''), 'error-callback': () => onToken('') });
    }).catch(() => onToken(''));
    return () => { live = false; if (id) window.turnstile?.remove(id); };
  }, [siteKey, language, resetKey, onToken]);
  return <div ref={box} className="reg-turnstile"/>;
}

/** The public parent registration page (rule 38). Routed only in development until 38h is complete. */
export function RegisterPage() {
  const t = useRegistrationCopy();
  const info = useQuery({ queryKey: ['registration-info'], queryFn: ({ signal }) => getRegistrationInfo(signal) });
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (outcome === 'thanks' || outcome === 'closed') heading.current?.focus(); }, [outcome]);
  const closed = info.data && (!info.data.open || outcome === 'closed');
  return <section className="ops-page registration-page">
    {info.isPending ? <p role="status">{t.loading}</p>
      : info.isError ? <p role="alert">{t.unavailable}</p>
      : closed ? <div role="status"><h1 ref={heading} tabIndex={-1}>{t.closed}</h1><p>{t.closedHelp}</p></div>
      : outcome === 'thanks' ? <div role="status"><h1 ref={heading} tabIndex={-1}>{t.thanks}</h1><p>{t.thanksHelp}</p></div>
      : <RegisterForm t={t} info={info.data} onOutcome={setOutcome}/>}
  </section>;
}

function RegisterForm({ t, info, onOutcome }: { t: RegistrationCopy; info: RegistrationInfo; onOutcome: (outcome: Outcome) => void }) {
  const locale = useAuth().locale === 'en' ? 'en' : 'th';
  const id = useId();
  const [draft, setDraft] = useState<RegistrationDraft>(emptyDraft);
  const [token, setToken] = useState(''), [resetKey, setResetKey] = useState(0);
  const [tried, setTried] = useState(false), [sending, setSending] = useState(false), [failure, setFailure] = useState<'invalid' | 'unavailable' | null>(null);
  const summary = useRef<HTMLDivElement>(null);
  const errors = tried ? draftErrors(draft, token) : {};
  const years = birthYears();
  const set = (patch: Partial<RegistrationDraft>) => setDraft(d => ({ ...d, ...patch }));
  const setChild = (i: number, patch: Partial<RegistrationDraft['children'][number]>) => setDraft(d => ({ ...d, children: d.children.map((c, j) => j === i ? { ...c, ...patch } : c) }));
  const fieldId = (key: string) => `${id}-${key.replace(/\./g, '-')}`;
  const err = (key: string) => errors[key] ? { 'aria-invalid': true, 'aria-describedby': `${fieldId(key)}-error` } : {};
  const errorText = (key: string) => errors[key] && <p id={`${fieldId(key)}-error`} className="reg-error">{t.errors[errors[key]]}</p>;

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setTried(true); setFailure(null);
    if (Object.keys(draftErrors(draft, token)).length) { requestAnimationFrame(() => summary.current?.focus()); return; }
    setSending(true);
    const result = await submitRegistration(submitBody(draft, token));
    setSending(false);
    if (result === 'thanks' || result === 'closed') { onOutcome(result); return; }
    setFailure(result); setResetKey(k => k + 1);
    requestAnimationFrame(() => summary.current?.focus());
  };
  const firstError = Object.keys(errors)[0];

  return <form className="reg-form" noValidate onSubmit={event => void submit(event)}>
    <header><h1>{t.title}</h1><p className="ops-muted">{t.intro}</p></header>
    <div ref={summary} tabIndex={-1} className="reg-summary">
      {failure ? <p role="alert">{t[failure]}</p> : firstError && <p role="alert"><a href={`#${fieldId(firstError)}`}>{t.fixFirst}</a></p>}
    </div>
    <fieldset disabled={sending} className="reg-sections">
      <fieldset className="reg-card"><legend>{t.parent}</legend><div className="reg-grid">
        <label className="ops-field" htmlFor={fieldId('email')}>{t.email}
          <input id={fieldId('email')} type="email" autoComplete="email" inputMode="email" required maxLength={254} value={draft.email} onChange={e => set({ email: e.target.value })} {...err('email')}/>{errorText('email')}</label>
        <label className="ops-field" htmlFor={fieldId('contact_name')}>{t.contactName}
          <input id={fieldId('contact_name')} autoComplete="name" required maxLength={100} value={draft.contact_name} onChange={e => set({ contact_name: e.target.value })} {...err('contact_name')}/>{errorText('contact_name')}</label>
        <label className="ops-field" htmlFor={fieldId('phone')}>{t.phone}
          <input id={fieldId('phone')} type="tel" autoComplete="tel" inputMode="tel" required maxLength={20} value={draft.phone} onChange={e => set({ phone: e.target.value })} aria-describedby={`${fieldId('phone')}-help${errors.phone ? ` ${fieldId('phone')}-error` : ''}`} aria-invalid={!!errors.phone || undefined}/>
          <small id={`${fieldId('phone')}-help`} className="ops-muted">{t.phoneHelp}</small>{errorText('phone')}</label>
      </div></fieldset>

      <fieldset className="reg-card"><legend>{t.children}</legend>
        {draft.children.map((child, i) => <fieldset key={i} className="reg-child"><legend>{t.child(i + 1)}</legend>
          <label className="ops-field" htmlFor={fieldId(`children.${i}.nickname`)}>{t.nickname}
            <input id={fieldId(`children.${i}.nickname`)} autoComplete="off" required maxLength={40} value={child.nickname} onChange={e => setChild(i, { nickname: e.target.value })} aria-describedby={`${fieldId(`children.${i}.nickname`)}-help${errors[`children.${i}.nickname`] ? ` ${fieldId(`children.${i}.nickname`)}-error` : ''}`} aria-invalid={!!errors[`children.${i}.nickname`] || undefined}/>
            <small id={`${fieldId(`children.${i}.nickname`)}-help`} className="ops-muted">{t.nicknameHelp}</small>{errorText(`children.${i}.nickname`)}</label>
          <label className="ops-field" htmlFor={fieldId(`children.${i}.birth_year`)}>{t.birthYear}
            <select id={fieldId(`children.${i}.birth_year`)} required value={child.birth_year} onChange={e => setChild(i, { birth_year: e.target.value })} {...err(`children.${i}.birth_year`)}>
              <option value="">{t.chooseYear}</option>{years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>{errorText(`children.${i}.birth_year`)}</label>
          {draft.children.length > 1 && <button type="button" className="reg-remove" onClick={() => set({ children: draft.children.filter((_, j) => j !== i) })}>{t.removeChild(i + 1)}</button>}
        </fieldset>)}
        {draft.children.length < MAX_CHILDREN && <button type="button" onClick={() => set({ children: [...draft.children, { nickname: '', birth_year: '' }] })}>{t.addChild}</button>}
      </fieldset>

      <fieldset className="reg-card"><legend>{t.when}</legend>
        <label className="ops-field" htmlFor={fieldId('course')}>{t.course}
          <select id={fieldId('course')} value={draft.course_id} onChange={e => set({ course_id: e.target.value })}>
            <option value="">{t.anyCourse}</option>{info.courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></label>
        <fieldset className="reg-options"><legend>{t.weekdays}</legend>
          {t.days.map((day, i) => <label key={day} className="ops-check reg-chip"><input type="checkbox" checked={draft.weekdays.includes(i + 1)} onChange={e => set({ weekdays: e.target.checked ? [...draft.weekdays, i + 1] : draft.weekdays.filter(d => d !== i + 1) })}/>{day}</label>)}</fieldset>
        <fieldset className="reg-options"><legend>{t.timeBand}</legend>
          {(['morning', 'afternoon', 'evening', 'any'] as TimeBand[]).map(band => <label key={band} className="ops-check reg-chip"><input type="radio" name={`${id}-band`} checked={draft.time_band === band} onChange={() => set({ time_band: band })}/>{t.bands[band]}</label>)}
        </fieldset>
      </fieldset>

      <fieldset className="reg-card"><legend>{t.noticeTitle}</legend>
        <p className="reg-draft"><strong>{t.draftMark}</strong></p>
        <p>{t.notice}</p>
        <label className="ops-check" htmlFor={fieldId('consent')}><input id={fieldId('consent')} type="checkbox" checked={draft.consent} onChange={e => set({ consent: e.target.checked })} {...err('consent')}/>{t.consent}</label>
        {errorText('consent')}
      </fieldset>

      <fieldset className="reg-card" id={fieldId('token')} tabIndex={-1} {...err('token')}><legend>{t.check}</legend>
        <p className="ops-muted">{t.checkHelp}</p>
        {info.site_key && <Turnstile siteKey={info.site_key} language={locale} resetKey={resetKey} onToken={setToken}/>}
        {errorText('token')}
      </fieldset>
      <button type="submit" className="primary reg-send">{sending ? t.sending : t.send}</button>
    </fieldset>
  </form>;
}
