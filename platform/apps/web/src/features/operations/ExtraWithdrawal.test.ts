import { dom, find, reactProps, settle, resetDom, removeDom } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { reportsEn } from '../../i18n/reports.en';
import { reportsTh } from '../../i18n/reports.th';
import { ExtraWithdrawal } from './ExtraWithdrawal';
import { rpc } from './useOps';

vi.mock('./useOps', () => ({ rpc: vi.fn() }));
type Props = Parameters<typeof ExtraWithdrawal>[0];
type RpcReply = Awaited<ReturnType<typeof rpc>>;
function reply(data: unknown, refused?: { code: string; message: string }): RpcReply {
  if (!refused) return { success: true, data, error: null, count: null, status: 200, statusText: 'OK' };
  const detail = { ...refused, name: 'PostgrestError', details: '', hint: '' };
  return { success: false, data: null, count: null, status: 400, statusText: 'Bad Request', error: { ...detail, toJSON: () => detail } };
}
const locales = [{ locale: 'en', copy: reportsEn }, { locale: 'th', copy: reportsTh }] as const;
let root: Root | null = null;
let current: Props;
const button = (label: string) => find(el => el.tagName === 'BUTTON' && el.textContent === label);
const alert = () => find(el => el.getAttribute('role') === 'alert');
afterEach(async () => { await act(async () => root?.unmount()); root = null; resetDom(); vi.resetAllMocks(); });
afterAll(removeDom);

async function mount(patch: Partial<Props> = {}) {
  const run = vi.fn<Props['run']>(async fn => { try { return !(await fn()).error; } catch { return false; } });
  current = { sessionId: 'meeting', available: true, copy: reportsEn, run, onWithdrawn: vi.fn(), onRefresh: vi.fn(), ...patch };
  root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(ExtraWithdrawal, current)); await settle(); });
  return current;
}
async function press(label: string) {
  const target = button(label); expect(target).not.toBeNull();
  await act(async () => { target!.focus(); target!.dispatchEvent(dom.click()); await settle(); });
  await act(settle);
}
async function rerender(patch: Partial<Props>) {
  current = { ...current, ...patch };
  await act(async () => { root!.render(createElement(ExtraWithdrawal, current)); await settle(); });
}

it.each(locales)('requires confirmation and permits keeping the meeting without a write in $locale', async ({ copy }) => {
  const props = await mount({ copy });
  expect(button(copy.withdrawConfirm)).toBeNull();
  await press(copy.withdraw);
  expect(dom.document.body.textContent).toContain(copy.withdrawHelp);
  const id = button(copy.withdrawConfirm)!.getAttribute('aria-describedby');
  expect(find(el => el.getAttribute('id') === id)?.textContent).toBe(copy.withdrawHelp);
  expect(rpc).not.toHaveBeenCalled();
  await press(copy.withdrawKeep);
  expect(button(copy.withdraw)).not.toBeNull(); expect(button(copy.withdrawConfirm)).toBeNull();
  expect(dom.document.activeElement === button(copy.withdraw)).toBe(true);
  expect(props.run).not.toHaveBeenCalled(); expect(props.onWithdrawn).not.toHaveBeenCalled();
});

it.each(locales)('submits one exact meeting, disables repeat clicks and refreshes after confirmation in $locale', async ({ copy }) => {
  let resolve!: (value: RpcReply) => void;
  vi.mocked(rpc).mockImplementation(() => new Promise(r => { resolve = r; }));
  const props = await mount({ copy }); await press(copy.withdraw);
  const click = reactProps(button(copy.withdrawConfirm)).onClick;
  await act(async () => { click(); click(); await settle(); });
  expect(rpc).toHaveBeenCalledExactlyOnceWith('withdraw_unscheduled_session', { p_id: 'meeting' });
  expect(button(copy.withdrawBusy)?.hasAttribute('disabled')).toBe(true);
  expect(find(el => el.getAttribute('aria-busy') === 'true')).not.toBeNull();
  expect(props.onWithdrawn).not.toHaveBeenCalled();
  await act(async () => { resolve(reply({ id: 'meeting', status: 'cancelled' })); await settle(); });
  expect(props.run).toHaveBeenCalledWith(expect.any(Function), copy.withdrawDone, { showFailureMessage: false, reloadOnFailure: true });
  expect(props.onWithdrawn).toHaveBeenCalledTimes(1); expect(props.onRefresh).toHaveBeenCalledTimes(1);
  expect(alert()).toBeNull();
});

it.each(locales)('preserves and focuses an actionable server refusal when the report changes in $locale', async ({ copy }) => {
  vi.mocked(rpc).mockResolvedValue(reply(null, { code: '42501', message: 'Session has a submitted log' }));
  const props = await mount({ copy }); await press(copy.withdraw); await press(copy.withdrawConfirm);
  expect(alert()?.textContent).toBe(copy.withdrawReported); expect(dom.document.activeElement).toBe(alert());
  expect(props.onWithdrawn).not.toHaveBeenCalled(); expect(props.onRefresh).toHaveBeenCalledTimes(1);
  await rerender({ available: false });
  expect(button(copy.withdraw)).toBeNull(); expect(alert()?.textContent).toBe(copy.withdrawReported);
});

it('does not expose private network errors or accept an unacknowledged response', async () => {
  const props = await mount();
  for (const answer of [reply(null), reply({ id: 'other', status: 'cancelled' }), reply({ id: 'meeting', status: 'scheduled' })]) {
    vi.mocked(rpc).mockResolvedValue(answer);
    await press(reportsEn.withdraw); await press(reportsEn.withdrawConfirm);
    expect(alert()?.textContent).toBe(reportsEn.withdrawError);
  }
  vi.mocked(rpc).mockRejectedValue(new Error('private network detail'));
  await press(reportsEn.withdraw); await press(reportsEn.withdrawConfirm);
  expect(alert()?.textContent).toBe(reportsEn.withdrawError); expect(dom.document.body.textContent).not.toContain('private');
  expect(props.onWithdrawn).not.toHaveBeenCalled(); expect(props.onRefresh).toHaveBeenCalledTimes(4);
});

it('fails closed when data is unavailable or a containing operation is busy', async () => {
  await mount({ available: false }); expect(button(reportsEn.withdraw)).toBeNull();
  await rerender({ available: true, disabled: true });
  expect(button(reportsEn.withdraw)?.hasAttribute('disabled')).toBe(true);
  await act(async () => { reactProps(button(reportsEn.withdraw)).onClick(); await settle(); });
  expect(button(reportsEn.withdrawConfirm)).toBeNull(); expect(rpc).not.toHaveBeenCalled();
});
