import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement, Fragment } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MeetingReportSummary, useMeetingReports } from './MeetingReports';
import { useOpsAction } from './useOps';
const mock = vi.hoisted(() => ({ rpc:vi.fn(),auth:{ locale:'en',roles:['admin'],profile:{ org_id:'org' },session:{ user:{ id:'me' } } } }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient:async () => ({ rpc:mock.rpc }) }));
vi.mock('../auth/AuthProvider', () => ({ useAuth:() => mock.auth }));
const id='00000000-0000-4000-8000-000000000001', other='00000000-0000-4000-8000-000000000002';
let root:Root|undefined, client:QueryClient;
function Harness({ ids=[id],enabled=true }: { ids?:string[]; enabled?:boolean }) {
  const { query,allowed }=useMeetingReports(ids,enabled),action=useOpsAction(async () => undefined);
  return createElement(Fragment,null,allowed && createElement(MeetingReportSummary,{ sessionId:ids[0],state:query,retry:() => query.refetch() }),
    createElement('button',{ onClick:() => action.run(async () => ({ error:null })) },'Save existing report'));
}
async function render(props: { ids?:string[]; enabled?:boolean }={}) {
  if (!root) { const node=dom.document.createElement('div'); dom.document.body.appendChild(node); root=createRoot(node as unknown as HTMLElement); }
  await act(async () => { root!.render(createElement(QueryClientProvider,{ client },createElement(MemoryRouter,null,createElement(Harness,props)))); await settle(); });
  for(let i=0;i<3;i++) await act(settle);
}
beforeEach(() => { client=new QueryClient({ defaultOptions:{ queries:{ retry:false } } }); mock.rpc.mockResolvedValue({ data:[{ session_id:id,reports:[] }],error:null }); });
afterEach(async () => { if(root) await act(async () => root!.unmount()); root=undefined; client.clear(); mock.rpc.mockReset(); mock.auth.roles=['admin']; resetDom(); });
afterAll(removeDom);
describe('summary read lifecycle', () => {
  it('batches deduplicated visible IDs, with no hidden-list request', async () => {
    await render({ enabled:false }); expect(mock.rpc).not.toHaveBeenCalled();
    mock.rpc.mockResolvedValue({ data:[{ session_id:id,reports:[] },{ session_id:other,reports:[] }],error:null });
    await render({ ids:[other,id,id] }); expect(mock.rpc).toHaveBeenCalledOnce();
    expect(mock.rpc).toHaveBeenLastCalledWith('meeting_report_summaries',{ p_sessions:[id,other] });
  });
  it('a successful existing write refreshes the displayed report summary', async () => {
    await render(); expect(mock.rpc).toHaveBeenCalledOnce();
    mock.rpc.mockResolvedValue({ data:[{ session_id:id,reports:[{ id:other,status:'draft',present:null,absent:null,unrecorded:null,guests:null }] }],error:null });
    await act(async () => { await reactProps(find(e => e.textContent==='Save existing report' && e.tagName==='BUTTON')).onClick(); await settle(); });
    await act(settle); expect(mock.rpc).toHaveBeenCalledTimes(2); expect(dom.document.body.textContent).toContain('Draft');
  });
  it('clears failed reads, and retry recovers without any write', async () => {
    mock.rpc.mockResolvedValueOnce({ error:{ code:'42501' } }); await render();
    expect(dom.document.body.textContent).toContain('Attendance is unknown');
    await act(async () => { await reactProps(find(e => e.textContent==='Check again' && e.tagName==='BUTTON')).onClick(); await settle(); });
    await act(settle); expect(dom.document.body.textContent).toContain('Not reported'); expect(dom.document.activeElement?.textContent).toBe('Attendance & reports');
    expect(mock.rpc.mock.calls.every(([name]) => name==='meeting_report_summaries')).toBe(true);
  });
  it('preserves the same focused link during polling, then hides counts on refusal', async () => {
    mock.rpc.mockResolvedValue({ data:[{ session_id:id,reports:[{ id:other,status:'submitted',present:1,absent:2,unrecorded:0,guests:0 }] }],error:null });
    await render(); const link=find(e=>e.tagName==='A' && e.textContent==='Open report 1')!; link.focus(); expect(dom.document.activeElement === link).toBe(true);
    let resolve!:(value:unknown)=>void; mock.rpc.mockReturnValue(new Promise(r=>{resolve=r;}));
    await act(async()=>{ void client.invalidateQueries({queryKey:['meeting-reports']}); await settle(); });
    expect(find(e=>e.tagName==='A' && e.textContent==='Open report 1') === link).toBe(true);
    expect(dom.document.activeElement === link).toBe(true);
    expect(dom.document.body.textContent).not.toContain('Checking reports');
    expect((client.getQueryCache().getAll()[0].options as {refetchOnWindowFocus?:boolean}).refetchOnWindowFocus).toBe(true);
    await act(async()=>{resolve({error:{code:'42501'}});await settle();}); await act(settle);
    expect(dom.document.body.textContent).not.toContain('Recorded absent');
    expect(dom.document.body.textContent).toContain('Attendance is unknown');
  });
  it('does not show a late admin reply after the role is removed', async () => {
    let resolve!:(value:unknown)=>void; mock.rpc.mockReturnValue(new Promise(r=>{resolve=r;})); await render();
    mock.auth.roles=['teacher']; await render();
    await act(async () => { resolve({ data:[{ session_id:id,reports:[] }],error:null }); await settle(); });
    expect(dom.document.body.textContent).not.toContain('Attendance & reports'); expect(dom.document.body.textContent).not.toContain('Not reported');
  });
});
