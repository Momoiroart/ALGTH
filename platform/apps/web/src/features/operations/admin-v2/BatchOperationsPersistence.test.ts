import { dom, find, reactProps, settle, resetDom, removeDom } from '../payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import type { OpsData } from '../useOps';
import { BatchOperationsDialog } from './BatchOperationsDialog';
import { batchOperationsEn as t } from './batch-operations.i18n';
const auth = vi.hoisted(() => ({ locale: 'en', roles: ['teacher', 'admin'], session: { user: { id: 't' } } }));
vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => auth }));
let root: Root | null = null;
afterEach(async () => { await act(async () => root?.unmount()); root = null; resetDom(); });
afterAll(async () => { await settle(); removeDom(); });
const data = {
  classes: [{ id: 'c', name: 'Synthetic' }], profiles: [], student_profiles: [], pay_periods: [], teaching_logs: [], attendance: [],
  sessions: [{ id: 's', class_id: 'c', teacher_id: 't', starts_at: '2026-01-01T01:00:00Z', ends_at: '2026-01-01T02:00:00Z', status: 'scheduled' }],
  class_members: [{ class_id: 'c', student_id: 'p', joined_at: '2025-01-01T00:00:00Z' }],
} as unknown as OpsData;
async function mount(onConfirmBatch?: () => Promise<void>) {
  root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(BatchOperationsDialog, { data, isOpen: true, onClose() {}, onConfirmBatch })); await settle(); });
}
async function click(label: string) {
  const button = find(el => el.tagName === 'BUTTON' && el.textContent === label);
  await act(async () => { reactProps(button).onClick(); await settle(); });
}
it('never shows success with missing persistence', async () => {
  await mount(); expect(dom.document.body.textContent).toContain(t.persistenceUnavailable);
  expect(find(el => el.tagName === 'FIELDSET')?.getAttribute('disabled')).not.toBeNull();
  expect(dom.document.body.textContent).not.toContain(t.summary.confirmedSessions(1));
});
it('shows saving, blocks duplicates, and reports success only after callback resolves', async () => {
  let resolve!: () => void;
  const persist = vi.fn(() => new Promise<void>(done => { resolve = done; }));
  await mount(persist); await click(t.selectAll); await click(t.actions.confirmBatch);
  expect(persist).toHaveBeenCalledTimes(1); expect(dom.document.body.textContent).toContain(t.saving);
  expect(dom.document.body.textContent).not.toContain(t.summary.confirmedSessions(1));
  await click(t.saving); expect(persist).toHaveBeenCalledTimes(1);
  await act(async () => { resolve(); await settle(); });
  expect(dom.document.body.textContent).toContain(t.summary.confirmedSessions(1));
});
it('shows a safe error, not confirmation, for rejected persistence', async () => {
  await mount(async () => { throw new Error('server refused'); });
  await click(t.selectAll); await click(t.actions.confirmBatch);
  expect(find(el => el.getAttribute('role') === 'alert')?.textContent).toBe(t.saveFailed(0));
  expect(dom.document.body.textContent).not.toContain(t.summary.confirmedSessions(1));
});
