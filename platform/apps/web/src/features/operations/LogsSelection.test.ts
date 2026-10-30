import { dom, elementsIn, find, reactProps, removeDom, resetDom, settle, type PageElement } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { LogsTab } from './LogsTab';
import { reportsEn as copy } from '../../i18n/reports.en';
import type { OpsData } from './useOps';

vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', session: { user: { id: 'teacher' } }, roles: ['teacher'] }) }));
const run = vi.fn(async () => true);
const meeting = (id: string, classId: string, day: string) => ({ id, org_id: 'org', class_id: classId, teacher_id: 'teacher', status: 'scheduled', starts_at: `${day}T09:00:00+07:00`, ends_at: `${day}T10:00:00+07:00`, room_id: 'room' });
const data = {
  classes: ['a', 'b', 'c'].map(id => ({ id, name: `Synthetic ${id}`, code: `DEMO-${id}`, teacher_id: 'teacher', status: 'active' })),
  sessions: [meeting('january', 'a', '2000-01-01'), meeting('february', 'b', '2000-02-05'), meeting('same-day', 'c', '2000-02-05')],
  rooms: [{ id: 'room', name: 'Demo room', active: true }], teaching_logs: [], class_members: [], profiles: [], attendance: [],
  lessons: [], class_courses: [], courses: [], modules: [],
} as unknown as OpsData;
let root: Root | undefined, client: QueryClient;
const mount = async (value = data) => {
  if (!root) {
    const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  }
  await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(MemoryRouter, { initialEntries: ['/teach/logs?class=a'] }, createElement(LogsTab, { data: value, run, admin: false })))); await settle(); });
};
const click = async (el: PageElement | null) => act(async () => { reactProps(el).onClick(); await settle(); });
const button = (text: string) => find(e => e.tagName === 'BUTTON' && e.textContent.startsWith(text));
const filter = async (id: string) => act(async () => { reactProps(find(e => e.tagName === 'SELECT')).onChange({ target: { value: id } }); await settle(); });
const month = async (value: string) => act(async () => { reactProps(find(e => e.tagName === 'INPUT' && /^2000-\d\d$/.test(reactProps(e).value ?? ''))).onChange({ target: { value } }); await settle(); });
const day = (value: string) => find(e => e.tagName === 'TIME' && reactProps(e).dateTime === value)?.parentNode as PageElement;
const form = (id: string) => find(e => e.tagName === 'DETAILS' && e.getAttribute('data-session-id') === id);
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; client?.clear(); run.mockClear(); resetDom(); });
afterAll(removeDom);

describe('report selection through the actual teacher workspace', () => {
  it('keeps in-page note edits across filters, cross-month selection, remove and clear', async () => {
    await mount();
    const original = form('january')!, note = elementsIn(original).find(e => e.getAttribute('name') === 'note')!;
    note.value = 'Synthetic unsaved note';
    await filter(''); await click(button(copy.pickMonth));
    expect(dom.document.body.textContent).toContain(`${copy.picked}: 3`);
    expect(form('january')).toBe(original); expect(note.value).toBe('Synthetic unsaved note');
    const remove = find(e => e.tagName === 'BUTTON' && (e.getAttribute('aria-label') ?? '').startsWith(`${copy.removePicked}: Synthetic a`));
    await click(remove);
    expect(reactProps(original.parentNode as PageElement).hidden).toBe(true);
    expect(dom.document.activeElement?.textContent).toBe(`${copy.picked}: 2`);
    await click(button(copy.clearPicked));
    expect(dom.document.activeElement?.textContent).toBe(copy.pickedNone);
    await month('2000-01'); await click(day('2000-01-01'));
    expect(form('january')).toBe(original); expect(note.value).toBe('Synthetic unsaved note');
    expect(reactProps(original.parentNode as PageElement).hidden).toBe(false);
    expect(run).not.toHaveBeenCalled();
  });

  it('disambiguates a busy day before adding and keeps other months selected', async () => {
    await mount(); await filter(''); await click(day('2000-02-05'));
    const dialog = find(e => e.tagName === 'DIALOG' && e.hasAttribute('open'))!;
    expect(dialog.textContent).toContain('Synthetic b'); expect(dialog.textContent).toContain('Synthetic c');
    const checks = elementsIn(dialog).filter(e => e.tagName === 'INPUT' && reactProps(e).type === 'checkbox');
    await act(async () => reactProps(checks[1]).onChange({ target: { checked: true } }));
    await click(button(copy.addPicked));
    expect(dom.document.body.textContent).toContain(`${copy.picked}: 3`);
    expect(day('2000-02-05').getAttribute('aria-label')).toContain(copy.selectedDayLegend);
    expect(elementsIn(day('2000-02-05')).some(e => e.textContent === '✓')).toBe(true);
    await month('2000-01'); expect(day('2000-01-01').getAttribute('aria-label')).toContain(copy.selectedDayLegend);
    await click(day('2000-01-02')); expect(dom.document.body.textContent).toContain(copy.noDay);
    expect(dom.document.body.textContent).toContain(`${copy.picked}: 3`);
    expect(run).not.toHaveBeenCalled();
  });

  it('drops retained forms when a meeting is cancelled instead of keeping actionable stale work', async () => {
    await mount(); expect(form('january')).not.toBeNull();
    await click(button(copy.clearPicked));
    await mount({ ...data, sessions: data.sessions.map(s => s.id === 'january' ? { ...s, status: 'cancelled' } : s) });
    expect(form('january')).toBeNull();
    expect(run).not.toHaveBeenCalled();
  });

  it('opens and focuses the matching report from the compact selected list', async () => {
    await mount();
    const target = form('january')!, summary = elementsIn(target).find(e => e.tagName === 'SUMMARY')!;
    const area = find(e => e.tagName === 'SECTION' && e.getAttribute('aria-label') === copy.selectSession)!;
    // Supply native lookup/scroll surfaces absent from the isolated DOM harness.
    Object.assign(area, { querySelector: (selector: string) => selector === '[data-session-id="january"]' ? target : null });
    const scroll = vi.fn();
    Object.assign(target, { querySelector: (selector: string) => selector === 'summary' ? summary : null, scrollIntoView: scroll });
    Object.defineProperty(target, 'open', { configurable: true, get: () => target.hasAttribute('open'), set: (value: boolean) => value ? target.setAttribute('open', '') : target.removeAttribute('open') });
    target.removeAttribute('open');
    await click(find(e => e.tagName === 'BUTTON' && e.getAttribute('class') === 'report-selection-jump'));
    expect(target.open).toBe(true); expect(dom.document.activeElement).toBe(summary); expect(scroll).toHaveBeenCalledOnce();
  });
});
