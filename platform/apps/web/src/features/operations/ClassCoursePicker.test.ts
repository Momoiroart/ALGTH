import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { ClassCoursePicker } from './ClassCoursePicker';
import { operationalCoursesEn } from '../../i18n/operational-courses.en';
import type { OperationalLabels } from './operationalCourses';
import type { OpsData } from './useOps';
import { loadOperationalLabels } from './operationalCourses';

const rpc = vi.hoisted(() => vi.fn());
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc }) }));
vi.mock('./operationalCourses', async original => ({ ...await original<typeof import('./operationalCourses')>(), loadOperationalLabels: vi.fn() }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', session: { user: { id: 'synthetic-admin' } }, roles: ['admin'] }) }));
const course = { org_id: 'org', kind: 'custom' as const, status: 'active' as const, restrict_teachers: false, revision: 1 };
const labels = (id: string | null): OperationalLabels => ({ operational_courses: [
  { ...course, id: 'a', name: 'Synthetic A' }, { ...course, id: 'b', name: 'Synthetic B' },
  { ...course, id: 'archived', name: 'Synthetic old', status: 'archived' },
], class_operational_courses: id ? [{ class_id: 'class-a', course_id: id }] : [] });
let root: Root | undefined, client: QueryClient;
const render = async (data: OperationalLabels, admin = true) => {
  if (!root) {
    const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  }
  await act(async () => root!.render(createElement(QueryClientProvider, { client }, createElement(MemoryRouter, {}, createElement(ClassCoursePicker, { data, classId: 'class-a', admin })))));
};
const choose = async (value: string) => act(async () => reactProps(find(e => e.tagName === 'SELECT')).onChange({ target: { value } }));
const submit = async () => act(async () => { await reactProps(find(e => e.tagName === 'FORM')).onSubmit({ preventDefault() {} }); await settle(); });
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; client?.clear(); rpc.mockReset(); vi.mocked(loadOperationalLabels).mockReset(); resetDom(); });
afterAll(removeDom);

describe('class course assignment', () => {
  it('explains lost class access without claiming that an admin login alone will fix it', async () => {
    rpc.mockResolvedValue({ error: { code: '42501' } });
    await render(labels('a')); await choose('b'); await submit();
    expect(dom.document.body.textContent).toContain(operationalCoursesEn.assignmentDenied);
    expect(reactProps(find(e => e.tagName === 'SELECT')).value).toBe('b');
  });
  it('follows later cached assignments after Reload until the user starts a new edit', async () => {
    rpc.mockResolvedValueOnce({ error: { code: '40001' } }); await render(labels(null)); await choose('b'); await submit();
    const fresh = labels('a'); fresh.operational_courses![0].name = 'Reloaded A';
    vi.mocked(loadOperationalLabels).mockResolvedValue(fresh);
    await act(async () => { await reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === operationalCoursesEn.reload)).onClick(); await settle(); });
    expect(reactProps(find(e => e.tagName === 'SELECT')).value).toBe('a');
    expect(find(e => e.tagName === 'SMALL' && e.getAttribute('class') === 'course-choice-label')?.textContent).toBe('Reloaded A');
    await render(labels('b')); expect(reactProps(find(e => e.tagName === 'SELECT')).value).toBe('b');
    expect(find(e => e.tagName === 'SMALL' && e.getAttribute('class') === 'course-choice-label')?.textContent).toBe('Synthetic B');
  });
  it('retains the original null expected value when a competing assignment arrives while editing', async () => {
    rpc.mockResolvedValue({ error: { code: '40001' } });
    await render(labels(null)); await choose('b');
    await render(labels('a')); await choose('b'); await submit();
    expect(rpc).toHaveBeenCalledWith('set_class_operational_course', { p_class: 'class-a', p_course: 'b', p_expected_course: null });
    expect(dom.document.activeElement?.textContent).toBe(operationalCoursesEn.reload);
    expect(dom.document.body.textContent).toContain(operationalCoursesEn.assignmentChanged);
    expect(reactProps(find(e => e.tagName === 'SELECT')).value).toBe('b');
  });
  it('reloads after a conflict, keeps failed reload recoverable, and rebases the next save without resending it', async () => {
    rpc.mockResolvedValueOnce({ error: { code: '40001' } }).mockResolvedValue({ error: null });
    await render(labels(null)); client.setQueryData(['operations', 'synthetic-admin'], labels(null));
    await choose('b'); await submit(); await submit(); expect(rpc).toHaveBeenCalledTimes(1);
    vi.mocked(loadOperationalLabels).mockRejectedValueOnce(new Error('synthetic network failure')).mockResolvedValue(labels('a'));
    const reload = async () => act(async () => { await reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === operationalCoursesEn.reload)).onClick(); await settle(); });
    await reload();
    expect(dom.document.body.textContent).toContain(operationalCoursesEn.assignmentLoadError);
    expect(dom.document.activeElement?.textContent).toBe(operationalCoursesEn.reload);
    await reload(); expect(dom.document.activeElement?.tagName).toBe('SELECT');
    expect(reactProps(find(e => e.tagName === 'SELECT')).value).toBe('a');
    expect(client.getQueryData<OpsData>(['operations', 'synthetic-admin'])?.class_operational_courses?.[0].course_id).toBe('a');
    await render(labels('a')); await choose('b'); await submit();
    expect(rpc).toHaveBeenLastCalledWith('set_class_operational_course', { p_class: 'class-a', p_course: 'b', p_expected_course: 'a' });
  });
  it('reports the saved receipt without waiting for background refresh, and uses assignment-specific failures', async () => {
    rpc.mockResolvedValueOnce({ error: { code: '55000' } }).mockResolvedValue({ error: null });
    await render(labels('a')); await choose('b'); await submit();
    expect(dom.document.body.textContent).toContain(operationalCoursesEn.assignmentIneligible);
    vi.spyOn(client, 'invalidateQueries').mockReturnValue(new Promise(() => {}));
    await submit();
    expect(dom.document.body.textContent).toContain(operationalCoursesEn.assigned);
    expect(dom.document.body.textContent).not.toContain(operationalCoursesEn.saving);
    expect(dom.document.activeElement?.tagName).toBe('H3');
  });
  it('preserves the confirmed assignment in this user’s cache, without writing other users’ caches', async () => {
    rpc.mockResolvedValue({ error: null });
    await render(labels('a'));
    client.setQueryData(['operations', 'synthetic-admin'], labels('a'));
    client.setQueryData(['operations', 'other-user'], labels('a'));
    await choose('b'); await submit();
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(client.getQueryData<OpsData>(['operations', 'synthetic-admin'])?.class_operational_courses?.[0].course_id).toBe('b');
    expect(client.getQueryData<OpsData>(['operations', 'other-user'])?.class_operational_courses?.[0].course_id).toBe('a');
    expect(dom.document.activeElement?.tagName).toBe('H3');
    expect(dom.document.body.textContent).toContain(operationalCoursesEn.assigned);
  });
  it('allows retaining the currently assigned archived course, but excludes other archived options', async () => {
    await render(labels('a'));
    expect(find(e => e.tagName === 'SELECT')?.options.map(o => reactProps(o).value)).toEqual(['', 'a', 'b']);
    await render(labels('archived'));
    expect(find(e => e.tagName === 'SELECT')?.options.map(o => reactProps(o).value)).toContain('archived');
    expect(dom.document.body.textContent).toContain(operationalCoursesEn.assignedArchived);
    expect(find(e => e.tagName === 'SMALL' && e.getAttribute('class') === 'course-choice-label')?.textContent).toBe(`Synthetic old · ${operationalCoursesEn.assignedArchived}`);
    await render(labels(null));
    expect(find(e => e.tagName === 'SMALL' && e.getAttribute('class') === 'course-choice-label')).toBeNull();
  });
  it('shows only a label to teachers and no write form when the catalog is unavailable', async () => {
    await render(labels('a'), false);
    expect(dom.document.body.textContent).toContain('Synthetic A'); expect(find(e => e.tagName === 'FORM')).toBeNull();
    await render({ operational_courses: null });
    expect(dom.document.body.textContent).toBe(operationalCoursesEn.unavailable); expect(find(e => e.tagName === 'FORM')).toBeNull();
    expect(rpc).not.toHaveBeenCalled();
  });
});
