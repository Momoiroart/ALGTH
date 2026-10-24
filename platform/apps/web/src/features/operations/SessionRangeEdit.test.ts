import {dom,find,reactProps,resetDom,removeDom,settle} from './payDialogTestDom';
import {act,createElement} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {afterAll,afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import {SessionRangeEdit} from './SessionRangeEdit';
import {rangeEn as copy} from '../../i18n/session-range';
import type {OpsData} from './useOps';
const mock=vi.hoisted(()=>({rpc:vi.fn(),read:vi.fn(),filters:vi.fn()}));
vi.mock('../../lib/backend-client',()=>({getSupabaseClient:async()=>{const chain={select:()=>chain,eq:(...args:unknown[])=>{mock.filters(...args);return chain;},gte:(...args:unknown[])=>{mock.filters(...args);return chain;},lt:(...args:unknown[])=>{mock.filters(...args);return chain;},order:()=>chain,limit:mock.read};return {rpc:mock.rpc,from:()=>chain};}}));
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>({locale:'en',session:{user:{id:'admin'}},profile:{org_id:'org'}})}));
const session={id:'a',class_id:'class',starts_at:'2030-01-01T03:00:00Z',ends_at:'2030-01-01T04:30:00Z',teacher_id:'teacher',room_id:'room',status:'scheduled'};
const meetings=[session,{...session,id:'b',starts_at:'2030-01-15T04:00:00Z',ends_at:'2030-01-15T05:00:00Z'}];
const data={classes:[{id:'class',name:'Synthetic class'}],profiles:[{id:'teacher',display_name:'Synthetic teacher',status:'active'}],user_roles:[{user_id:'teacher',role:'teacher'}],rooms:[{id:'room',name:'Synthetic room',branch:'Samyan',active:true}]} as unknown as OpsData;
const preview=()=>({data:{count:2,plans:meetings.map(s=>({id:s.id,before:{starts_at:s.starts_at,ends_at:s.ends_at,teacher:s.teacher_id,room:s.room_id},preview:{rows:[{shared:true,mixed:null}],issues:[],warnings:[],settings:{id:s.id}}})),issues:[],warnings:[]}});
let root:Root|undefined,client:QueryClient;const saved=vi.fn(),locked=vi.fn();
const button=(text:string)=>find(e=>e.tagName==='BUTTON'&&e.textContent===text);
const click=(text:string)=>act(async()=>{await reactProps(button(text)).onClick();await settle();});
const change=(name:string,value:string|boolean)=>act(async()=>{reactProps(find(e=>['INPUT','SELECT'].includes(e.tagName)&&reactProps(e).name===name)).onChange({target:{value,checked:value}});await settle();});
async function mount(){const node=dom.document.createElement('div');dom.document.body.appendChild(node);root=createRoot(node as unknown as HTMLElement);client=new QueryClient();await act(async()=>{root!.render(createElement(QueryClientProvider,{client},createElement(SessionRangeEdit,{session,data,disabled:false,onSaved:saved,onLocked:locked})));await settle();});}
beforeEach(()=>{mock.rpc.mockReset();mock.read.mockReset().mockResolvedValue({data:meetings,error:null});mock.filters.mockReset();saved.mockReset();locked.mockReset();resetDom();});
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;client?.clear();resetDom();});afterAll(removeDom);
describe('existing range editing',()=>{
 it('loads an inclusive class-specific range and copies only checked settings without time arguments',async()=>{mock.rpc.mockResolvedValue(preview());await mount();await change('rangeTo','2030-01-15');await click(copy.load);expect(mock.filters).toHaveBeenCalledWith('class_id','class');expect(mock.filters).toHaveBeenCalledWith('starts_at','2030-01-15T17:00:00.000Z');await change('apply-share',true);await click(copy.check);expect(mock.rpc).toHaveBeenCalledWith('preview_session_range_edit',{p_class:'class',p_ids:['a','b'],p_changes:{share:false}});expect(dom.document.body.textContent).toContain(copy.preserved);expect(saved).not.toHaveBeenCalled();});
 it('requires explicit changed fields before any preview',async()=>{await mount();await click(copy.load);await click(copy.check);expect(mock.rpc).not.toHaveBeenCalled();expect(dom.document.body.textContent).toContain(copy.invalid);});
 it('preserves selections when the backend update is unavailable',async()=>{mock.rpc.mockResolvedValue({error:{code:'PGRST202'}});await mount();await click(copy.load);await change('apply-share',true);await click(copy.check);expect(dom.document.body.textContent).toContain(copy.unavailable);expect(dom.document.body.textContent).toContain(copy.selected(2));expect(saved).not.toHaveBeenCalled();});
 it('never saves a blocked batch',async()=>{const p=preview();p.data.issues=[{id:'b',reason:'mix-period'}] as never;mock.rpc.mockResolvedValue(p);await mount();await click(copy.load);await change('apply-share',true);await click(copy.check);expect(button(copy.save)).toBeNull();expect(saved).not.toHaveBeenCalled();});
 it('retries exactly the same atomic save after a missing reply',async()=>{mock.rpc.mockResolvedValueOnce(preview()).mockResolvedValueOnce({error:{message:'Lost reply'}}).mockResolvedValueOnce({data:{count:2,session_ids:['a','b']}});await mount();await click(copy.load);await change('apply-share',true);await click(copy.check);await click(copy.save);expect(locked).toHaveBeenLastCalledWith(true);const args=mock.rpc.mock.calls[1][1];await click(copy.retry);expect(mock.rpc.mock.calls[2][1]).toBe(args);expect(saved).toHaveBeenCalledTimes(1);});
 it('does not silently truncate more than 60 meetings',async()=>{mock.read.mockResolvedValue({data:Array.from({length:61},(_,i)=>({...session,id:String(i)})),error:null});await mount();await click(copy.load);expect(dom.document.body.textContent).toContain(copy.tooMany);expect(reactProps(button(copy.check)).disabled).toBe(true);});
 // Relief 8 Oct 23:33 S and P3 7: each row shows its share and pay mode before -> after; a ticked empty pay choice is refused.
 it('shows each row’s sharing and pay mode before and after, with the classes it is mixed with',async()=>{
   const p=preview();
   p.data.plans[0].before={...p.data.plans[0].before,share:true,group:'g',mode:'highest'} as never;
   p.data.plans[0].preview.rows=[{shared:true,mixed:{group_id:'g',pay_mode:'separate',members:[{id:'x',class_id:'class',starts_at:session.starts_at,ends_at:session.ends_at}]}}] as never;
   mock.rpc.mockResolvedValue(p);await mount();await click(copy.load);await change('apply-share',true);await click(copy.check);
   const text=String(dom.document.body.textContent);
   expect(text).toContain('Sharing allowed → Use room’s normal setting');
   expect(text).toContain('Mix classes — pay the highest meeting once → Approve teacher overlap — pay this meeting separately');
   expect(text).toContain(`${copy.notMixed} → ${copy.notMixed}`);
   expect(text).toContain('Synthetic class');
 });
 it('refuses a ticked pay choice left empty instead of silently keeping each group’s mode',async()=>{
   await mount();await click(copy.load);await change('apply-mode',true);await click(copy.check);
   expect(mock.rpc).not.toHaveBeenCalled();expect(dom.document.body.textContent).toContain(copy.modeRequired);
 });
 // Relief 9 Oct 00:24 P3 5: a partner the edit leaves alone is named as becoming an ordinary meeting.
 it('names a partner meeting the edit leaves ordinary',async()=>{
   const fixture=data as unknown as {classes:Record<string,string>[];sessions?:Record<string,string>[]};
   // Relief 9 Oct 01:02 P3 a: the partner may be outside the loaded range, so its class comes from the plan.
   fixture.classes.push({id:'other',name:'Synthetic partner class'});
   try{
     const p=preview();
     p.data.plans[0].before={...p.data.plans[0].before,group:'g',mode:'highest'} as never;
     p.data.plans[0].preview.rows=[{shared:false,mixed:{group_id:null,members:[],regroup:[{id:'partner',class_id:'other',group_id:null,pay_mode:null}]}}] as never;
     mock.rpc.mockResolvedValue(p);await mount();await click(copy.load);await change('apply-share',true);await click(copy.check);
     expect(dom.document.body.textContent).toContain(copy.leftOrdinary('Synthetic partner class'));
   }finally{fixture.classes.pop();}
 });
});
