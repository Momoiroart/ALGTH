import { dom, elementsIn, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClassRegisterWorkspace } from './ClassRegisterWorkspace';
import { OperationsPage, tabFromPath } from './OperationsPage';
import { classRegisterEn as copy } from '../../i18n/class-register.en';
import { classRegisterTh } from '../../i18n/class-register.th';
import { auditActionNamesEn } from '../../i18n/audit-actions';
import { classBrowserEn } from '../../i18n/class-browser.en';
import { registerPageEn as rp } from './admin-v2/catalog-pages.i18n';
import { classPageEn } from './admin-v2/class-page.i18n';
import type { ClassRecord, ClassRegisterData } from './classRegister';

const mocks = vi.hoisted(() => ({ roles: ['admin'], locale: 'en', load: vi.fn(), history: vi.fn() }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: mocks.locale, session: { user: { id: 'synthetic-admin' } }, profile: { org_id: 'synthetic-org' }, roles: mocks.roles }) }));
vi.mock('../../lib/backend-client', () => ({ backendConfig: null, getSupabaseClient: async () => ({}) }));
vi.mock('./classRegister', async load => ({ ...await load<typeof import('./classRegister')>(), loadClassRegister: mocks.load, loadClassRecord: mocks.history }));
let root: Root | undefined, client: QueryClient;
const base: ClassRegisterData = {
  classes: Array.from({ length: 28 }, (_, i) => ({ id: `class-${i}`, code: `Demo ${i + 1}`, name: `Synthetic class ${i + 1}`, branch: 'Samyan', status: i === 27 ? 'archived' : 'active', starts_on: i === 26 ? '2099-01-01' : '2020-01-01', ends_on: null, created_at: '2019-12-15T00:00:00Z', teacher_id: 'teacher' })),
  profiles: [{ id: 'teacher', display_name: 'Demo teacher' }], rooms: [], courses: [], class_courses: [], class_members: [], pay_rates: [],
};
const history: ClassRecord = { sessions: [{ id: 'old-meeting', class_id: 'class-0', starts_at: '2020-01-02T03:00:00Z', ends_at: '2020-01-02T04:00:00Z', status: 'cancelled', cancel_reason: 'Synthetic closure', teacher_id: 'teacher' }], reports: [], events: [{ id: 1, entity: 'classes', action: 'class.urgent_confirmed', created_at: '2019-12-16T00:00:00Z', actor_id: 'teacher' }] };
const mount = async (cached = true, initialEntry = '/admin/class-database', preview = false, data = base) => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  if (cached) client.setQueryData(['class-register', 'synthetic-admin', 'synthetic-org'], data);
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(MemoryRouter, { initialEntries: [initialEntry] }, createElement(ClassRegisterWorkspace, { preview })))); await settle(); });
  await act(settle);
};
const click = async (text: string) => { await act(async () => { reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === text)).onClick(); await settle(); }); await act(settle); };
const records = () => elementsIn(dom.document.body).filter(e => e.hasAttribute('data-record-id'));
const open = async (id = 'class-0') => { await act(async () => { reactProps(find(e => e.getAttribute('data-record-id') === id)).onClick(); await settle(); }); await act(settle); };
beforeEach(() => { mocks.roles = ['admin']; mocks.locale = 'en'; mocks.load.mockReset().mockResolvedValue(base); mocks.history.mockReset().mockResolvedValue(history); });
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; client?.clear(); resetDom(); });
afterAll(removeDom);

describe('admin class register interactions (DOM unit harness, not browser acceptance)', () => {
  it('pages a large directory and sends focus to the page indicator', async () => {
    await mount(); expect(records()).toHaveLength(25);
    await click(copy.next); expect(records()).toHaveLength(3);
    expect(dom.document.activeElement?.textContent).toBe(copy.page(2, 2));
    await act(async () => reactProps(find(e => e.tagName === 'BUTTON' && e.getAttribute('data-life') === 'planned')).onClick());
    expect(records()).toHaveLength(1);
    expect(records()[0].getAttribute('data-record-id')).toBe('class-26');
    expect(dom.document.body.textContent).toContain(copy.page(1, 1));
  });
  it('opens full dated history and returns to the selected directory row', async () => {
    await mount(); await open();
    expect(mocks.history.mock.calls[0].slice(1)).toEqual(['synthetic-org', 'class-0']);
    expect(dom.document.activeElement?.textContent).toBe(`Demo 1 · ${copy.record}`);
    expect(dom.document.body.textContent).toContain('2020');
    expect(dom.document.body.textContent).toContain('Synthetic closure');
    expect(dom.document.body.textContent).toContain(copy.historyLimit);
    expect(find(e => e.tagName === 'A' && e.textContent === copy.manage)?.getAttribute('href')).toBe('/admin/classes?class=class-0');
    await click(copy.changes);
    expect(dom.document.body.textContent).toContain(auditActionNamesEn['class.urgent_confirmed']);
    expect(dom.document.body.textContent).toContain('2019');
    await click(copy.back);
    expect(dom.document.activeElement?.getAttribute('data-record-id')).toBe('class-0');
  });
  it('opens a class record directly from the shared admin class URL', async () => {
    await mount(true, '/admin/classes?view=register&class=class-4');
    expect(dom.document.body.textContent).toContain('Synthetic class 5');
    expect(dom.document.body.textContent).toContain(copy.record);
    expect(find(e => e.tagName === 'A' && e.textContent === copy.manage)?.getAttribute('href')).toBe('/admin/classes?class=class-4');
  });
  it('shows a history error without claiming there were no meetings, and restores focus after Retry', async () => {
    mocks.history.mockRejectedValueOnce(new Error('private detail'));
    await mount(); await open();
    expect(dom.document.body.textContent).toContain(copy.loadError);
    expect(dom.document.body.textContent).not.toContain(copy.noMeetings);
    expect(dom.document.body.textContent).not.toContain('private detail');
    await click(copy.retry);
    expect(dom.document.body.textContent).toContain('Synthetic closure');
    expect(dom.document.activeElement?.textContent).toBe(`Demo 1 · ${copy.record}`);
  });
  it('does not render another class history while a new class is loading or fails', async () => {
    await mount(); await open(); await click(copy.back);
    mocks.history.mockRejectedValueOnce(new Error('offline'));
    await open('class-1');
    expect(dom.document.body.textContent).not.toContain('Synthetic closure');
    expect(dom.document.body.textContent).toContain(copy.loadError);
  });
  it('does not present a failed directory as an empty school', async () => {
    mocks.load.mockRejectedValue(new Error('private detail')); await mount(false);
    expect(dom.document.body.textContent).toContain(copy.loadError);
    expect(dom.document.body.textContent).not.toContain(copy.empty);
  });
  it.each(['teacher', 'parent', 'student'])('does not mount or query the register for %s', async role => {
    mocks.roles = [role]; await mount(false);
    expect(mocks.load).not.toHaveBeenCalled(); expect(mocks.history).not.toHaveBeenCalled();
    expect(dom.document.body.textContent).toBe('');
  });
  it('renders Thai copy including the distinct planned and discontinued labels', async () => {
    mocks.locale = 'th'; await mount();
    expect(dom.document.body.textContent).toContain(classRegisterTh.life.planned);
    expect(dom.document.body.textContent).toContain(classRegisterTh.life.discontinued);
    expect(dom.document.body.textContent).not.toContain(copy.title);
  });
  it('routes the admin tab separately and denies the same path in the teacher workspace, even for a dual-role actor', () => {
    expect(tabFromPath('/admin/class-database')).toBe('class-database');
    mocks.roles = ['teacher', 'admin'];
    const html = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/teach/class-database'] }, createElement(OperationsPage)));
    expect(html).not.toContain(copy.title);
    expect(mocks.load).not.toHaveBeenCalled();
  });
  it('shows audited report status transitions rather than a raw payload', async () => {
    mocks.history.mockResolvedValue({ ...history, events: [{ id: 2, entity: 'teaching_logs', action: 'update', created_at: '2020-01-03T00:00:00Z', before: 'submitted', after: 'approved' }] });
    await mount(); await open(); await click(copy.changes);
    expect(dom.document.body.textContent).toContain('Submitted → Approved');
    expect(dom.document.body.textContent).not.toContain('[object Object]');
  });
});
describe('new admin view register', () => {
  it('keeps the list beside the open record, marks the open row and closes back to it', async () => {
    await mount(true, '/admin/classes?view=register', true);
    // Card a3-classes: search only, with the note on what the Classes list hides.
    expect(elementsIn(dom.document.body).filter(e => e.tagName === 'SELECT')).toHaveLength(0);
    expect(find(e => e.tagName === 'DETAILS' && e.textContent?.startsWith(classBrowserEn.moreFilters(0)))).toBeNull();
    expect(dom.document.body.textContent).not.toContain(rp.statusHelp);
    expect(find(e => e.tagName === 'BUTTON' && e.hasAttribute('data-life'))).toBeNull();
    expect(dom.document.body.textContent).toContain(classPageEn.registerNote);
    await open('class-2');
    expect(records()).toHaveLength(25);
    expect(records().find(e => e.getAttribute('aria-current') === 'true')?.getAttribute('data-record-id')).toBe('class-2');
    expect(dom.document.activeElement?.textContent).toBe(`Demo 3 · ${copy.record}`);
    expect(dom.document.body.textContent).toContain(rp.about);
    expect(dom.document.body.textContent).toContain(copy.historyLimit);
    await open('class-0');
    expect(dom.document.activeElement?.textContent).toBe(`Demo 1 · ${copy.record}`);
    await click(rp.close);
    expect(dom.document.activeElement?.getAttribute('data-record-id')).toBe('class-0');
    expect(records().some(e => e.hasAttribute('aria-current'))).toBe(false);
  });
  it('keeps classes that ended more than 90 days ago in a group of their own, last', async () => {
    const data = { ...base, classes: [...base.classes.slice(0, 2), { ...base.classes[2], ends_on: '2020-02-01' }], class_members: [{ class_id: 'class-0', student_id: 'pupil' }] };
    await mount(true, '/admin/classes?view=register', true, data);
    const headings = elementsIn(dom.document.body).filter(e => e.tagName === 'H3').map(e => e.textContent);
    expect(headings.at(-1)).toBe(`${classPageEn.oldGroup} (1)`);
    expect(dom.document.body.textContent).toContain(classPageEn.oldNote);
    expect(dom.document.body.textContent).toContain(copy.noCourse);
  });
  it('keeps the legacy register when the switch is off', async () => {
    await mount(); await open();
    expect(find(e => e.tagName === 'DETAILS' && e.textContent?.startsWith(classBrowserEn.moreFilters(0)))).toBeNull();
    expect(dom.document.body.textContent).not.toContain(rp.about);
    expect(find(e => e.tagName === 'BUTTON' && e.textContent === copy.back)).not.toBeNull();
  });
});
// Relief 9 Oct 00:11 P3: a cancelled meeting in the register uses the calendars' black, not a near-black of its own.
it('colours a cancelled meeting with the calendar tokens, and defines them for the register', () => {
  const register = readFileSync(new URL('./class-register.css', import.meta.url), 'utf8');
  const palette = readFileSync(new URL('./calendar-appearance.css', import.meta.url), 'utf8');
  expect(register).not.toMatch(/#101827/i);
  expect(register).toMatch(/\.register-meeting\[data-cancelled\] \{ border-left: 5px solid var\(--calendar-cancelled-bg\);/);
  expect(register).toMatch(/\.register-badge \{ background: var\(--calendar-cancelled-bg\); color: var\(--calendar-cancelled-ink\);/);
  expect(palette).toMatch(/\.calendar-palette, \.class-register \{ --calendar-cancelled-bg:#000000; --calendar-cancelled-ink:#ffffff; \}/);
  expect(readFileSync(new URL('./ClassRegisterWorkspace.tsx', import.meta.url), 'utf8')).toContain("import './calendar-appearance.css';");
});
