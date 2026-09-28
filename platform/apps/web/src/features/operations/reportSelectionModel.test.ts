import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SessionCalendar } from './SessionCalendar';
import { addReportSelection, reportSelection } from './reportSelectionModel';

describe('report calendar selection', () => {
  const overnight = { id: 'overnight', starts_at: '2026-01-31T23:30:00+07:00', ends_at: '2026-02-01T00:30:00+07:00' };
  const morning = { id: 'morning', starts_at: '2026-02-01T09:00:00+07:00', ends_at: '2026-02-01T10:00:00+07:00' };
  const midnight = { id: 'midnight', starts_at: '2026-01-31T23:00:00+07:00', ends_at: '2026-02-01T00:00:00+07:00' };

  it('offers the same overnight classes that the real calendar counts on a new month', () => {
    const sessions = [overnight, morning, midnight];
    const html = renderToStaticMarkup(createElement(SessionCalendar, { sessions, month: '2026-02', summaryOnly: true, onMonthChange: () => {}, locale: 'en', titleForSession: session => session.id }));
    expect(html).toContain('Sunday, February 1, 2026 · 2 sessions');
    const selection = reportSelection(sessions, '2026-02', []);
    expect(selection.sessionsByDay.get('2026-02-01')?.map(session => session.id)).toEqual(['overnight', 'morning']);
    expect(selection.monthSessions.map(session => session.id)).toEqual(['overnight', 'morning']);
  });

  it('marks every visible date for a selected overnight report without duplicating the report', () => {
    const session = { id: 'two-days', starts_at: '2026-02-01T23:30:00+07:00', ends_at: '2026-02-02T00:30:00+07:00' };
    const selection = reportSelection([session], '2026-02', [session.id]);
    expect([...selection.markedDays]).toEqual(['2026-02-01', '2026-02-02']);
    expect(selection.monthSessions.map(row => row.id)).toEqual([session.id]);
  });

  it('does not select the next day for a session ending exactly at midnight', () => {
    const selection = reportSelection([midnight], '2026-02', [midnight.id]);
    expect(selection.sessionsByDay.size).toBe(0);
    expect(selection.monthSessions).toEqual([]);
    expect(selection.markedDays.size).toBe(0);
  });

  it('keeps one form when the same class is picked through both dates or month selection', () => {
    expect(addReportSelection(['overnight'], ['overnight'])).toEqual(['overnight']);
    expect(addReportSelection(['overnight'], ['overnight', 'morning'])).toEqual(['overnight', 'morning']);
  });
});
