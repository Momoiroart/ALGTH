import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { CalendarWorkspace } from '../CalendarWorkspace';
const state = vi.hoisted(() => ({ isPending: false, data: {} as unknown, isError: false, monthPending: true, monthError: false, refetch: vi.fn(), retryMonth: vi.fn() }));
vi.mock('../calendarData', () => ({ useCalendarData: () => state }));
const tab = vi.hoisted(() => ({ props: {} as Record<string, unknown> }));
vi.mock('../CalendarTab', () => ({ CalendarTab: (props: Record<string, unknown>) => { tab.props = props; return null; } }));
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
it('opens the day a Schedule changes line links to, and ignores a bad date (card o28-changes)', () => {
  state.isPending = false; state.data = {}; state.monthPending = false;
  for (const [search, view, month, day] of [['?date=2026-11-06', 'day', '2026-11', '2026-11-06'], ['?date=2026-02-30', 'month', undefined, undefined]]) {
    vi.stubGlobal('location', { search });
    renderToStaticMarkup(createElement(CalendarWorkspace, { admin: false }));
    expect(tab.props.view).toBe(view);
    if (month) expect([tab.props.month, tab.props.selectedDate]).toEqual([month, day]);
  }
  vi.unstubAllGlobals();
});
