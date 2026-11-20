import { dom, elementsIn, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { bahtFormatter } from './domain';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { CourseCatalogWorkspace } from './CourseCatalogWorkspace';
import { operationalCoursesEn as copy } from '../../i18n/operational-courses.en';
import { coursePayEn as payCopy } from '../../i18n/course-pay.en';
import { coursePageEn as cp, coursePageTh as cpTh } from './admin-v2/catalog-pages.i18n';

const auth = vi.hoisted(() => ({ locale: 'en' }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: auth.locale, session: { user: { id: 'synthetic-admin' } }, profile: { org_id: 'synthetic-org' }, roles: ['admin'] }) }));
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
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; client?.clear(); backend.mockReset(); resetDom(); auth.locale = 'en'; });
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
    await mount(true, 6, true, true, { classLinks: Array.from({ length: 6 }, (_, i) => ({ class_id: `c${i}`, course_id: `synthetic-${i}` })) });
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
  const rate = { id: 'r1', pay_kind: 'IL', course_level: '', valid_from: '2026-01-01', confirmed_at: '2026-01-01T00:00:00Z', amount: 300, per_minutes: 60 };
  const used = (title = 'Synthetic Luau') => ({ rates: [rate],
    classLinks: [{ class_id: 'c0', course_id: 'synthetic-0' }, { class_id: 'c1', course_id: 'synthetic-1' }],
    classCourses: [{ class_id: 'c0', course_id: 'luau' }, { class_id: 'c9', course_id: 'luau' }],
    lessons: [{ id: 'l1', course_id: 'luau' }, { id: 'l2', course_id: 'luau' }],
    lessonCourses: [{ id: 'luau', title: { en: title, th: 'ลูอาสังเคราะห์' }, slug: 'luau' }],
    sessions: [{ id: 's1', class_id: 'c0', pay_kind: 'regular', course_levels: ['python-start'] }] });
  const labelled = (tag: string, label: string) => find(e => e.tagName === tag && reactProps(e)['aria-label'] === label);
  const saveAdded = async (rpc: (name: string, args: Record<string, unknown>) => Promise<unknown>) => {
    backend.mockImplementation(async () => ({ rpc }) as never);
    await act(async () => reactProps(labelled('BUTTON', cp.fixNamed(cp.fix.catalog, 'Synthetic Luau'))).onClick());
    expect(reactProps(find(e => e.tagName === 'INPUT' && reactProps(e).list !== undefined)).value).toBe('Synthetic Luau');
    await act(async () => { await reactProps(find(e => e.tagName === 'FORM')).onSubmit({ preventDefault() {} }); await settle(); });
    await act(settle);
  };
  const saved = { data: { id: 'synthetic-new', org_id: 'synthetic-org', name: 'Synthetic Luau', kind: 'custom', status: 'active', restrict_teachers: false, revision: 1 } };
  it('shows the six columns, lessons, pay and classes per course', async () => {
    await mount(true, 2, true, true, used());
    const text = () => dom.document.body.textContent;
    expect(Array.from(find(e => e.tagName === 'THEAD')!.querySelectorAll('th')).map(th => th.textContent)).toEqual(Object.values(cp.columns));
    expect(text()).toContain(cp.lessonCount(2));
    expect(text()).toContain(`Introductory lesson${cp.payRate(bahtFormatter('en').format(300), 60)}`);
    expect(text()).toContain(cp.classCount(1));
    expect(text()).toContain(cp.payDiffers(1));
    expect(text()).toContain(`${cp.problems.catalog} · ${cp.usedBy(1)}`);
    // The table warning is an icon next to its words, never colour alone.
    const warning = find(e => e.getAttribute('class') === 'admin-course-warn' && e.textContent === cp.noLessons)!;
    expect(elementsIn(warning).find(e => e.tagName === 'svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(labelled('A', cp.fixNamed(cp.fix.lessons, 'Course 01'))?.getAttribute('href')).toBe('/admin/classes?class=c1#lesson-access');
  });
  it('links the unlisted classes to the course it adds', async () => {
    await mount(true, 2, true, true, used());
    const rpc = vi.fn(async (name: string) => name === 'save_operational_course' ? saved : { error: null });
    await saveAdded(rpc);
    expect(rpc).toHaveBeenCalledWith('set_class_operational_course', { p_class: 'c9', p_course: 'synthetic-new', p_expected_course: null });
    expect(dom.document.body.textContent).toContain(copy.saved);
    expect(dom.document.body.textContent).not.toContain(cp.linkFailed(1));
  });
  it('says which classes were not linked when the course saved but a link failed', async () => {
    await mount(true, 2, true, true, used());
    await saveAdded(vi.fn(async (name: string) => name === 'save_operational_course' ? saved : { error: { code: '42501' } }));
    expect(dom.document.body.textContent).toContain(copy.saved);
    expect(find(e => e.getAttribute('role') === 'alert' && e.textContent === cp.linkFailed(1))).not.toBeNull();
  });
  it.each([['55000', cp.linkTeachers(1)], ['40001', cp.linkChanged(1)]])('says what blocks a link refused with %s instead of asking to retry', async (code, text) => {
    await mount(true, 2, true, true, used());
    await saveAdded(vi.fn(async (name: string) => name === 'save_operational_course' ? saved : { error: { code } }));
    expect(find(e => e.getAttribute('role') === 'alert' && e.textContent === text)).not.toBeNull();
    expect(dom.document.body.textContent).not.toContain(cp.linked(1, 'Synthetic Luau'));
  });
  it('links classes to a same-named catalog course instead of adding a duplicate', async () => {
    await mount(true, 2, true, true, used('Course 00'));
    const rpc = vi.fn(async () => ({ error: null }));
    backend.mockImplementation(async () => ({ rpc }) as never);
    expect(labelled('BUTTON', cp.fixNamed(cp.fix.catalog, 'Course 00'))).toBeNull();
    await act(async () => { reactProps(labelled('BUTTON', cp.fixNamed(cp.linkClasses(1), 'Course 00'))).onClick(); await settle(); });
    expect(rpc).toHaveBeenCalledWith('set_class_operational_course', { p_class: 'c9', p_course: 'synthetic-0', p_expected_course: null });
    expect(find(e => e.tagName === 'DIALOG')).toBeNull();
    expect(find(e => e.getAttribute('role') === 'status' && e.textContent === cp.linked(1, 'Course 00'))).not.toBeNull();
    await act(async () => { await new Promise(r => requestAnimationFrame(r)); });
    expect(dom.document.activeElement?.tagName).toBe('H2');
    expect(dom.document.activeElement?.textContent).toBe(cp.needYou(2));
  });
  it('names an unreadable lesson course and disables the lessons fix after a failed refresh', async () => {
    await mount(true, 2, true, true, { ...used(), lessonCourses: [] });
    expect(labelled('BUTTON', cp.fixNamed(cp.fix.catalog, cp.unnamed))).not.toBeNull();
    await act(async () => { await client.invalidateQueries(); await settle(); });
    expect(dom.document.body.textContent).toContain(copy.loadError);
    expect(labelled('A', cp.fixNamed(cp.fix.lessons, 'Course 01'))).toBeNull();
    expect(labelled('BUTTON', cp.fixNamed(cp.fix.lessons, 'Course 01'))?.hasAttribute('disabled')).toBe(true);
  });
  it('asks for the pay type on a course in use that has none', async () => {
    await mount(true, 1, false, true, { courses: [{ id: 'synthetic-0', name: 'Course 00', kind: 'custom', status: 'active', restrict_teachers: false, revision: 1, default_pay_kind: null, default_course_levels: [] }],
      classLinks: [{ class_id: 'c0', course_id: 'synthetic-0' }], classCourses: [{ class_id: 'c0', course_id: 'luau' }], lessons: [{ id: 'l1', course_id: 'luau' }] });
    expect(dom.document.body.textContent).toContain(`${cp.problems.payType} · ${cp.usedBy(1)}`);
    expect(find(e => e.getAttribute('class') === 'admin-course-warn' && e.textContent === cp.problems.payType)).not.toBeNull();
    await act(async () => reactProps(labelled('BUTTON', cp.fixNamed(cp.fix.payType, 'Course 00'))).onClick());
    expect(find(e => e.tagName === 'DIALOG')).not.toBeNull();
  });
  it('shows the page in Thai', async () => {
    auth.locale = 'th';
    await mount(true, 2, true, true, used());
    const text = dom.document.body.textContent;
    for (const words of [cpTh.needYou(2), cpTh.columns.pay, cpTh.problems.catalog, cpTh.lessonCount(2)]) expect(text).toContain(words);
    expect(text).not.toContain(cp.needYou(2));
  });
  it('shows the clear state when every active course can be booked and paid', async () => {
    await mount(true, 2, false, true);
    expect(dom.document.body.textContent).toContain(cp.allClear);
    expect(dom.document.body.textContent).toContain(cp.noPay);
  });
});

describe('P4·C: each course names the lesson course it teaches', () => {
  const labelled = (tag: string, label: string) => find(e => e.tagName === tag && reactProps(e)['aria-label'] === label);
  const sold = (id: string, name: string, lesson: string | null, revision = 3) => ({ id, org_id: 'synthetic-org', name, kind: 'local', status: 'active', restrict_teachers: false, revision, lesson_course_id: lesson });
  const lessonData = (courses: unknown[]) => ({ courses,
    lessons: [{ id: 'a1', course_id: 'lc-luau' }, { id: 'b1', course_id: 'lc-hkico' }, { id: 'b2', course_id: 'lc-hkico' }, { id: 'd1', course_id: 'lc-draft' }],
    lessonCourses: [{ id: 'lc-luau', slug: 'luau', published: true, title: { en: 'Synthetic Luau lessons', th: 'บทเรียนลูอาสังเคราะห์' } },
      { id: 'lc-hkico', slug: 'hkico-python', published: true, title: { en: 'Synthetic HKICO lessons', th: 'บทเรียน HKICO สังเคราะห์' } },
      { id: 'lc-draft', slug: 'hkico-scratch', published: false, title: { en: 'Unpublished lessons' } }] });
  const radios = () => elementsIn(find(e => e.tagName === 'DIALOG')!).filter(e => e.tagName === 'INPUT' && reactProps(e).type === 'radio');
  const submit = async () => { await act(async () => { await reactProps(find(e => e.tagName === 'FORM')).onSubmit({ preventDefault() {} }); await settle(); }); await act(settle); };

  it('shows the linked lesson course in the Lessons column and lists unlinked lesson courses as not ready, in the Owner order', async () => {
    await mount(true, 0, false, true, lessonData([sold('s1', 'Synthetic Pay Luau', 'lc-luau')]));
    const text = dom.document.body.textContent;
    expect(text).toContain(`Synthetic Luau lessons${cp.lessonCount(1)}`);
    expect(text).toContain(cp.setupTitle(1));
    expect(labelled('BUTTON', cp.setupAddNamed('Synthetic HKICO lessons'))).not.toBeNull();
    // Unpublished lesson courses are never offered.
    expect(text).not.toContain('Unpublished lessons');
    expect(labelled('BUTTON', cp.lessonNamed(cp.lessonChange, 'Synthetic Pay Luau'))).not.toBeNull();
  });

  it('picks a lesson course for a course with one audited write, then says so', async () => {
    await mount(true, 0, false, true, lessonData([sold('s1', 'Synthetic Pay', null)]));
    const rpc = vi.fn(async () => ({ data: sold('s1', 'Synthetic Pay', 'lc-hkico', 4), error: null }));
    backend.mockImplementation(async () => ({ rpc }) as never);
    await act(async () => reactProps(labelled('BUTTON', cp.lessonNamed(cp.lessonPick, 'Synthetic Pay'))).onClick());
    // Owner order: HKICO before Luau, then "No lesson course yet" last; nothing changed = Save stays off.
    expect(radios().map(r => reactProps(r).value)).toEqual(['lc-hkico', 'lc-luau', '']);
    expect(find(e => e.tagName === 'BUTTON' && e.textContent === copy.save)?.hasAttribute('disabled')).toBe(true);
    await act(async () => reactProps(radios()[0]).onChange());
    await submit();
    expect(rpc).toHaveBeenCalledWith('set_operational_course_lesson', { p_course: 's1', p_revision: 3, p_lesson_course: 'lc-hkico' });
    expect(find(e => e.tagName === 'DIALOG')).toBeNull();
    expect(find(e => e.getAttribute('role') === 'status' && e.textContent === cp.lessonSaved('Synthetic Pay', 'Synthetic HKICO lessons'))).not.toBeNull();
  });

  it('keeps the box open and blocks a stale save when someone changed the course meanwhile', async () => {
    await mount(true, 0, false, true, lessonData([sold('s1', 'Synthetic Pay', null)]));
    backend.mockImplementation(async () => ({ rpc: async () => ({ data: null, error: { code: '40001' } }) }) as never);
    await act(async () => reactProps(labelled('BUTTON', cp.lessonNamed(cp.lessonPick, 'Synthetic Pay'))).onClick());
    await act(async () => reactProps(radios()[1]).onChange());
    await submit();
    expect(find(e => e.getAttribute('role') === 'alert' && e.textContent === cp.lessonChanged)).not.toBeNull();
    expect(find(e => e.tagName === 'BUTTON' && e.textContent === copy.save)?.hasAttribute('disabled')).toBe(true);
  });

  it('"Add as a course" adds the course with the lesson title, then links its lessons', async () => {
    await mount(true, 0, false, true, lessonData([]));
    const added = sold('synthetic-new', 'Synthetic HKICO lessons', null, 1);
    const rpc = vi.fn(async (name: string) => name === 'save_operational_course' ? { data: added, error: null } : { data: { ...added, lesson_course_id: 'lc-hkico', revision: 2 }, error: null });
    backend.mockImplementation(async () => ({ rpc }) as never);
    await act(async () => reactProps(labelled('BUTTON', cp.setupAddNamed('Synthetic HKICO lessons'))).onClick());
    expect(reactProps(find(e => e.tagName === 'INPUT' && reactProps(e).list !== undefined)).value).toBe('Synthetic HKICO lessons');
    await submit();
    expect(rpc).toHaveBeenCalledWith('set_operational_course_lesson', { p_course: 'synthetic-new', p_revision: 1, p_lesson_course: 'lc-hkico' });
    expect(dom.document.body.textContent).toContain(copy.saved);
    expect(dom.document.body.textContent).not.toContain(cp.lessonAddFailed('Synthetic HKICO lessons'));
  });

  it('says the course was added but its lessons were not, when only the link fails', async () => {
    await mount(true, 0, false, true, lessonData([]));
    const added = sold('synthetic-new', 'Synthetic Luau lessons', null, 1);
    backend.mockImplementation(async () => ({ rpc: async (name: string) => name === 'save_operational_course' ? { data: added, error: null } : { data: null, error: { code: '22023' } } }) as never);
    await act(async () => reactProps(labelled('BUTTON', cp.setupAddNamed('Synthetic Luau lessons'))).onClick());
    await submit();
    expect(find(e => e.getAttribute('role') === 'alert' && e.textContent === cp.lessonAddFailed('Synthetic Luau lessons'))).not.toBeNull();
  });

  it('older backends with no lesson link column show no lesson button', async () => {
    await mount(true, 1, false, true);
    expect(find(e => e.tagName === 'BUTTON' && e.textContent === cp.lessonPick)).toBeNull();
  });
});
