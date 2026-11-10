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
import { renderToStaticMarkup } from 'react-dom/server';
import { AuditEventDetails, AuditHistory } from './AuditHistoryPanel';
import { historyEn } from '../../i18n/history.en';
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
    expect(mock.load.mock.calls[0][4]).toBe(false);
    expect(all().some(e=>e.getAttribute('class')==='admin-audit-subjects')).toBe(false);
  });
});
describe('step 6 audit: subjects, hidden list views and plain sentences',()=>{
  const data={profiles:[{id:'a1',display_name:'Demo Admin A'}],rooms:[],classes:[{id:'c1',name:'Demo Class A'}],sessions:[{id:'s1',class_id:'c1'}]} as unknown as OpsData;
  const rows=[
    {id:1,entity:'teaching_logs',entity_id:'r1',actor_id:'a1',action:'teaching_log.approved',subject:'reports',created_at:'2026-10-16T06:00:00Z',detail:{from:{status:'submitted'},to:{status:'approved'}}},
    {id:2,entity:'sessions',entity_id:'s1',actor_id:null,action:'update',subject:'classes',created_at:'2026-10-16T05:00:00Z',detail:{after:{status:'scheduled'}}},
  ];
  const mount=async(url:string,hiddenToday=3,hasNext=false)=>{
    mock.load.mockResolvedValue({rows,hasNext,hiddenToday});
    resetDom();const container=dom.document.createElement('div');dom.document.body.appendChild(container);root=createRoot(container as unknown as HTMLElement);
    client=new QueryClient({defaultOptions:{queries:{retry:false}}});
    await act(async()=>{root!.render(createElement(AdminWorkspaceContext.Provider,{value:{enabled:true,toggle(){},setEnabled(){}}},createElement(QueryClientProvider,{client},createElement(MemoryRouter,{initialEntries:[url]},createElement(AuditHistory,{data})))));await settle();});
    await act(async()=>{await settle();});
  };
  const text=()=>dom.document.body.textContent??'';
  const all=()=>elementsIn(dom.document.body);
  it('reads the new view with list views hidden, says how many, and filters by subject from the buttons',async()=>{
    await mount('/admin/audit');
    expect(mock.load.mock.calls[0][2]).toMatchObject({subject:'',lists:''});expect(mock.load.mock.calls[0][4]).toBe(true);
    const buttons=elementsIn(find(e=>e.getAttribute('class')==='admin-audit-subjects')!).filter(e=>e.tagName==='BUTTON');
    expect(buttons.map(b=>b.textContent)).toEqual(['All','Accounts','Classes','Reports','Rates and pay','Lesson access','Families']);
    expect(buttons.map(b=>reactProps(b)['aria-pressed'])).toEqual([true,false,false,false,false,false,false]);
    expect(text()).toContain(auditPageEn.hidden(3));
    await act(async()=>{reactProps(buttons[3]).onClick();await settle();});
    await act(async()=>{await settle();});
    expect(mock.load.mock.calls.at(-1)![2]).toMatchObject({subject:'reports'});
    expect(reactProps(find(e=>e.tagName==='BUTTON'&&e.textContent==='Reports'))['aria-pressed']).toBe(true);
  });
  it('keeps the pressed subject button and the list switch mounted and focused, and starts again from page 1',async()=>{
    await mount('/admin/audit',3,true);
    const next=find(e=>e.tagName==='BUTTON'&&e.textContent==='Next')!;
    await act(async()=>{reactProps(next).onClick();await settle();});
    await act(async()=>{await settle();});
    expect(mock.load.mock.calls.at(-1)![3]).toBe(1);
    const reports=find(e=>e.tagName==='BUTTON'&&e.textContent==='Reports')!;reports.focus();
    await act(async()=>{reactProps(reports).onClick();await settle();});
    await act(async()=>{await settle();});
    expect(find(e=>e.tagName==='BUTTON'&&e.textContent==='Reports')).toBe(reports);expect(dom.document.activeElement).toBe(reports);
    expect(mock.load.mock.calls.at(-1)!.slice(2,4)).toEqual([expect.objectContaining({subject:'reports'}),0]);
    const box=elementsIn(find(e=>e.getAttribute('class')==='admin-audit-lists')!).find(e=>e.tagName==='INPUT')!;box.focus();
    await act(async()=>{reactProps(box).onChange({target:{checked:true}});await settle();});
    await act(async()=>{await settle();});
    expect(elementsIn(find(e=>e.getAttribute('class')==='admin-audit-lists')!).find(e=>e.tagName==='INPUT')).toBe(box);expect(dom.document.activeElement).toBe(box);
    expect(mock.load.mock.calls.at(-1)![2]).toMatchObject({subject:'reports',lists:'1'});
  });
  it('groups the Action list by subject under All and narrows it to the pressed subject (Relief follow-up, 10 Nov)',async()=>{
    await mount('/admin/audit');
    const select=()=>find(e=>e.tagName==='SELECT')!;
    const groups=()=>elementsIn(select()).filter(e=>e.tagName==='OPTGROUP');
    expect(groups().map(g=>g.getAttribute('label'))).toEqual([auditPageEn.anyGroup,'Accounts','Classes','Reports','Rates and pay','Lesson access','Families','Other']);
    const labels=elementsIn(select()).filter(e=>e.tagName==='OPTION').map(e=>e.textContent);
    expect(labels).toContain(auditPageEn.anyRecord.insert);expect(labels).not.toContain('Created');expect(labels).not.toContain('Updated');expect(labels).not.toContain('Removed');
    await act(async()=>{reactProps(find(e=>e.tagName==='BUTTON'&&e.textContent==='Reports')!).onClick();await settle();});
    await act(async()=>{await settle();});
    expect(groups().map(g=>g.getAttribute('label'))).toEqual([auditPageEn.anyGroup,'Reports']);
    expect(elementsIn(groups()[1]).filter(e=>e.tagName==='OPTION').map(e=>e.getAttribute('value')))
      .toEqual(expect.arrayContaining(['teaching_log.approved','teaching_log.submitted','report_reminder.asked']));
    expect(elementsIn(select()).some(e=>e.getAttribute('value')==='fee.receipt_recorded')).toBe(false);
  });
  it('keeps a chosen action from another subject in the list, by its qualified name',async()=>{
    await mount('/admin/audit?subject=pay&action=fee.receipt_recorded');
    const options=elementsIn(find(e=>e.tagName==='SELECT')!).filter(e=>e.tagName==='OPTION');
    expect(options.filter(o=>o.getAttribute('value')==='fee.receipt_recorded').map(o=>o.textContent)).toEqual(['Payment recorded']);
    expect(find(e=>e.tagName==='SUMMARY'&&e.textContent!.includes('Payment recorded'))).toBeTruthy();
  });
  it('names an any-record action with its scope in the filter summary',async()=>{
    await mount('/admin/audit?action=insert');
    expect(find(e=>e.tagName==='SUMMARY'&&e.textContent!.endsWith(auditPageEn.anyRecord.insert))).toBeTruthy();
  });
  it('keeps the subject and list switch when person and dates are applied',async()=>{
    await mount('/admin/audit?subject=pay&lists=1');
    const form=find(e=>e.tagName==='FORM')!;
    await act(async()=>{reactProps(form).onSubmit({preventDefault(){}});await settle();});
    await act(async()=>{await settle();});
    expect(mock.load.mock.calls.at(-1)![2]).toMatchObject({subject:'pay',lists:'1'});
  });
  it('marks today\'s heading and names each change when a row has several',async()=>{
    vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date('2026-10-16T08:00:00Z'));
    try {
      mock.load.mockResolvedValue({rows:[{...rows[1],detail:{after:{status:'scheduled',room_id:'x'}}}],hasNext:false,hiddenToday:0});
      resetDom();const container=dom.document.createElement('div');dom.document.body.appendChild(container);root=createRoot(container as unknown as HTMLElement);
      client=new QueryClient({defaultOptions:{queries:{retry:false}}});
      await act(async()=>{root!.render(createElement(AdminWorkspaceContext.Provider,{value:{enabled:true,toggle(){},setEnabled(){}}},createElement(QueryClientProvider,{client},createElement(MemoryRouter,{initialEntries:['/admin/audit']},createElement(AuditHistory,{data})))));await settle();});
      await act(async()=>{await settle();});
      expect(find(e=>e.tagName==='H3')!.textContent).toMatch(/^Today · Friday,? 16 October 2026$/);
      expect(all().filter(e=>e.getAttribute('class')==='admin-audit-field').map(e=>e.textContent)).toEqual(['Room: ','Status: ']);
      expect(all().filter(e=>e.getAttribute('class')==='admin-audit-unknown')).toHaveLength(2);expect(all().some(e=>e.tagName==='S')).toBe(false);
    } finally { vi.useRealTimers(); }
  });
  it('shows list views when asked and then drops the hidden line',async()=>{
    await mount('/admin/audit');
    const box=elementsIn(find(e=>e.getAttribute('class')==='admin-audit-lists')!).find(e=>e.tagName==='INPUT')!;
    expect(reactProps(box).checked).toBe(false);
    await act(async()=>{reactProps(box).onChange({target:{checked:true}});await settle();});
    await act(async()=>{await settle();});
    expect(mock.load.mock.calls.at(-1)![2]).toMatchObject({lists:'1'});
    expect(text()).not.toContain('someone only opened a list');
  });
  it('writes who did what with the subject, a class link and before → after, and folds person and dates under one line',async()=>{
    await mount('/admin/audit?actor=11111111-1111-4111-8111-111111111111',0);
    const lines=all().filter(e=>e.getAttribute('class')==='admin-audit-line').map(e=>e.textContent);
    expect(lines).toEqual(['Demo Admin A approved a report · Teaching report · r1 · Record unavailable','System · Meeting · Updated · Demo Class A']);
    expect(all().filter(e=>e.getAttribute('class')==='admin-audit-subject').map(e=>e.textContent)).toEqual(['Reports','Classes']);
    expect(all().filter(e=>e.tagName==='B').map(e=>e.textContent)).toEqual(['Demo Admin A','System']);
    expect(all().find(e=>e.tagName==='S')!.textContent).toBe('Submitted');expect(all().find(e=>e.tagName==='INS')!.textContent).toBe('Approved');
    expect(find(e=>e.tagName==='A')!.getAttribute('href')).toBe('/admin/classes?class=c1');
    expect(all().find(e=>e.getAttribute('class')==='admin-audit-changes')!.textContent).toBe('Status: Before: Submitted →, After: Approved');
    expect(text()).not.toContain('someone only opened a list');
    const more=find(e=>e.tagName==='DETAILS'&&e.getAttribute('class')==='admin-audit-more')!;
    expect(elementsIn(more).find(e=>e.tagName==='SUMMARY')!.textContent).toBe('Person and dates: 11111111-1111-4111-8111-111111111111, any date');
    expect(reactProps(more).open).toBe(true);
  });
});
describe('audit row details',()=>{
  const event={id:'event',entity:'sessions',entity_id:'meeting',action:'session.edited',detail:{from:{room_id:'a'},to:{room_id:'b'},reason:'Room maintenance'}};
  const details={profiles:[],rooms:[{id:'a',name:'<Room A>'},{id:'b',name:'Room & B'}]};
  it('keeps the legacy title and paragraphs',()=>{
    const html=renderToStaticMarkup(createElement(AuditEventDetails,{event,data:details,locale:'en'}));
    expect(html).toContain('<strong>Meeting · Meeting changed</strong>');
    expect(html).toContain(`${historyEn.before}: &lt;Room A&gt; → ${historyEn.after}: Room &amp; B`);
    expect(html).toContain('Room maintenance');expect(html).toContain('<details>');
  });
  it('shows escaped one-line changes without a title in the new view, keeping the reason and technical details',()=>{
    const html=renderToStaticMarkup(createElement(AuditEventDetails,{event,data:details,locale:'en',preview:true}));
    expect(html).not.toContain('Meeting changed');expect(html).not.toContain('<table');
    expect(html).toContain('<ul class="admin-audit-changes"><li><span class="school-today-sr-only">Room: </span>');
    expect(html).toContain('<s>&lt;Room A&gt;</s> <span aria-hidden="true">→</span>');expect(html).toContain('<ins>Room &amp; B</ins>');expect(html).toContain('Room &amp; B');
    expect(html).toContain('Room maintenance');expect(html).toContain(`${historyEn.reference}: meeting`);
  });
});
describe('audit empty and failed pages (G9)',()=>{
  const mount=async(enabled:boolean)=>{
    resetDom();const container=dom.document.createElement('div');dom.document.body.appendChild(container);root=createRoot(container as unknown as HTMLElement);
    client=new QueryClient({defaultOptions:{queries:{retry:false}}});
    const data={profiles:[],rooms:[],sessions:[],classes:[]} as unknown as OpsData;
    await act(async()=>{root!.render(createElement(AdminWorkspaceContext.Provider,{value:{enabled,toggle(){},setEnabled(){}}},createElement(QueryClientProvider,{client},createElement(MemoryRouter,{initialEntries:['/admin/audit']},createElement(AuditHistory,{data})))));await settle();});
    await act(async()=>{await settle();});
  };
  for(const enabled of [true,false])it('says a page with no changes is empty and points to the filters ('+(enabled?'new':'old')+' look)',async()=>{
    mock.load.mockResolvedValue({rows:[],hasNext:false});
    await mount(enabled);
    expect(dom.document.body.textContent).toContain(historyEn.empty);
    expect(find(e=>e.tagName==='OL')).toBeNull();
  });
  for(const enabled of [true,false])it('says the history could not load and offers Try again, which reads it again ('+(enabled?'new':'old')+' look)',async()=>{
    mock.load.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({rows:[],hasNext:false});
    await mount(enabled);
    expect(dom.document.body.textContent).toContain(historyEn.error);
    expect(dom.document.body.textContent).not.toContain(historyEn.empty);
    const retry=find(e=>e.tagName==='BUTTON'&&e.textContent===historyEn.retry)!;
    expect(retry).toBeTruthy();
    await act(async()=>{reactProps(retry).onClick();await settle();});
    await act(async()=>{await settle();});
    expect(mock.load).toHaveBeenCalledTimes(2);
    expect(dom.document.body.textContent).toContain(historyEn.empty);
  });
});