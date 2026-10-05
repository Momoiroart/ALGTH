import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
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
  client=new QueryClient({defaultOptions:{queries:{retry:false,staleTime:Infinity}}});
  for(const key of [month,week,metadata,['unrelated']]) client.setQueryData(key,{revision:'old'});
  const refetch=vi.fn(async()=>{client!.setQueryData(month,{revision:'new'});});
  function Harness() {
    const action=useOpsAction(refetch);
    return createElement('button',{onClick:()=>action.run(async()=>({error}),undefined,{reloadOnFailure})},'Save');
  }
  const node=dom.document.createElement('div');dom.document.body.appendChild(node);root=createRoot(node as unknown as HTMLElement);
  await act(async()=>{root!.render(createElement(QueryClientProvider,{client:client!},createElement(Harness)));await settle();});
  await act(async()=>{await reactProps(find(e=>e.tagName==='BUTTON')).onClick();await settle();});
  return refetch;
}

it('invalidates the inactive week and metadata as the current month refreshes after a write',async()=>{
  const refetch=await save();
  expect(refetch).toHaveBeenCalledOnce();
  expect(client!.getQueryData(month)).toEqual({revision:'new'});
  expect(client!.getQueryState(week)?.isInvalidated).toBe(true);
  expect(client!.getQueryState(metadata)?.isInvalidated).toBe(true);
  expect(client!.getQueryState(['unrelated'])?.isInvalidated).toBe(false);
});
it('preserves caches on a refused write with no reload',async()=>{
  const refetch=await save({code:'42501'});
  expect(refetch).not.toHaveBeenCalled();
  expect(client!.getQueryState(week)?.isInvalidated).toBe(false);
});
it('invalidates other ranges when an uncertain write requests recovery',async()=>{
  await save({code:'network'},true);
  expect(client!.getQueryState(week)?.isInvalidated).toBe(true);
});
