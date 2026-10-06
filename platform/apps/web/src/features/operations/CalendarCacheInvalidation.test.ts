import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { useOpsAction } from './useOps';
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale:'en' }) }));
let root: Root | undefined, client: QueryClient | undefined;
const month=['calendar','user','org','2026-09-30','2026-10-31'];
const week=['calendar','user','org','2026-09-26','2026-10-03'];
const metadata=['calendar-metadata','user','org'];
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;client?.clear();resetDom();});
afterAll(removeDom);

async function save(error: {code:string}|null=null, reloadOnFailure=false) {
  client=new QueryClient({defaultOptions:{queries:{retry:false}}});
  for(const key of [month,week,metadata,['unrelated']]) client.setQueryData(key,{revision:'old'});
  const refetch=vi.fn(async()=>{client!.setQueryData(month,{revision:'new'});});
  function Harness() {
    useQuery({queryKey:month,queryFn:async()=>({revision:'old'})});
    const action=useOpsAction(refetch);
    return createElement('button',{onClick:()=>action.run(async()=>({error}),undefined,{reloadOnFailure})},'Save');
  }
  const node=dom.document.createElement('div');dom.document.body.appendChild(node);root=createRoot(node as unknown as HTMLElement);
  await act(async()=>{root!.render(createElement(QueryClientProvider,{client:client!},createElement(Harness)));await settle();});
  await act(async()=>{await reactProps(find(e=>e.tagName==='BUTTON')).onClick();await settle();});
  return refetch;
}

it('removes inactive ranges and metadata while preserving the active month refresh',async()=>{
  const refetch=await save();
  expect(refetch).toHaveBeenCalledOnce();
  expect(client!.getQueryData(month)).toEqual({revision:'new'});
  expect(client!.getQueryState(week)).toBeUndefined();
  expect(client!.getQueryState(metadata)).toBeUndefined();
  expect(client!.getQueryState(['unrelated'])?.isInvalidated).toBe(false);
});
it('preserves caches on a refused write with no reload',async()=>{
  const refetch=await save({code:'42501'});
  expect(refetch).not.toHaveBeenCalled();
  expect(client!.getQueryState(week)?.isInvalidated).toBe(false);
});
it('removes other ranges when an uncertain write requests recovery',async()=>{
  await save({code:'network'},true);
  expect(client!.getQueryState(week)).toBeUndefined();
});
it('mounts a previously cached Week as pending with no old clickable row until fresh data arrives',async()=>{
  await save();
  let resolve!: (value:{revision:string})=>void;
  const fresh=new Promise<{revision:string}>(done=>{resolve=done;});
  function Week() {
    const query=useQuery({queryKey:week,queryFn:()=>fresh});
    return query.isPending ? createElement('p',null,'Loading meetings') : createElement('button',null,query.data?.revision);
  }
  await act(async()=>{root!.render(createElement(QueryClientProvider,{client:client!},createElement(Week)));await settle();});
  expect(dom.document.body.textContent).toContain('Loading meetings');
  expect(find(e=>e.tagName==='BUTTON')).toBeNull();
  await act(async()=>{resolve({revision:'fresh meeting'});await settle();});
  expect(find(e=>e.tagName==='BUTTON')!.textContent).toBe('fresh meeting');
});
