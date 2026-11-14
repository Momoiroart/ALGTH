import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as auth from '../../auth/AuthProvider';
import * as workspace from './useAdminWorkspace';
import { queueEn, queueTh } from './queue.i18n';
import type { OpsData } from '../useOps';

// G9: the Queue page's "place in a class" block when nothing is waiting and when its data does not load.
const empty = (): OpsData => ({
  classes: [], profiles: [], user_roles: [], class_members: [], student_profiles: [], courses: [], course_versions: [], lessons: [], modules: [],
  class_courses: [], class_lesson_access: [], lesson_progress: [], rooms: [], sessions: [], teaching_logs: [], attendance: [], pay_rates: [],
  payouts: [], audit_log: [],
});
vi.mock('../useOps', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../useOps')>()),
  useOpsData: () => ({ isPending: false, isError: false, isFetching: false, data: empty(), refetch: async () => undefined }),
}));
import { AdminQueue } from './AdminQueue';

function render(locale: 'en' | 'th', linked: 'failed' | 'none') {
  vi.spyOn(auth, 'useAuth').mockReturnValue({ locale, roles: ['admin'], session: { user: { id: 'u' } } } as unknown as ReturnType<typeof auth.useAuth>);
  vi.spyOn(workspace, 'useSharedAdminWorkspace').mockReturnValue({ enabled: true } as ReturnType<typeof workspace.useSharedAdminWorkspace>);
  const client = new QueryClient({ defaultOptions: { queries: { retryOnMount: false } } });
  if (linked === 'failed') client.getQueryCache().build(client, { queryKey: ['parent-registrations', 'u', 'linked'] })
    .setState({ status: 'error', error: Error('inbox unavailable'), fetchStatus: 'idle', errorUpdatedAt: 1 });
  else client.setQueryData(['parent-registrations', 'u', 'linked'], []);
  return renderToStaticMarkup(createElement(QueryClientProvider, { client },
    createElement(MemoryRouter, { initialEntries: ['/admin/queue'] }, createElement(AdminQueue))));
}
afterEach(() => vi.restoreAllMocks());

describe('Queue: place in a class (G9)', () => {
  for (const locale of ['en', 'th'] as const) {
    const copy = locale === 'en' ? queueEn : queueTh;
    it(`${locale}: says every linked pupil is in a class when none is waiting`, () => {
      const html = render(locale, 'none');
      expect(html).toContain(copy.placeEmpty);
      expect(html).not.toContain(copy.loadError);
    });
    it(`${locale}: says the linked sign-ups could not load and offers Try again`, () => {
      const html = render(locale, 'failed');
      expect(html).toContain(`<div role="alert"><p>${copy.loadError}</p><button type="button">${copy.retry}</button></div>`);
      expect(html).not.toContain(copy.placeEmpty);
    });
  }
});
