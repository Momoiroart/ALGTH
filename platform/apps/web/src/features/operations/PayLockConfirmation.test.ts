import { dom, find, reactProps, resetDom, removeDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { PayTab } from './PayTab';
import type { OpsData } from './useOps';
import { adminRefinementEn as copy } from '../../i18n/adminRefinement.en';
const mock = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', roles: ['admin'], session: { user: { id: 'admin' } } }) }));
vi.mock('./useOps', async original => ({ ...await original<typeof import('./useOps')>(), rpc: mock.rpc }));
let root: Root | undefined;
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; resetDom(); vi.clearAllMocks(); });
afterAll(removeDom);
const fixture = { classes: [], profiles: [], user_roles: [], sessions: [], teaching_logs: [], payouts: [], pay_periods: [],
 class_members: [], student_profiles: [], courses: [], course_versions: [], lessons: [], modules: [], class_courses: [],
 class_lesson_access: [], lesson_progress: [], rooms: [], attendance: [], pay_rates: [], audit_log: [] } as OpsData;
it('does not lock on first click or cancel; confirms the displayed period once', async () => {
 const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
 mock.rpc.mockResolvedValue({ error: null });
 await act(async () => { root!.render(createElement(MemoryRouter, { initialEntries: ['/admin/pay?from=2026-09-01&to=2026-09-15'] },
 createElement(QueryClientProvider, { client: new QueryClient() }, createElement(PayTab, { data: fixture, admin: true,
 run: async fn => { await fn(); return true; } })))); await settle(); });
 const open = () => find(e => e.tagName === 'BUTTON' && e.textContent === 'Lock a finished pay period');
 await act(async () => { reactProps(open()).onClick(); await settle(); });
 expect(mock.rpc).not.toHaveBeenCalled();
 expect(dom.document.body.textContent).toContain(copy.warning);
 expect(dom.document.body.textContent).toContain('2026-09-16');
 await act(async () => { reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === copy.cancel)).onClick(); await settle(); });
 expect(mock.rpc).not.toHaveBeenCalled();
 await act(async () => { reactProps(open()).onClick(); await settle(); });
 const submit = reactProps(find(e => e.tagName === 'FORM' && e.getAttribute('aria-label') === copy.confirm)).onSubmit;
 await act(async () => { await Promise.all([submit({ preventDefault() {} }), submit({ preventDefault() {} })]); await settle(); });
 expect(mock.rpc).toHaveBeenCalledTimes(1);
 expect(mock.rpc).toHaveBeenCalledWith('lock_pay_period', { p_date: '2026-09-01' });
});
