import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { CalendarTab } from './CalendarTab';
import { useOpsAction, type OpsData } from './useOps';
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>({locale:'en',roles:['admin'],session:{user:{id:'admin'}}})}));
vi.mock('@tanstack/react-query',async original=>({...await original<typeof import('@tanstack/react-query')>(),
  useQuery:()=>({data:null,isPending:false,isError:false,isFetching:false,refetch:vi.fn()})}));
vi.mock('../../lib/backend-client',()=>({getSupabaseClient:async()=>({rpc:async()=>({error:{code:'network'}})})}));
let root:Root|undefined,client:QueryClient|undefined;
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;client?.clear();resetDom();});
afterAll(removeDom);

it('a cancellation timeout uses real action recovery to refresh data and discard old Week rows',async()=>{
  const refetch=vi.fn(async()=>undefined),week=['calendar','cached-week'];
  client=new QueryClient();client.setQueryData(week,{revision:'old'});
  const data={classes:[{id:'c1',code:'DEMO-1',name:'Demo class',status:'active'}],
    profiles:[],user_roles:[],rooms:[],modules:[],courses:[],class_courses:[],
    sessions:[{id:'s1',class_id:'c1',teacher_id:'teacher',room_id:null,starts_at:'2026-10-05T10:00:00+07:00',ends_at:'2026-10-05T11:00:00+07:00',status:'scheduled'}]} as unknown as OpsData;
  function Harness(){const {run}=useOpsAction(refetch);return createElement(CalendarTab,{data,admin:true,run,selectedDate:'2026-10-05',month:'2026-10',view:'day'});}
  const node=dom.document.createElement('div');dom.document.body.appendChild(node);root=createRoot(node as unknown as HTMLElement);
  await act(async()=>{root!.render(createElement(QueryClientProvider,{client:client!},createElement(MemoryRouter,null,createElement(Harness))));await settle();});
  await act(async()=>{reactProps(find(e=>e.tagName==='BUTTON'&&reactProps(e).className==='dense-day-session')).onClick();await settle();});
  await act(async()=>{reactProps(find(e=>e.tagName==='INPUT'&&reactProps(e).id==='calendar-cancel-reason')).onChange({target:{value:'Synthetic cancellation'}});await settle();});
  for(let n=0;n<2;n++)await act(async()=>{reactProps(find(e=>e.tagName==='FORM'&&reactProps(e).className==='calendar-cancel-form')).onSubmit({preventDefault(){}});await settle();});
  expect(refetch).toHaveBeenCalledOnce();
  expect(client.getQueryState(week)).toBeUndefined();
});
