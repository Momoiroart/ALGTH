import {dom,find,reactProps,resetDom,removeDom,settle} from './payDialogTestDom';
import {act,createElement} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {MemoryRouter} from 'react-router';
import {afterAll,afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import {HighestOverlapCase} from './HighestOverlapCase';
import {highestCaseEn as copy} from '../../i18n/highest-overlap-case';
import type {OpsData} from './useOps';
const mock=vi.hoisted(()=>({rpc:vi.fn()}));
vi.mock('../../lib/backend-client',()=>({getSupabaseClient:async()=>({rpc:mock.rpc})}));
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>({locale:'en',session:{user:{id:'admin'}},profile:{org_id:'org'}})}));
const meetings=['a','b','c'].map((id,i)=>({id,class_id:`class-${id}`,teacher_id:'teacher',room_id:'room',starts_at:i===2?'2030-01-01T03:45Z':'2030-01-01T03:00Z',ends_at:i===2?'2030-01-01T05:15Z':'2030-01-01T04:30Z'}));
const p=()=>({anchor:'c',case_id:'case',scheduling_version:3,meetings,pending:false,pay_changes:[{id:'log-c',session_id:'c',author_id:'teacher',before:{amount:500,payable:true},after:{amount:0,payable:false}}]});
const data={classes:meetings.map(m=>({id:m.class_id,code:`CODE-${m.id}`})),profiles:[{id:'teacher',display_name:'Synthetic teacher'}]} as unknown as OpsData;
let root:Root|undefined,client:QueryClient;const saved=vi.fn(),locked=vi.fn();
async function mount(){const node=dom.document.createElement('div');dom.document.body.appendChild(node);root=createRoot(node as unknown as HTMLElement);client=new QueryClient();await act(async()=>{root!.render(createElement(QueryClientProvider,{client},createElement(MemoryRouter,null,createElement(HighestOverlapCase,{session:meetings[2],data,disabled:false,onSaved:saved,onLocked:locked}))));await settle();});}
const button=(text:string)=>find(e=>e.tagName==='BUTTON'&&e.textContent===text);
const click=(text:string)=>act(async()=>{await reactProps(button(text)).onClick();await settle();});
const change=(name:string,value:string|boolean)=>act(async()=>{reactProps(find(e=>['INPUT','TEXTAREA'].includes(e.tagName)&&reactProps(e).name===name)).onChange({target:{value,checked:value}});await settle();});
beforeEach(()=>{resetDom();mock.rpc.mockReset();saved.mockReset();locked.mockReset();});
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;client?.clear();resetDom();});afterAll(removeDom);
describe('audited crossing highest-pay interaction',()=>{
 it('does not check or write until asked, then shows all classes and crossing times',async()=>{
  mock.rpc.mockResolvedValue({data:p()});await mount();expect(mock.rpc).not.toHaveBeenCalled();await click(copy.check);
  for(const code of ['CODE-a','CODE-b','CODE-c','10:45','12:15'])expect(dom.document.body.textContent).toContain(code);
  expect(find(e=>e.tagName==='A'&&e.textContent==='CODE-c')?.getAttribute('href')).toBe('/admin/classes?class=class-c');
  expect(reactProps(button(copy.save)).disabled).toBe(true);expect(saved).not.toHaveBeenCalled();
 });
 it('requires reason and acknowledgment, preserves exact preview and never sends replacement times',async()=>{
  const preview=p();mock.rpc.mockResolvedValueOnce({data:preview}).mockResolvedValueOnce({data:{case_id:'case'}});await mount();await click(copy.check);
  await change('highestCaseReason','Supervisor requested highest once');expect(reactProps(button(copy.save)).disabled).toBe(true);
  await change('highestCaseAck',true);await click(copy.save);
  expect(mock.rpc.mock.calls[1]).toEqual(['save_highest_overlap_case',{p_id:'c',p_reason:'Supervisor requested highest once',p_expected:preview}]);expect(saved).toHaveBeenCalledOnce();
 });
 it('retries the identical decision and locks dismissal after a lost reply',async()=>{
  mock.rpc.mockResolvedValueOnce({data:p()}).mockResolvedValueOnce({error:{message:'Lost reply'}}).mockResolvedValueOnce({data:{case_id:'case'}});await mount();await click(copy.check);await change('highestCaseReason','Case approved');await change('highestCaseAck',true);await click(copy.save);
  expect(locked).toHaveBeenLastCalledWith(true);expect(button(copy.back)).toBeNull();const first=mock.rpc.mock.calls[1][1];await click(copy.retry);expect(mock.rpc.mock.calls[2][1]).toBe(first);expect(saved).toHaveBeenCalledOnce();
 });
 it('requires another review after stale reports and exposes no save for an old backend',async()=>{
  mock.rpc.mockResolvedValueOnce({data:p()}).mockResolvedValueOnce({error:{code:'40001'}});await mount();await click(copy.check);await change('highestCaseReason','Case approved');await change('highestCaseAck',true);await click(copy.save);expect(button(copy.save)).toBeNull();expect(dom.document.body.textContent).toContain(copy.changed);
  mock.rpc.mockResolvedValueOnce({error:{code:'PGRST202'}});await click(copy.check);expect(dom.document.body.textContent).toContain(copy.unavailable);expect(saved).not.toHaveBeenCalled();
 });
});
