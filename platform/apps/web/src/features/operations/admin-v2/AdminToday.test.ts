import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as auth from '../../auth/AuthProvider';
import * as workspace from './useAdminWorkspace';
import { adminTodayEn, adminTodayTh } from '../../../i18n/admin-today';
import type { OpsData } from '../useOps';

// G9: Today's refusal and failure states. The school data comes from a fixed stub; the sign-up check is seeded in the cache.
const ops = vi.hoisted(() => ({ failed: false }));
const empty = (): OpsData => ({
  classes: [], profiles: [], user_roles: [], class_members: [], student_profiles: [], courses: [], course_versions: [], lessons: [], modules: [],
  class_courses: [], class_lesson_access: [], lesson_progress: [], rooms: [], sessions: [], teaching_logs: [], attendance: [], pay_rates: [],
  payouts: [], audit_log: [],
});
vi.mock('../useOps', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../useOps')>()),
  useOpsData: () => ops.failed ? { isPending: false, isError: true, isFetching: false, data: undefined, refetch: async () => undefined }
    : { isPending: false, isError: false, isFetching: false, data: empty(), refetch: async () => undefined },
}));
import { AdminToday } from './AdminToday';

type Signups = 'failed' | 'none';
function render(locale: 'en' | 'th', signups: Signups, roles = ['admin']) {
  vi.spyOn(auth, 'useAuth').mockReturnValue({ locale, roles, session: { user: { id: 'u' } } } as unknown as ReturnType<typeof auth.useAuth>);
  vi.spyOn(workspace, 'useSharedAdminWorkspace').mockReturnValue({ enabled: true } as ReturnType<typeof workspace.useSharedAdminWorkspace>);
  const client = new QueryClient({ defaultOptions: { queries: { retryOnMount: false } } });
  if (signups === 'failed') client.getQueryCache().build(client, { queryKey: ['today-signups', 'u'] })
    .setState({ status: 'error', error: Error('inbox unavailable'), fetchStatus: 'idle', errorUpdatedAt: 1 });
  else client.setQueryData(['today-signups', 'u'], []);
  return renderToStaticMarkup(createElement(QueryClientProvider, { client },
    createElement(MemoryRouter, { initialEntries: ['/admin/today'] }, createElement(AdminToday))));
}
const text = (s: string) => s.replaceAll("'", '&#x27;');
afterEach(() => { ops.failed = false; vi.restoreAllMocks(); });

describe('Today at school (G9)', () => {
  for (const locale of ['en', 'th'] as const) {
    const copy = locale === 'en' ? adminTodayEn : adminTodayTh;
    it(`${locale}: a failed sign-up check is a card with Try again, never All clear`, () => {
      const html = render(locale, 'failed');
      expect(html).toContain('data-state="issues"');
      expect(html).not.toContain(text(copy.allClear));
      expect(html).toContain(text(copy.signupsError));
      expect(html).toContain(text(copy.signupsErrorDetail));
      expect(html).toMatch(new RegExp(`<li[^>]*data-kind="signup"[^>]*role="alert"`));
      expect(html).toContain(`<button type="button">${text(copy.retry)}</button>`);
    });
    it(`${locale}: with no sign-ups and nothing else due, the band says All clear`, () => {
      const html = render(locale, 'none');
      expect(html).toContain('data-state="clear"');
      expect(html).toContain(text(copy.allClear));
      expect(html).not.toContain(text(copy.signupsError));
    });
    it(`${locale}: when the school data does not load, it says so and offers Try again`, () => {
      ops.failed = true;
      const html = render(locale, 'none');
      expect(html).toContain(`<div class="school-today-error" role="alert"><p>${text(copy.loadError)}</p>`);
      expect(html).toContain(text(copy.retry));
      expect(html).not.toContain(text(copy.allClear));
    });
  }
  it('sends a teacher without the admin role away (renders nothing in place)', () => {
    expect(render('en', 'none', ['teacher'])).toBe('');
  });
});
