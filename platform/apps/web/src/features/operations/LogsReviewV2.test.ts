import { dom, elementsIn, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { opsEn } from '../../i18n/ops.en';
import { reportsEn } from '../../i18n/reports.en';
import { logPageEn } from './admin-v2/log-audit.i18n';
import type { OpsData } from './useOps';

const mock = vi.hoisted(() => ({ rpc: vi.fn(), roles: ['admin'] }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', session: { user: { id: 'admin' } }, roles: mock.roles }) }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ from: () => ({ select: () => ({ eq: () => ({ order: async () => ({ data: [], error: null }) }) }) }) }) }));
vi.mock('./useOps', async importOriginal => ({ ...await importOriginal<typeof import('./useOps')>(), rpc: mock.rpc }));
import { LogsTab } from './LogsTab';
import { ReportFilterButtons } from './admin-v2/ReportFilterButtons';

const meeting = (id: string) => ({ id, class_id: 'class', teacher_id: 'teacher', status: 'scheduled', starts_at: '2000-01-01T09:00:00+07:00', ends_at: '2000-01-01T10:00:00+07:00', room_id: 'room', pay_kind: 'regular', course_levels: ['demo'] });
const log = (id: string) => ({ id, session_id: id, author_id: 'teacher', status: 'submitted', updated_at: 'u', created_at: '2000-01-01T04:00:00Z', present: 3, total: 4, lessons: ['demo-lesson'] });
const data = (logs: string[]) => ({
  classes: [{ id: 'class', name: 'Synthetic class', status: 'active', needs_admin_review: false }],
  sessions: logs.map(meeting), teaching_logs: logs.map(log), rooms: [], class_members: [], attendance: [],
  profiles: [{ id: 'teacher', display_name: 'Demo Teacher' }],
}) as unknown as OpsData;
let root: Root | undefined, client: QueryClient;
const mount = async (logs: string[], preview: boolean) => {
  mock.rpc.mockImplementation(async (_name: string, args: { p_log: string }) => ({ data: { matches: args.p_log === 'clean', flags: args.p_log === 'clean' ? [] : ['demo-flag'] }, error: null }));
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(MemoryRouter, { initialEntries: ['/admin/logs'] }, createElement(LogsTab, { data: data(logs), run: async () => true, admin: true, preview })))); await settle(); });
  await act(async () => { await settle(); });
};
const byClass = (name: string) => find(e => (e.getAttribute('class') ?? '').split(' ').includes(name));
const cards = () => elementsIn(dom.document.body).filter(e => e.tagName === 'ARTICLE');
const button = (text: string) => find(e => e.tagName === 'BUTTON' && e.textContent.startsWith(text));
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; client?.clear(); mock.rpc.mockReset(); mock.roles = ['admin']; resetDom(); });
afterAll(removeDom);

describe('new admin view class log review', () => {
  it('puts the queue first, counts ready reports and filters by group', async () => {
    await mount(['clean', 'flagged'], true);
    const all = elementsIn(dom.document.body), review = byClass('admin-log-review')!, monitor = byClass('report-monitor')!;
    expect(all.indexOf(review)).toBeLessThan(all.indexOf(monitor));
    expect(review.textContent).toContain(logPageEn.line(2, 1));
    expect(button(reportsEn.approveClean.replace('{n}', '1'))).toBeTruthy();
    expect(cards()).toHaveLength(2);
    await act(async () => { reactProps(button(logPageEn.groups.check)).onClick(); await settle(); });
    expect(cards()).toHaveLength(1);
    const evidence = elementsIn(cards()[0]).find(e => e.getAttribute('class') === 'ops-evidence')!;
    expect(evidence.getAttribute('data-evidence')).toBe('flag');
    expect(reactProps(button(logPageEn.groups.check))['aria-pressed']).toBe(true);
    await act(async () => { reactProps(button(logPageEn.groups.clean)).onClick(); await settle(); });
    expect(cards()).toHaveLength(1);
    expect(elementsIn(cards()[0]).find(e => e.getAttribute('class') === 'ops-evidence')!.getAttribute('data-evidence')).toBe('ok');
  });

  it('shows a clear band when nothing waits', async () => {
    await mount([], true);
    expect(byClass('school-today-band')!.textContent).toContain(opsEn.noReview);
    expect(find(e => e.getAttribute('aria-label') === logPageEn.filter)).toBeFalsy();
  });

  it('adds not written per teacher and sent back, filtered by teacher, with the own form behind one button (step 1)', async () => {
    const value = data(['clean']);
    value.profiles.push({ id: 'paused', display_name: 'Demo Paused Teacher', status: 'frozen' });
    value.sessions.push({ ...meeting('none'), teacher_id: 'paused' }, { ...meeting('back'), starts_at: '2000-01-02T09:00:00+07:00' });
    value.teaching_logs.push({ ...log('back'), status: 'rejected', review_reason: 'Synthetic fix the attendance', reviewed_at: new Date(Date.now() - 2 * 86_400_000).toISOString() });
    mock.roles = ['admin', 'teacher']; mock.rpc.mockImplementation(async () => ({ data: { matches: true, flags: [] }, error: null }));
    const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(MemoryRouter, { initialEntries: ['/admin/logs'] }, createElement(LogsTab, { data: value, run: async () => true, admin: true, preview: true })))); await settle(); });
    const review = byClass('admin-log-review')!;
    const headings = () => elementsIn(review).filter(e => e.tagName === 'H3' && e.getAttribute('class') === 'admin-log-group').map(e => e.textContent);
    expect(headings()).toEqual([logPageEn.waiting(1), logPageEn.notWritten(1), logPageEn.sentBack(1)]);
    const write = find(e => e.getAttribute('data-kind') === 'write')!;
    expect(write.textContent).toContain('Demo Paused Teacher'); expect(write.textContent).toContain(opsEn.frozen);
    expect(elementsIn(write).find(e => e.tagName === 'A')!.getAttribute('href')).toBe('/admin/classes?class=class');
    expect(find(e => e.getAttribute('data-kind') === 'sent-back')!.textContent).toContain(logPageEn.sentAgo(2));
    await act(async () => { reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === 'Demo Teacher2')!).onClick(); await settle(); });
    expect(headings()).toEqual([logPageEn.waiting(1), logPageEn.notWritten(0), logPageEn.sentBack(1)]);
    expect(find(e => e.tagName === 'SUMMARY')!.textContent).toBe(logPageEn.ownReport);
    // Review fix F2: changing the dates drops the teacher choice, so nothing stays hidden behind a missing button.
    await act(async () => { reactProps(find(e => e.tagName === 'BUTTON' && e.getAttribute('aria-label') === logPageEn.earlier)!).onClick(); await settle(); });
    await act(async () => { reactProps(button(logPageEn.allDates)).onClick(); await settle(); });
    expect(headings()).toEqual([logPageEn.waiting(1), logPageEn.notWritten(1), logPageEn.sentBack(1)]);
  });

  it('keeps "All teachers" while a teacher is chosen, even with no teacher left in the dates (review fix F2)', () => {
    const html = renderToStaticMarkup(createElement(ReportFilterButtons, { filter: { teacherId: 'gone' }, onChange: () => {}, teachers: [], today: '2026-10-26', locale: 'en' }));
    expect(html).toContain(`>${logPageEn.allTeachers}</button>`);
    expect(renderToStaticMarkup(createElement(ReportFilterButtons, { filter: {}, onChange: () => {}, teachers: [], today: '2026-10-26', locale: 'en' }))).not.toContain(logPageEn.allTeachers);
  });

  it('keeps ‹ 1–15 · 16–31 › on one phone line, with "All dates" on its own line above (G9 minor 4)', () => {
    const html = renderToStaticMarkup(createElement(ReportFilterButtons, { filter: {}, onChange: () => {}, teachers: [], today: '2026-10-26', locale: 'en' }));
    const dates = html.match(/<div class="admin-segments admin-report-dates" role="group" aria-label="[^"]+">([\s\S]*?)<\/div>/)?.[1] ?? '';
    // Order: All dates, ‹, the two halves, ›: five buttons, "All dates" first.
    expect(dates.match(/<button/g)).toHaveLength(5);
    expect(dates).toMatch(new RegExp(`^<button[^>]*>${logPageEn.allDates}</button><button[^>]*aria-label="${logPageEn.earlier}"`));
    expect(dates).toMatch(new RegExp(`aria-label="${logPageEn.later}"[^>]*>(?:(?!<button).)*</button>$`, 's'));
    const css = readFileSync(new URL('./admin-v2/log-audit.css', import.meta.url), 'utf8');
    const phone = css.slice(css.indexOf('@media (max-width: 639px)'));
    expect(phone).toContain('.admin-v2 .admin-report-filters .admin-report-dates { display: grid; grid-template-columns: 44px minmax(0, 1fr) minmax(0, 1fr) 44px;');
    expect(phone).toContain('.admin-v2 .admin-report-dates > button:first-child { grid-column: 1 / -1; }');
  });

  it('never counts a report with feedback for parents as clean (review fix F1)', async () => {
    const value = data(['clean', 'family']);
    value.teaching_logs[1].parent_feedback = 'Synthetic class feedback';
    mock.rpc.mockImplementation(async () => ({ data: { matches: true, flags: [] }, error: null }));
    const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(MemoryRouter, { initialEntries: ['/admin/logs'] }, createElement(LogsTab, { data: value, run: async () => true, admin: true, preview: true })))); await settle(); });
    await act(async () => { await settle(); });
    expect(button(reportsEn.approveClean.replace('{n}', '1'))).toBeTruthy();
    expect(button(reportsEn.approveClean.replace('{n}', '2'))).toBeFalsy();
  });

  it('approves only the clean reports on screen, after the group and teacher filter (Owner 32a)', async () => {
    const value = data(['clean', 'clean-b', 'flagged']);
    value.profiles.push({ id: 'other', display_name: 'Demo Other Teacher' });
    value.sessions[1].teacher_id = 'other'; value.teaching_logs[1].author_id = 'other';
    mock.rpc.mockImplementation(async (_name: string, args: { p_log: string }) => ({ data: { matches: args.p_log !== 'flagged', flags: args.p_log === 'flagged' ? ['demo-flag'] : [] }, error: null }));
    const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const run = async (work: () => Promise<unknown>) => { await work(); return true; };
    await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(MemoryRouter, { initialEntries: ['/admin/logs'] }, createElement(LogsTab, { data: value, run: run as never, admin: true, preview: true })))); await settle(); });
    await act(async () => { await settle(); });
    const bulk = () => button(reportsEn.approveClean.split('(')[0]);
    expect(byClass('admin-log-review')!.textContent).toContain(logPageEn.line(3, 2));
    expect(bulk()!.textContent).toContain('(2)');
    // The "to check" group shows no clean report, so there is nothing to approve in bulk.
    await act(async () => { reactProps(button(logPageEn.groups.check)).onClick(); await settle(); });
    expect(bulk()).toBeFalsy();
    expect(find(e => (e.getAttribute('class') ?? '').includes('admin-log-clean-help'))).toBeFalsy();
    await act(async () => { reactProps(find(e => e.tagName === 'BUTTON' && /^\d+$/.test(e.textContent.slice(logPageEn.groups.all.length)) && e.textContent.startsWith(logPageEn.groups.all))).onClick(); await settle(); });
    // One teacher chosen: the count drops and only that teacher's clean report is approved.
    await act(async () => { reactProps(find(e => e.tagName === 'BUTTON' && e.textContent.startsWith('Demo Teacher'))!).onClick(); await settle(); });
    expect(bulk()!.textContent).toContain('(1)');
    mock.rpc.mockClear();
    await act(async () => { reactProps(bulk()).onClick(); await settle(); });
    const approved = mock.rpc.mock.calls.filter(([name]) => name === 'review_teaching_log').map(([, args]) => (args as { p_log: string }).p_log);
    expect(approved).toEqual(['clean']);
  });

  it('shows on each teacher button the rows the list shows for that teacher, under the group chosen (G9 minor 3)', async () => {
    const value = data(['clean', 'flagged', 'clean-b']);
    value.profiles.push({ id: 'other', display_name: 'Demo Other Teacher' });
    value.sessions[2].teacher_id = 'other'; value.teaching_logs[2].author_id = 'other';
    // Demo Teacher also has two meetings with no report: one "not written" row, not two.
    value.sessions.push(meeting('none-a'), { ...meeting('none-b'), starts_at: '2000-01-02T09:00:00+07:00' });
    mock.rpc.mockImplementation(async (_name: string, args: { p_log: string }) => ({ data: { matches: args.p_log !== 'flagged', flags: args.p_log === 'flagged' ? ['demo-flag'] : [] }, error: null }));
    const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(MemoryRouter, { initialEntries: ['/admin/logs'] }, createElement(LogsTab, { data: value, run: async () => true, admin: true, preview: true })))); await settle(); });
    await act(async () => { await settle(); });
    const teacherButtons = () => elementsIn(dom.document.body).filter(e => e.tagName === 'BUTTON' && /^Demo (Other )?Teacher\d+$/.test(e.textContent)).map(e => e.textContent);
    const rows = () => cards().length + elementsIn(dom.document.body).filter(e => ['write', 'sent-back'].includes(e.getAttribute('data-kind') ?? '')).length;
    // All: Demo Teacher has 2 waiting + 1 not-written row = 3 (the old number was 4, one per meeting).
    expect(teacherButtons()).toEqual(['Demo Other Teacher1', 'Demo Teacher3']);
    // "To check": Demo Other Teacher's clean report is not listed; the button stays, at 0.
    await act(async () => { reactProps(button(logPageEn.groups.check)).onClick(); await settle(); });
    expect(teacherButtons()).toEqual(['Demo Other Teacher0', 'Demo Teacher2']);
    await act(async () => { reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === 'Demo Teacher2')!).onClick(); await settle(); });
    expect(rows()).toBe(2);
    await act(async () => { reactProps(button(logPageEn.groups.clean)).onClick(); await settle(); });
    expect(teacherButtons()).toEqual(['Demo Other Teacher1', 'Demo Teacher2']);
    expect(rows()).toBe(2);
    await act(async () => { reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === 'Demo Other Teacher1')!).onClick(); await settle(); });
    expect(rows()).toBe(1);
  });

  it('leaves the legacy admin view unchanged with the switch off', async () => {
    await mount(['clean', 'flagged'], false);
    const all = elementsIn(dom.document.body);
    expect(byClass('admin-log-review')).toBeNull();
    expect(all.indexOf(byClass('report-monitor')!)).toBeLessThan(all.indexOf(find(e => e.tagName === 'H2' && e.textContent === opsEn.reviewQueue)!));
    expect(cards()).toHaveLength(2);
    expect(all.some(e => e.getAttribute('data-evidence') !== null)).toBe(false);
  });
});
