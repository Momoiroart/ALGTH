// T1 P3 screen (GPT; PLAN_NOW P3, OWNER APPROVAL 14 Nov 12:22). /invite: the parent's way in.
// Left: where you are (badge, title, the three steps) and the one thing to do now (sign in, set your password, link
// your child). Right: before sign-in, what will be there (no child data); after sign-in, the child side; always the
// LINE switch, which says it is coming soon. The rules (steps, password checks, calls) are parentInvite.ts's.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { BookOpenCheck, CalendarClock, Eye, EyeOff, GraduationCap, Lock, MessageCircle, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { DoorChoice, OrbitalLoader, ShowPasswordButton, SignInField } from '@algorithmics/ui';
import { isStaff, needsStaffPassword, STAFF_PASSWORD_PATH, useAuth, useAuthCopy } from '../auth/AuthProvider';
import { getSupabaseClient } from '../../lib/backend-client';
import {
  FAMILY_HOME, INVITE_CODE, cleanInviteSearch, firstInviteStep, inviteStep, linkChild, newPasswordProblem, readInviteLink, savePassword, verifyInviteLink,
  type InviteAuth, type InviteEvent, type InviteState, type InviteStepName, type NewPasswordProblem,
} from './parentInvite';
import { loadChildSummaries } from './childReads';
import type { ChildSummary } from './childSummary';
import { useParentInviteCopy } from './copy';
import type { ParentInviteCopy } from '../../i18n/parent-invite.en';
import { ThreeStepList } from './ThreeStepList';
import { ChildProgressCard } from './ChildProgressCard';
import { ComingSoonBadge } from './ComingSoonBadge';
import './parent-invite.css';

// A code typed or opened before signing in waits in this tab until the parent is back, then is cleared once linked.
const KEPT = 'algo-invite-code';
const keptCode = () => { try { const value = sessionStorage.getItem(KEPT) ?? ''; return INVITE_CODE.test(value) ? value : ''; } catch { return ''; } };
const keepCode = (value: string) => { try { if (value) sessionStorage.setItem(KEPT, value); else sessionStorage.removeItem(KEPT); } catch { /* private mode: the parent types it again */ } };

/** JSON body of a failed Edge call (supabase-js keeps the Response on the error's context). */
async function errorBody(error: unknown) {
  try { return await (error as { context?: Response }).context?.clone().json(); } catch { return null; }
}

async function inviteAuth(): Promise<InviteAuth> {
  const client = await getSupabaseClient();
  return {
    verifyOtp: value => client.auth.verifyOtp(value),
    updateUser: value => client.auth.updateUser(value),
    acceptCode: async token => {
      const { data, error } = await client.functions.invoke('accept-parent-invite', { body: { token } });
      if (error) return { ok: false, body: await errorBody(error) };
      return data?.ok === true ? { ok: true } : { ok: false, body: data };
    },
  };
}

/** Which of the three lines (0-based) the parent is on: the password line while setting it, otherwise signing in. */
export function inviteStepIndex(step: InviteStepName): number {
  return step === 'verifying' || step === 'setPassword' || step === 'saving' || step === 'linkExpired' ? 1 : 2;
}

const passwordIcon = (shown: boolean) => shown ? <EyeOff size={20} strokeWidth={2.25}/> : <Eye size={20} strokeWidth={2.25}/>;

export type ChildSide = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; children: ChildSummary[] };

/** On the code step, what the parent's own children say about it: still reading, no child yet, or a child already linked.
 *  A failed read shows the code form (the child side says it could not read). */
export type CodeStepLook = 'wait' | 'noChild' | 'linked';
export function codeStepLook(side: ChildSide | null): CodeStepLook {
  if (!side || side.status === 'loading') return 'wait';
  return side.status === 'ready' && side.children.length > 0 ? 'linked' : 'noChild';
}

/** The title says the same thing as the step marked "now" and the filled button (Relief P3 review fix 1). */
export function inviteHeading(t: ParentInviteCopy, step: InviteStepName, look: CodeStepLook | null): string {
  if (step === 'setPassword' || step === 'saving') return t.setPasswordTitle;
  if (step === 'linkExpired') return t.linkExpiredTitle;
  if (step === 'enterCode' || step === 'linkFailed') return look === 'noChild' ? t.enterCodeTitle : t.title;
  if (step === 'linking') return t.enterCodeTitle;
  return t.title;
}

export function ParentInvitePage() {
  const auth = useAuth(); const t = useParentInviteCopy();
  const navigate = useNavigate(); const location = useLocation();
  // The link is read once; the address bar then drops the code and the hash so a reload or a shared screen has neither.
  const [link] = useState(() => readInviteLink(location.search));
  const [code, setCode] = useState(() => link.code ?? keptCode());
  useEffect(() => {
    if (link.code) keepCode(link.code);
    const clean = cleanInviteSearch(location.search);
    if (clean !== location.search) navigate({ pathname: location.pathname, search: clean }, { replace: true });
  // Once per visit.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const staff = isStaff(auth.roles);
  const loading = auth.status === 'loading';
  // The first step is fixed once the account is known: at once when it already is (no "checking" flash), else when it loads.
  const firstState = (): InviteState => ({ step: firstInviteStep({ authLoading: false, signedIn: !!auth.session, staff, link: { code: code || null, tokenHash: link.tokenHash } }), problem: null, hasCode: !!code });
  const [state, setState] = useState<InviteState | null>(() => loading ? null : firstState());
  useEffect(() => {
    if (state || loading) return;
    setState(firstState());
  // firstState reads only the values listed.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, loading, auth.session, staff, code, link.tokenHash]);
  const step: InviteStepName = state?.step ?? 'checking';
  const send = (event: InviteEvent) => setState(current => current ? inviteStep(current, event) : current);
  const goTo = (next: InviteStepName) => setState(current => current && { ...current, step: next, problem: null, hasCode: next === 'linking' || current.hasCode });

  // Each new step moves the reader to its title, so a screen reader says where the parent is now. Not on the first
  // picture (opening the page, or the account finishing loading): focus starts at the top as on any page.
  const title = useRef<HTMLHeadingElement>(null); const shownStep = useRef(step);
  useEffect(() => {
    const before = shownStep.current; shownStep.current = step;
    if (before === step || before === 'checking') return;
    title.current?.focus();
  }, [step]);

  // The email link signs the parent in once with its hash.
  const verifyStarted = useRef(false);
  useEffect(() => {
    if (step !== 'verifying' || !link.tokenHash || verifyStarted.current) return;
    verifyStarted.current = true;
    const hash = link.tokenHash;
    void inviteAuth().then(calls => verifyInviteLink(calls, hash)).then(send, () => send({ type: 'verifyFailed' }));
  }, [step, link.tokenHash]);

  // Linking the child with the kept code; once linked the parent goes straight to the child's progress.
  const linkStarted = useRef(false);
  const refresh = auth.refresh;
  useEffect(() => {
    if (step !== 'linking') { linkStarted.current = false; return; }
    if (linkStarted.current) return;
    if (!code) { goTo('enterCode'); return; }
    linkStarted.current = true;
    void (async () => {
      const event = await inviteAuth().then(calls => linkChild(calls, code), (): InviteEvent => ({ type: 'linkFailed', staff: false }));
      if (event.type === 'linked') { keepCode(''); setCode(''); await refresh(); }
      send(event);
    })();
  }, [step, code, refresh]);
  useEffect(() => { if (step === 'done') navigate(FAMILY_HOME, { replace: true }); }, [step, navigate]);

  // Signing in on the welcome side: a parent lands straight on the child's progress; a kept code is linked first.
  // Staff go through /login, which already knows their next stop (the password step, the code step, their home).
  useEffect(() => {
    if (step !== 'welcome' || !auth.session || auth.status !== 'ready') return;
    if (isStaff(auth.roles)) { navigate(needsStaffPassword(auth.profile, auth.roles) ? STAFF_PASSWORD_PATH : '/login', { replace: true }); return; }
    if (code) goTo('linking');
    else navigate(FAMILY_HOME, { replace: true });
  }, [step, auth.session, auth.status, auth.roles, auth.profile, code, navigate]);

  // The child side: only for a signed-in account that is not staff, through the parent's own RLS reads.
  const [side, setSide] = useState<ChildSide | null>(null);
  const parentId = auth.session && !staff && auth.status === 'ready' ? auth.session.user.id : null;
  useEffect(() => {
    if (!parentId) { setSide(null); return; }
    let live = true; setSide({ status: 'loading' });
    void getSupabaseClient().then(client => loadChildSummaries(client, parentId, auth.locale))
      .then(children => { if (live) setSide({ status: 'ready', children }); }, () => { if (live) setSide({ status: 'failed' }); });
    return () => { live = false; };
  }, [parentId, auth.locale]);

  const look = step === 'enterCode' || step === 'linkFailed' ? codeStepLook(side) : null;
  const heading = inviteHeading(t, step, look);
  // On the sign-in and password steps the form comes before the three steps, so the one main button is in view without
  // scrolling at 1366×768 and 375×812 (PLAN_NOW sec 12, check 1); the title and the badge already say where you are.
  // There the steps sit in a band under both panels (wide screens: one row of three), so the two panels stay even.
  const actionFirst = step === 'welcome' || step === 'setPassword' || step === 'saving';
  const stepLines = look === 'noChild' || step === 'linking' ? [t.steps[0], t.steps[1], t.linkStep] : t.steps;
  const steps = <ThreeStepList label={t.stepsLabel} steps={stepLines} current={inviteStepIndex(step)}
    doneBefore={!!link.tokenHash || step === 'enterCode' || step === 'linking' || step === 'linkFailed'}/>;
  const onCode = (value: string) => { setCode(value); keepCode(INVITE_CODE.test(value) ? value : ''); };

  let body;
  if (step === 'checking' || step === 'verifying' || step === 'linking' || step === 'done') {
    const label = step === 'checking' ? t.checking : step === 'verifying' ? t.verifying : step === 'linking' ? t.linking : t.doneTitle;
    body = <div className="pi-wait"><OrbitalLoader label={label} size={48}/></div>;
  } else if (step === 'welcome') {
    body = <WelcomeForm/>;
  } else if (step === 'setPassword' || step === 'saving') {
    body = <PasswordForm saving={step === 'saving'} problem={state?.problem ?? null}
      onSave={async password => { send({ type: 'save' }); send(await inviteAuth().then(calls => savePassword(calls, password), (): InviteEvent => ({ type: 'saveFailed', problem: 'failed' }))); }}/>;
  } else if (step === 'linkExpired') {
    body = <div className="pi-body"><p className="pi-intro">{t.linkExpiredBody}</p><button type="button" className="pi-primary" onClick={() => goTo('welcome')}>{t.backToSignIn}</button></div>;
  } else if (step === 'staff') {
    body = <div className="pi-body"><p className="pi-warn" role="alert">{t.staff}</p></div>;
  } else {
    body = <CodeStepBody look={look ?? 'noChild'} code={code} failed={step === 'linkFailed'} onCode={onCode} onLink={() => goTo('linking')}/>;
  }

  return <main className="pi-page">
    <div className="pi-stage" data-step={step} data-look={look ?? undefined}>
      <section className="pi-main" aria-labelledby="pi-title">
        {/* A teacher or admin account (step staff) is not a parent: no "Parent" badge above the parents-only warning. */}
        {step !== 'staff' && <p className="pi-badge"><ShieldCheck size={16} strokeWidth={2.25} aria-hidden="true"/>{auth.session ? t.badgeSignedIn : t.badge}</p>}
        <h1 className="pi-title" id="pi-title" ref={title} tabIndex={-1}>{heading}</h1>
        {step === 'welcome' && <p className="pi-intro">{t.intro}</p>}
        {!actionFirst && steps}
        {body}
      </section>
      {actionFirst && <div className="pi-steps-band">{steps}</div>}
      <aside className="pi-side" aria-labelledby="pi-side-title">
        {side ? <ChildSideView side={side}/> : <SignedOutPreview/>}
        <LineSwitch/>
      </aside>
    </div>
  </main>;
}

function SignedOutPreview() {
  const t = useParentInviteCopy();
  const items = [
    { key: 'done', icon: <BookOpenCheck size={20} strokeWidth={2.25}/>, text: t.preview.done },
    { key: 'latest', icon: <Sparkles size={20} strokeWidth={2.25}/>, text: t.child.latest },
    { key: 'next', icon: <CalendarClock size={20} strokeWidth={2.25}/>, text: t.child.nextClass },
  ];
  return <>
    <h2 className="pi-side-title" id="pi-side-title">{t.preview.title}</h2>
    <p className="pi-side-body">{t.preview.body}</p>
    <ul className="pi-preview">
      {items.map(item => <li key={item.key}>
        <span className="pi-preview-icon" aria-hidden="true">{item.icon}</span>
        <span className="pi-preview-text">{item.text}</span>
        <Lock className="pi-preview-lock" size={16} strokeWidth={2.25} aria-hidden="true"/>
      </li>)}
    </ul>
    <p className="pi-locked"><Lock size={16} strokeWidth={2.25} aria-hidden="true"/>{t.preview.locked}</p>
  </>;
}

function ChildSideView({ side }: { side: ChildSide }) {
  const t = useParentInviteCopy(); const { locale } = useAuth();
  return <>
    <h2 className="pi-side-title" id="pi-side-title">{t.child.title}</h2>
    {side.status === 'loading' ? <div className="pi-wait"><OrbitalLoader label={t.child.loading} size={40}/></div>
      : side.status === 'failed' ? <p className="pi-side-note" role="alert">{t.child.loadFailed}</p>
      : side.children.length === 0 ? <p className="pi-side-note">{t.child.none}</p>
      : <div className="pi-children">{side.children.map(child => <ChildProgressCard key={child.id} child={child} copy={t.child} locale={locale}/>)}</div>}
  </>;
}

/** T1: the LINE switch is shown but cannot be turned on (LINE sending comes in T4). It stays focusable, so it is found. */
function LineSwitch() {
  const t = useParentInviteCopy();
  // One grid: label and badge on the first line, the words and the switch below; on a phone the switch and the badge
  // share their own line, so the words keep the full width (Relief P3 review fix 5).
  return <div className="pi-line">
    <span className="pi-line-icon" aria-hidden="true"><MessageCircle size={20} strokeWidth={2.25}/></span>
    <span className="pi-line-label" id="pi-line-label">{t.lineLabel}</span>
    <ComingSoonBadge id="pi-line-soon" label={t.comingSoon}/>
    <p className="pi-line-body" id="pi-line-body">{t.lineBody}</p>
    <button type="button" role="switch" aria-checked="false" aria-disabled="true" className="pi-switch"
      aria-labelledby="pi-line-label" aria-describedby="pi-line-soon pi-line-body" onClick={event => event.preventDefault()}>
      <span className="pi-switch-thumb" aria-hidden="true"/>
    </button>
  </div>;
}

function WelcomeForm() {
  const auth = useAuth(); const a = useAuthCopy(); const t = useParentInviteCopy();
  const [door, setDoor] = useState<'student' | 'adult'>('adult');
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const box = useRef<HTMLInputElement>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); if (busy) return; setBusy(true); setError('');
    try { await auth.signIn('adult', email, password); }
    catch (e) {
      const reason = e instanceof Error ? e.message : '';
      setError(reason === 'invalid' ? a.invalid : reason === 'busy' ? a.tooMany : a.network); box.current?.focus();
    } finally { setBusy(false); }
  };
  return <div className="pi-body">
    <DoorChoice look="pills" legendHidden legend={a.who} current={door} onSelect={id => setDoor(id === 'student' ? 'student' : 'adult')}
      note={door === 'student' ? t.studentDoor : a.adultNote}
      doors={[{ id: 'student', title: a.student, icon: <GraduationCap size={22} strokeWidth={2.25}/> }, { id: 'adult', title: a.adult, icon: <Users size={22} strokeWidth={2.25}/> }]}/>
    {door === 'student'
      ? <Link className="pi-primary" to="/login">{t.studentLink}</Link>
      : <form className="pi-form" onSubmit={event => void submit(event)}>
          <SignInField id="pi-email" noNote label={a.email} type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} value={email} onChange={event => setEmail(event.target.value)} required maxLength={254}
            aria-invalid={error === a.invalid || undefined} aria-describedby={error === a.invalid ? 'pi-password-note' : undefined}/>
          <SignInField ref={box} id="pi-password" label={a.password} type={shown ? 'text' : 'password'} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={password} onChange={event => setPassword(event.target.value)} required
            hint={t.signInHint} error={error || undefined}
            end={<ShowPasswordButton shown={shown} label={shown ? a.hide : a.show} icon={passwordIcon(shown)} onToggle={() => setShown(value => !value)}/>}/>
          <button className="pi-primary" disabled={busy || auth.status === 'loading'}>{busy ? a.signingIn : t.signIn}</button>
        </form>}
    <p className="pi-staff-note">{t.staffNote}</p>
  </div>;
}

function PasswordForm({ saving, problem, onSave }: { saving: boolean; problem: InviteState['problem']; onSave: (password: string) => Promise<void> }) {
  const t = useParentInviteCopy();
  const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [shown, setShown] = useState(false);
  const [local, setLocal] = useState<NewPasswordProblem | null>(null);
  const first = useRef<HTMLInputElement>(null); const second = useRef<HTMLInputElement>(null);
  // A "too easy" or "not saved" reply comes back to the first box, so the parent can type a new one there.
  useEffect(() => { if (problem === 'weak' || problem === 'failed') first.current?.focus(); }, [problem]);
  const submit = (event: FormEvent) => {
    event.preventDefault(); if (saving) return;
    const found = newPasswordProblem(password, confirm); setLocal(found);
    if (found) { (found === 'mismatch' ? second : first).current?.focus(); return; }
    void onSave(password);
  };
  const firstError = local && local !== 'mismatch' ? t.problems[local] : problem === 'weak' || problem === 'failed' ? t.problems[problem] : undefined;
  return <div className="pi-body">
    <p className="pi-intro">{t.setPasswordIntro}</p>
    <form className="pi-form" onSubmit={submit}>
      <SignInField ref={first} id="pi-new-password" label={t.passwordLabel} type={shown ? 'text' : 'password'} autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={password} onChange={event => setPassword(event.target.value)} required
        hint={t.passwordHint} error={firstError}
        end={<ShowPasswordButton shown={shown} label={shown ? t.hidePassword : t.showPassword} icon={passwordIcon(shown)} onToggle={() => setShown(value => !value)}/>}/>
      <SignInField ref={second} id="pi-confirm-password" label={t.confirmLabel} type={shown ? 'text' : 'password'} autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={confirm} onChange={event => setConfirm(event.target.value)} required
        error={local === 'mismatch' ? t.problems.mismatch : undefined}/>
      <button className="pi-primary" disabled={saving}>{saving ? t.saving : t.setPassword}</button>
    </form>
  </div>;
}

type CodeStepProps = { look: CodeStepLook; code: string; failed: boolean; onCode: (value: string) => void; onLink: () => void };

/** The signed-in step. Still reading the children: a wait. No child yet: the code box with the filled "Link my child".
 *  A child already linked: the filled "See my child's progress", and the code box below as the second way on. */
export function CodeStepBody({ look, ...form }: CodeStepProps) {
  const t = useParentInviteCopy();
  if (look === 'wait') return <div className="pi-wait"><OrbitalLoader label={t.child.loading} size={48}/></div>;
  if (look === 'noChild') return <div className="pi-body"><CodeForm {...form} secondary={false}/></div>;
  return <div className="pi-body">
    <Link className="pi-primary" to={FAMILY_HOME}>{t.openProgress}</Link>
    <div className="pi-another">
      <p className="pi-another-note">{t.anotherChild}</p>
      <CodeForm {...form} secondary/>
    </div>
  </div>;
}

function CodeForm({ code, failed, onCode, onLink, secondary }: Omit<CodeStepProps, 'look'> & { secondary: boolean }) {
  const t = useParentInviteCopy();
  const submit = (event: FormEvent) => { event.preventDefault(); if (INVITE_CODE.test(code)) onLink(); };
  return <form className="pi-form" onSubmit={submit}>
    <SignInField id="pi-code" label={t.codeLabel} value={code} onChange={event => onCode(event.target.value.trim().toLowerCase())} required pattern="[a-f0-9]{48}" maxLength={48} autoComplete="off" autoCapitalize="none" spellCheck={false}
      hint={t.codeHelp} error={failed ? t.linkFailed : undefined}/>
    <button className={secondary ? 'pi-primary pi-secondary' : 'pi-primary'}>{secondary ? t.linkAnother : t.linkButton}</button>
  </form>;
}
