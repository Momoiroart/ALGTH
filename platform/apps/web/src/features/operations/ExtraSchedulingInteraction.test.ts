import { dom, find, reactProps, settle, resetDom, removeDom } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { CustomClassDialog } from './LogsTab';
import { rpc } from './useOps';
import { reportsEn } from '../../i18n/reports.en';
import { reportsTh } from '../../i18n/reports.th';

vi.mock('./useOps', () => ({ rpc: vi.fn() }));
let root: Root | null = null;
afterEach(async () => { await act(async () => root?.unmount()); root = null; resetDom(); vi.resetAllMocks(); vi.useRealTimers(); });
afterAll(removeDom);

it.each([reportsEn, reportsTh])('requires an explicit replacement for an unavailable scheduling class, with its name in the receipt', async copy => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-02T03:00:00Z'));
  const created = { id: 'extra', class_id: 'active', starts_at: new Date().toISOString(), status: 'scheduled' };
  vi.mocked(rpc).mockResolvedValue({ data: created, error: null } as Awaited<ReturnType<typeof rpc>>);
  const onCreated = vi.fn();
  root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  await act(async () => {
    root!.render(createElement(CustomClassDialog, { open: true, purpose: 'schedule',
      classes: [{ id: 'active', name: 'Synthetic active class', status: 'active' }], sessions: [], rooms: [],
      defaultClass: 'paused', defaultDay: '', copy, run: async fn => !(await fn()).error, onClose: () => {}, onCreated }));
    await settle();
  });
  const select = () => find(el => el.getAttribute('id') === 'report-custom-class');
  expect(reactProps(select()).value).toBe('');
  expect(dom.document.body.textContent).toContain(copy.extraChooseActive);
  expect(reactProps(select())['aria-describedby']).toContain('report-class-unavailable');
  expect(rpc).not.toHaveBeenCalled();
  await act(async () => { reactProps(select()).onChange({ target: { value: 'active' } }); await settle(); });
  expect(reactProps(select()).value).toBe('active');
  expect(dom.document.body.textContent).not.toContain(copy.extraChooseActive);
  expect(reactProps(select())['aria-describedby'] ?? '').not.toContain('report-class-unavailable');
  // Date alone is fixed; React's settling timers remain real.
  const current = new Date(); current.setMinutes(current.getMinutes() + 2, 0, 0);
  const bangkok = new Date(current.getTime() + 7 * 3600000).toISOString();
  await act(async () => { reactProps(find(el => el.getAttribute('id') === 'report-custom-time')).onChange({ target: { value: bangkok.slice(11, 16) } }); await settle(); });
  await act(async () => { await reactProps(find(el => el.tagName === 'FORM')).onSubmit({ preventDefault() {}, currentTarget: {} }); await settle(); });
  expect(rpc).toHaveBeenCalledWith('schedule_extra_session', expect.objectContaining({ p_class: 'active' }));
  expect(onCreated).toHaveBeenCalledExactlyOnceWith({ ...created, class_name: 'Synthetic active class' });
});
