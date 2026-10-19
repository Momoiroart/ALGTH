import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { slipEn } from '../../slips/copy';
import type { AdminSlip } from '../../slips/api';

// Synthetic values only (rule 39h).
const auth = vi.hoisted(() => ({ roles: ['admin'] as string[] }));
vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', session: { user: { id: 'synthetic-admin' } }, roles: auth.roles }) }));
vi.mock('../../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc: vi.fn() }) }));
const { SessionSlips } = await import('./SessionSlips');

const row = (status: AdminSlip['status']): AdminSlip => ({ id: `slip-${status}`, session_id: 's1', starts_at: '2026-11-07T03:00:00Z', student_id: 'p1', student_name: 'Synthetic Pupil',
  parent_id: 'g1', parent_name: 'Synthetic Parent', mime: 'image/png', size_bytes: 12, status, uploaded_at: '2026-11-07T04:00:00Z', reviewed_at: null });
const render = (rows?: AdminSlip[] | null) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  if (rows !== undefined) client.setQueryData(['payment-slips-session', 'synthetic-admin', 's1'], rows);
  return renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(SessionSlips, { sessionId: 's1' })));
};

describe('admin session slips', () => {
  it('lists pupil, sender, status and the actions; an accepted slip cannot be accepted again', () => {
    const html = render([row('submitted'), row('accepted')]);
    for (const text of ['Synthetic Pupil', 'Synthetic Parent', slipEn.statuses.submitted, slipEn.statuses.accepted, slipEn.view, slipEn.adminNote]) expect(html).toContain(text);
    expect(html.match(/<button type="button" disabled="">Accept<\/button>/g)).toHaveLength(1);
  });
  it('says when a session has no slip', () => { expect(render([])).toContain(slipEn.adminEmpty); });
  it('a finished query with null data reads as no slip (Relief 18:03: it crashed the calendar dialog)', () => { expect(render(null)).toContain(slipEn.adminEmpty); });
  it('renders nothing for a teacher or a parent', () => {
    auth.roles = ['teacher', 'parent'];
    expect(render([row('submitted')])).toBe('');
    auth.roles = ['admin'];
  });
});
