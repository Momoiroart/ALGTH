import { useId, useRef, useState } from 'react';
import { Navigate } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthProvider';
import { getSupabaseClient } from '../../../lib/backend-client';
import { useOpsAction, useOpsData, type ActionOptions, type OpsData } from '../useOps';
import { useSharedAdminWorkspace } from './useAdminWorkspace';
import { bangkokToday, classRounds, feeErrorKey, feeMoney, reversedIds, roundRows, type FeeChain, type FeeReceipt, type FeeRound, type FeeSetup } from './feeModel';
import { classChoices } from './queueModel';
import { feesEn, feesTh } from './fees.i18n';
import { InlineAsk } from './InlineAsk';
import '../operations.css';
import '../calendar.css';
import './workspace.css';
import './class-page.css';
import './fees.css';

type Copy = typeof feesEn;
type Ctx = { copy: Copy; locale: 'en' | 'th'; setup: FeeSetup; canCorrect: boolean; data: OpsData; org: string;
  action: ReturnType<typeof useOpsAction>; failure: ActionOptions };

const read = async <T,>(name: string, args?: Record<string, unknown>) => {
  const { data, error } = await (await getSupabaseClient()).rpc(name, args);
  if (error) throw error;
  return data as T;
};
const write = (name: string, args: Record<string, unknown>) => async () => (await getSupabaseClient()).rpc(name, args);
// Each list call writes an audit row, so lists load on request only: never again on focus, a retry or a timer.
const onRequest = { staleTime: Infinity, refetchOnWindowFocus: false, retry: false } as const;
const className = (data: OpsData, id: string) => { const c = data.classes.find(x => x.id === id); return c ? String(c.code || c.name) : ''; };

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

function LoadError({ copy, error, retry }: { copy: Copy; error?: unknown; retry: () => void }) {
  const key = feeErrorKey(error);
  return <div role="alert"><p>{key ? copy.errors[key] : copy.loadError}</p><button type="button" onClick={retry}>{copy.retry}</button></div>;
}

function FeeWorkspace({ setup, canCorrect, copy }: { setup: FeeSetup; canCorrect: boolean; copy: Copy }) {
  const auth = useAuth(), uid = auth.session?.user.id, query = useOpsData(), client = useQueryClient(), id = useId();
  const [classId, setClassId] = useState(''), [round, setRound] = useState('');
  const [pick, setPick] = useState<{ classId: string; round: number } | null>(null);
  const [showOpen, setShowOpen] = useState(false);
  const roundList = useQuery({ queryKey: ['fee-round', uid, pick?.classId, pick?.round], enabled: !!pick, ...onRequest,
    queryFn: () => read<FeeRound>('list_fee_round', { p_class: pick!.classId, p_round: pick!.round }) });
  const openList = useQuery({ queryKey: ['fee-open', uid], enabled: showOpen, ...onRequest, queryFn: () => read<FeeChain[]>('list_open_fee_charges', {}) });
  // After a write, reload the lists on screen; other rounds seen before reload when shown again.
  const action = useOpsAction(() => Promise.all(['fee-round', 'fee-open'].map(key => client.invalidateQueries({ queryKey: [key, uid] }))));
  if (query.isError) return <LoadError copy={copy} retry={() => void query.refetch()} />;
  if (!query.data) return <p role="status">{copy.loading}</p>;
  const data = query.data, rounds = classId ? classRounds(classId, data) : [];
  const ctx: Ctx = { copy, locale: auth.locale === 'en' ? 'en' : 'th', setup, canCorrect, data, org: String(auth.profile?.org_id ?? ''), action,
    failure: { failureMessage: error => { const key = feeErrorKey(error); return key && copy.errors[key]; } } };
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
      {pick && (roundList.isError ? <LoadError copy={copy} error={roundList.error} retry={() => void roundList.refetch()} />
        : !roundList.data ? <p role="status">{copy.loading}</p>
        : <RoundList round={roundList.data} classId={pick.classId} roundNumber={pick.round} ctx={ctx} />)}
    </section>
    <section className="admin-fees-block" aria-labelledby={`${id}-open`}>
      <h2 id={`${id}-open`}>{copy.openTitle}</h2><p className="ops-muted">{copy.openHelp} {copy.auditNote}</p>
      {!showOpen ? <button type="button" onClick={() => setShowOpen(true)}>{copy.showOpen}</button>
        : openList.isError ? <LoadError copy={copy} error={openList.error} retry={() => void openList.refetch()} />
        : !openList.data ? <p role="status">{copy.loading}</p>
        : !openList.data.length ? <p className="ops-muted">{copy.openEmpty}</p>
        : <ul className="admin-fees-open">{openList.data.map(c => <li key={c.chain_id}>
            <span><strong>{c.display_name}</strong><small>{className(data, c.class_id)} · {c.round_number ? copy.round(c.round_number) : copy.meetingCharge}</small></span>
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
    const { copy, action } = ctx;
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
      {pupil.choice === true && (roundCharge ? <ChargeCard key={roundCharge.chain_id} chain={roundCharge} label={copy.roundCharge} ctx={ctx} />
        : <RaiseForm studentId={pupil.student_id} classId={classId} roundNumber={roundNumber} ctx={ctx} />)}
      {sessionCharges.map(chain => <ChargeCard key={chain.chain_id} chain={chain} label={copy.meetingCharge} ctx={ctx} />)}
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
    <button type="submit" disabled={action.busy}>{copy.save}</button>
    <button type="button" className="admin-fees-quiet" onClick={() => setOpen(false)}>{copy.cancel}</button>
  </form>;
}

function RaiseForm({ studentId, classId, roundNumber, ctx }: { studentId: string; classId: string; roundNumber: number; ctx: Ctx }) {
  const { copy, action, setup } = ctx, [operation] = useState(() => crypto.randomUUID());
  return <form className="admin-fees-form" onSubmit={event => {
    event.preventDefault();
    const discount = new FormData(event.currentTarget).get('discount') || null;
    void action.run(write('raise_fee_charge', { p_student: studentId, p_class: classId, p_round: roundNumber, p_session: null, p_discount: discount, p_operation: operation }),
      copy.raised, ctx.failure);
  }}>
    <span className="ops-muted">{copy.noCharge}</span>
    <label>{copy.discountLabel}<select name="discount" defaultValue=""><option value="">{copy.noDiscount}</option>
      {setup.discounts.map(code => <option key={code} value={code}>{code}</option>)}</select></label>
    <button type="submit" disabled={action.busy}>{copy.raise}</button>
  </form>;
}

function ChargeCard({ chain, label, ctx }: { chain: FeeChain; label: string; ctx: Ctx }) {
  const { copy, locale, action, canCorrect } = ctx, [receiving, setReceiving] = useState(false);
  const reversed = reversedIds(chain.receipts), money = (value: number) => feeMoney(value, locale);
  return <div className="admin-fees-charge">
    <div className="admin-fees-head">
      <span>{label}{chain.discount_code ? ` · ${copy.discount(chain.discount_code)}` : ''}</span>
      <span className="admin-fees-chip" data-state={chain.state}>{copy.state[chain.state]}</span>
    </div>
    <dl className="admin-fees-sums">
      <div><dt>{copy.amount}</dt><dd>{money(chain.amount)}</dd></div>
      <div><dt>{copy.received}</dt><dd>{money(chain.received)}</dd></div>
      <div><dt>{copy.due}</dt><dd>{money(chain.due)}</dd></div>
    </dl>
    {chain.receipts.length > 0 && <ul className="admin-fees-receipts" aria-label={copy.receipts}>
      {chain.receipts.map(receipt => <ReceiptRow key={receipt.id} receipt={receipt} reversed={reversed.has(receipt.id)} ctx={ctx} />)}
    </ul>}
    <div className="admin-fees-actions">
      {chain.status === 'open' && (receiving ? <ReceiptForm chain={chain} done={() => setReceiving(false)} ctx={ctx} />
        : <button type="button" onClick={() => setReceiving(true)}>{copy.recordReceipt}</button>)}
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

function ReceiptForm({ chain, done, ctx }: { chain: FeeChain; done: () => void; ctx: Ctx }) {
  const { copy, action, setup } = ctx, [operation] = useState(() => crypto.randomUUID()), today = bangkokToday();
  return <form className="admin-fees-form" onSubmit={event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    // The amount goes as typed text, so numeric keeps it exactly.
    void action.run(write('record_fee_receipt', { p_charge: chain.chain_id, p_amount: form.get('amount'), p_received_on: form.get('date'), p_method: form.get('method'),
      p_slip: null, p_operation: operation }), copy.receiptSaved, ctx.failure).then(ok => { if (ok) done(); });
  }}>
    <label>{copy.amount}<input name="amount" inputMode="decimal" required pattern="\d+(\.\d{1,2})?"
      defaultValue={chain.due > 0 ? chain.due.toFixed(2) : ''} autoComplete="off" /></label>
    <label>{copy.dateLabel}<input type="date" name="date" required min="2020-01-01" max={today} defaultValue={today} /></label>
    <label>{copy.methodLabel}<select name="method" required>{setup.method.map(code => <option key={code} value={code}>{code}</option>)}</select></label>
    <button type="submit" disabled={action.busy}>{copy.save}</button>
    <button type="button" className="admin-fees-quiet" onClick={done}>{copy.cancel}</button>
  </form>;
}

function ReceiptRow({ receipt, reversed, ctx }: { receipt: FeeReceipt; reversed: boolean; ctx: Ctx }) {
  const { copy, locale, canCorrect } = ctx, [mode, setMode] = useState<'reverse' | 'check' | null>(null);
  const isReversal = !!receipt.reverses;
  return <li>
    <span className="admin-fees-receipt">
      <span className="admin-fees-money">{isReversal ? '−' : ''}{feeMoney(receipt.amount, locale)}</span>
      {receipt.received_on && <span>{receipt.received_on}</span>}
      {receipt.method && <span>{receipt.method}</span>}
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
