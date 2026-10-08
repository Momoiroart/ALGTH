import { dom, elementsIn, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { CalendarTab } from './CalendarTab';
import { useOpsAction, type OpsData } from './useOps';
import { ExtraWithdrawal } from './ExtraWithdrawal';
import { reportsEn } from '../../i18n/reports.en';
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>({locale:'en',roles:['admin'],session:{user:{id:'admin'}}})}));
vi.mock('@tanstack/react-query',async original=>({...await original<typeof import('@tanstack/react-query')>(),
  useQuery:({queryKey}:{queryKey:string[]})=>({data:null,isSuccess:queryKey[0]==='calendar-session-report',isPending:false,isError:false,isFetching:false,refetch:vi.fn()})}));
vi.mock('../../lib/backend-client',()=>({getSupabaseClient:async()=>({rpc:async()=>({error:{code:'network'}})})}));
let root:Root|undefined,client:QueryClient|undefined;
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;client?.clear();resetDom();vi.unstubAllGlobals();});
afterAll(removeDom);

it('an extra withdrawal with a lost reply refreshes and evicts a closed Week',async()=>{
  const refetch=vi.fn(async()=>undefined),week=['calendar','cached-week'];
  client=new QueryClient();client.setQueryData(week,{revision:'scheduled'});
  function Harness(){const {run}=useOpsAction(refetch);return createElement(ExtraWithdrawal,{sessionId:'extra',available:true,copy:reportsEn,run});}
  const node=dom.document.createElement('div');dom.document.body.appendChild(node);root=createRoot(node as unknown as HTMLElement);
  await act(async()=>{root!.render(createElement(QueryClientProvider,{client:client!},createElement(Harness)));await settle();});
  for(let n=0;n<2;n++)await act(async()=>{reactProps(find(e=>e.tagName==='BUTTON'&&reactProps(e).className==='report-withdraw')).onClick();await settle();});
  expect(refetch).toHaveBeenCalledOnce();
  expect(client.getQueryState(week)).toBeUndefined();
});

it.each(['cancellation','type change'])('a %s timeout uses real action recovery to refresh data and discard old Week rows',async action=>{
  const refetch=vi.fn(async()=>undefined),week=['calendar','cached-week'];
  client=new QueryClient();client.setQueryData(week,{revision:'old'});
  const data={classes:[{id:'c1',code:'DEMO-1',name:'Demo class',status:'active'}],
    profiles:[],user_roles:[],rooms:[],modules:[],courses:[],class_courses:[],
    sessions:[{id:'s1',class_id:'c1',teacher_id:'teacher',room_id:null,starts_at:'2026-10-05T10:00:00+07:00',ends_at:'2026-10-05T11:00:00+07:00',status:'scheduled'}]} as unknown as OpsData;
  function Harness(){const {run}=useOpsAction(refetch);return createElement(CalendarTab,{data,admin:true,run,selectedDate:'2026-10-05',month:'2026-10',view:'day'});}
  const node=dom.document.createElement('div');dom.document.body.appendChild(node);root=createRoot(node as unknown as HTMLElement);
  await act(async()=>{root!.render(createElement(QueryClientProvider,{client:client!},createElement(MemoryRouter,null,createElement(Harness))));await settle();});
  await act(async()=>{reactProps(find(e=>e.tagName==='BUTTON'&&reactProps(e).className==='dense-day-session')).onClick();await settle();});
  if(action==='cancellation') {
    // What families see is required before the staff reason (Owner, 8 Oct: a fixed category for parents).
    await act(async()=>{reactProps(find(e=>e.tagName==='SELECT'&&reactProps(e).name==='category')).onChange({target:{value:'holiday'}});await settle();});
    await act(async()=>{reactProps(find(e=>e.tagName==='INPUT'&&reactProps(e).id==='calendar-cancel-reason')).onChange({target:{value:'Synthetic cancellation'}});await settle();});
    for(let n=0;n<2;n++)await act(async()=>{reactProps(find(e=>e.tagName==='FORM'&&reactProps(e).className==='calendar-cancel-form')).onSubmit({preventDefault(){}});await settle();});
  } else {
    vi.stubGlobal('FormData',class { get(key:string){return key==='kind'?'weekly':key==='payKind'?'course':null;} });
    const dialog=find(e=>e.tagName==='DIALOG'&&reactProps(e).className==='calendar-dialog')!;
    const form=elementsIn(dialog).find(e=>e.tagName==='FORM'&&elementsIn(e).some(c=>c.tagName==='SELECT'&&reactProps(c).name==='payKind'))!;
    await act(async()=>{reactProps(form).onSubmit({preventDefault(){},currentTarget:form});await settle();});
  }
  expect(refetch).toHaveBeenCalledOnce();
  expect(client.getQueryState(week)).toBeUndefined();
});
