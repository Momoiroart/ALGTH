import { dom, removeDom, resetDom, settle } from '../payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, expect, it, vi } from 'vitest';

// Synthetic values only (rule 39h). Counts the slip RPCs a remounted panel sends (calendar-cancel:46 saw ~3 per dialog open).
const calls = vi.hoisted(() => [] as string[]);
vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', session: { user: { id: 'synthetic-admin' } }, roles: ['admin'] }) }));
vi.mock('../../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc: async (name: string) => { calls.push(name); return { data: name === 'list_payment_slips' ? [] : false, error: null }; } }) }));
const { SessionSlips } = await import('./SessionSlips');

let root: Root | undefined;
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; calls.length = 0; resetDom(); });
afterAll(removeDom);

it('a remounted session panel reuses its fresh slip reads; another session reads its own list', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } });
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node);
  root = createRoot(node as unknown as HTMLElement);
  const show = (sessionId: string | null, mount = 0) => act(async () => {
    root!.render(createElement(QueryClientProvider, { client }, sessionId ? createElement(SessionSlips, { key: `${sessionId}-${mount}`, sessionId }) : null));
    await settle();
  });
  for (let mount = 0; mount < 3; mount++) { await show('s1', mount); await show(null); }
  expect(calls).toEqual(['list_payment_slips', 'payment_slip_qr_enabled']);
  await show('s2');
  expect(calls).toEqual(['list_payment_slips', 'payment_slip_qr_enabled', 'list_payment_slips']);
});
