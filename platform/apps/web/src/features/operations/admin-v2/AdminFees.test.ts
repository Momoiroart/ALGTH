import { dom, resetDom, removeDom, elementsIn, reactProps } from '../payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { readFileSync } from 'node:fs';
import { feeTargetLabel, RaiseForm, RoundList } from './AdminFees';
import type { FeeChain } from './feeModel';
import type { useOpsAction } from '../useOps';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('../../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc }) }));
afterAll(removeDom);
import { feesEn, feesTh } from './fees.i18n';

const round = { pupils: [{ student_id: 's1', display_name: 'Synthetic Pupil A', choice: false }, { student_id: 's2', display_name: 'Synthetic Pupil B', choice: false }], charges: [] };
const render = (initialAsk: string | null, copy: typeof feesEn = feesEn) => renderToStaticMarkup(createElement(RoundList, {
  round, classId: 'c1', roundNumber: 1, initialAsk,
  ctx: { copy, action: { busy: false, message: '', run: vi.fn() } } as never,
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
      await act(async () => { root.render(createElement(RoundList, { round, classId: 'c1', roundNumber: 1, initialAsk: 's2', ctx: { copy: feesEn, action: { busy, message: '', run } } as never })); });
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
  action: { busy: false, message: '', run: vi.fn<ReturnType<typeof useOpsAction>['run']>(async () => false) }, failure: {} });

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
      const [write, , options] = args as [() => Promise<{ error: unknown }>, string, { failureMessage: (error: unknown) => string }];
      const result = await write();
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
