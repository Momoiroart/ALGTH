import { useId, useRef, useState, type MouseEvent } from 'react';
import { Navigate } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { getSupabaseClient } from '../../../lib/backend-client';
import { useOpsAction, useOpsData, type ActionOptions, type OpsData } from '../useOps';
import { useSharedAdminWorkspace } from './useAdminWorkspace';
import { bangkokToday, classRounds, feeDate, feeDay, feeErrorKey, feeMeetings, feeMeetingTime, feeMoney, feeSlipChoices, feeSlipDefaults, heldMeetings, reversedIds, roundRows,
  type FeeChain, type FeeMeetingKind, type FeeReceipt, type FeeRound, type FeeSetup, type FeeSlip, type HeldMeeting } from './feeModel';
import { classChoices } from './queueModel';
import { feesEn, feesTh } from './fees.i18n';
import { InlineAsk } from './InlineAsk';
import '../operations.css';
import '../calendar.css';
import './workspace.css';
import './class-page.css';
import './fees.css';

type Copy = typeof feesEn;
// receiptOps: one operation UUID per receipt intent (the key holds the charge chain), kept above the round list so a lost
// save replays under the same UUID even when the list is reloaded, fails to reload, or is shown again.
type Ctx = { copy: Copy; locale: 'en' | 'th'; setup: FeeSetup; canCorrect: boolean; data: OpsData; org: string; uid?: string;
  action: ReturnType<typeof useOpsAction>; failure: ActionOptions; receiptOps?: Map<string, string> };
type RoundQuery = { data?: FeeRound; isError: boolean; error: unknown; refetch: () => unknown };

const read = async <T,>(name: string, args?: Record<string, unknown>) => {
  const { data, error } = await (await getSupabaseClient()).rpc(name, args);
  if (error) throw error;
  return data as T;
};
const write = (name: string, args: Record<string, unknown>) => async () => (await getSupabaseClient()).rpc(name, args);
// Each list call writes an audit row, so lists load on request only: never again on focus, a retry or a timer.
const onRequest = { staleTime: Infinity, refetchOnWindowFocus: false, retry: false } as const;
const className = (data: OpsData, id: string) => { const c = data.classes.find(x => x.id === id); return c ? String(c.code || c.name) : ''; };
// One class's payment slips (any status, with the slip check). Loaded only when an admin picks a slip or asks to check:
// a receipt never refreshes it, so the Reload slips button is the way to see a slip accepted since.
const slipQuery = (ctx: Pick<Ctx, 'uid'>, classId: string) => ({ queryKey: ['fee-slips', ctx.uid, classId], ...onRequest,
  queryFn: () => read<FeeSlip[]>('list_payment_slips', { p_session: null, p_class: classId }) });

/** Rule 41 fee screens (Phase B, /admin/fees): one class round's choices, charges and money received, for finance admins. */
export function AdminFees() {
  const auth = useAuth(), workspace = useSharedAdminWorkspace();
  const admin = auth.roles.includes('admin'), uid = auth.session?.user.id;
  const copy = auth.locale === 'en' ? feesEn : feesTh;
  const access = useQuery({ queryKey: ['fee-access', uid], enabled: admin && workspace.enabled, queryFn: () => read<{ finance: boolean; can_correct: boolean }>('my_fee_access') });
  const finance = !!access.data?.finance;
  const setup = useQuery({ queryKey: ['fee-setup', uid], enabled: finance, retry: false, queryFn: () => read<FeeSetup>('list_fee_setup') });
  if (!admin || !workspace.enabled) return <Navigate to="/admin/registrations" replace />;
  const off = feeErrorKey(setup.error) === 'off';
  return <section className="ops-page admin-v2 admin-fees">
    <header><h1>{copy.title}</h1><p className="ops-muted">{copy.intro}</p></header>
    {access.isError || (setup.isError && !off) ? <LoadError copy={copy} retry={() => { void access.refetch(); void setup.refetch(); }} />
      : !access.data ? <p role="status">{copy.loading}</p>
      : !finance ? <p className="admin-fees-note">{copy.noAccess}</p>
      : off ? <p className="admin-fees-note">{copy.off}</p>
      : !setup.data ? <p role="status">{copy.loading}</p>
      : <FeeWorkspace setup={setup.data} canCorrect={access.data.can_correct} copy={copy} />}
  </section>;
}

function LoadError({ copy, error, retry, note }: { copy: Copy; error?: unknown; retry: () => void; note?: string }) {
  const key = feeErrorKey(error);
  return <div role="alert"><p>{key ? copy.errors[key] : copy.loadError}</p>{note && <p>{note}</p>}<button type="button" onClick={retry}>{copy.retry}</button></div>;
}

/**
 * The picked round. A reload that fails keeps the list already shown, under an alert that it may be out of date, so open
 * forms keep their values and a lost save can still be retried in place; only a first load that fails shows the error alone.
 */
export function SelectedRound({ list, title, classId, roundNumber, ctx }: { list: RoundQuery; title: string; classId: string; roundNumber: number; ctx: Ctx }) {
  const { copy } = ctx, retry = () => void list.refetch();
  if (!list.data) return list.isError ? <LoadError copy={copy} error={list.error} retry={retry} /> : <p role="status">{copy.loading}</p>;
  return <div className="admin-fees-selected-round">
    <h3>{title}</h3>
    {list.isError && <LoadError copy={copy} error={list.error} retry={retry} note={copy.roundStale} />}
    <HeldMeetings key={`held/${classId}/${roundNumber}`} round={list.data} classId={classId} roundNumber={roundNumber} ctx={ctx} />
    <RoundList key={`${classId}/${roundNumber}`} round={list.data} classId={classId} roundNumber={roundNumber} ctx={ctx} />
  </div>;
}

type HeldAsk = { id: string; choice: 'separate' | 'included' | 'withdraw' };

/**
 * L1/L2 (cards 3a and 4c): the round's make-ups on the timetable and teacher-added meetings, which wait for a named finance
 * admin's decision before any charge; old meetings are never billed on their own. Each decision asks first, inside the row.
 * Every confirmed attempt sends a fresh operation UUID, so a retry or a later withdraw-then-decide never replays an old answer;
 * the server's per-meeting lock and state checks keep a double press from recording twice. With nothing held, the section
 * still shows and says so, so a finance admin can tell "nothing waits" from "not loaded".
 */
export function HeldMeetings({ round, classId, roundNumber, ctx, initialAsk = null }: {
  round: FeeRound; classId: string; roundNumber: number; ctx: Ctx; initialAsk?: HeldAsk | null;
}) {
  const { copy, action, locale, data } = ctx, id = useId();
  const [asking, setAsking] = useState<HeldAsk | null>(initialAsk), askFrom = useRef<HTMLElement | null>(null);
  const [error, setError] = useState<{ id: string; text: string; settled?: boolean } | null>(null);
  const held = heldMeetings(classId, roundNumber, data, round);
  const label = (m: HeldMeeting) => `${copy.heldKinds[m.kind] ?? m.kind} · ${feeMeetingTime(m.startsAt, m.endsAt, locale) ?? copy.meetingUnavailable}`;
  const decide = async (m: HeldMeeting, choice: HeldAsk['choice']) => {
    const operation = crypto.randomUUID();
    let failure = copy.decideError, settled = false;
    setError(null);
    // A retry after a lost answer finds its own earlier save ("already decided", or "no decision" after a withdraw): the
    // meeting is already in the state asked for, or another admin moved it. Neither is a failure to fix here, so the data
    // reloads to show the saved state (reloadOnFailure is read after failureMessage) and the note is a quiet status, not red.
    const ok = await action.run(choice === 'withdraw'
      ? write('withdraw_meeting_decision', { p_session: m.id, p_operation: operation })
      : write('decide_meeting_charge', { p_session: m.id, p_decision: choice, p_operation: operation }),
    choice === 'withdraw' ? copy.decisionWithdrawn : copy.decided, {
      ...ctx.failure, showFailureMessage: false,
      failureMessage: reason => {
        const key = feeErrorKey(reason);
        settled = choice === 'withdraw' ? key === 'noDecision' : key === 'alreadyDecided';
        failure = key ? copy.errors[key] : copy.decideError; return failure;
      },
      get reloadOnFailure() { return settled; },
    });
    if (!ok) setError({ id: m.id, text: failure, settled });
  };
  const ask = (m: HeldMeeting, choice: HeldAsk['choice']) => (event: MouseEvent<HTMLButtonElement>) => {
    askFrom.current = event.currentTarget; setAsking({ id: m.id, choice }); setError(null);
  };
  return <section className="admin-fees-held" aria-labelledby={`${id}-held`}>
    <h4 id={`${id}-held`}>{copy.heldTitle}</h4>
    <p className="ops-muted">{copy.heldHelp}</p>
    {!held.length && <p className="ops-muted admin-fees-held-none">{copy.heldNone}</p>}
    {held.length > 0 && <ul className="admin-fees-held-list">{held.map(m => {
      const text = label(m), open = asking?.id === m.id ? asking : null;
      return <li key={m.id} data-session={m.id} data-held={m.state} tabIndex={-1}>
        <div className="admin-fees-head">
          <strong>{text}</strong>
          <span className="admin-fees-chip" data-held={m.state}>{copy.heldState[m.state]}</span>
        </div>
        <p className="ops-muted">{copy.heldSource[m.source]} · {copy.bangkokTime}</p>
        {(m.canSeparate || m.canInclude || m.canWithdraw) && <div className="admin-fees-held-actions">
          {m.canSeparate && <button type="button" disabled={action.busy} aria-expanded={open?.choice === 'separate'} onClick={ask(m, 'separate')}>{copy.decideSeparate}</button>}
          {m.canInclude && <button type="button" disabled={action.busy} aria-expanded={open?.choice === 'included'} onClick={ask(m, 'included')}>{copy.decideIncluded}</button>}
          {m.canWithdraw && <button type="button" className="admin-fees-quiet" disabled={action.busy} aria-expanded={open?.choice === 'withdraw'} onClick={ask(m, 'withdraw')}>{copy.withdrawDecision}</button>}
        </div>}
        {m.charged && m.state === 'separate' && <p className="ops-muted">{copy.heldCharged}</p>}
        {open && <InlineAsk danger={open.choice === 'withdraw'} busy={action.busy} cancel={copy.cancel}
          text={open.choice === 'separate' ? copy.askSeparate(text) : open.choice === 'included' ? copy.askIncluded(text) : copy.askWithdraw(text)}
          ok={open.choice === 'separate' ? copy.decideSeparate : open.choice === 'included' ? copy.decideIncluded : copy.withdrawDecision}
          // The ask and its button go away, so focus waits on the row (it keeps its key) instead of dropping to the page.
          onOk={() => { if (action.busy) return; askFrom.current?.closest('li')?.focus(); setAsking(null); void decide(m, open.choice); }}
          onCancel={() => { setAsking(null); askFrom.current?.focus(); }} />}
        {error?.id === m.id && (error.settled
          ? <p role="status" className="ops-muted admin-fees-held-settled">{error.text}</p>
          : <FormError id={`${id}-${m.id}-error`} text={error.text} />)}
      </li>;
    })}</ul>}
  </section>;
}

function FeeWorkspace({ setup, canCorrect, copy }: { setup: FeeSetup; canCorrect: boolean; copy: Copy }) {
  const auth = useAuth(), uid = auth.session?.user.id, query = useOpsData(), client = useQueryClient(), id = useId();
  const [classId, setClassId] = useState(''), [round, setRound] = useState('');
  const [pick, setPick] = useState<{ classId: string; round: number } | null>(null);
  const [showOpen, setShowOpen] = useState(false), receiptOps = useRef(new Map<string, string>());
  const roundList = useQuery({ queryKey: ['fee-round', uid, pick?.classId, pick?.round], enabled: !!pick, ...onRequest,
    queryFn: () => read<FeeRound>('list_fee_round', { p_class: pick!.classId, p_round: pick!.round }) });
  const openList = useQuery({ queryKey: ['fee-open', uid], enabled: showOpen, ...onRequest, queryFn: () => read<FeeChain[]>('list_open_fee_charges', {}) });
  // After a write, reload the lists on screen; other rounds seen before reload when shown again.
  const action = useOpsAction(() => Promise.all(['fee-round', 'fee-open'].map(key => client.invalidateQueries({ queryKey: [key, uid] }))));
  if (query.isError) return <LoadError copy={copy} retry={() => void query.refetch()} />;
  if (!query.data) return <p role="status">{copy.loading}</p>;
  const data = query.data, rounds = classId ? classRounds(classId, data) : [];
  const ctx: Ctx = { copy, locale: auth.locale === 'en' ? 'en' : 'th', setup, canCorrect, data, org: String(auth.profile?.org_id ?? ''), uid, action,
    failure: { failureMessage: error => { const key = feeErrorKey(error); return key && copy.errors[key]; } }, receiptOps: receiptOps.current };
  return <>
    <section className="admin-fees-block" aria-labelledby={`${id}-round`}>
      <h2 id={`${id}-round`}>{copy.roundTitle}</h2><p className="ops-muted">{copy.auditNote}</p>
      <form className="admin-fees-form" onSubmit={event => { event.preventDefault(); if (classId && round) setPick({ classId, round: Number(round) }); }}>
        <label>{copy.classLabel}<select value={classId} required onChange={event => {
          setClassId(event.target.value);
          setRound(String(classRounds(event.target.value, data).at(-1) ?? ''));
        }}><option value="" disabled>{copy.choose}</option>{classChoices(null, data).map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
        <label>{copy.roundLabel}<select value={round} required disabled={!rounds.length} onChange={event => setRound(event.target.value)}>
          {rounds.map(n => <option key={n} value={n}>{copy.round(n)}</option>)}</select></label>
        <button type="submit" disabled={!classId || !round}>{copy.showRound}</button>
      </form>
      {classId && !rounds.length && <p className="ops-muted">{copy.noRounds}</p>}
      {pick && <SelectedRound list={roundList} title={`${className(data, pick.classId)} · ${copy.round(pick.round)}`}
        classId={pick.classId} roundNumber={pick.round} ctx={ctx} />}
    </section>
    <section className="admin-fees-block" aria-labelledby={`${id}-open`}>
      <h2 id={`${id}-open`}>{copy.openTitle}</h2><p className="ops-muted">{copy.openHelp} {copy.auditNote}</p>
      {!showOpen ? <button type="button" onClick={() => setShowOpen(true)}>{copy.showOpen}</button>
        : openList.isError ? <LoadError copy={copy} error={openList.error} retry={() => void openList.refetch()} />
        : !openList.data ? <p role="status">{copy.loading}</p>
        : !openList.data.length ? <p className="ops-muted">{copy.openEmpty}</p>
        : <ul className="admin-fees-open">{openList.data.map(c => <li key={c.chain_id}>
            <span><strong>{c.display_name}</strong><small data-session={c.session_id ?? undefined}>{feeTargetLabel(c, ctx)}</small></span>
            <span className="admin-fees-money">{copy.due} {feeMoney(c.due, ctx.locale)}</span>
            <span className="admin-fees-chip" data-state={c.state}>{copy.state[c.state]}</span>
          </li>)}</ul>}
    </section>
    <p className="admin-fees-status" role="status" aria-live="polite">{action.message}</p>
  </>;
}

export function RoundList({ round, classId, roundNumber, ctx, initialAsk = null }: { round: FeeRound; classId: string; roundNumber: number; ctx: Ctx; initialAsk?: string | null }) {
  const rows = roundRows(round);
  // One withdraw question at a time, keyed by pupil; Cancel and Escape return focus to that pupil's Withdraw button.
  const [asking, setAsking] = useState(initialAsk), askFrom = useRef<HTMLElement | null>(null);
  if (!rows.length) return <p className="ops-muted">{ctx.copy.noPupils}</p>;
  return <ul className="admin-fees-pupils">{rows.map(({ pupil, roundCharge, sessionCharges }) => {
    const { copy, action } = ctx, pupilCharges = round.charges.filter(c => c.student_id === pupil.student_id);
    return <li key={pupil.student_id} tabIndex={-1}>
      <div className="admin-fees-head">
        <strong>{pupil.display_name}</strong>
        <span className="admin-fees-chip" data-choice={String(pupil.choice)}>{pupil.choice === true ? copy.choiceYes : pupil.choice === false ? copy.choiceNo : copy.choiceNone}</span>
      </div>
      {pupil.choice === null ? <ChoiceForm studentId={pupil.student_id} ctx={ctx} />
        : <button type="button" className="danger" disabled={action.busy} aria-expanded={asking === pupil.student_id} onClick={event => {
          askFrom.current = event.currentTarget; setAsking(pupil.student_id);
        }}>{copy.withdraw}</button>}
      {/* Withdrawing deletes the pupil's charges and money received (41h), so it asks first, inside the row. */}
      {pupil.choice !== null && asking === pupil.student_id && <InlineAsk text={copy.withdrawConfirm(pupil.display_name)} ok={copy.withdraw} cancel={copy.cancel} danger busy={action.busy}
        // The ask and then the Withdraw button go away, so focus waits on the row (it keeps its key) instead of dropping to the page.
        // A second press while a save is on its way does nothing (the Withdraw button is disabled then, the ask is not).
        onOk={() => { if (action.busy) return; askFrom.current?.closest('li')?.focus(); setAsking(null); void action.run(write('withdraw_fee_choice', { p_student: pupil.student_id }), copy.withdrawn, ctx.failure); }}
        onCancel={() => { setAsking(null); askFrom.current?.focus(); }} />}
      {pupil.choice === false && <p className="ops-muted">{copy.noAfterNo}</p>}
      {pupil.choice === true && <>
        {roundCharge && <ChargeCard key={roundCharge.chain_id} chain={roundCharge} label={feeTargetLabel(roundCharge, ctx)} pupilCharges={pupilCharges} ctx={ctx} />}
        <RaiseForm key={`${classId}/${roundNumber}/${pupil.student_id}`} studentId={pupil.student_id} classId={classId} roundNumber={roundNumber}
          roundCharge={roundCharge} sessionCharges={sessionCharges} fee={round} ctx={ctx} />
      </>}
      {sessionCharges.map(chain => <ChargeCard key={chain.chain_id} chain={chain} label={feeTargetLabel(chain, ctx)} pupilCharges={pupilCharges} ctx={ctx} />)}
    </li>;
  })}</ul>;
}

function ChoiceForm({ studentId, ctx }: { studentId: string; ctx: Ctx }) {
  const { copy, action, data, setup } = ctx, [open, setOpen] = useState(false);
  const guardians = useQuery({ queryKey: ['fee-guardians', ctx.org, studentId], enabled: open, queryFn: async () => {
    const result = await (await getSupabaseClient()).from('guardian_links').select('guardian_id').eq('org_id', ctx.org).eq('student_id', studentId).not('verified_at', 'is', null);
    if (result.error) throw result.error;
    return result.data.map(row => row.guardian_id as string);
  } });
  if (!open) return <button type="button" onClick={() => setOpen(true)}>{copy.recordChoice}</button>;
  if (guardians.isError) return <LoadError copy={copy} retry={() => void guardians.refetch()} />;
  if (!guardians.data) return <p role="status">{copy.loading}</p>;
  if (!guardians.data.length) return <p className="ops-muted">{copy.noGuardian}</p>;
  return <form className="admin-fees-form" onSubmit={event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void action.run(write('record_fee_choice', { p_student: studentId, p_guardian: form.get('guardian'), p_choice: form.get('answer') === 'yes', p_version: form.get('notice') }),
      copy.choiceSaved, ctx.failure);
  }}>
    <label>{copy.guardianLabel}<select name="guardian" required>{guardians.data.map(g => <option key={g} value={g}>{data.profiles.find(p => p.id === g)?.display_name ?? g}</option>)}</select></label>
    {/* 41d: the answer is never preselected. */}
    <fieldset><legend>{copy.answerLegend}</legend>
      <label><input type="radio" name="answer" value="yes" required />{copy.yes}</label>
      <label><input type="radio" name="answer" value="no" />{copy.no}</label>
    </fieldset>
    <label>{copy.noticeLabel}<select name="notice" required>{setup.notices.map(v => <option key={v} value={v}>{v}</option>)}</select></label>
    <button type="submit" className="primary" disabled={action.busy}>{copy.save}</button>
    <button type="button" className="admin-fees-quiet" onClick={() => setOpen(false)}>{copy.cancel}</button>
  </form>;
}

/** Used by both the pupil list and the unpaid list; a meeting never masquerades as a round charge. */
export function feeTargetLabel(chain: Pick<FeeChain, 'class_id' | 'round_number' | 'session_id'>, ctx: Pick<Ctx, 'data' | 'locale' | 'copy'>): string {
  const { data, locale, copy } = ctx, classroom = className(data, chain.class_id);
  if (!chain.session_id) return `${classroom} · ${copy.roundCharge} · ${copy.round(chain.round_number!)}`;
  const session = data.sessions.find(s => s.id === chain.session_id && s.class_id === chain.class_id);
  const when = session && typeof session.starts_at === 'string' && typeof session.ends_at === 'string'
    ? feeMeetingTime(session.starts_at, session.ends_at, locale) : null;
  const round = session && Number.isInteger(session.round_number) ? ` · ${copy.round(session.round_number)}` : '';
  const kind = session && (['private', 'intro', 'makeup'] as unknown[]).includes(session.kind) ? ` · ${copy.meetingKinds[session.kind as FeeMeetingKind]}` : '';
  return `${classroom}${round} · ${copy.meetingCharge}${kind} · ${when ? `${when} (${copy.bangkokTime})` : copy.meetingUnavailable}`;
}

export function RaiseForm({ studentId, classId, roundNumber, roundCharge, sessionCharges, fee, ctx }: {
  studentId: string; classId: string; roundNumber: number; roundCharge: FeeChain | null; sessionCharges: FeeChain[];
  fee?: Pick<FeeRound, 'decisions' | 'linked'>; ctx: Ctx;
}) {
  const { copy, action, setup, data } = ctx, id = useId();
  const [target, setTarget] = useState(''), [discount, setDiscount] = useState('');
  const [pending, setPending] = useState(false), [error, setError] = useState('');
  const [saved, setSaved] = useState<string[]>([]);
  const inFlight = useRef(false), operations = useRef(new Map<string, string>());
  const meetings = feeMeetings(classId, roundNumber, studentId, data, sessionCharges, fee).filter(s => !saved.includes(s.id));
  const canRound = !roundCharge && !saved.includes('round');
  const validTarget = target === 'round' ? canRound : meetings.some(s => s.id === target);
  const busy = action.busy || pending;
  const targetLabel = target ? feeTargetLabel({ class_id: classId, round_number: target === 'round' ? roundNumber : null, session_id: target === 'round' ? null : target }, ctx) : '';
  if (!canRound && !meetings.length) return <p className="ops-muted">{copy.noMeetings}</p>;
  return <form className="admin-fees-form admin-fees-raise" aria-busy={pending} onSubmit={async event => {
    event.preventDefault();
    if (inFlight.current || busy) return;
    if (!validTarget) { setError(copy.targetChanged); return; }
    // The server replays by operation UUID, not payload: never reuse it for another intent.
    const intent = JSON.stringify([studentId, classId, roundNumber, target, discount]);
    let operation = operations.current.get(intent);
    if (!operation) { operation = crypto.randomUUID(); operations.current.set(intent, operation); }
    inFlight.current = true; setPending(true); setError('');
    let failure = copy.saveError;
    try {
      const ok = await action.run(write('raise_fee_charge', { p_student: studentId, p_class: classId,
        p_round: target === 'round' ? roundNumber : null, p_session: target === 'round' ? null : target,
        p_discount: discount || null, p_operation: operation }), copy.savedTarget(targetLabel), {
        ...ctx.failure, showFailureMessage: false,
        failureMessage: reason => { const key = feeErrorKey(reason); failure = key ? copy.errors[key] : copy.saveError; return failure; },
      });
      if (ok) { setSaved(previous => [...previous, target]); setTarget(''); setDiscount(''); }
      else setError(failure);
    } catch { setError(failure); }
    finally { inFlight.current = false; setPending(false); }
  }}>
    <p id={`${id}-help`} className="ops-muted">{copy.meetingHelp}</p>
    <label className="admin-fees-target">{copy.targetLabel}<select name="target" value={target} required disabled={busy}
      aria-describedby={`${id}-help${error ? ` ${id}-error` : ''}`} aria-invalid={!!error}
      onChange={event => { if (!inFlight.current && !busy) { setTarget(event.target.value); setError(''); } }}>
      <option value="" disabled>{copy.choose}</option>
      {canRound && <option value="round">{copy.roundCharge} · {copy.round(roundNumber)}</option>}
      {meetings.map(s => <option key={s.id} value={s.id}>{copy.meetingKinds[s.kind]} · {feeMeetingTime(s.startsAt, s.endsAt, ctx.locale)}</option>)}
    </select></label>
    {target && <p className="admin-fees-target-summary">{targetLabel}</p>}
    <label>{copy.discountLabel}<select name="discount" value={discount} disabled={busy} onChange={event => {
      if (!inFlight.current && !busy) { setDiscount(event.target.value); setError(''); }
    }}><option value="">{copy.noDiscount}</option>
      {setup.discounts.map(code => <option key={code} value={code}>{code}</option>)}</select></label>
    <button type="submit" disabled={busy || !validTarget}>{pending ? copy.saving : target && target !== 'round' ? copy.raiseMeeting : copy.raise}</button>
    {error && <FormError id={`${id}-error`} text={error} />}
  </form>;
}

/** A refusal or a lost answer inside a fee form: a boxed alert with an icon, on its own line under the form's buttons. */
function FormError({ id, text }: { id: string; text: string }) {
  return <p id={id} className="admin-fees-form-error" role="alert"><AlertCircle aria-hidden="true" size={18} /><span>{text}</span></p>;
}

function ChargeCard({ chain, label, pupilCharges = [chain], ctx }: { chain: FeeChain; label: string; pupilCharges?: FeeChain[]; ctx: Ctx }) {
  const { copy, locale, action, canCorrect } = ctx, [receiving, setReceiving] = useState(false), id = useId();
  // Not in the form: a save whose answer was lost must replay under the same UUID after Cancel and reopen, and after the
  // round list was reloaded or failed to reload. The workspace keeps the map; this card's own is only a fallback.
  const own = useRef(new Map<string, string>()), operations = ctx.receiptOps ?? own.current;
  const reversed = reversedIds(chain.receipts), money = (value: number) => feeMoney(value, locale);
  const slipIds = chain.receipts.flatMap(r => r.slip_id && !r.reverses && !reversed.has(r.id) ? [r.slip_id] : []);
  return <div className="admin-fees-charge">
    <div className="admin-fees-head">
      <span data-session={chain.session_id ?? undefined}>{label}{chain.discount_code ? ` · ${copy.discount(chain.discount_code)}` : ''}</span>
      <span className="admin-fees-chip" data-state={chain.state}>{copy.state[chain.state]}</span>
    </div>
    <dl className="admin-fees-sums">
      <div><dt>{copy.amount}</dt><dd>{money(chain.amount)}</dd></div>
      <div><dt>{copy.received}</dt><dd>{money(chain.received)}</dd></div>
      <div><dt>{copy.due}</dt><dd>{money(chain.due)}</dd></div>
    </dl>
    {/* A visible heading: the lost-save alert sends the admin to "Money received" by name. */}
    {chain.receipts.length > 0 && <>
      <h4 id={`${id}-receipts`} className="admin-fees-receipts-title">{copy.receipts}</h4>
      <ul className="admin-fees-receipts" aria-labelledby={`${id}-receipts`}>
        {chain.receipts.map(receipt => <ReceiptRow key={receipt.id} receipt={receipt} reversed={reversed.has(receipt.id)} classId={chain.class_id} ctx={ctx} />)}
      </ul>
    </>}
    {/* The form sits above the action row, so its alerts never land beside Void charge. */}
    {chain.status === 'open' && receiving && <ReceiptForm chain={chain} label={label} pupilCharges={pupilCharges} operations={operations}
      done={() => setReceiving(false)} ctx={ctx} />}
    <div className="admin-fees-actions">
      {chain.status === 'open' && !receiving && <button type="button" onClick={() => { action.clear(); setReceiving(true); }}>{copy.recordReceipt}</button>}
      {slipIds.length > 0 && <CheckSlipsButton classId={chain.class_id} slipIds={slipIds} ctx={ctx} />}
      {canCorrect && <ReviseButton key={chain.id} chain={chain} ctx={ctx} busy={action.busy} />}
    </div>
  </div>;
}

function ReviseButton({ chain, ctx, busy }: { chain: FeeChain; ctx: Ctx; busy: boolean }) {
  const [operation] = useState(() => crypto.randomUUID()), voiding = chain.status === 'open';
  // The current discount is passed back: a null discount would remove it.
  return <button type="button" className="admin-fees-quiet" disabled={busy} onClick={() => void ctx.action.run(write('revise_fee_charge',
    { p_charge: chain.chain_id, p_status: voiding ? 'void' : 'open', p_discount: chain.discount_code, p_operation: operation }), ctx.copy.chargeChanged, ctx.failure)}>
    {voiding ? ctx.copy.voidCharge : ctx.copy.reopen}</button>;
}

/**
 * Money received on one charge, typed by hand or taken from an accepted slip (A3). Accepting a slip never records money:
 * this form does, separately, so a failed save is retried here without accepting the slip again. The source is never
 * preselected; a slip fills amount and date only from a valid check, and the admin can still change both before saving.
 */
export function ReceiptForm({ chain, label, pupilCharges, operations: kept, done, ctx }: {
  chain: FeeChain; label: string; pupilCharges: FeeChain[]; operations?: Map<string, string>; done: () => void; ctx: Ctx;
}) {
  const { copy, action, setup, data, locale } = ctx, id = useId(), today = bangkokToday();
  const [source, setSource] = useState<'' | 'manual' | 'slip'>(''), [slipId, setSlipId] = useState('');
  const [amount, setAmount] = useState(''), [date, setDate] = useState(''), [method, setMethod] = useState(setup.method[0] ?? '');
  const [pending, setPending] = useState(false), [error, setError] = useState('');
  const inFlight = useRef(false), own = useRef(new Map<string, string>()), operations = kept ?? own.current;
  const slips = useQuery({ ...slipQuery(ctx, chain.class_id), enabled: source === 'slip' });
  const choices = slips.data ? feeSlipChoices(chain, slips.data, data.sessions, pupilCharges) : [];
  const slip = choices.find(s => s.id === slipId) ?? null, filled = slip ? feeSlipDefaults(slip, today) : null;
  const busy = action.busy || pending, locked = () => inFlight.current || busy;
  const edit = (apply: () => void) => { if (!locked()) { apply(); setError(''); } };
  // Picking a source or a slip grows the form under the sticky page status; an old status there would cover the new fields.
  const pickSource = (next: 'manual' | 'slip') => edit(() => {
    action.clear(); setSource(next); setSlipId('');
    setAmount(next === 'manual' && chain.due > 0 ? chain.due.toFixed(2) : ''); setDate(next === 'manual' ? today : '');
  });
  const pickSlip = (next: string) => edit(() => {
    const picked = choices.find(s => s.id === next), defaults = picked ? feeSlipDefaults(picked, today) : { amount: '', date: '' };
    action.clear(); setSlipId(next); setAmount(defaults.amount); setDate(defaults.date);
  });
  // The native date field follows the browser's own format (often mm/dd/yyyy); the day is also shown in words, as in the rows.
  const day = feeDay(date.trim(), locale);
  const described = (...ids: string[]) => [...ids, ...(error ? [`${id}-error`] : [])].join(' ') || undefined;
  const ready = source === 'manual' || (source === 'slip' && !!slip);
  // Only a refusal about a value marks that field invalid; a lost answer must not push the admin to change correct values.
  const badValue = error === copy.errors.invalidReceipt;
  const badSlip = error === copy.errors.slipNotUsable || error === copy.errors.slipUsed || error === copy.slipChanged;
  const slipHelp = source === 'slip' ? [`${id}-slip-help`] : [];
  // A lost answer whose save did commit: the reload puts the slip on a receipt, so Save is off and "save again" would be
  // wrong. The admin is sent to the money received list instead.
  const slipRecorded = source === 'slip' && !!slipId && !slip && pupilCharges.some(c => c.receipts.some(r => r.slip_id === slipId));
  const shownError = error === copy.receiptSaveError && slipRecorded ? copy.receiptSlipRecorded : error;
  return <form className="admin-fees-form admin-fees-receive" aria-busy={pending} aria-labelledby={`${id}-for`} onSubmit={async event => {
    event.preventDefault();
    if (locked() || !source) return;
    if (source === 'slip' && !slip) { setError(copy.slipChanged); return; }
    // The server replays by operation UUID, not payload: one UUID per intent, the same one again for a retry of it.
    // The amount is keyed in satang and the date trimmed, so "10", "10.0" and "10.00" are one intent, not three saves.
    const typed = amount.trim(), day = date.trim();
    const satang = /^\d+(\.\d{1,2})?$/.test(typed) ? Math.round(Number(typed) * 100) : typed;
    const intent = JSON.stringify([chain.chain_id, source, source === 'slip' ? slipId : null, satang, day, method]);
    let operation = operations.get(intent);
    if (!operation) { operation = crypto.randomUUID(); operations.set(intent, operation); }
    inFlight.current = true; setPending(true); setError('');
    let failure = copy.receiptSaveError;
    try {
      // The amount goes as typed text, so numeric keeps it exactly; the slip goes only from the slip source.
      // A failure reloads the round: money that did reach the server shows, and its slip leaves the choices.
      const ok = await action.run(write('record_fee_receipt', { p_charge: chain.chain_id, p_amount: typed, p_received_on: day, p_method: method,
        p_slip: source === 'slip' ? slipId : null, p_operation: operation }), copy.receiptSaved, {
        ...ctx.failure, showFailureMessage: false, reloadOnFailure: true,
        failureMessage: reason => { const key = feeErrorKey(reason); failure = key ? copy.errors[key] : copy.receiptSaveError; return failure; },
      });
      // A confirmed save ends its intent: a second, real receipt with the same values is new money and needs a new UUID,
      // or the server would replay the first and record nothing. A failure keeps the UUID for the retry.
      if (ok) { operations.delete(intent); done(); return; }
      setError(failure);
    } catch { setError(failure); }
    finally { inFlight.current = false; setPending(false); }
  }}>
    <p id={`${id}-for`} className="admin-fees-target-summary">{copy.moneyFor(label)}</p>
    <fieldset disabled={busy}><legend>{copy.sourceLegend}</legend>
      <label><input type="radio" name={`${id}-source`} value="manual" required checked={source === 'manual'} onChange={() => pickSource('manual')} />{copy.sourceManual}</label>
      <label><input type="radio" name={`${id}-source`} value="slip" checked={source === 'slip'} onChange={() => pickSource('slip')} />{copy.sourceSlip}</label>
    </fieldset>
    {source === 'slip' && (slips.isError ? <LoadError copy={copy} error={slips.error} retry={() => void slips.refetch()} />
      : !slips.data ? <p role="status">{copy.loading}</p>
      : <div className="admin-fees-slip">
          {choices.length ? <label className="admin-fees-target">{copy.slipLabel}<select name="slip" value={slipId} required disabled={busy}
            aria-describedby={described(`${id}-slip-help`)} aria-invalid={badSlip} onChange={event => pickSlip(event.target.value)}>
            <option value="" disabled>{copy.choose}</option>
            {/* A slip a save is still using stays listed until the save ends; the submit refuses it if it went away. */}
            {slipId && !slip && <option value={slipId} disabled>{copy.slipChanged}</option>}
            {choices.map(s => <option key={s.id} value={s.id}>{copy.slipOption(feeDate(s.uploaded_at, locale) ?? '—',
              s.check && typeof s.check.amount === 'number' ? feeMoney(s.check.amount, locale) : null)}</option>)}
          </select></label> : <p className="ops-muted">{copy.noSlips}</p>}
          <button type="button" className="admin-fees-quiet" disabled={busy || slips.isFetching} onClick={() => void slips.refetch()}>{copy.reloadSlips}</button>
          {/* Polite: the notes change after a pick while focus stays on the slip list, so they are read out. */}
          <div id={`${id}-slip-help`} className="admin-fees-slip-notes" aria-live="polite">
            {filled && <p className="ops-muted">{filled.amount && filled.date ? copy.slipFilled : copy.slipTypeIt}</p>}
            {slip?.check?.amount_match === false && <p className="admin-fees-warn">{copy.slipAmountDiffers}</p>}
            {slip?.check?.receiver_match === false && <p className="admin-fees-warn">{copy.slipOtherReceiver}</p>}
            {slip?.check?.reused_of && <p className="admin-fees-warn">{copy.slipReused}</p>}
          </div>
        </div>)}
    {ready && <>
      <label>{copy.amount}<input name="amount" inputMode="decimal" required pattern="\d+(\.\d{1,2})?" value={amount} disabled={busy}
        aria-describedby={described(...slipHelp)} aria-invalid={badValue} onChange={event => edit(() => setAmount(event.target.value))} autoComplete="off" /></label>
      <div className="admin-fees-date">
        <label>{copy.dateLabel}<input type="date" name="date" required min="2020-01-01" max={today} value={date} disabled={busy}
          lang={locale === 'th' ? 'th-TH' : 'en-GB'} aria-describedby={described(...(day ? [`${id}-day`] : []))} aria-invalid={badValue}
          onChange={event => edit(() => setDate(event.target.value))} /></label>
        {day && <time id={`${id}-day`} dateTime={date.trim()}>{day}</time>}
      </div>
      <label>{copy.methodLabel}<select name="method" required value={method} disabled={busy} aria-describedby={described()}
        onChange={event => edit(() => setMethod(event.target.value))}>
        {setup.method.map(code => <option key={code} value={code}>{copy.methodNames[code] ?? code}</option>)}</select></label>
    </>}
    <button type="submit" className="primary" disabled={busy || !ready}>{pending ? copy.saving : copy.save}</button>
    <button type="button" className="admin-fees-quiet" disabled={pending} onClick={done}>{copy.cancel}</button>
    {error && <FormError id={`${id}-error`} text={shownError} />}
  </form>;
}

/** Loads the class's slips on request, so each receipt taken from a slip can show whether that slip was rejected since. */
function CheckSlipsButton({ classId, slipIds, ctx }: { classId: string; slipIds: string[]; ctx: Ctx }) {
  const slips = useQuery({ ...slipQuery(ctx, classId), enabled: false }), [checked, setChecked] = useState(false);
  const list = slips.data, rejected = list ? slipIds.filter(id => list.find(s => s.id === id)?.status === 'rejected').length : 0;
  const result = checked && !slips.isFetching && !slips.isError && list ? ctx.copy.slipsChecked(rejected) : '';
  // A failed load must never read as "all fine": it shows the load error and its retry instead of the result.
  // The status stays mounted, so its later text is announced.
  return <>
    <button type="button" className="admin-fees-quiet" disabled={slips.isFetching} onClick={() => { setChecked(true); void slips.refetch(); }}>
      {slips.isFetching ? ctx.copy.loading : ctx.copy.checkSlips}</button>
    <span role="status" className={result ? rejected ? 'admin-fees-warn' : 'ops-muted' : undefined}>{result}</span>
    {checked && !slips.isFetching && slips.isError && <LoadError copy={ctx.copy} error={slips.error} retry={() => void slips.refetch()} />}
  </>;
}

/** Reads only slips already loaded; a rejection after the money was recorded never changes the money (correction is Reverse). */
function SlipNote({ slipId, classId, ctx }: { slipId: string; classId: string; ctx: Ctx }) {
  const slips = useQuery({ ...slipQuery(ctx, classId), enabled: false });
  const rejected = slips.data?.find(s => s.id === slipId)?.status === 'rejected';
  return <>
    <span className="admin-fees-chip">{ctx.copy.fromSlip}</span>
    {rejected && <span className="admin-fees-chip admin-fees-warn">{ctx.copy.slipNowRejected}</span>}
  </>;
}

function ReceiptRow({ receipt, reversed, classId, ctx }: { receipt: FeeReceipt; reversed: boolean; classId: string; ctx: Ctx }) {
  const { copy, locale, canCorrect } = ctx, [mode, setMode] = useState<'reverse' | 'check' | null>(null);
  const isReversal = !!receipt.reverses;
  return <li>
    <span className="admin-fees-receipt">
      <span className="admin-fees-money">{isReversal ? '−' : ''}{feeMoney(receipt.amount, locale)}</span>
      {receipt.received_on && <time dateTime={receipt.received_on}>{feeDay(receipt.received_on, locale) ?? receipt.received_on}</time>}
      {receipt.method && <span>{copy.methodNames[receipt.method] ?? receipt.method}</span>}
      {!receipt.slip_id && !isReversal && <span className="admin-fees-chip">{copy.sourceManual}</span>}
      {receipt.slip_id && (isReversal || reversed ? <span className="admin-fees-chip">{copy.fromSlip}</span>
        : <SlipNote slipId={receipt.slip_id} classId={classId} ctx={ctx} />)}
      {isReversal && <span className="admin-fees-chip">{copy.reversal}{receipt.reason ? ` · ${receipt.reason}` : ''}</span>}
      {reversed && <span className="admin-fees-chip">{copy.reversed}</span>}
      {receipt.check_result && <span className="admin-fees-chip">{receipt.check_result === 'matched' ? copy.matched : copy.differs(receipt.check_reason ?? '')}</span>}
    </span>
    {canCorrect && !isReversal && !reversed && (mode === 'reverse' ? <ReverseForm receipt={receipt} done={() => setMode(null)} ctx={ctx} />
      : mode === 'check' ? <CheckForm receipt={receipt} done={() => setMode(null)} ctx={ctx} />
      : <span className="admin-fees-actions">
        <button type="button" className="admin-fees-quiet" onClick={() => setMode('reverse')}>{copy.reverse}</button>
        {!receipt.check_result && <button type="button" className="admin-fees-quiet" onClick={() => setMode('check')}>{copy.check}</button>}
      </span>)}
  </li>;
}

function ReverseForm({ receipt, done, ctx }: { receipt: FeeReceipt; done: () => void; ctx: Ctx }) {
  const { copy, action, setup } = ctx, [operation] = useState(() => crypto.randomUUID());
  return <form className="admin-fees-form" onSubmit={event => {
    event.preventDefault();
    void action.run(write('reverse_fee_receipt', { p_receipt: receipt.id, p_reason: new FormData(event.currentTarget).get('reason'), p_operation: operation }),
      copy.reverseSaved, ctx.failure).then(ok => { if (ok) done(); });
  }}>
    <label>{copy.reasonLabel}<select name="reason" required>{setup.reversal.map(code => <option key={code} value={code}>{code}</option>)}</select></label>
    <button type="submit" disabled={action.busy}>{copy.reverse}</button>
    <button type="button" className="admin-fees-quiet" onClick={done}>{copy.cancel}</button>
  </form>;
}

function CheckForm({ receipt, done, ctx }: { receipt: FeeReceipt; done: () => void; ctx: Ctx }) {
  const { copy, action, setup } = ctx, [result, setResult] = useState('');
  return <form className="admin-fees-form" onSubmit={event => {
    event.preventDefault();
    const reason = result === 'differs' ? new FormData(event.currentTarget).get('reason') : null;
    void action.run(write('reconcile_fee_receipt', { p_receipt: receipt.id, p_result: result, p_reason: reason }), copy.checkSaved, ctx.failure)
      .then(ok => { if (ok) done(); });
  }}>
    <fieldset><legend>{copy.resultLegend}</legend>
      <label><input type="radio" name="result" value="matched" required onChange={() => setResult('matched')} />{copy.resultMatched}</label>
      <label><input type="radio" name="result" value="differs" onChange={() => setResult('differs')} />{copy.resultDiffers}</label>
    </fieldset>
    {result === 'differs' && <label>{copy.reasonLabel}<select name="reason" required>{setup.differs.map(code => <option key={code} value={code}>{code}</option>)}</select></label>}
    <button type="submit" disabled={action.busy}>{copy.save}</button>
    <button type="button" className="admin-fees-quiet" onClick={done}>{copy.cancel}</button>
  </form>;
}
