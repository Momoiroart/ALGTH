import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { QuickClassCreate } from './QuickClassCreate';
import { createClassOnce } from './classDetails';
import { classSetupEn as setupCopy } from '../../i18n/class-setup.en';
import { classDetailsEn as copy } from '../../i18n/class-details.en';
const invoke = vi.hoisted(() => vi.fn());
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ functions: { invoke } }) }));
vi.mock('./classDetails', async original => ({ ...await original<typeof import('./classDetails')>(), createClassOnce: vi.fn() }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', profile: { org_id: 'synthetic-org' } }) }));
const schedule = vi.hoisted(() => ({ ready: true }));
// Availability is covered by guidedSetupSchedule.test; here the step only needs its ready signal.
vi.mock('./admin-v2/GuidedSetupSchedule', async original => {
  const { useEffect } = await import('react');
  return { ...await original<typeof import('./admin-v2/GuidedSetupSchedule')>(), GuidedSetupSchedule: ({ onReadyChange }: { onReadyChange?: (ready: boolean) => void }) => { useEffect(() => onReadyChange?.(schedule.ready), [onReadyChange]); return null; } };
});
let root: Root | undefined;
const values: Record<string, string> = {};
const mount = async (preview = false) => {
  Object.assign(values, { name: 'Synthetic class', teacher: '', starts_on: '', ends_on: '' });
  vi.stubGlobal('FormData', class { get(key: string) { return values[key] ?? ''; } });
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  const onCreated = vi.fn();
  await act(async () => { root!.render(createElement(QuickClassCreate, { teachers: [], data: { rooms: [] } as never, onCreated, preview })); await settle(); });
  // The isolated DOM does not model native form.reset(); browser verification is Relief's gate.
  Object.assign(find(e => e.tagName === 'FORM')!, { reset: vi.fn() });
  return onCreated;
};
const submit = () => act(async () => { await reactProps(find(e => e.tagName === 'FORM')).onSubmit({ preventDefault() {}, currentTarget: find(e => e.tagName === 'FORM') }); await settle(); });
const toReview = async () => { await submit(); await submit(); await submit(); };
const choose = (label: string) => act(async () => { reactProps(find(e => e.tagName === 'INPUT' && reactProps(e).name === 'afterCreate' && e.parentElement?.textContent === label)).onChange(); await settle(); });
afterEach(async () => { schedule.ready = true; if (root) await act(async () => root!.unmount()); root = undefined; vi.mocked(createClassOnce).mockReset(); invoke.mockReset(); vi.unstubAllGlobals(); resetDom(); });
afterAll(removeDom);
describe('quick class form', () => {
  it('requires preview review before saving and retains the frozen request on uncertain retry', async () => {
    vi.mocked(createClassOnce).mockResolvedValueOnce({ error: { message: 'offline' }, uncertain: true })
      .mockResolvedValue({ error: null, uncertain: false });
    const onCreated = await mount(true);
    await submit(); await choose('No dates yet: open the class'); await submit(); await submit();
    expect(createClassOnce).not.toHaveBeenCalled();
    expect(dom.document.body.textContent).toContain('Review class setup');
    expect(dom.document.body.textContent).toContain('No meetings will be booked');
    await submit();
    const first = vi.mocked(createClassOnce).mock.calls[0][1];
    values.name = 'Must not replace uncertain request';
    await submit();
    expect(vi.mocked(createClassOnce).mock.calls[1][1]).toEqual(first);
    expect(onCreated).toHaveBeenCalledWith(first.id);
  });
  it('allows preview edits and requires another review after a definite rejection', async () => {
    vi.mocked(createClassOnce).mockResolvedValueOnce({ error: { code: '23505' } as never, uncertain: false })
      .mockResolvedValue({ error: null, uncertain: false });
    await mount(true); await toReview();
    await act(async () => { reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === 'Edit course and teacher')).onClick(); await settle(); });
    values.name = 'Corrected synthetic class'; await toReview();
    expect(createClassOnce).not.toHaveBeenCalled();
    await submit(); expect(createClassOnce).toHaveBeenCalledTimes(1);
    values.code = 'corrected-code'; await submit();
    expect(createClassOnce).toHaveBeenCalledTimes(1);
    await submit();
    expect(vi.mocked(createClassOnce).mock.calls[1][1]).toMatchObject({ code: 'corrected-code', name: 'Corrected synthetic class' });
  });
  it('steps through planned dates and hands the plan to booking only after the class is created', async () => {
    vi.mocked(createClassOnce).mockResolvedValue({ error: null, uncertain: false });
    const onCreated = await mount(true);
    await submit(); await submit(); await submit();
    const text = dom.document.body.textContent ?? '';
    expect(text).toMatch(/Open booking with \d+ planned dates/);
    expect(onCreated).not.toHaveBeenCalled();
    await submit();
    const [id, chosen, plan] = onCreated.mock.calls[0];
    expect([id, chosen]).toEqual([vi.mocked(createClassOnce).mock.calls[0][1].id, true]);
    expect(plan[0]).toEqual({ day: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), time: '10:00', minutes: 90, teacher: '', room: '' });
    expect(vi.mocked(createClassOnce).mock.calls[0][1]).toMatchObject({ starts_on: plan[0].day, ends_on: plan.at(-1).day });
  });
  it('keeps the dates step until every planned date is checked clear', async () => {
    schedule.ready = false;
    await mount(true); await submit(); await submit();
    expect(dom.document.body.textContent).toContain('Wait until every planned date is checked clear');
    expect(dom.document.body.textContent).not.toContain('Review class setup');
    await choose('No dates yet: open the class'); await submit(); await submit();
    expect(dom.document.body.textContent).toContain('Review class setup');
    expect(createClassOnce).not.toHaveBeenCalled();
  });
  it('preserves one immutable attempt when creation cannot be confirmed', async () => {
    vi.mocked(createClassOnce).mockResolvedValueOnce({ error: { message: 'offline' }, uncertain: true }).mockResolvedValue({ error: null, uncertain: false });
    const onCreated = await mount(); await submit();
    expect(dom.document.activeElement?.textContent).toBe(copy.createUncertain);
    expect(reactProps(find(e => e.tagName === 'FIELDSET')).disabled).toBe(true);
    values.name = 'An edited value cannot replace an uncertain attempt'; await submit();
    const calls = vi.mocked(createClassOnce).mock.calls;
    expect(calls[0][1]).toEqual(calls[1][1]); expect(calls[0][1]).toMatchObject({ name: 'Synthetic class', teacher_id: null });
    expect(onCreated).toHaveBeenCalledWith(calls[0][1].id);
  });
  it('allows correction after a definite rejected insert', async () => {
    vi.mocked(createClassOnce).mockResolvedValueOnce({ error: { code: '23505' } as never, uncertain: false }).mockResolvedValue({ error: null, uncertain: false });
    await mount(); await submit(); expect(dom.document.activeElement?.textContent).toBe(copy.codeTaken);
    expect(reactProps(find(e => e.tagName === 'FIELDSET')).disabled).toBe(false);
    values.code = 'new-code'; await submit(); expect(vi.mocked(createClassOnce).mock.calls[1][1].code).toBe('new-code');
  });
  it('validates dates before making an insert attempt', async () => {
    await mount(); values.starts_on = '2026-10-05'; values.ends_on = '2026-10-04'; await submit();
    expect(createClassOnce).not.toHaveBeenCalled(); expect(dom.document.activeElement?.textContent).toBe(copy.invalidDates);
  });
});


describe('one-screen setup', () => {
  it('allows a class without pupils while preserving an earlier recovery reference',async()=>{
    const key='class-setup-recovery:synthetic-org:',requestId='10000000-0000-4000-8000-000000000001';
    const storage=new Map([[key,requestId]]);vi.stubGlobal('localStorage',{getItem:(k:string)=>storage.get(k)??null,setItem:(k:string,v:string)=>storage.set(k,v),removeItem:(k:string)=>storage.delete(k)});
    vi.mocked(createClassOnce).mockResolvedValue({error:null,uncertain:false});await mount();await submit();
    expect(createClassOnce).toHaveBeenCalledOnce();expect(storage.get(key)).toBe(requestId);expect(invoke).not.toHaveBeenCalled();
  });
  it('marks client-invalid pupil usernames and explains the failed field before any request',async()=>{
    await mount();await fillPupil();
    await act(async()=>{reactProps(find(e=>e.tagName==='INPUT'&&reactProps(e).maxLength===40)).onChange({target:{value:'bad name'}});await settle();});
    await submit();const input=reactProps(find(e=>e.tagName==='INPUT'&&reactProps(e).maxLength===40));
    expect(input['aria-invalid']).toBe(true);expect(input.pattern).toContain('{2,39}');expect(dom.document.body.textContent).toContain(setupCopy.errors.username_invalid);expect(invoke).not.toHaveBeenCalled();
  });
  it('clears the durable recovery reference immediately after confirmed completion',async()=>{
    const storage=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(key:string)=>storage.get(key)??null,setItem:(key:string,value:string)=>storage.set(key,value),removeItem:(key:string)=>storage.delete(key)});
    invoke.mockImplementation(async(_name,options)=>({data:{ok:true,class_id:options.body.class.id,rows:options.body.pupils.map((p:any)=>({row_id:p.row_id,student_id:'student',status:'complete',parent_status:'none'}))}}));
    await mount();await fillPupil();await submit();expect(storage.has('class-setup-recovery:synthetic-org:')).toBe(false);expect(dom.document.body.textContent).toContain(setupCopy.success);
  });
  it('recovers by persisted request id only and keeps a nonsecret reference for late responses',async()=>{
    const requestId='10000000-0000-4000-8000-000000000001';
    const storage=new Map([['class-setup-recovery:synthetic-org:',requestId]]);
    vi.stubGlobal('localStorage',{getItem:(k:string)=>storage.get(k)??null,setItem:(k:string,v:string)=>storage.set(k,v),removeItem:(k:string)=>storage.delete(k)});
    invoke.mockResolvedValue({data:{ok:true,class_id:'saved-class',completed_count:1}});
    await mount();expect(dom.document.body.textContent).toContain(setupCopy.recoveryHelp);
    await act(async()=>{reactProps(find(e=>e.tagName==='BUTTON'&&e.textContent===setupCopy.release)).onClick();await settle();});
    expect(invoke).toHaveBeenCalledWith('setup-class',{body:{mode:'release',request_id:requestId}});
    expect(storage.get('class-setup-recovery:synthetic-org:')).toBeUndefined();
    expect(storage.get('class-setup-recovery:synthetic-org::history')).toBe(JSON.stringify([requestId]));
    expect(dom.document.body.textContent).toContain(setupCopy.recheck);
  });
  const fillPupil = async () => {
    await act(async () => { reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === setupCopy.add)).onClick(); await settle(); });
    await act(async () => { reactProps(find(e => e.tagName === 'INPUT' && reactProps(e).maxLength === 100)).onChange({target:{value:'Demo Pupil'}}); await settle(); });
    await act(async () => { reactProps(find(e => e.tagName === 'INPUT' && reactProps(e).maxLength === 40)).onChange({target:{value:'demo.new'}}); await settle(); });
  };
  it.each(['adult_email_required','invalid_request','parent_consent_required','server_configuration'])('allows correction after pre-write %s',async(code)=>{
    invoke.mockResolvedValue({data:{error:code}});await mount();await fillPupil();await submit();
    expect(reactProps(find(e=>e.tagName==='FIELDSET')).disabled).toBe(false);
    const first=invoke.mock.calls[0][1].body.request_id;await submit();expect(invoke.mock.calls[1][1].body.request_id).not.toBe(first);
  });
  it('shows the server row error beside its editable pupil and associates it with the input',async()=>{
    invoke.mockImplementation(async(_name,options)=>({data:{error:'setup_validation_failed',rows:[{row_id:options.body.pupils[0].row_id,code:'username_unavailable'}]}}));
    await mount();await fillPupil();await submit();
    const input=find(e=>e.tagName==='INPUT'&&reactProps(e).maxLength===40);
    expect(reactProps(input)['aria-describedby']).toContain('-errors');expect(dom.document.body.textContent).toContain(setupCopy.errors.username_unavailable);
  });
  it('announces success, then clears displayed credentials explicitly',async()=>{
    invoke.mockImplementation(async(_name,options)=>({data:{ok:true,class_id:options.body.class.id,rows:options.body.pupils.map((p:any)=>({row_id:p.row_id,student_id:'student',status:'complete',parent_status:'none'}))}}));
    await mount();await fillPupil();await submit();const password=invoke.mock.calls[0][1].body.pupils[0].temporary_password;
    expect(dom.document.activeElement?.textContent).toBe(setupCopy.results);expect(dom.document.body.textContent).toContain(setupCopy.success);
    await act(async()=>{reactProps(find(e=>e.tagName==='BUTTON'&&e.textContent===setupCopy.clear)).onClick();await settle();});
    expect(dom.document.body.textContent).not.toContain(password);expect(dom.document.body.textContent).toContain(setupCopy.cleared);
  });
  it('keeps the same request and passwords when a setup response is lost', async () => {
    invoke.mockResolvedValueOnce({error:new Error('network')}).mockImplementation(async (_name,options) => ({ data: {ok:true,class_id:options.body.class.id,rows:options.body.pupils.map((p:any)=>({row_id:p.row_id,student_id:'student',status:'complete',parent_status:'none'}))} }));
    const onCreated = await mount(); await fillPupil(); await submit();
    expect(dom.document.activeElement?.textContent).toBe(setupCopy.setupUncertain);
    const first = invoke.mock.calls[0][1].body;
    await submit();
    expect(invoke.mock.calls[1][1].body).toBe(first);
    expect(vi.mocked(createClassOnce)).not.toHaveBeenCalled();
    expect(onCreated).not.toHaveBeenCalled();
    expect(dom.document.body.textContent).toContain(first.pupils[0].temporary_password);
    await act(async () => { reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === setupCopy.continue)).onClick(); await settle(); });
    expect(onCreated).toHaveBeenCalledWith(first.class.id);
  });
  it('lets the admin correct the form when parent linking is disabled before any writes', async () => {
    invoke.mockResolvedValue({data:{error:'direct_parent_link_disabled'}});
    await mount(); await fillPupil(); await submit();
    expect(dom.document.activeElement?.textContent).toBe(setupCopy.parentDisabled);
    expect(reactProps(find(e => e.tagName === 'FIELDSET')).disabled).toBe(false);
  });
  it('allows edits after a preflight rejection without retaining a started request', async () => {
    invoke.mockResolvedValue({data:{error:'setup_validation_failed'}});
    await mount(); await fillPupil(); await submit();
    expect(dom.document.activeElement?.textContent).toBe(setupCopy.preflightFailed);
    expect(reactProps(find(e => e.tagName === 'FIELDSET')).disabled).toBe(false);
    const first = invoke.mock.calls[0][1].body.request_id;
    await submit();
    expect(invoke.mock.calls[1][1].body.request_id).not.toBe(first);
  });
  it('can open a confirmed partial class without claiming all pupils were saved', async () => {
    invoke.mockImplementation(async (_name,options) => ({ data: {ok:false,class_id:options.body.class.id,rows:options.body.pupils.map((p:any)=>({row_id:p.row_id,status:'failed',parent_status:'none',code:'account_create_failed'}))} }));
    const onCreated = await mount(); await fillPupil(); await submit();
    expect(onCreated).not.toHaveBeenCalled();
    expect(dom.document.body.textContent).toContain(setupCopy.partialHelp);
    expect(reactProps(find(e => e.tagName === 'FIELDSET')).disabled).toBe(true);
    const request = invoke.mock.calls[0][1].body;
    expect(dom.document.body.textContent).not.toContain(request.pupils[0].temporary_password);
    const link = reactProps(find(e => e.tagName === 'A' && e.textContent === setupCopy.continuePartial));
    expect(link.target).toBe('_blank');
    expect(link.href).toBe(`/admin/classes?class=${request.class.id}`);
    expect(onCreated).not.toHaveBeenCalled();
    expect(invoke).toHaveBeenCalledTimes(1);
  });

});

 it('continues to chosen-date booking only after class creation succeeds', async () => {
    vi.mocked(createClassOnce).mockResolvedValue({ error: null, uncertain: false });
    const onCreated = await mount();
    const choice = find(e => e.tagName === 'INPUT' && reactProps(e).name === 'afterCreate' && e.parentElement?.textContent === 'Book meetings on chosen dates');
    await act(async () => { reactProps(choice).onChange(); await settle(); });
    expect(onCreated).not.toHaveBeenCalled();
    await submit();
    expect(onCreated).toHaveBeenCalledWith(vi.mocked(createClassOnce).mock.calls[0][1].id, true);
  });
