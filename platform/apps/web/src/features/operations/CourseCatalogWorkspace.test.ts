import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { bahtFormatter } from './domain';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { CourseCatalogWorkspace } from './CourseCatalogWorkspace';
import { operationalCoursesEn as copy } from '../../i18n/operational-courses.en';
import { coursePayEn as payCopy } from '../../i18n/course-pay.en';
import { coursePageEn as cp } from './admin-v2/catalog-pages.i18n';

vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', session: { user: { id: 'synthetic-admin' } }, profile: { org_id: 'synthetic-org' }, roles: ['admin'] }) }));
const backend = vi.hoisted(() => vi.fn(async () => { throw new Error('Synthetic offline'); }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: backend }));
let root: Root | undefined, client: QueryClient;
const mount = async (withData: boolean, count = 26, withPay = false, preview = false, extra: Record<string, unknown> = {}) => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  if (withData) client.setQueryData(['operational-course-catalog', 'synthetic-admin', 'synthetic-org'], {
    courses: Array.from({ length: count }, (_, i) => ({ id: `synthetic-${i}`, name: `Course ${String(i).padStart(2, '0')}`, kind: 'custom', status: 'active', restrict_teachers: false, revision: 1, ...(withPay ? {default_pay_kind:'IL',default_course_levels:[]} : {}) })), links: [], teachers: [], ...extra,
  });
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(MemoryRouter, null, createElement(QueryClientProvider, { client }, createElement(CourseCatalogWorkspace, { preview })))); await settle(); });
  await act(settle);
};
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; client?.clear(); backend.mockReset(); resetDom(); });
afterAll(removeDom);

describe('catalog load and page navigation', () => {
  it.each(['Cancel','Escape'])('refreshes after %s closes a conflicting pay edit and blocks stale edits on read failure',async action=>{
    await mount(true,26,true);
    backend.mockImplementationOnce(async()=>({rpc:async()=>({error:{code:'40001'}})}) as never);
    await act(async()=>reactProps(find(e=>e.tagName==='BUTTON'&&e.textContent===payCopy.edit)).onClick());
    await act(async()=>{await reactProps(find(e=>e.tagName==='FORM')).onSubmit({preventDefault(){}});await settle();});
    expect(dom.document.body.textContent).toContain(copy.changed);
    await act(async()=>{
      if(action==='Escape')find(e=>e.tagName==='DIALOG')!.escape();
      else reactProps(find(e=>e.tagName==='BUTTON'&&e.textContent===copy.cancel)).onClick();
      await settle();
    });
    await act(settle);
    expect(find(e=>e.tagName==='DIALOG')===null).toBe(true);
    expect(dom.document.body.textContent).toContain(copy.loadError);
    for(const label of [copy.add,copy.edit,payCopy.edit])expect(find(e=>e.tagName==='BUTTON'&&e.textContent===label)?.hasAttribute('disabled')).toBe(true);
    expect(backend).toHaveBeenCalledTimes(2);
    expect(dom.document.activeElement?.textContent).toBe(copy.retry);
  });
  it('does not refresh or write when an unchanged pay edit is cancelled',async()=>{
    await mount(true,26,true);
    const opener=find(e=>e.tagName==='BUTTON'&&e.textContent===payCopy.edit)!;
    await act(async()=>reactProps(opener).onClick());
    await act(async()=>{reactProps(find(e=>e.tagName==='BUTTON'&&e.textContent===copy.cancel)).onClick();await settle();});
    await act(settle);
    expect(backend).not.toHaveBeenCalled();
    expect(dom.document.activeElement===opener).toBe(true);
  });
  it('does not steal filter focus when the cancelled pay conflict refresh fails later',async()=>{
    await mount(true,26,true);
    let rejectRead!:(error:Error)=>void;
    backend.mockImplementationOnce(async()=>({rpc:async()=>({error:{code:'40001'}})}) as never)
      .mockImplementationOnce(()=>new Promise((_,reject)=>{rejectRead=reject;}));
    await act(async()=>reactProps(find(e=>e.tagName==='BUTTON'&&e.textContent===payCopy.edit)).onClick());
    await act(async()=>{await reactProps(find(e=>e.tagName==='FORM')).onSubmit({preventDefault(){}});await settle();});
    await act(async()=>{reactProps(find(e=>e.tagName==='BUTTON'&&e.textContent===copy.cancel)).onClick();await settle();});
    const filter=find(e=>e.tagName==='INPUT'&&reactProps(e).type==='search')!;filter.focus();
    await act(async()=>{rejectRead(new Error('Synthetic offline'));await settle();});
    await act(settle);
    expect(dom.document.body.textContent).toContain(copy.loadError);
    expect(dom.document.activeElement===filter).toBe(true);
  });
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
    expect(dom.document.activeElement?.textContent).toBe(copy.retry);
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

describe('new admin view', () => {
  const button = (text: string) => find(e => e.tagName === 'BUTTON' && e.textContent === text);
  it('keeps the legacy list when the switch is off', async () => {
    await mount(true, 3, true);
    expect(find(e => e.tagName === 'TABLE')).toBeNull();
    expect(find(e => e.tagName === 'SELECT')).not.toBeNull();
    expect(dom.document.body.textContent).toContain(copy.help);
    expect(dom.document.body.textContent).not.toContain(cp.needYou(3));
  });
  it('lists courses that need the admin, filters by status segments and opens the fix', async () => {
    await mount(true, 6, true, true);
    const text = () => dom.document.body.textContent;
    expect(text()).toContain(cp.listLine(6, 6));
    expect(text()).toContain(cp.needYou(6));
    expect(text()).toContain(cp.more(2));
    expect(find(e => e.tagName === 'TABLE')).not.toBeNull();
    expect(find(e => e.tagName === 'SELECT')).toBeNull();
    expect(button(`${copy.archived}0`)?.getAttribute('aria-pressed')).toBe('false');
    await act(async () => reactProps(button(`${copy.archived}0`)).onClick());
    expect(text()).toContain(copy.count(0));
    expect(button(`${copy.archived}0`)?.getAttribute('aria-pressed')).toBe('true');
    await act(async () => reactProps(find(e => e.tagName === 'BUTTON' && reactProps(e)['aria-label'] === cp.fixNamed(cp.fix.pay, 'Course 00'))).onClick());
    expect(find(e => e.tagName === 'DIALOG')).not.toBeNull();
  });
  it('shows lessons, pay and classes per course and fixes catalog and lesson problems', async () => {
    const rate = { id: 'r1', pay_kind: 'IL', course_level: '', valid_from: '2026-01-01', confirmed_at: '2026-01-01T00:00:00Z', amount: 300, per_minutes: 60 };
    await mount(true, 2, true, true, { rates: [rate],
      classLinks: [{ class_id: 'c0', course_id: 'synthetic-0' }, { class_id: 'c1', course_id: 'synthetic-1' }],
      classCourses: [{ class_id: 'c0', course_id: 'luau' }, { class_id: 'c9', course_id: 'luau' }],
      lessons: [{ id: 'l1', course_id: 'luau' }, { id: 'l2', course_id: 'luau' }],
      lessonCourses: [{ id: 'luau', title: { en: 'Synthetic Luau', th: 'ลูอาสังเคราะห์' }, slug: 'luau' }],
      sessions: [{ id: 's1', class_id: 'c0', pay_kind: 'regular', course_levels: ['python-start'] }] });
    const text = () => dom.document.body.textContent;
    expect(text()).toContain(cp.lessonCount(2));
    expect(text()).toContain(cp.payLine('IL', bahtFormatter('en').format(300), 60));
    expect(text()).toContain(cp.payDiffers(1));
    expect(text()).toContain(`${cp.problems.catalog} · ${cp.usedBy(1)}`);
    expect(find(e => e.tagName === 'A' && reactProps(e)['aria-label'] === cp.fixNamed(cp.fix.lessons, 'Course 01'))?.getAttribute('href')).toBe('/admin/classes?class=c1#lesson-access');
    await act(async () => reactProps(find(e => e.tagName === 'BUTTON' && reactProps(e)['aria-label'] === cp.fixNamed(cp.fix.catalog, 'Synthetic Luau'))).onClick());
    expect(reactProps(find(e => e.tagName === 'INPUT' && reactProps(e).list !== undefined)).value).toBe('Synthetic Luau');
  });
  it('shows the clear state when every active course can be booked and paid', async () => {
    await mount(true, 2, false, true);
    expect(dom.document.body.textContent).toContain(cp.allClear);
    expect(dom.document.body.textContent).toContain(cp.noPay);
  });
});
