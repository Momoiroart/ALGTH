import { dom, resetDom, removeDom, elementsIn, reactProps } from '../payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { readFileSync } from 'node:fs';
import { feeTargetLabel, HeldMeetings, RaiseForm, ReceiptForm, RoundList, SelectedRound } from './AdminFees';
import { bangkokToday, type FeeChain, type FeeSlip } from './feeModel';
import type { useOpsAction } from '../useOps';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('../../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc }) }));
afterAll(removeDom);
import { feesEn, feesTh } from './fees.i18n';

const round = { pupils: [{ student_id: 's1', display_name: 'Synthetic Pupil A', choice: false }, { student_id: 's2', display_name: 'Synthetic Pupil B', choice: false }], charges: [] };
const render = (initialAsk: string | null, copy: typeof feesEn = feesEn) => renderToStaticMarkup(createElement(RoundList, {
  round, classId: 'c1', roundNumber: 1, initialAsk,
  ctx: { copy, action: { busy: false, message: '', run: vi.fn(), clear: vi.fn() } } as never,
}));

describe('Y1: Fees Withdraw asks inside the row', () => {
  it('shows no question until Withdraw is pressed', () => {
    const html = render(null);
    expect(html).not.toContain('admin-inline-ask');
    expect(html.match(/aria-expanded="false"/g)).toHaveLength(2);
  });

  it('asks only in the chosen pupil row, with Withdraw and Cancel', () => {
    const html = render('s2');
    const [first, second] = html.split('</li>');
    expect(first).not.toContain('admin-inline-ask');
    expect(second).toContain('aria-expanded="true"');
    expect(second).toContain(`">${feesEn.withdrawConfirm('Synthetic Pupil B').replace("'", '&#x27;')}</p>`);
    expect(second).toMatch(new RegExp(`<button type="submit" class="danger" aria-describedby="[^"]+">${feesEn.withdraw}</button><button type="button" aria-describedby="[^"]+">${feesEn.cancel}</button>`));
    // After Withdraw, focus moves to the row so a keyboard user keeps their place while the row reloads.
    expect(html.match(/<li tabindex="-1">/g)).toHaveLength(2);
  });

  it('asks in Thai too', () => {
    const html = render('s1', feesTh);
    expect(html).toContain(feesTh.withdrawConfirm('Synthetic Pupil A'));
    expect(html).toContain(`>${feesTh.cancel}</button>`);
  });

  it('no longer uses the browser confirm', () => {
    expect(readFileSync(new URL('./AdminFees.tsx', import.meta.url), 'utf8')).not.toContain('window.confirm');
  });
});

describe('O32: Withdraw is a danger action', () => {
  it('is red and warns that it clears every class of the pupil', () => {
    expect(render(null)).toMatch(/<button type="button" class="danger"[^>]*>Withdraw choice</);
    expect(feesEn.withdrawConfirm('Synthetic Pupil B')).toContain('in all their classes');
    expect(feesTh.withdrawConfirm('Synthetic Pupil B')).toContain('ทั้งหมดของนักเรียนคนนี้');
  });
  it('a second OK while a withdraw is on its way does nothing', async () => {
    for (const busy of [true, false]) {
      const run = vi.fn(async () => {}), root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
      await act(async () => { root.render(createElement(RoundList, { round, classId: 'c1', roundNumber: 1, initialAsk: 's2', ctx: { copy: feesEn, action: { busy, message: '', run, clear: vi.fn() } } as never })); });
      const form = elementsIn(dom.document.body).find(element => element.tagName === 'FORM') ?? null;
      // While busy the danger OK looks held (aria-disabled), not a live red button that does nothing.
      const ok = elementsIn(dom.document.body).find(element => element.tagName === 'BUTTON' && element.getAttribute('type') === 'submit');
      expect(ok?.getAttribute('aria-disabled') ?? null, String(busy)).toBe(busy ? 'true' : null);
      await act(async () => { reactProps(form).onSubmit({ preventDefault() {} }); });
      expect(run, String(busy)).toHaveBeenCalledTimes(busy ? 0 : 1);
      await act(async () => root.unmount()); resetDom();
    }
  });
});

const session = { id: 'meeting-a', class_id: 'c1', round_number: 1, kind: 'private', status: 'scheduled', starts_at: '2026-11-09T02:00:00Z', ends_at: '2026-11-09T03:00:00Z' };
const charge = (over: Partial<FeeChain> = {}): FeeChain => ({ id: 'charge', chain_id: 'charge', student_id: 's1', class_id: 'c1', round_number: 1,
  session_id: null, revision: 1, status: 'open', amount: 10, discount_code: null, received: 0, due: 10, state: 'unpaid', receipts: [], ...over });
const feeContext = (locale: 'en' | 'th' = 'en') => ({ copy: locale === 'en' ? feesEn : feesTh, locale,
  setup: { method: [], reversal: [], differs: [], notices: [], discounts: ['DEMO'] }, org: 'org', canCorrect: false,
  data: { classes: [{ id: 'c1', code: 'DEMO-1' }], sessions: [session, { ...session, id: 'meeting-b', kind: 'intro', starts_at: '2026-11-09T04:00:00Z', ends_at: '2026-11-09T05:00:00Z' }], teaching_logs: [] },
  action: { busy: false, message: '', run: vi.fn<ReturnType<typeof useOpsAction>['run']>(async () => false), clear: vi.fn() }, failure: {} });

describe('A2a: private/intro existing-round target and safe saves', () => {
  let root: Root | undefined;
  afterEach(async () => { await act(async () => root?.unmount()); root = undefined; resetDom(); rpc.mockReset(); });
  const elements = () => elementsIn(dom.document.body);
  const control = (name: string) => elements().find(e => (e.tagName === 'SELECT' || e.tagName === 'INPUT') && reactProps(e).name === name) ?? null;
  const form = () => elements().find(e => e.tagName === 'FORM') ?? null;
  const change = async (name: string, value: string) => act(async () => reactProps(control(name)).onChange({ target: { value } }));
  const submit = async () => act(async () => { await reactProps(form()).onSubmit({ preventDefault() {} }); });
  async function mount(ctx = feeContext(), roundCharge: FeeChain | null = null, sessionCharges: FeeChain[] = [], key = 'range') {
    root ??= createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    await act(async () => root!.render(createElement(RaiseForm, { key, studentId: 's1', classId: 'c1', roundNumber: 1, roundCharge, sessionCharges, ctx: ctx as never })));
  }
  function wire(ctx: ReturnType<typeof feeContext>) {
    ctx.action.run.mockImplementation(async (...args: unknown[]) => {
      const [write, , options] = args as [() => Promise<{ error: unknown }>, string, { failureMessage: (error: unknown) => string; reloadOnFailure?: boolean }];
      const result = await write();
      // Same order as runAction: the message first, then reloadOnFailure.
      if (result.error) { options.failureMessage(result.error); return false; }
      return true;
    });
    return ctx;
  }

  it.each(['en', 'th'] as const)('labels actual meeting targets in %s, including an unavailable-details fallback', locale => {
    const ctx = feeContext(locale), label = feeTargetLabel(charge({ session_id: session.id, round_number: null }), ctx as never);
    expect(label).toContain('DEMO-1'); expect(label).toContain(ctx.copy.round(1));
    expect(label).toContain(ctx.copy.meetingCharge); expect(label).toContain(ctx.copy.meetingKinds.private);
    expect(label).toContain(locale === 'en' ? '9 November 2026 · 09:00–10:00' : '9 พฤศจิกายน 2569 · 09:00–10:00');
    expect(label).toContain(ctx.copy.bangkokTime);
    const missing = feeTargetLabel(charge({ session_id: 'missing-uuid', round_number: null }), ctx as never);
    expect(missing).toContain(ctx.copy.meetingUnavailable); expect(missing).not.toContain('missing-uuid');
  });

  it('keeps an unlisted meeting id out of visible text, only in a data attribute', () => {
    const html = renderToStaticMarkup(createElement(RoundList, { round: { pupils: [{ student_id: 's1', display_name: 'Synthetic Pupil', choice: false }],
      charges: [charge({ id: 'gone', chain_id: 'gone', session_id: 'gone-uuid', round_number: null })] }, classId: 'c1', roundNumber: 1, ctx: feeContext() as never }));
    expect(html).toContain('data-session="gone-uuid"'); expect(html.replace(/data-session="[^"]*"/g, '')).not.toContain('gone-uuid');
    expect(html).toContain(feesEn.meetingUnavailable);
  });

  it('shows no empty-meetings line while the round charge can still be raised', async () => {
    const ctx = feeContext(); ctx.data.sessions = [];
    await mount(ctx);
    expect(form()).not.toBeNull(); expect(dom.document.body.textContent).not.toContain(feesEn.noMeetings);
    expect(elementsIn(control('target')!).filter(e => e.tagName === 'OPTION').map(e => reactProps(e).value)).toEqual(['', 'round']);
  });

  it('requires an explicit target, keeps both paths and exposes no typed amount', async () => {
    await mount();
    expect(reactProps(control('target')).value).toBe('');
    expect(elements().find(e => e.tagName === 'BUTTON')?.hasAttribute('disabled')).toBe(true);
    expect(control('amount')).toBeNull();
    expect(elements().filter(e => e.tagName === 'OPTION').map(e => e.textContent)).toEqual(expect.arrayContaining([
      'Round charge · Round 1', 'Private · 9 November 2026 · 09:00–10:00', 'Intro lesson · 9 November 2026 · 11:00–12:00',
    ]));
    await submit(); expect(rpc).not.toHaveBeenCalled();
  });

  it('uses exclusive session/round RPC parameters and preserves the same retry operation', async () => {
    const ctx = wire(feeContext()); rpc.mockResolvedValue({ error: { message: 'No price' } });
    await mount(ctx); await change('target', session.id); await change('discount', 'DEMO'); await submit();
    const first = rpc.mock.calls[0][1];
    expect(first).toEqual({ p_student: 's1', p_class: 'c1', p_round: null, p_session: session.id, p_discount: 'DEMO', p_operation: expect.any(String) });
    expect(dom.document.body.textContent).toContain(feesEn.errors.noPrice);
    expect(reactProps(control('target')).value).toBe(session.id);
    await submit(); expect(rpc.mock.calls[1][1]).toEqual(first);
    await change('target', 'round'); await submit();
    expect(rpc.mock.calls[2][1]).toMatchObject({ p_round: 1, p_session: null });
    expect(rpc.mock.calls[2][1].p_operation).not.toBe(first.p_operation);
    await change('target', session.id); await submit(); expect(rpc.mock.calls[3][1]).toEqual(first);
    await change('discount', ''); await submit();
    expect(rpc.mock.calls[4][1]).toMatchObject({ p_discount: null });
    expect(rpc.mock.calls[4][1].p_operation).not.toBe(first.p_operation);
  });

  it('blocks synchronous double submit, freezes controls, then removes only the successful target', async () => {
    const ctx = wire(feeContext()); let finish!: (result: { error: null }) => void;
    rpc.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    await mount(ctx); await change('target', session.id);
    let first!: Promise<void>;
    await act(async () => {
      const onSubmit = reactProps(form()).onSubmit;
      first = onSubmit({ preventDefault() {} });
      await onSubmit({ preventDefault() {} });
    });
    expect(rpc).toHaveBeenCalledTimes(1); expect(control('target')?.hasAttribute('disabled')).toBe(true);
    expect(dom.document.body.textContent).toContain(feesEn.saving);
    await change('target', 'round'); expect(reactProps(control('target')).value).toBe(session.id);
    await act(async () => { finish({ error: null }); await first; });
    expect(reactProps(control('target')).value).toBe('');
    expect(elements().filter(e => e.tagName === 'OPTION').map(e => reactProps(e).value)).not.toContain(session.id);
    expect(elements().filter(e => e.tagName === 'OPTION').map(e => reactProps(e).value)).toContain('meeting-b');
    expect(ctx.action.run.mock.calls[0][1]).toContain('09:00–10:00');
    expect(ctx.action.run.mock.calls[0][1]).toContain(feesEn.meetingCharge);
  });

  it.each(['No fee choice', 'Finance access denied', 'Fee records are off', 'Charge already exists', 'Unknown discount code'])('preserves target on %s without a success transition', async message => {
    const ctx = wire(feeContext()); rpc.mockResolvedValue({ error: { message } });
    await mount(ctx); await change('target', session.id); await submit();
    expect(reactProps(control('target')).value).toBe(session.id);
    expect(elements().find(e => e.getAttribute('role') === 'alert')).toBeDefined();
    expect(control('target')?.hasAttribute('disabled')).toBe(false);
  });

  // r2.4 m3: each hold uses the target the server refuses it on. 'Replacement pending' is a round refusal; the
  // make-up hold is the stale-list case (the meeting was private when the list loaded and became a make-up since).
  it.each([
    ['Replacement pending', 'round', feesEn.errors.replacementPending],
    ['Already included in the round', 'session', feesEn.errors.includedInRound],
    ['Teacher-added meeting on hold', 'session', feesEn.errors.teacherAddedHold],
    ['Separate make-up charge on hold', 'session', feesEn.errors.makeupHold],
  ])('shows the O47 hold "%s" on a %s target in plain words and keeps the target', async (message, kind, text) => {
    const target = kind === 'round' ? 'round' : session.id;
    const ctx = wire(feeContext()); rpc.mockResolvedValue({ error: { message, code: '55000' } });
    await mount(ctx); await change('target', target); await submit();
    expect(rpc).toHaveBeenCalledWith('raise_fee_charge', expect.objectContaining(kind === 'round'
      ? { p_round: 1, p_session: null } : { p_round: null, p_session: session.id }));
    expect(reactProps(control('target')).value).toBe(target);
    const alert = elements().find(e => e.getAttribute('role') === 'alert')?.textContent;
    expect(alert).toContain(text); expect(alert).toContain('Nothing was charged.');
    expect(control('target')?.hasAttribute('disabled')).toBe(false);
  });

  // r2.5 N4: Owner card 3 said the fee screen shows "Separate make-up charge on hold", so the message leads with it.
  it('leads the make-up hold with the card 3 words in EN and TH', () => {
    expect(feesEn.errors.makeupHold.startsWith('Separate make-up charge on hold.')).toBe(true);
    expect(feesTh.errors.makeupHold.startsWith('พักการเรียกเก็บค่าเรียนชดเชยแยก')).toBe(true);
  });

  it('keeps meeting charging available beside an existing round charge', async () => {
    const ctx = wire(feeContext()); rpc.mockResolvedValue({ error: null });
    await mount(ctx, charge());
    const targets = elements().filter(e => e.tagName === 'OPTION').map(e => reactProps(e).value);
    expect(targets).not.toContain('round'); expect(targets).toContain(session.id);
    await change('target', session.id); await submit();
    expect(rpc).toHaveBeenCalledWith('raise_fee_charge', expect.objectContaining({ p_round: null, p_session: session.id }));
  });

  it('successfully raises a round once without consuming either meeting target', async () => {
    const ctx = wire(feeContext()); rpc.mockResolvedValue({ error: null });
    await mount(ctx); await change('target', 'round'); await submit();
    expect(rpc).toHaveBeenCalledWith('raise_fee_charge', expect.objectContaining({ p_round: 1, p_session: null, p_discount: null }));
    const targets = elements().filter(e => e.tagName === 'OPTION').map(e => reactProps(e).value);
    expect(targets).not.toContain('round'); expect(targets).toEqual(expect.arrayContaining([session.id, 'meeting-b']));
    expect(ctx.action.run.mock.calls[0][1]).toContain('DEMO-1 · Round charge · Round 1');
  });

  it('preserves Thai target and error text, with an associated error and global busy guard', async () => {
    const ctx = wire(feeContext('th')); rpc.mockResolvedValue({ error: { message: 'No price' } });
    await mount(ctx); await change('target', session.id); await submit();
    expect(dom.document.body.textContent).toContain('9 พฤศจิกายน 2569 · 09:00–10:00');
    expect(dom.document.body.textContent).toContain(feesTh.errors.noPrice);
    const alert = elements().find(e => e.getAttribute('role') === 'alert');
    expect(reactProps(control('target'))['aria-describedby']).toContain(alert?.getAttribute('id'));
    ctx.action.busy = true; await mount(ctx); await submit();
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(control('target')?.hasAttribute('disabled')).toBe(true);
    expect(control('discount')?.hasAttribute('disabled')).toBe(true);
  });

  it('keeps an uncertain transport retry on the same operation', async () => {
    const ctx = wire(feeContext()); rpc.mockRejectedValueOnce(new Error('synthetic transport')).mockResolvedValue({ error: null });
    await mount(ctx); await change('target', session.id); await submit();
    expect(dom.document.body.textContent).toContain(feesEn.saveError);
    const first = rpc.mock.calls[0][1]; await submit(); expect(rpc.mock.calls[1][1]).toEqual(first);
  });

  it('refuses a target that becomes ineligible before submit; a changed range remount clears the intent', async () => {
    const ctx = wire(feeContext()); await mount(ctx); await change('target', session.id);
    ctx.data.sessions = ctx.data.sessions.filter(s => s.id !== session.id);
    await mount(ctx); await submit(); expect(rpc).not.toHaveBeenCalled();
    expect(dom.document.body.textContent).toContain(feesEn.targetChanged);
    await mount(ctx, null, [], 'next-range'); expect(reactProps(control('target')).value).toBe('');
  });

  it('shows an empty state when existing void/paid chains cover every target', async () => {
    await mount(feeContext(), charge({ status: 'void' }), [charge({ session_id: session.id, round_number: null, status: 'void' }), charge({ session_id: 'meeting-b', round_number: null, state: 'paid' })]);
    expect(form()).toBeNull(); expect(dom.document.body.textContent).toContain(feesEn.noMeetings);
  });

  it.each([false, null])('offers no raise form without a current yes (%s)', choice => {
    const query = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    const html = renderToStaticMarkup(createElement(QueryClientProvider, { client: query, children: createElement(RoundList, {
      round: { pupils: [{ student_id: 's1', display_name: 'Synthetic Pupil', choice }], charges: [] },
      classId: 'c1', roundNumber: 1, ctx: feeContext() as never,
    }) }));
    expect(html).not.toContain('name="target"'); expect(html).not.toContain('name="discount"'); query.clear();
  });
});

describe('A3: money received from a hand-typed amount or an accepted slip', () => {
  let root: Root | undefined, query: QueryClient;
  afterEach(async () => { await act(async () => root?.unmount()); root = undefined; query?.clear(); resetDom(); rpc.mockReset(); });
  const elements = () => elementsIn(dom.document.body);
  const text = () => dom.document.body.textContent ?? '';
  const named = (name: string) => elements().find(e => (e.tagName === 'SELECT' || e.tagName === 'INPUT') && reactProps(e).name === name) ?? null;
  const radio = (value: string) => elements().find(e => e.tagName === 'INPUT' && reactProps(e).type === 'radio' && reactProps(e).value === value) ?? null;
  const save = () => elements().find(e => e.tagName === 'BUTTON' && e.getAttribute('type') === 'submit') ?? null;
  const flush = () => act(async () => { for (let i = 0; i < 5; i++) await new Promise(resolve => setTimeout(resolve, 0)); });
  const pick = async (value: string) => { await act(async () => reactProps(radio(value)).onChange()); await flush(); };
  const change = async (name: string, value: string) => act(async () => reactProps(named(name)).onChange({ target: { value } }));
  const submit = async () => act(async () => { await reactProps(elements().find(e => e.tagName === 'FORM') ?? null).onSubmit({ preventDefault() {} }); });
  const receipts = () => rpc.mock.calls.filter(call => call[0] === 'record_fee_receipt').map(call => call[1]);
  const slip = (over: Partial<FeeSlip> = {}): FeeSlip => ({ id: 'slip-a', session_id: 'meeting-a', student_id: 's1', status: 'accepted', uploaded_at: '2026-11-09T03:00:00Z',
    check: { verdict: 'valid', amount: 10, transferred_at: '2026-11-08T17:30:00Z', amount_match: true, receiver_match: true, reused_of: null }, ...over });
  function context(locale: 'en' | 'th' = 'en') {
    const ctx = feeContext(locale);
    (ctx.setup as { method: string[] }).method = ['transfer', 'cash'];
    ctx.action.run.mockImplementation(async (...args: unknown[]) => {
      const [write, , options] = args as [() => Promise<{ error: unknown }>, string, { failureMessage: (error: unknown) => string; reloadOnFailure?: boolean }];
      const result = await write();
      // Same order as runAction: the message first, then reloadOnFailure.
      if (result.error) { options.failureMessage(result.error); return false; }
      return true;
    });
    return ctx;
  }
  function backend(slips: FeeSlip[], receipt: () => Promise<{ error: unknown }> = async () => ({ error: null })) {
    rpc.mockImplementation((name: string) => name === 'list_payment_slips' ? Promise.resolve({ data: slips, error: null }) : receipt());
  }
  async function mount(ctx = context(), chain = charge(), done = vi.fn()) {
    query = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    await act(async () => root!.render(createElement(QueryClientProvider, { client: query, children: createElement(ReceiptForm, {
      chain, label: feeTargetLabel(chain, ctx as never), pupilCharges: [chain], done, ctx: ctx as never }) })));
    return done;
  }

  it('asks where the money came from first, with nothing preselected and nothing to save', async () => {
    backend([]); await mount();
    expect(text()).toContain(feesEn.moneyFor('DEMO-1 · Round charge · Round 1'));
    expect([radio('manual'), radio('slip')].map(r => reactProps(r).checked)).toEqual([false, false]);
    expect(named('amount')).toBeNull(); expect(save()?.hasAttribute('disabled')).toBe(true);
    await submit(); expect(rpc).not.toHaveBeenCalled();
  });

  it('a hand-typed receipt sends no slip and loads no slip list', async () => {
    const ctx = context(); backend([]); const done = await mount(ctx);
    await pick('manual');
    expect(reactProps(named('amount')).value).toBe('10.00'); expect(reactProps(named('date')).value).toBe(bangkokToday());
    await change('method', 'cash'); await submit();
    expect(rpc.mock.calls.map(call => call[0])).toEqual(['record_fee_receipt']);
    expect(receipts()[0]).toEqual({ p_charge: 'charge', p_amount: '10.00', p_received_on: bangkokToday(), p_method: 'cash', p_slip: null, p_operation: expect.any(String) });
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('A3-D7: names the method in Thai while sending the school code; an unnamed code shows as written', async () => {
    const ctx = context('th'); (ctx.setup as { method: string[] }).method = ['transfer', 'cash', 'school_card'];
    backend([]); await mount(ctx);
    await pick('manual');
    const options = elementsIn(named('method')!).filter(e => e.tagName === 'OPTION');
    expect(options.map(e => reactProps(e).value)).toEqual(['transfer', 'cash', 'school_card']);
    expect(options.map(e => e.textContent)).toEqual(['โอนเงิน', 'เงินสด', 'school_card']);
    await change('method', 'cash'); await submit();
    expect(receipts()[0]).toMatchObject({ p_method: 'cash' });
  });

  it('takes an accepted slip of this charge, fills from a valid check, and sends that slip', async () => {
    backend([slip(), slip({ id: 'other-meeting', session_id: 'meeting-b' }), slip({ id: 'other-pupil', student_id: 's2' }), slip({ id: 'held', status: 'submitted' })]);
    const chain = charge({ session_id: 'meeting-a', round_number: null }), done = await mount(context(), chain);
    await pick('slip');
    expect(rpc).toHaveBeenCalledWith('list_payment_slips', { p_session: null, p_class: 'c1' });
    expect(elementsIn(named('slip')!).filter(e => e.tagName === 'OPTION').map(e => reactProps(e).value)).toEqual(['', 'slip-a']);
    expect(text()).toContain(feesEn.slipOption('9 November 2026 · 10:00', '10.00'));
    expect(named('amount')).toBeNull();
    await change('slip', 'slip-a');
    expect(reactProps(named('amount')).value).toBe('10.00'); expect(reactProps(named('date')).value).toBe('2026-11-09');
    expect(text()).toContain(feesEn.slipFilled);
    await submit();
    expect(receipts()[0]).toMatchObject({ p_charge: 'charge', p_amount: '10.00', p_received_on: '2026-11-09', p_method: 'transfer', p_slip: 'slip-a' });
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('keeps the values and the same operation after a refusal or a lost answer; a changed value is a new request', async () => {
    let answer: () => Promise<{ error: unknown }> = async () => ({ error: { message: 'Slip already recorded' } });
    const ctx = context(); backend([slip()], () => answer()); const done = await mount(ctx);
    await pick('slip'); await change('slip', 'slip-a'); await submit();
    const alert = elements().find(e => e.getAttribute('role') === 'alert');
    expect(alert?.textContent).toBe(feesEn.errors.slipUsed);
    expect(reactProps(named('slip')).value).toBe('slip-a'); expect(reactProps(named('amount')).value).toBe('10.00');
    expect(reactProps(named('amount'))['aria-describedby']).toContain(alert?.getAttribute('id'));
    // A slip refusal marks the slip, not the correct amount; the failure reloads the round so money that did arrive shows.
    expect(reactProps(named('slip'))['aria-invalid']).toBe(true); expect(reactProps(named('amount'))['aria-invalid']).toBe(false);
    expect(ctx.action.run.mock.calls[0][2]).toMatchObject({ showFailureMessage: false, reloadOnFailure: true });
    answer = () => Promise.reject(new Error('synthetic transport')); await submit();
    expect(text()).toContain(feesEn.receiptSaveError);
    expect([reactProps(named('slip'))['aria-invalid'], reactProps(named('amount'))['aria-invalid'], reactProps(named('date'))['aria-invalid']]).toEqual([false, false, false]);
    expect(receipts()[1]).toEqual(receipts()[0]);
    await change('amount', '9.50'); await submit();
    expect(receipts()[2]).toMatchObject({ p_amount: '9.50', p_slip: 'slip-a' });
    expect(receipts()[2].p_operation).not.toBe(receipts()[0].p_operation);
    expect(done).not.toHaveBeenCalled();
  });

  it('replays a lost hand-typed save under the same operation after Cancel and reopen, so it is never recorded twice', async () => {
    const ctx = context(); backend([], async () => ({ error: { message: 'synthetic transport' } }));
    query = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    await act(async () => root!.render(createElement(QueryClientProvider, { client: query, children: createElement(RoundList, {
      round: { pupils: [{ student_id: 's1', display_name: 'Synthetic Pupil', choice: true }], charges: [charge()] }, classId: 'c1', roundNumber: 1, ctx: ctx as never }) })));
    const button = (label: string) => reactProps(elements().find(e => e.tagName === 'BUTTON' && e.textContent === label) ?? null).onClick();
    for (let attempt = 0; attempt < 2; attempt++) {
      await act(async () => button(feesEn.recordReceipt));
      await pick('manual'); await submit();
      expect(text()).toContain(feesEn.receiptSaveError);
      await act(async () => button(feesEn.cancel));
    }
    expect(receipts()).toHaveLength(2); expect(receipts()[1]).toEqual(receipts()[0]);
  });

  it('says what a slip status check found, and never reads a failed check as fine', async () => {
    const ctx = context();
    const paid = charge({ received: 10, due: 0, state: 'paid', status: 'void', receipts: [{ id: 'r1', amount: 10, received_on: '2026-11-09', method: 'transfer', slip_id: 'slip-a',
      reverses: null, reason: null, recorded_at: '2026-11-09T05:00:00Z', check_result: null, check_reason: null }] });
    let list: () => Promise<{ data: unknown; error: unknown }> = async () => ({ data: null, error: { message: 'synthetic load failure' } });
    rpc.mockImplementation(() => list());
    query = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    await act(async () => root!.render(createElement(QueryClientProvider, { client: query, children: createElement(RoundList, {
      round: { pupils: [{ student_id: 's1', display_name: 'Synthetic Pupil', choice: true }], charges: [paid] }, classId: 'c1', roundNumber: 1, ctx: ctx as never }) })));
    const status = () => elements().find(e => e.getAttribute('role') === 'status' && e.tagName === 'SPAN') ?? null;
    const check = async () => { await act(async () => reactProps(elements().find(e => e.tagName === 'BUTTON' && e.textContent === feesEn.checkSlips) ?? null).onClick()); await flush(); };
    expect(status()?.textContent).toBe('');
    await check();
    expect(text()).toContain(feesEn.loadError); expect(status()?.textContent).toBe('');
    list = async () => ({ data: [slip()], error: null }); await check();
    expect(status()?.textContent).toBe(feesEn.slipsChecked(0)); expect(text()).not.toContain(feesEn.loadError);
    list = async () => ({ data: [slip({ status: 'rejected' })], error: null }); await check();
    expect(status()?.textContent).toBe(feesEn.slipsChecked(1)); expect(text()).toContain(feesEn.slipNowRejected);
    expect(feesTh.slipsChecked(2)).toContain('2 ใบ');
  });

  it('reads the slip notes out after a pick and ties them to the amount', async () => {
    backend([slip()]); await mount(context(), charge({ session_id: 'meeting-a', round_number: null }));
    await pick('slip'); await change('slip', 'slip-a');
    const notes = elements().find(e => e.getAttribute('aria-live') === 'polite');
    expect(notes?.textContent).toContain(feesEn.slipFilled);
    expect(reactProps(named('amount'))['aria-describedby']).toContain(notes?.getAttribute('id'));
  });

  it('blocks a second save while one is on its way', async () => {
    let finish!: (result: { error: null }) => void;
    backend([], () => new Promise(resolve => { finish = resolve; })); await mount();
    await pick('manual');
    let first!: Promise<void>;
    await act(async () => {
      const onSubmit = reactProps(elements().find(e => e.tagName === 'FORM') ?? null).onSubmit;
      first = onSubmit({ preventDefault() {} }); await onSubmit({ preventDefault() {} });
    });
    expect(receipts()).toHaveLength(1); expect(named('amount')?.hasAttribute('disabled')).toBe(true);
    expect(text()).toContain(feesEn.saving);
    await act(async () => { finish({ error: null }); await first; });
  });

  it('warns about a slip check that does not fit, and asks for typing when the check is not valid', async () => {
    backend([slip({ check: { verdict: 'valid', amount: 12, transferred_at: '2026-11-08T17:30:00Z', amount_match: false, receiver_match: false, reused_of: 'older' } }),
      slip({ id: 'slip-b', check: { verdict: 'not_found', amount: 10, transferred_at: '2026-11-08T17:30:00Z', amount_match: null, receiver_match: null, reused_of: null } })]);
    await mount(context(), charge({ session_id: 'meeting-a', round_number: null }));
    await pick('slip'); await change('slip', 'slip-a');
    for (const warning of [feesEn.slipAmountDiffers, feesEn.slipOtherReceiver, feesEn.slipReused]) expect(text()).toContain(warning);
    await change('slip', 'slip-b');
    expect(text()).toContain(feesEn.slipTypeIt); expect(text()).not.toContain(feesEn.slipAmountDiffers);
    expect(reactProps(named('amount')).value).toBe(''); expect(reactProps(named('date')).value).toBe('');
  });

  it('says when no slip is free, offers a reload, and has nothing to save', async () => {
    backend([slip({ status: 'rejected' })]); await mount();
    await pick('slip');
    expect(text()).toContain(feesEn.noSlips); expect(named('slip')).toBeNull(); expect(save()?.hasAttribute('disabled')).toBe(true);
    backend([slip()]);
    await act(async () => reactProps(elements().find(e => e.tagName === 'BUTTON' && e.textContent === feesEn.reloadSlips) ?? null).onClick()); await flush();
    expect(rpc.mock.calls.filter(call => call[0] === 'list_payment_slips')).toHaveLength(2);
    expect(elementsIn(named('slip')!).filter(e => e.tagName === 'OPTION').map(e => reactProps(e).value)).toEqual(['', 'slip-a']);
  });

  it('speaks Thai, including the slip refusals', async () => {
    backend([slip()], async () => ({ error: { message: 'Slip not usable' } })); await mount(context('th'));
    expect(text()).toContain(feesTh.sourceLegend); expect(text()).toContain(feesTh.sourceSlip);
    await pick('slip');
    expect(text()).toContain(feesTh.slipOption('9 พฤศจิกายน 2569 · 10:00', '10.00'));
    await change('slip', 'slip-a'); expect(text()).toContain(feesTh.slipFilled);
    await submit(); expect(text()).toContain(feesTh.errors.slipNotUsable);
  });

  it('marks money from a slip, and warns once that slip was rejected later without touching the money', () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
    const paid = charge({ received: 10, due: 0, state: 'paid', receipts: [{ id: 'r1', amount: 10, received_on: '2026-11-09', method: 'transfer', slip_id: 'slip-a',
      reverses: null, reason: null, recorded_at: '2026-11-09T05:00:00Z', check_result: null, check_reason: null }] });
    const html = (slips?: FeeSlip[]) => {
      client.clear(); if (slips) client.setQueryData(['fee-slips', undefined, 'c1'], slips);
      return renderToStaticMarkup(createElement(QueryClientProvider, { client, children: createElement(RoundList, {
        round: { pupils: [{ student_id: 's1', display_name: 'Synthetic Pupil', choice: true }], charges: [paid] }, classId: 'c1', roundNumber: 1, ctx: feeContext() as never }) }));
    };
    expect(html()).toContain(feesEn.fromSlip); expect(html()).toContain(feesEn.checkSlips);
    expect(html([slip()])).not.toContain(feesEn.slipNowRejected);
    const rejected = html([slip({ status: 'rejected' })]);
    expect(rejected).toContain(feesEn.slipNowRejected); expect(rejected).toContain(feesEn.state.paid);
    expect(feesTh.slipNowRejected).toContain('กลับยอด'); client.clear();
  });

  it('save lost + round reload fails + retry gives the same operation; the list stays on screen with its form', async () => {
    const ctx = { ...context(), receiptOps: new Map<string, string>() };
    backend([], async () => ({ error: { message: 'synthetic transport' } }));
    query = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    const shown = { pupils: [{ student_id: 's1', display_name: 'Synthetic Pupil', choice: true }], charges: [charge()] }, refetch = vi.fn();
    const show = (list: { data?: typeof shown; isError: boolean; error: unknown }) => act(async () => root!.render(createElement(QueryClientProvider, {
      client: query, children: createElement(SelectedRound, { list: { ...list, refetch }, title: 'DEMO-1 · Round 1', classId: 'c1', roundNumber: 1, ctx: ctx as never }) })));
    const button = (label: string) => reactProps(elements().find(e => e.tagName === 'BUTTON' && e.textContent === label) ?? null).onClick();
    await show({ data: shown, isError: false, error: null });
    await act(async () => button(feesEn.recordReceipt)); await pick('manual'); await submit();
    expect(text()).toContain(feesEn.receiptSaveError);
    // The reload after the lost answer fails too: the list, the open form and its values stay, under a stale-list alert.
    await show({ data: shown, isError: true, error: new Error('synthetic reload failure') });
    expect(text()).toContain(feesEn.roundStale); expect(text()).toContain(feesEn.receiptSaveError);
    expect(reactProps(named('amount')).value).toBe('10.00');
    await submit(); expect(receipts()[1]).toEqual(receipts()[0]);
    await act(async () => button(feesEn.retry)); expect(refetch).toHaveBeenCalledTimes(1);
    // A first load that fails shows the error alone; the operation survives the list leaving and coming back.
    await show({ isError: true, error: new Error('synthetic reload failure') });
    expect(named('amount')).toBeNull(); expect(text()).toContain(feesEn.loadError); expect(text()).not.toContain(feesEn.roundStale);
    await show({ data: shown, isError: false, error: null });
    await act(async () => button(feesEn.recordReceipt)); await pick('manual'); await submit();
    expect(receipts()).toHaveLength(3); expect(receipts()[2]).toEqual(receipts()[0]);
    expect(feesTh.roundStale).toContain('ลองอีกครั้ง');
  });

  it('keys the intent in satang with a trimmed date, so "10", "10.0" and "10.00" replay one operation', async () => {
    backend([], async () => ({ error: { message: 'synthetic transport' } })); await mount();
    await pick('manual');
    for (const typed of ['10', '10.0', ' 10.00 ']) { await change('amount', typed); await submit(); }
    await change('date', ` ${bangkokToday()} `); await submit();
    const sent = receipts();
    expect(new Set(sent.map(r => r.p_operation)).size).toBe(1);
    expect(sent.map(r => r.p_amount)).toEqual(['10', '10.0', '10.00', '10.00']); expect(sent[3].p_received_on).toBe(bangkokToday());
    await change('amount', '10.01'); await submit();
    expect(receipts()[4].p_operation).not.toBe(sent[0].p_operation);
  });

  it('a confirmed save ends its intent: the same values saved again are a second receipt with a new operation', async () => {
    const ctx = { ...context(), receiptOps: new Map<string, string>() }; backend([]);
    query = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    await act(async () => root!.render(createElement(QueryClientProvider, { client: query, children: createElement(RoundList, {
      round: { pupils: [{ student_id: 's1', display_name: 'Synthetic Pupil', choice: true }], charges: [charge({ amount: 20, due: 20 })] }, classId: 'c1', roundNumber: 1, ctx: ctx as never }) })));
    const button = (label: string) => reactProps(elements().find(e => e.tagName === 'BUTTON' && e.textContent === label) ?? null).onClick();
    for (let attempt = 0; attempt < 2; attempt++) {
      await act(async () => button(feesEn.recordReceipt)); await pick('manual'); await change('amount', '10.00'); await submit();
      expect(named('amount')).toBeNull();
    }
    expect(receipts()).toHaveLength(2); expect(receipts()[1]).toMatchObject({ p_amount: '10.00', p_received_on: receipts()[0].p_received_on });
    expect(receipts()[1].p_operation).not.toBe(receipts()[0].p_operation); expect(ctx.receiptOps.size).toBe(0);
  });

  it('keeps the slip notes live region rendered while empty, so its first note is read out', async () => {
    backend([slip()]); await mount(context(), charge({ session_id: 'meeting-a', round_number: null }));
    await pick('slip');
    const notes = elements().find(e => e.getAttribute('aria-live') === 'polite');
    expect(notes).toBeTruthy(); expect(notes?.textContent).toBe('');
    const css = readFileSync(new URL('./fees.css', import.meta.url), 'utf8');
    expect(css).not.toMatch(/\.admin-fees-slip-notes:empty\s*\{[^}]*display:\s*none/);
  });

  it('after a lost slip save that did commit, sends the admin to the money received list instead of "save again"', async () => {
    const ctx = context(); backend([slip()], async () => { throw new Error('synthetic transport'); });
    const chain = charge({ session_id: 'meeting-a', round_number: null });
    await mount(ctx, chain); await pick('slip'); await change('slip', 'slip-a'); await submit();
    expect(text()).toContain(feesEn.receiptSaveError);
    // The failure reloads the round: the slip is now on a receipt, so it leaves the choices and Save turns off.
    const saved = { ...chain, received: 10, due: 0, receipts: [{ id: 'r1', amount: 10, received_on: '2026-11-09', method: 'transfer', slip_id: 'slip-a',
      reverses: null, reason: null, recorded_at: '2026-11-09T05:00:00Z', check_result: null, check_reason: null }] };
    await act(async () => root!.render(createElement(QueryClientProvider, { client: query, children: createElement(ReceiptForm, {
      chain: saved, label: feeTargetLabel(saved, ctx as never), pupilCharges: [saved], done: vi.fn(), ctx: ctx as never }) })));
    const alert = elements().find(e => e.getAttribute('role') === 'alert');
    expect(alert?.textContent).toBe(feesEn.receiptSlipRecorded); expect(save()?.hasAttribute('disabled')).toBe(true);
    expect(feesEn.receiptSlipRecorded).toContain(feesEn.receipts); expect(feesTh.receiptSlipRecorded).toContain(feesTh.receipts);
  });
});

describe('A3-D1..D5 (Relief 20:47): status, wrapping, alerts, receipt list, dates and buttons', () => {
  let root: Root | undefined, query: QueryClient;
  afterEach(async () => { await act(async () => root?.unmount()); root = undefined; query?.clear(); resetDom(); rpc.mockReset(); });
  const elements = () => elementsIn(dom.document.body);
  const button = (label: string) => elements().find(e => e.tagName === 'BUTTON' && e.textContent === label) ?? null;
  const radio = (value: string) => elements().find(e => e.tagName === 'INPUT' && reactProps(e).type === 'radio' && reactProps(e).value === value) ?? null;
  const css = readFileSync(new URL('./fees.css', import.meta.url), 'utf8');
  const typed = { id: 'r1', amount: 10, received_on: '2026-11-09', method: 'cash', slip_id: null, reverses: null, reason: null, recorded_at: '2026-11-09T05:00:00Z', check_result: null, check_reason: null };
  const list = (charges: FeeChain[], ctx = feeContext()) => renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient(), children: createElement(RoundList, {
    round: { pupils: [{ student_id: 's1', display_name: 'Synthetic Pupil', choice: true }], charges }, classId: 'c1', roundNumber: 1, ctx: ctx as never }) }));

  it('D1: opening the receive form and picking a source or slip clears the sticky status; focus is kept clear of it', async () => {
    const ctx = feeContext(); rpc.mockResolvedValue({ data: [], error: null });
    query = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    await act(async () => root!.render(createElement(QueryClientProvider, { client: query, children: createElement(RoundList, {
      round: { pupils: [{ student_id: 's1', display_name: 'Synthetic Pupil', choice: true }], charges: [charge()] }, classId: 'c1', roundNumber: 1, ctx: ctx as never }) })));
    await act(async () => reactProps(button(feesEn.recordReceipt)).onClick());
    expect(ctx.action.clear).toHaveBeenCalledTimes(1);
    await act(async () => reactProps(radio('manual')).onChange());
    await act(async () => reactProps(radio('slip')).onChange());
    expect(ctx.action.clear).toHaveBeenCalledTimes(3);
    expect(css).toMatch(/html:has\(\.admin-fees-status:not\(:empty\)\)\s*\{\s*scroll-padding-block-end:/);
    expect(css).toMatch(/\.admin-fees :is\(input, select, button, textarea\)\s*\{\s*scroll-margin-block-end:/);
  });

  it('D2: the source choices wrap between words, not inside one', () => {
    expect(css).not.toMatch(/\.admin-fees-receive > fieldset[^{]*\{[^}]*overflow-wrap:\s*anywhere/);
    expect(css).toMatch(/\.admin-fees-receive > fieldset label\s*\{[^}]*min-inline-size:\s*0;[^}]*overflow-wrap:\s*normal/);
  });

  // Source contracts only: the real geometry (circle beside its words, labels level) is Relief's browser gate.
  it('A3-D6: a source radio is only its circle, beside its words; the choices do not grow apart', () => {
    expect(css).toMatch(/\.admin-fees-form fieldset input\[type='radio'\]\s*\{[^}]*flex:\s*none;[^}]*inline-size:\s*auto;[^}]*padding:\s*0/);
    expect(css).toMatch(/\.admin-fees-receive > fieldset label\s*\{\s*flex:\s*0 1 auto;/);
    expect(css).not.toMatch(/\.admin-fees-receive > fieldset label\s*\{[^}]*flex:\s*1/);
  });

  it('A3-D8: Amount, Date received and Method labels line up at the top; phones stack them with no button drop', () => {
    expect(css).toMatch(/\.admin-fees-receive\s*\{\s*align-items:\s*start;\s*\}/);
    expect(css).toMatch(/\.admin-fees-receive > button\s*\{\s*margin-block-start:\s*calc\(1\.5rem \+ 4px\);/);
    const phone = css.slice(css.indexOf('@media (max-width: 639px)'));
    expect(phone).toMatch(/\.admin-fees-receive > label, \.admin-fees-receive > \.admin-fees-date\s*\{\s*flex:\s*1 1 100%;/);
    expect(phone).toMatch(/\.admin-fees-receive > button\s*\{\s*margin-block-start:\s*0;/);
  });

  it('A3-D7: a typed-by-hand receipt row names its method in Thai', () => {
    const html = list([charge({ received: 10, due: 0, receipts: [typed] })], feeContext('th'));
    expect(html).toContain(`<span>${feesTh.methodNames.cash}</span>`);
    expect(html).not.toContain('<span>cash</span>');
  });

  it('D3: a refusal is a boxed alert with an icon, below the form and away from Void charge', async () => {
    const ctx = { ...feeContext(), canCorrect: true };
    rpc.mockResolvedValue({ data: [], error: null });
    ctx.action.run.mockImplementation(async (...args: unknown[]) => { (args[2] as { failureMessage: (e: unknown) => string }).failureMessage(new Error('synthetic transport')); return false; });
    query = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    await act(async () => root!.render(createElement(QueryClientProvider, { client: query, children: createElement(RoundList, {
      round: { pupils: [{ student_id: 's1', display_name: 'Synthetic Pupil', choice: true }], charges: [charge()] }, classId: 'c1', roundNumber: 1, ctx: ctx as never }) })));
    await act(async () => reactProps(button(feesEn.recordReceipt)).onClick());
    await act(async () => reactProps(radio('manual')).onChange());
    await act(async () => { await reactProps(elements().find(e => e.tagName === 'FORM' && (e.getAttribute('class') ?? '').includes('admin-fees-receive')) ?? null).onSubmit({ preventDefault() {} }); });
    const alert = elements().find(e => e.getAttribute('role') === 'alert')!;
    expect(alert.getAttribute('class')).toBe('admin-fees-form-error'); expect(alert.textContent).toBe(feesEn.receiptSaveError);
    expect(elements().find(e => e.tagName.toUpperCase() === 'SVG' && alert.contains(e))?.getAttribute('aria-hidden')).toBe('true');
    // The form is not inside the action row that holds Void charge (this test DOM has no closest, so walk the parents).
    const up = (e: typeof alert | null | undefined) => { const out: typeof alert[] = []; for (let at = e?.parentElement; at; at = at.parentElement) out.push(at as typeof alert); return out; };
    expect(up(alert).some(e => (e.getAttribute('class') ?? '').split(' ').includes('admin-fees-actions'))).toBe(false);
    expect(up(button(feesEn.voidCharge)).some(e => e.tagName === 'FORM')).toBe(false);
    expect(css).toMatch(/\.admin-fees-form-error\s*\{[^}]*border:\s*1px solid var\(--ops-danger\)/);
  });

  it('D4: money received has a visible heading over its rows, and a typed receipt says so', () => {
    const html = list([charge({ received: 10, due: 0, state: 'paid', receipts: [typed] })]);
    expect(html).toMatch(new RegExp(`<h4 id="([^"]+)" class="admin-fees-receipts-title">${feesEn.receipts}</h4><ul class="admin-fees-receipts" aria-labelledby="\\1">`));
    expect(html).toContain(`<span class="admin-fees-chip">${feesEn.sourceManual}</span>`);
    expect(html).not.toContain(feesEn.fromSlip);
    expect(list([charge()])).not.toContain('admin-fees-receipts-title');
  });

  it('D5: dates read in words in the rows and under the date field, in both languages; Save is the primary button', async () => {
    expect(list([charge({ receipts: [typed] })])).toContain('<time dateTime="2026-11-09">9 November 2026</time>');
    expect(list([charge({ receipts: [typed] })], feeContext('th'))).toContain('<time dateTime="2026-11-09">9 พฤศจิกายน 2569</time>');
    query = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    const ctx = feeContext(), chain = charge();
    await act(async () => root!.render(createElement(QueryClientProvider, { client: query, children: createElement(ReceiptForm, {
      chain, label: feeTargetLabel(chain, ctx as never), pupilCharges: [chain], done: vi.fn(), ctx: ctx as never }) })));
    await act(async () => reactProps(radio('manual')).onChange());
    const date = elements().find(e => e.tagName === 'INPUT' && reactProps(e).name === 'date')!;
    const time = elements().find(e => e.tagName === 'TIME')!;
    expect(time.getAttribute('dateTime')).toBe(bangkokToday()); expect(reactProps(date)['aria-describedby']).toContain(time.getAttribute('id'));
    expect(reactProps(date).lang).toBe('en-GB');
    await act(async () => reactProps(date).onChange({ target: { value: '' } }));
    expect(elements().some(e => e.tagName === 'TIME')).toBe(false);
    const submit = elements().find(e => e.tagName === 'BUTTON' && e.getAttribute('type') === 'submit')!;
    expect(submit.getAttribute('class')).toBe('primary'); expect(button(feesEn.cancel)?.getAttribute('class')).toBe('admin-fees-quiet');
    expect(css).toMatch(/@media \(max-width: 639px\)\s*\{[^}]*min-block-size:\s*44px/);
  });
});

describe('Cards 3a and 4c: meetings waiting for a finance decision', () => {
  let root: Root | undefined;
  const reloads: boolean[] = [];
  afterEach(async () => { await act(async () => root?.unmount()); root = undefined; resetDom(); rpc.mockReset(); reloads.length = 0; });
  const elements = () => elementsIn(dom.document.body);
  const held = [
    { ...session, id: 'makeup-a', kind: 'makeup' },
    { ...session, id: 'extra-b', kind: 'weekly', unscheduled: true, starts_at: '2026-11-09T04:00:00Z', ends_at: '2026-11-09T05:00:00Z' },
    { ...session, id: 'decided-c', kind: 'makeup', starts_at: '2026-11-09T06:00:00Z', ends_at: '2026-11-09T07:00:00Z' },
  ];
  const heldRound = { pupils: [], charges: [], decisions: [{ session_id: 'decided-c', decision: 'separate' as const }], linked: [] };
  const heldContext = (locale: 'en' | 'th' = 'en') => { const ctx = feeContext(locale); ctx.data.sessions = [session, ...held]; return ctx; };
  const view = (initialAsk: { id: string; choice: 'separate' | 'included' | 'withdraw' } | null = null, locale: 'en' | 'th' = 'en') =>
    renderToStaticMarkup(createElement(HeldMeetings, { round: heldRound, classId: 'c1', roundNumber: 1, ctx: heldContext(locale) as never, initialAsk }));

  it('lists only held meetings, each with the actions its card allows', () => {
    const rows = view().split('</li>').slice(0, -1);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toContain('data-held="hold"'); expect(rows[0]).toContain(`>${feesEn.decideSeparate}</button>`);
    expect(rows[0]).not.toContain(feesEn.decideIncluded); expect(rows[0]).toContain(feesEn.heldSource.makeup);
    // A teacher-added weekly meeting may only be included in the round (card 4c), never charged separately.
    expect(rows[1]).toContain(`>${feesEn.decideIncluded}</button>`); expect(rows[1]).not.toContain(feesEn.decideSeparate);
    expect(rows[1]).toContain(feesEn.heldSource.teacher);
    expect(rows[2]).toContain('data-held="separate"'); expect(rows[2]).toContain(`>${feesEn.withdrawDecision}</button>`);
    expect(view()).not.toContain('admin-inline-ask');
  });

  it('ends every O47 fee refusal by saying nothing was charged, in EN and TH (r2.7 #5)', () => {
    const keys = ['replacementPending', 'includedInRound', 'teacherAddedHold', 'makeupHold', 'includedNoCharge', 'invalidDecision',
      'noDecisionNeeded', 'separateKinds', 'linkInstead', 'alreadyDecided', 'noDecision'] as const;
    for (const key of keys) {
      expect(feesEn.errors[key].endsWith(' Nothing was charged.')).toBe(true);
      expect(feesTh.errors[key].endsWith(' ยังไม่มีการเรียกเก็บเงิน')).toBe(true);
    }
    // A charged meeting was charged, so its refusal says no NEW charge was made (r2.8 A), never "nothing was charged".
    expect(feesEn.errors.meetingCharged.endsWith(' No new charge was made.')).toBe(true);
    expect(feesTh.errors.meetingCharged.endsWith(' ไม่มีการเรียกเก็บเงินเพิ่ม')).toBe(true);
    expect(feesEn.errors.meetingCharged).not.toContain('Nothing was charged'); expect(feesTh.errors.meetingCharged).not.toContain('ยังไม่มีการเรียกเก็บเงิน');
    // Card 2 (a pupil's own make-up) waits for the Owner's 2b, so no refusal offers it yet (r2.7 #6).
    expect(feesEn.errors.linkInstead).not.toMatch(/book|pupil/i); expect(feesTh.errors.linkInstead).not.toContain('รายคน');
  });

  it.each(['en', 'th'] as const)('keeps the section with its empty-state line when no meeting waits for a decision, in %s', locale => {
    const copy = locale === 'en' ? feesEn : feesTh;
    const html = renderToStaticMarkup(createElement(HeldMeetings, { round: { pupils: [], charges: [] }, classId: 'c1', roundNumber: 1, ctx: feeContext(locale) as never }));
    expect(html).toContain('class="admin-fees-held"'); expect(html).toContain(`>${copy.heldTitle}</h4>`);
    expect(html).toContain(`>${copy.heldNone}</p>`); expect(html).not.toContain('<ul');
  });

  it.each(['en', 'th'] as const)('asks first, inside the chosen row only, in %s; withdraw is a danger action', locale => {
    const copy = locale === 'en' ? feesEn : feesTh;
    const rows = view({ id: 'decided-c', choice: 'withdraw' }, locale).split('</li>');
    expect(rows[0]).not.toContain('admin-inline-ask'); expect(rows[1]).not.toContain('admin-inline-ask');
    expect(rows[2]).toContain('admin-inline-ask'); expect(rows[2]).toContain('class="danger"');
    expect(rows[2]).toContain('aria-expanded="true"');
    const separate = view({ id: 'makeup-a', choice: 'separate' }, locale).split('</li>')[0];
    expect(separate).toContain('admin-inline-ask'); expect(separate).not.toContain('class="danger"');
    expect(separate).toContain(`>${copy.decideSeparate}</button>`);
  });

  async function confirm(initialAsk: { id: string; choice: 'separate' | 'included' | 'withdraw' }, again = false) {
    const ctx = heldContext();
    ctx.action.run.mockImplementation(async (...args: unknown[]) => {
      const [write, , options] = args as [() => Promise<{ error: unknown }>, string, { failureMessage: (error: unknown) => string; reloadOnFailure?: boolean }];
      const result = await write();
      // Same order as runAction: the message first, then reloadOnFailure.
      if (result.error) { options.failureMessage(result.error); reloads.push(!!options.reloadOnFailure); return false; }
      return true;
    });
    root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    await act(async () => root!.render(createElement(HeldMeetings, { round: heldRound, classId: 'c1', roundNumber: 1, ctx: ctx as never, initialAsk })));
    const form = elements().find(e => e.tagName === 'FORM') ?? null;
    await act(async () => { await reactProps(form).onSubmit({ preventDefault() {} }); });
    if (!again) return;
    // Ask again in the same row: the second attempt must not reuse the first one's operation.
    const button = elements().find(e => e.tagName === 'BUTTON' && e.textContent === (initialAsk.choice === 'withdraw' ? feesEn.withdrawDecision : feesEn.decideSeparate));
    expect(button).toBeTruthy();
    await act(async () => { reactProps(button ?? null).onClick({ currentTarget: null }); });
    const again2 = elements().find(e => e.tagName === 'FORM') ?? null;
    await act(async () => { await reactProps(again2).onSubmit({ preventDefault() {} }); });
  }

  it('sends a fresh operation on every attempt, so a retry never replays the old one', async () => {
    rpc.mockResolvedValue({ error: { message: 'boom', code: 'XX000' } });
    await confirm({ id: 'makeup-a', choice: 'separate' }, true);
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(rpc.mock.calls[1][1].p_operation).not.toBe(rpc.mock.calls[0][1].p_operation);
  });

  it('records the decision with its own operation and words a refusal in the row', async () => {
    rpc.mockResolvedValue({ error: { message: 'Only a private, make-up or intro meeting can be charged separately', code: '22023' } });
    await confirm({ id: 'makeup-a', choice: 'separate' });
    expect(rpc).toHaveBeenCalledWith('decide_meeting_charge', { p_session: 'makeup-a', p_decision: 'separate', p_operation: expect.any(String) });
    expect(dom.document.body.textContent).toContain(feesEn.errors.separateKinds);
    expect(elements().some(e => e.getAttribute('class') === 'admin-fees-form-error')).toBe(true);
    expect(reloads).toEqual([false]);
  });

  // r2.8 B: a retry after a lost answer meets its own earlier save. That is not a red error: the data reloads and the row
  // shows a quiet status saying the decision is already saved (or, after a withdraw, already gone).
  it.each([
    ['separate', 'makeup-a', 'Already decided. Withdraw it first.', 'alreadyDecided'],
    ['withdraw', 'decided-c', 'No decision is recorded for this meeting', 'noDecision'],
  ] as const)('treats a %s retry that finds its earlier save as settled, reloads, and shows no red error', async (choice, id, message, key) => {
    rpc.mockResolvedValue({ error: { message, code: '55000' } });
    await confirm({ id, choice });
    expect(reloads).toEqual([true]);
    expect(dom.document.body.textContent).toContain(feesEn.errors[key]);
    expect(dom.document.body.textContent).not.toContain(message);
    expect(elements().some(e => e.getAttribute('class') === 'admin-fees-form-error')).toBe(false);
    expect(elements().some(e => (e.getAttribute('class') ?? '').includes('admin-fees-held-settled') && e.getAttribute('role') === 'status')).toBe(true);
  });

  it('withdraws a decision with withdraw_meeting_decision', async () => {
    rpc.mockResolvedValue({ error: null });
    await confirm({ id: 'decided-c', choice: 'withdraw' });
    expect(rpc).toHaveBeenCalledWith('withdraw_meeting_decision', { p_session: 'decided-c', p_operation: expect.any(String) });
    expect(elements().some(e => e.tagName === 'FORM')).toBe(false);
  });

  it('offers a held meeting for a charge only once it is confirmed separate', async () => {
    const options = async (fee?: { decisions: { session_id: string; decision: 'separate' | 'included' }[]; linked: string[] }) => {
      root ??= createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
      await act(async () => root!.render(createElement(RaiseForm, { key: JSON.stringify(fee ?? null), studentId: 's1', classId: 'c1', roundNumber: 1,
        roundCharge: null, sessionCharges: [], fee, ctx: heldContext() as never })));
      return elementsIn(elements().find(e => e.tagName === 'SELECT' && reactProps(e).name === 'target')!).filter(e => e.tagName === 'OPTION').map(e => reactProps(e).value);
    };
    expect(await options()).toEqual(['', 'round', session.id]);
    expect(await options({ decisions: heldRound.decisions, linked: [] })).toEqual(['', 'round', session.id, 'decided-c']);
    expect(await options({ decisions: heldRound.decisions, linked: ['decided-c', session.id] })).toEqual(['', 'round']);
  });
});
