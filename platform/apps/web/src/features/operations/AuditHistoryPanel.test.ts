import { dom,find,reactProps,resetDom,removeDom,settle } from './payDialogTestDom';
import { act,createElement } from 'react';
import { createRoot,type Root } from 'react-dom/client';
import { QueryClient,QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { afterAll,afterEach,describe,expect,it,vi } from 'vitest';
const mock=vi.hoisted(()=>({load:vi.fn()}));
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>({locale:'en',roles:['admin'],session:{user:{id:'admin'}},profile:{org_id:'org'}})}));
vi.mock('../../lib/backend-client',()=>({getSupabaseClient:async()=>({})}));
vi.mock('./auditHistory',async importOriginal=>({...await importOriginal<typeof import('./auditHistory')>(),loadAuditPage:mock.load}));
import { AuditHistory } from './AuditHistoryPanel';
import { AdminWorkspaceContext } from './admin-v2/useAdminWorkspace';
import { auditPageEn } from './admin-v2/log-audit.i18n';
import { elementsIn } from './payDialogTestDom';
import type { OpsData } from './useOps';
let root:Root|undefined,client:QueryClient;
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;client?.clear();resetDom();mock.load.mockReset();});
afterAll(removeDom);
describe('audit paging focus',()=>{
  it('keeps the focused paging control mounted through loading and failure',async()=>{
    let reject!: (reason:Error)=>void;
    mock.load.mockResolvedValueOnce({rows:[{id:1,entity:'sessions',action:'update',created_at:'2026-10-16T06:00:00Z',detail:{after:{status:'scheduled'}}}],hasNext:true})
      .mockImplementationOnce(()=>new Promise((_,fail)=>{reject=fail;}));
    resetDom();const container=dom.document.createElement('div');dom.document.body.appendChild(container);root=createRoot(container as unknown as HTMLElement);
    client=new QueryClient({defaultOptions:{queries:{retry:false}}});
    const data={profiles:[],rooms:[],sessions:[],classes:[]} as unknown as OpsData;
    await act(async()=>{root!.render(createElement(QueryClientProvider,{client},createElement(MemoryRouter,null,createElement(AuditHistory,{data}))));await settle();});
    await act(async()=>{await settle();});
    const next=find(e=>e.tagName==='BUTTON'&&e.textContent==='Next')!;next.focus();
    await act(async()=>{reactProps(next).onClick();await settle();});
    expect(find(e=>e.tagName==='BUTTON'&&e.textContent==='Next')).toBe(next);
    expect(dom.document.activeElement).toBe(next);expect(reactProps(next)['aria-disabled']).toBe(true);
    expect(find(e=>e.tagName==='OL')!.textContent).toContain('Meeting');
    await act(async()=>{reject(new Error('offline'));await settle();});
    expect(find(e=>e.tagName==='BUTTON'&&e.textContent==='Next')).toBe(next);
    expect(dom.document.activeElement).toBe(next);
    expect(find(e=>e.tagName==='BUTTON'&&e.textContent==='Previous')).toBeTruthy();
  });
});
describe('new admin view audit history',()=>{
  const rows=[{id:1,entity:'sessions',action:'update',created_at:'2026-10-16T06:00:00Z',detail:{after:{status:'scheduled'}}},{id:2,entity:'sessions',action:'update',created_at:'2026-10-16T01:00:00Z',detail:{after:{status:'scheduled'}}},{id:3,entity:'sessions',action:'update',created_at:'2026-10-15T10:00:00Z',detail:{after:{status:'scheduled'}}}];
  const mount=async(enabled:boolean)=>{
    mock.load.mockResolvedValue({rows,hasNext:false});
    resetDom();const container=dom.document.createElement('div');dom.document.body.appendChild(container);root=createRoot(container as unknown as HTMLElement);
    client=new QueryClient({defaultOptions:{queries:{retry:false}}});
    const data={profiles:[],rooms:[],sessions:[],classes:[]} as unknown as OpsData;
    await act(async()=>{root!.render(createElement(AdminWorkspaceContext.Provider,{value:{enabled,toggle(){},setEnabled(){}}},createElement(QueryClientProvider,{client},createElement(MemoryRouter,{initialEntries:['/admin/audit?action=update']},createElement(AuditHistory,{data})))));await settle();});
    await act(async()=>{await settle();});
  };
  const all=()=>elementsIn(dom.document.body);
  it('groups changes by Bangkok day with a time rail and a filter panel',async()=>{
    await mount(true);
    const heads=all().filter(e=>e.tagName==='H3').map(e=>e.textContent);expect(heads).toHaveLength(2);expect(heads[0]).toMatch(/^Friday,? 16 October 2026$/);expect(heads[1]).toMatch(/^Thursday,? 15 October 2026$/);
    const days=all().filter(e=>e.getAttribute('class')==='admin-audit-events');
    expect(days.map(day=>elementsIn(day).filter(e=>e.tagName==='TIME').map(e=>e.textContent))).toEqual([['13:00','08:00'],['17:00']]);
    const form=find(e=>e.tagName==='FORM')!;
    expect(form.getAttribute('class')).toBe('admin-audit-filters');expect(reactProps(form).style).toBeUndefined();
    expect(form.textContent).toContain(auditPageEn.filtersOn(1));
  });
  it('leaves the legacy list unchanged with the switch off',async()=>{
    await mount(false);
    expect(all().some(e=>e.tagName==='H3')).toBe(false);
    expect(find(e=>e.tagName==='OL')!.getAttribute('class')).toBe('ops-sessions');
    expect(find(e=>e.tagName==='FORM')!.getAttribute('class')).toBeNull();
    expect(find(e=>e.tagName==='FORM')!.textContent).not.toContain(auditPageEn.filtersOn(1));
  });
});
