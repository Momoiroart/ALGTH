import {dom,find,reactProps,resetDom,removeDom,settle} from './payDialogTestDom';
import {act,createElement} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {afterAll,afterEach,beforeEach,it,expect,vi} from 'vitest';
import {ScheduleSwapPanel} from './ScheduleSwapPanel';
import {scheduleSwapEn as copy} from '../../i18n/schedule-swap';
import type {OpsData} from './useOps';
const mock=vi.hoisted(()=>({rpc:vi.fn()}));
vi.mock('../../lib/backend-client',()=>({getSupabaseClient:async()=>({rpc:mock.rpc})}));
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>({locale:'en'})}));
const data={classes:[{id:'class',name:'Synthetic'}],profiles:[{id:'new',display_name:'New teacher',status:'active'}],user_roles:[{user_id:'new',role:'teacher'}],rooms:[]} as unknown as OpsData;
const metadata={kind:'weekly',pay_kind:'regular',course_levels:['python-start'],round_number:3,base_pay:{amount:600,eligible:true,reasons:[]}};
const preview=()=>({data:{metadata_source:'preserved' as const,replacement_metadata:metadata,class_id:'class',from:'2030-01-01',count:1,cancelled:[],meetings:[{...metadata,starts_at:'2030-01-01T03:00:00Z',minutes:90,teacher_id:'new',room_id:null,share_room:false,mixed_pay:null}],skipped:[],issues:[],warnings:[]}});
let root:Root|undefined,client:QueryClient;const saved=vi.fn(),locked=vi.fn();
const button=(text:string)=>find(e=>e.tagName==='BUTTON'&&e.textContent===text);
const click=(text:string)=>act(async()=>{reactProps(button(text)).onClick();await settle();});
const change=(name:string,value:string)=>act(async()=>{reactProps(find(e=>['INPUT','SELECT','TEXTAREA'].includes(e.tagName)&&reactProps(e).name===name)).onChange({target:{value}});await settle();});
async function mount(){const n=dom.document.createElement('div');dom.document.body.appendChild(n);root=createRoot(n as unknown as HTMLElement);client=new QueryClient();await act(async()=>{root!.render(createElement(QueryClientProvider,{client},createElement(ScheduleSwapPanel,{session:{class_id:'class'},data,disabled:false,onSaved:saved,onLocked:locked})));await settle();});await change('swapFrom','2030-01-01');await change('swapTeacher','new');await change('swapTime','10:00');await change('swapReason','Weekly timetable changed');await act(async()=>{reactProps(find(e=>e.tagName==='INPUT'&&reactProps(e).name==='swapDay1')).onChange({target:{checked:true}});await settle();});}
beforeEach(()=>{mock.rpc.mockReset();saved.mockReset();locked.mockReset();resetDom();});
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;client?.clear();resetDom();});afterAll(removeDom);
it('requires confirmation before replacing meetings and retries immutable request after lost reply',async()=>{mock.rpc.mockResolvedValueOnce(preview()).mockResolvedValueOnce({error:{message:'lost'}}).mockResolvedValueOnce({data:{class_id:'class',count:1,cancelled_ids:[],session_ids:['new-session']}});await mount();await click(copy.check);expect(dom.document.body.textContent).toContain(copy.proposed(1));await act(async()=>{reactProps(find(e=>e.tagName==='INPUT'&&reactProps(e).name==='swapAck')).onChange({target:{checked:true}});await settle();});await click(copy.save);expect(locked).toHaveBeenLastCalledWith(true);
const args=mock.rpc.mock.calls[1][1];await click(copy.retry);expect(mock.rpc.mock.calls[2][1]).toBe(args);expect(saved).toHaveBeenCalledOnce();});
it('requires a fresh check after stale preview',async()=>{mock.rpc.mockResolvedValueOnce(preview()).mockResolvedValueOnce({error:{code:'40001'}});await mount();await click(copy.check);await act(async()=>{reactProps(find(e=>e.tagName==='INPUT'&&reactProps(e).name==='swapAck')).onChange({target:{checked:true}});await settle();});await click(copy.save);expect(dom.document.body.textContent).toContain(copy.changed);expect(button(copy.save)).toBeNull();expect(button(copy.check)).not.toBeNull();expect(saved).not.toHaveBeenCalled();});
it('shows a blocked cap preview without exposing save or silently truncating the requested count',async()=>{const p=preview();p.data.count=501;p.data.meetings=[];p.data.issues=[{reason:'too-many-meetings'}] as never;mock.rpc.mockResolvedValue(p);await mount();await click(copy.check);expect(dom.document.body.textContent).toContain(copy.reasons['too-many-meetings']);expect(button(copy.save)).toBeNull();expect(saved).not.toHaveBeenCalled();});
it('requires explicit acknowledgement even without travel warnings',async()=>{mock.rpc.mockResolvedValue(preview());await mount();await click(copy.check);expect(reactProps(button(copy.save)).disabled).toBe(true);await click(copy.save);expect(mock.rpc).toHaveBeenCalledTimes(1);expect(saved).not.toHaveBeenCalled();});
it('shows old and proposed pay inputs, round and estimated base pay in their respective lists',async()=>{const p=preview();p.data.cancelled=[{...metadata,id:'old',starts_at:'2030-01-01T03:00:00Z',ends_at:'2030-01-01T04:30:00Z',teacher_id:'old',room_id:null}] as never;mock.rpc.mockResolvedValue(p);await mount();await click(copy.check);const text=String(dom.document.body.textContent);expect(text).toContain(copy.old(1));expect(text).toContain(copy.proposed(1));expect(text.split('python-start').length-1).toBe(2);expect(text.split(copy.basePay).length-1).toBe(2);expect(text).toContain(copy.round);expect(text).toContain(copy.basePayHelp);});
it('keeps heterogeneous old pay visible and blocks replacement with split guidance',async()=>{const p=preview();p.data.meetings=[];p.data.cancelled=[{...metadata,id:'old',starts_at:'2030-01-01T03:00:00Z',ends_at:'2030-01-01T04:30:00Z',teacher_id:'old',room_id:null}] as never;p.data.issues=[{reason:'heterogeneous-meeting-metadata'}] as never;mock.rpc.mockResolvedValue(p);await mount();await click(copy.check);expect(dom.document.body.textContent).toContain(copy.reasons['heterogeneous-meeting-metadata']);expect(dom.document.body.textContent).toContain('python-start');expect(button(copy.save)).toBeNull();});

it('offers chosen-date additions for this class before a replacement is prepared', async () => {
  mock.rpc.mockResolvedValue(preview());
  await mount();
  const link = () => find(e => e.tagName === 'A' && e.textContent === 'Book meetings on chosen dates');
  expect(link()?.getAttribute('href')).toBe('/admin/calendar?class=class&booking=chosen-dates');
  expect(dom.document.body.textContent).toContain('It does not cancel or replace existing meetings.');
  await click(copy.check);
  expect(link()).toBeNull();
});
