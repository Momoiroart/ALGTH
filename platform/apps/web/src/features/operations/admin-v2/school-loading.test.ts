import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { CalendarWorkspace } from '../CalendarWorkspace';
const state = vi.hoisted(() => ({ isPending: false, data: {} as unknown, isError: false, monthPending: true, monthError: false, refetch: vi.fn(), retryMonth: vi.fn() }));
vi.mock('../calendarData', () => ({ useCalendarData: () => state }));
vi.mock('../CalendarTab', () => ({ CalendarTab: () => null }));
vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', roles: ['admin'] }) }));
vi.mock('../useOps', () => ({ useOpsCopy: () => ({ loading: 'Loading', loadError: 'Load failed', retry: 'Retry' }), useOpsAction: () => ({ run: vi.fn(), message: null, busy: false }) }));
it('shows the skeleton for both metadata and month loading only in preview', () => {
  for (const initial of [false, true]) {
    state.isPending = initial; state.data = initial ? undefined : {};
    for (const preview of [false, true]) {
      const html = renderToStaticMarkup(createElement(CalendarWorkspace, { admin: true, preview }));
      expect(html.includes('admin-calendar-skeleton')).toBe(preview);
      if (preview) expect(html.match(/<span/g)).toHaveLength(8);
      expect(html).toContain('role="status"');
    }
  }
});
