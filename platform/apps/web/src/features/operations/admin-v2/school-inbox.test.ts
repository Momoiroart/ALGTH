import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { AdminWorkspaceContext } from './useAdminWorkspace';
import { RegistrationInbox, registrationAge } from '../registrations/RegistrationInbox';
import type { RegistrationRow } from '../registrations/api';

vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', session: { user: { id: 'demo-admin' } }, roles: ['admin'] }) }));
const row: RegistrationRow = { id: 'r1', created_at: '2026-10-19T03:00:00Z', status: 'new', email: 'parent@example.test', course_id: null, course: null, weekdays: [], time_band: 'any', delete_after: null, linked_parent_id: null, known_parent: false, children: [] };
function render(preview: boolean, rows?: RegistrationRow[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  if (rows) client.setQueryData(['parent-registrations', 'demo-admin', 'new'], rows);
  return renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(AdminWorkspaceContext.Provider,
    { value: { enabled: preview, toggle() {}, setEnabled() {} } }, createElement(RegistrationInbox))));
}
it('uses the real received timestamp with relative text and retains the absolute date', () => {
  const now = Date.parse('2026-10-20T03:00:00Z');
  expect(registrationAge(row.created_at, 'en', now)).toBe('yesterday');
  expect(registrationAge(row.created_at, 'th', now)).toBe('\u0e40\u0e21\u0e37\u0e48\u0e2d\u0e27\u0e32\u0e19');
  expect(registrationAge('invalid', 'en', now)).toBe('Date unavailable');
  expect(registrationAge('2026-10-24T03:00:00Z', 'en', now)).toBe('Future timestamp: 24 Oct 2026');
  expect(registrationAge('2026-10-18T04:00:00Z', 'en', now)).toBe('2 days ago');
  expect(registrationAge('2026-10-19T16:59:00Z', 'en', Date.parse('2026-10-19T17:01:00Z'))).toBe('yesterday');
  const html = render(true, [row]);
  expect(html).toContain('class="reg-inbox school-inbox"');
  expect(html).toContain('dateTime="2026-10-19T03:00:00Z" title="19 Oct 2026"');
  expect(html).toContain('data-status="new"');
  expect(html).not.toContain('tel:');
});
it('leaves legacy list presentation off and adds recovery guidance only in preview', () => {
  expect(render(false, [row])).not.toContain('school-inbox-status');
  expect(render(false, [row])).not.toContain('<time');
  expect(render(true, [])).toContain('Choose another status');
  expect(render(false, [])).not.toContain('Choose another status');
  expect(render(true, [row])).toContain('<option value="all">All requests</option>');
  expect(render(false, [row])).not.toContain('value="all"');
  expect(render(true)).toContain('role="status"');
});


it('tolerates at most one minute of device clock skew, including midnight', () => {
  const now = Date.parse('2026-10-19T16:59:50Z');
  expect(registrationAge('2026-10-19T17:00:30Z', 'en', now)).toBe('this minute');
  expect(registrationAge('2026-10-19T17:00:50Z', 'en', now)).toBe('this minute');
  expect(registrationAge('2026-10-19T17:00:51Z', 'en', now)).toMatch(/^Future timestamp:/);
});
