import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import * as auth from '../../auth/AuthProvider';
import * as workspace from './useAdminWorkspace';
import { AdminHistory } from './AdminHistory';
import { historyEn, historyTh } from './history.i18n';
import { authEn } from '../../../i18n/auth.en';
import { authTh } from '../../../i18n/auth.th';
import { TWO_STEP_PATH } from '../../auth/totp';
import type { HistoryClass, HistoryMeeting, HistoryMeetingDetail } from './historyModel';

const K = '0b6e5c6e-1111-4222-8333-944455556666', M = '0b6e5c6e-1111-4222-8333-944455557777';
const klass: HistoryClass = { id: K, code: 'SYN-A1', branch: 'demo', course: { id: 'c', name: 'Synthetic course' }, starts_on: '2026-05-01', ends_on: '2026-06-30',
  class_id: null, class_name: null, current: false, meetings: 2 };
const meeting: HistoryMeeting = { id: M, starts_at: '2026-05-04T03:00:00Z', ends_at: null, class: { id: K, code: 'SYN-A1' }, room: null, kind: 'group',
  reports: 1, reported_present: null, reported_total: 4, people: { present: 2, absent: 0, unknown: 1 }, source_rows: 3 };

function render(search: string, seed: (client: QueryClient) => void, locale: 'en' | 'th' = 'en') {
  vi.spyOn(auth, 'useAuth').mockReturnValue({ locale, roles: ['admin'], session: { user: { id: 'u' } } } as unknown as ReturnType<typeof auth.useAuth>);
  vi.spyOn(auth, 'useAuthCopy').mockReturnValue((locale === 'en' ? authEn : authTh) as ReturnType<typeof auth.useAuthCopy>);
  vi.spyOn(workspace, 'useSharedAdminWorkspace').mockReturnValue({ enabled: true } as ReturnType<typeof workspace.useSharedAdminWorkspace>);
  // A seeded refusal stays one in the static render (no fetch on mount).
  const client = new QueryClient({ defaultOptions: { queries: { retryOnMount: false } } });
  seed(client);
  return renderToStaticMarkup(createElement(QueryClientProvider, { client },
    createElement(MemoryRouter, { initialEntries: [`/admin/history${search}`] }, createElement(AdminHistory))));
}
const pages = <T,>(rows: T[]) => ({ pages: [{ rows, next: null }], pageParams: [null] });
afterEach(() => vi.restoreAllMocks());

for (const locale of ['en', 'th'] as const) it(`${locale}: lists months, archived classes and meetings with recorded and matched counts apart`, () => {
  const copy = locale === 'en' ? historyEn : historyTh;
  const html = render('?from=2026-05-01&to=2026-06-30', client => {
    client.setQueryData(['history-months', 'u', '2026-05-01', '2026-06-30'], { rows: [{ month: '2026-05', meetings: 1, reports: 1,
      people: { present: 2, absent: 0, unknown: 1 }, source_rows: 3, notes: { class: 0, comment: 0 } }] });
    client.setQueryData(['history-classes', 'u', ''], pages([klass]));
    client.setQueryData(['history-meetings', 'u', '2026-05-01', '2026-06-30', null], pages([meeting]));
  }, locale);
  for (const text of [copy.badge, copy.monthsTitle, copy.archived, 'SYN-A1', copy.recorded, copy.matched,
    copy.ofTotal(copy.unknown, '4'), copy.matchedLine('2', '0', '1'), copy.kind.group]) expect(html).toContain(text);
  expect(html).toContain(`href="/admin/history?from=2026-05-01&amp;to=2026-06-30&amp;meeting=${M}"`);
  expect(html).toContain(`class=${K}`);
  expect(html).toContain(locale === 'th' ? '1 พฤษภาคม 2569' : '1 May 2026');
  expect(html).toContain(locale === 'th' ? '30 มิถุนายน 2569' : '30 June 2026');
  expect(html).toMatch(/name="from"[^>]*value="2026-05-01"/);
  expect(html).toMatch(/name="to"[^>]*value="2026-06-30"/);
  expect(html).not.toContain(copy.more); // next is null
  expect(html).not.toMatch(/<(input|button)[^>]*(edit|approve|submit-log)/i);
});

it('shows one meeting with its report, attendance and a full-note button only for a cut preview', () => {
  const detail: HistoryMeetingDetail = { ...meeting, reports: [{ id: 'r', submitted_at: null, author: { person_id: null, name: null, kind: 'erased' }, lessons: [],
    reported_present: 2, reported_total: 4, class_note: { id: 'n1', preview: 'x'.repeat(160), length: 300 },
    attendance: [{ person_id: 'p1', name: 'Synthetic Pupil', status: 'unknown', comment: { id: 'n2', preview: 'short', length: 5 } }] }] };
  const html = render(`?q=SYN&meeting=${M}`, client => client.setQueryData(['history-meeting', 'u', M], detail));
  for (const text of [historyEn.back, historyEn.reportTitle(1), historyEn.notSubmitted, historyEn.noName, historyEn.authorKind.erased,
    historyEn.noLessons, 'Synthetic Pupil', historyEn.status.unknown, 'short', historyEn.ofTotal('2', '4')]) expect(html).toContain(text);
  expect(html.match(new RegExp(historyEn.showFull, 'g'))).toHaveLength(1);
  expect(html).toContain('href="/admin/history?q=SYN"');
});

it('Show is the page\'s one primary button (Relief 30 Oct)', () => {
  const html = render('?from=2026-05-01&to=2026-06-30', () => {});
  expect(html).toContain(`<button type="submit" class="primary">${historyEn.show}</button>`);
  expect(html.match(/class="primary"/g)).toHaveLength(1);
});

for (const locale of ['en', 'th'] as const) it(`${locale}: without two-step the refusal comes first, above the dates, and leads to two-step sign-in (Relief 30 Oct)`, () => {
  const copy = locale === 'en' ? historyEn : historyTh, authCopy = locale === 'en' ? authEn : authTh;
  const html = render('?from=2026-05-01&to=2026-06-30', client => {
    client.getQueryCache().build(client, { queryKey: ['history-months', 'u', '2026-05-01', '2026-06-30'] })
      .setState({ status: 'error', error: Object.assign(Error('denied'), { code: '42501' }), fetchStatus: 'idle', errorUpdatedAt: 1 });
  }, locale);
  const denied = copy.errors.denied.replaceAll("'", '&#x27;'), note = html.indexOf(denied);
  expect(note).toBeGreaterThan(-1);
  expect(note).toBeLessThan(html.indexOf(copy.rangeTitle));
  expect(html.split(denied)).toHaveLength(2);
  expect(html).toContain(`href="${TWO_STEP_PATH}" data-discover="true">${authCopy.twoStep.link}</a>`);
  expect(html).not.toContain(copy.retry);
  expect(html).not.toContain(copy.loading);
});

it('refuses a range the reads would refuse before asking them', () => {
  const html = render('?from=2025-01-01&to=2026-06-30', () => {});
  expect(html).toContain(historyEn.rangeInvalid);
  expect(html).not.toContain(historyEn.monthsTitle);
});
