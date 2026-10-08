import { dom, find, reactProps, settle, resetDom, removeDom } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { CustomClassDialog } from './LogsTab';
import { rpc } from './useOps';
import { reportsEn } from '../../i18n/reports.en';
import { reportsTh } from '../../i18n/reports.th';
import { coursePayEn } from '../../i18n/course-pay.en';

vi.mock('./useOps', () => ({ rpc: vi.fn() }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en' }) }));
let root: Root | null = null;
afterEach(async () => { await act(async () => root?.unmount()); root = null; resetDom(); vi.resetAllMocks(); vi.useRealTimers(); });
afterAll(removeDom);

it('the urgent date picker uses the shared palette, retains the input and refuses future dates',async()=>{
  vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date('2026-10-02T03:00:00Z'));
  root=createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  await act(async()=>{root!.render(createElement(CustomClassDialog,{open:true,purpose:'report',classes:[],sessions:[],rooms:[],defaultClass:'',defaultDay:'2026-10-01',copy:reportsEn,run:async()=>false,onClose:()=>{},onCreated:()=>{}}));await settle();});
  expect(find(e=>e.tagName==='UL'&&e.getAttribute('aria-label')==='Branch and cancellation colours')).not.toBeNull();
  const button=(day:string)=>find(e=>e.tagName==='BUTTON'&&reactProps(e).className==='calendar-date'&&e.textContent===day);
  expect(reactProps(button('3')).disabled).toBe(true);
  await act(async()=>{reactProps(button('3')).onClick();await settle();});
  expect(reactProps(find(e=>e.getAttribute('id')==='report-custom-date')).value).toBe('2026-10-01');
  await act(async()=>{reactProps(button('2')).onClick();await settle();});
  expect(reactProps(find(e=>e.getAttribute('id')==='report-custom-date')).value).toBe('2026-10-02');
  expect(reactProps(button('2'))['aria-pressed']).toBe(true);
  expect(rpc).not.toHaveBeenCalled();
});

it.each(['schedule', 'report'] as const)('preserves the actual IL duration for %s instead of shortening the recorded meeting', async purpose => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-02T03:00:00Z'));
  vi.mocked(rpc).mockResolvedValue({ data: { id: 'extra', class_id: 'active' }, error: null } as Awaited<ReturnType<typeof rpc>>);
  const onCreated = vi.fn();
  root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  await act(async () => {
    root!.render(createElement(CustomClassDialog, { open: true, purpose,
      classes: [{ id: 'active', name: 'Synthetic active class', status: 'active' }], sessions: [], rooms: [],
      defaultClass: 'active', defaultDay: '', copy: reportsEn, run: async fn => !(await fn()).error, onClose: () => {}, onCreated,
      courseLabels: { operational_courses: [{ id: 'course', org_id: 'org', name: 'Synthetic intro', kind: 'custom', status: 'active', restrict_teachers: false, revision: 1, default_pay_kind: 'IL', default_course_levels: [] }], class_operational_courses: [{ class_id: 'active', course_id: 'course' }] },
    })); await settle();
  });
  expect(dom.document.body.textContent).toContain(coursePayEn.inherited);
  expect(dom.document.body.textContent).not.toContain(reportsEn.customNoPay);
  expect(reactProps(find(el => el.getAttribute('id') === 'report-custom-minutes')).value).toBe('90');
  expect(reactProps(find(el => el.getAttribute('id') === 'report-custom-minutes')).readOnly).toBeUndefined();
  await act(async () => { await reactProps(find(el => el.tagName === 'FORM')).onSubmit({ preventDefault() {}, currentTarget: {} }); await settle(); });
  expect(rpc).toHaveBeenCalledWith(purpose === 'schedule' ? 'schedule_extra_session' : 'create_unscheduled_session', expect.objectContaining({ p_class: 'active', p_minutes: 90 }));
  expect(onCreated).toHaveBeenCalledOnce();
});

it.each([reportsEn, reportsTh])('requires an explicit replacement for an unavailable scheduling class, with its name in the receipt', async copy => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-02T03:00:00Z'));
  const created = { id: 'extra', class_id: 'active', starts_at: new Date().toISOString(), status: 'scheduled' };
  vi.mocked(rpc).mockResolvedValue({ data: created, error: null } as Awaited<ReturnType<typeof rpc>>);
  const onCreated = vi.fn();
  root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  await act(async () => {
    root!.render(createElement(CustomClassDialog, { open: true, purpose: 'schedule',
      classes: [{ id: 'active', name: 'Synthetic active class', status: 'active' }], sessions: [], rooms: [],
      defaultClass: 'paused', defaultDay: '', copy, run: async fn => !(await fn()).error, onClose: () => {}, onCreated }));
    await settle();
  });
  const select = () => find(el => el.getAttribute('id') === 'report-custom-class');
  expect(reactProps(select()).value).toBe('');
  expect(dom.document.body.textContent).toContain(copy.extraChooseActive);
  expect(reactProps(select())['aria-describedby']).toContain('report-class-unavailable');
  expect(rpc).not.toHaveBeenCalled();
  await act(async () => { reactProps(select()).onChange({ target: { value: 'active' } }); await settle(); });
  expect(reactProps(select()).value).toBe('active');
  expect(dom.document.body.textContent).not.toContain(copy.extraChooseActive);
  expect(reactProps(select())['aria-describedby'] ?? '').not.toContain('report-class-unavailable');
  // Date alone is fixed; React's settling timers remain real.
  const current = new Date(); current.setMinutes(current.getMinutes() + 2, 0, 0);
  const bangkok = new Date(current.getTime() + 7 * 3600000).toISOString();
  await act(async () => { reactProps(find(el => el.getAttribute('id') === 'report-custom-time')).onChange({ target: { value: bangkok.slice(11, 16) } }); await settle(); });
  await act(async () => { await reactProps(find(el => el.tagName === 'FORM')).onSubmit({ preventDefault() {}, currentTarget: {} }); await settle(); });
  expect(rpc).toHaveBeenCalledWith('schedule_extra_session', expect.objectContaining({ p_class: 'active' }));
  expect(onCreated).toHaveBeenCalledExactlyOnceWith({ ...created, class_name: 'Synthetic active class' });
});
it('reads the pay template from the class’s latest meeting whoever taught it, as the server does (Relief P3 5)', async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-02T03:00:00Z'));
  const substitute = { id: 'm1', class_id: 'active', teacher_id: 'substitute', starts_at: '2026-09-30T03:00:00Z', pay_kind: 'regular', course_levels: ['L1'] };
  const mount = async (payTemplates?: Record<string, unknown>[]) => {
    root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    await act(async () => {
      root!.render(createElement(CustomClassDialog, { open: true, purpose: 'report', payTemplates,
        classes: [{ id: 'active', name: 'Synthetic active class', status: 'active' }], sessions: [], rooms: [],
        defaultClass: 'active', defaultDay: '', copy: reportsEn, run: async () => false, onClose: () => {}, onCreated: () => {} })); await settle();
    });
  };
  await mount();
  expect(dom.document.body.textContent).toContain(reportsEn.customNoPay);
  await act(async () => root?.unmount()); root = null; resetDom();
  await mount([substitute]);
  expect(dom.document.body.textContent).not.toContain(reportsEn.customNoPay);
});
