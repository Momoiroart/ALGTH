import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { CourseCatalogWorkspace } from './CourseCatalogWorkspace';
import { operationalCoursesEn as copy } from '../../i18n/operational-courses.en';

vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', session: { user: { id: 'synthetic-admin' } }, profile: { org_id: 'synthetic-org' }, roles: ['admin'] }) }));
const backend = vi.hoisted(() => vi.fn(async () => { throw new Error('Synthetic offline'); }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: backend }));
let root: Root | undefined, client: QueryClient;
const mount = async (withData: boolean, count = 26) => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  if (withData) client.setQueryData(['operational-course-catalog', 'synthetic-admin', 'synthetic-org'], {
    courses: Array.from({ length: count }, (_, i) => ({ id: `synthetic-${i}`, name: `Course ${String(i).padStart(2, '0')}`, kind: 'custom', status: 'active', restrict_teachers: false, revision: 1 })), links: [], teachers: [],
  });
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(CourseCatalogWorkspace))); await settle(); });
  await act(settle);
};
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; client?.clear(); backend.mockReset(); resetDom(); });
afterAll(removeDom);

describe('catalog load and page navigation', () => {
  it('refreshes after cancelling a conflicting edit and blocks another edit if that refresh fails', async () => {
    await mount(true);
    backend.mockImplementationOnce(async () => ({ rpc: async () => ({ error: { code: '40001' } }) }) as never);
    await act(async () => reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === copy.edit)).onClick());
    await act(async () => { await reactProps(find(e => e.tagName === 'FORM')).onSubmit({ preventDefault() {} }); await settle(); });
    expect(dom.document.body.textContent).toContain(copy.changed);
    await act(async () => { reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === copy.cancel)).onClick(); await settle(); });
    await act(settle);
    expect(find(e => e.tagName === 'DIALOG')).toBeNull();
    expect(dom.document.body.textContent).toContain(copy.loadError);
    expect(find(e => e.tagName === 'BUTTON' && e.textContent === copy.add)?.hasAttribute('disabled')).toBe(true);
    expect(find(e => e.tagName === 'BUTTON' && e.textContent === copy.edit)?.hasAttribute('disabled')).toBe(true);
    expect(backend).toHaveBeenCalledTimes(2);
  });
  it('keeps the navigation button focused between the first and last pages', async () => {
    await mount(true, 60);
    const next = find(e => e.tagName === 'BUTTON' && e.textContent === copy.next)!; next.focus();
    await act(async () => reactProps(next).onClick()); expect(dom.document.activeElement).toBe(next);
    await act(async () => reactProps(next).onClick()); expect(dom.document.activeElement?.textContent).toBe(copy.page(3, 3));
    const previous = find(e => e.tagName === 'BUTTON' && e.textContent === copy.previous)!; previous.focus();
    await act(async () => reactProps(previous).onClick()); expect(dom.document.activeElement).toBe(previous);
  });
  it('reports a failed first read without inventing an empty catalog', async () => {
    await mount(false);
    expect(dom.document.body.textContent).toContain(copy.loadError);
    expect(dom.document.body.textContent).not.toContain(copy.count(0));
    expect(dom.document.body.textContent).not.toContain(copy.empty);
    expect(find(e => e.tagName === 'BUTTON' && e.textContent === copy.retry)).not.toBeNull();
  });
  it('keeps focus on the page indicator when next or previous becomes disabled', async () => {
    await mount(true);
    expect(find(e => e.tagName === 'NAV')?.getAttribute('aria-label')).toBe(copy.pagination);
    await act(async () => reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === copy.next)).onClick());
    expect(dom.document.activeElement?.textContent).toBe(copy.page(2, 2));
    expect(find(e => e.tagName === 'BUTTON' && e.textContent === copy.next)?.hasAttribute('disabled')).toBe(true);
    await act(async () => reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === copy.previous)).onClick());
    expect(dom.document.activeElement?.textContent).toBe(copy.page(1, 2));
    expect(copy.count(1)).toBe('1 course'); expect(copy.teacherCount(1)).toBe('1 eligible teacher');
  });
});
