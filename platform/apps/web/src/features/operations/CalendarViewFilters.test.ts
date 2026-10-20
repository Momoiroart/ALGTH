import { dom, elementsIn, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { CalendarTab } from './CalendarTab';
import { downloadText } from './domain';
import type { OpsData } from './useOps';
import { buildPeriodBoard } from './admin-v2/periodBoardModel';
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', roles: ['teacher'], session: { user: { id: 'me' } } }) }));
vi.mock('./domain', async original => ({ ...await original<typeof import('./domain')>(), downloadText: vi.fn() }));
vi.mock('./admin-v2/periodBoardModel', async original => {
  const actual = await original<typeof import('./admin-v2/periodBoardModel')>();
  return { ...actual, buildPeriodBoard: vi.fn(actual.buildPeriodBoard) };
});
const fixture = (): OpsData => ({
  classes: [1,2,3].map(n => ({ id: `c${n}`, code: `DEMO-${n}`, name: `DEMO-${n}`, status: 'active', teacher_id: 'me', branch: n===3?'Online':'Samyan' })),
  profiles: [{ id: 'me', display_name: 'Demo Teacher' }], user_roles: [], modules: [], class_courses: [], courses: [],
  rooms: [{ id: 'r1', name: 'SY.1', branch: 'Samyan' }, { id: 'r2', name: 'SY.2', branch: 'Samyan' }],
  sessions: [1,2,3].map(n => ({ id: `s${n}`, class_id: `c${n}`, teacher_id: 'me', room_id: n===3?null:`r${n}`, starts_at: '2026-10-05T10:00:00+07:00', ends_at: '2026-10-05T11:00:00+07:00', status: 'scheduled' })),
} as unknown as OpsData);
let root: Root | undefined, client: QueryClient | undefined;
async function mount(data=fixture(), preview=false) {
  const node=dom.document.createElement('div'); dom.document.body.appendChild(node); root=createRoot(node as unknown as HTMLElement);
  client=new QueryClient({ defaultOptions: { queries: { retry:false } } });
  const coverage={from:'2026-09-30T17:00:00Z',to:'2026-10-31T17:00:00Z'};
  function Harness() {
    const [date,setDate]=useState('2026-10-05');
    return createElement(CalendarTab,{data,admin:preview,preview,run:async()=>true,selectedDate:date,
      onSelectDate:setDate,dataCurrent:true,month:'2026-10',coverage});
  }
  await act(async()=> { root!.render(createElement(QueryClientProvider,{client:client!},createElement(MemoryRouter,null,
    createElement(Harness)))); await settle(); });
}
const click = (text:string) => act(async()=>{reactProps(find(e=>e.tagName==='BUTTON'&&e.textContent===text)!).onClick(); await settle();});
const change = (label:string,value:string) => act(async()=>{
  const select=find(e=>e.tagName==='SELECT' && !!e.parentElement?.textContent.startsWith(label))!;
  reactProps(select).onChange({target:{value}}); await settle();
});
const cards = (className:string) => elementsIn(dom.document.body).filter(e=>e.tagName==='BUTTON'&&reactProps(e).className===className);
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;client?.clear();resetDom();vi.clearAllMocks();});
afterAll(removeDom);

it('changes selected Month day without rebuilding the period projection', async()=>{
  await mount(fixture(),true); await click('Month');
  vi.mocked(buildPeriodBoard).mockClear();
  const days=cards('period-day');
  await act(async()=>{reactProps(days[6]).onClick();await settle();});
  expect(reactProps(cards('period-day')[6])['aria-pressed']).toBe(true);
  expect(buildPeriodBoard).not.toHaveBeenCalled();
});

it('preserves preview controls and export scope across periods, then opens the selected issue in Day', async()=>{
  await mount(fixture(),true); await click('Week');
  await change('Branch','branch:samyan'); await click('Teachers');
  await click('Month'); await click('Week');
  expect(reactProps(find(e=>e.tagName==='SELECT'&&!!e.parentElement?.textContent.startsWith('Branch'))!).value).toBe('branch:samyan');
  expect(reactProps(find(e=>e.tagName==='BUTTON'&&e.textContent==='Teachers')!)['aria-pressed']).toBe(true);
  await click('Export this week');
  const ics=vi.mocked(downloadText).mock.calls.at(-1)![1];
  expect(ics).toContain('DEMO-1'); expect(ics).not.toContain('DEMO-3');
  const issueList=find(e=>e.getAttribute('class')==='period-issue-list');
  const issue=issueList && elementsIn(issueList).find(e=>e.tagName==='BUTTON');
  expect(issue).toBeTruthy();
  await act(async()=>{reactProps(issue!).onClick();await settle();});
  expect(find(e=>e.getAttribute('class')==='school-board-detail')).toBeTruthy();
  expect(reactProps(find(e=>e.tagName==='BUTTON'&&e.textContent==='Teachers')!)['aria-pressed']).toBe(true);
});

it('keeps branch, room and search across Week and Day, including Day export and Online fallback',async()=>{
  await mount(); await click('Week');
  await change('Branch','branch:samyan'); await change('Room','r1');
  await click('Day'); expect(cards('dense-day-session')).toHaveLength(1);
  expect(cards('dense-day-session')[0].textContent).toContain('DEMO-1');
  await click('Export this day'); const ics=vi.mocked(downloadText).mock.calls.at(-1)![1];
  expect(ics).toContain('DEMO-1'); expect(ics).not.toContain('DEMO-2'); expect(ics).not.toContain('DEMO-3');
  await change('Branch','branch:online'); expect(cards('dense-day-session')).toHaveLength(1);
  expect(cards('dense-day-session')[0].textContent).toContain('Online');
  await click('Week'); expect(cards('week-block')).toHaveLength(1);
  expect(reactProps(cards('week-block')[0])['data-branch']).toBe('online');
  await click('Day');
  const input=find(e=>e.tagName==='INPUT'&&reactProps(e).type==='search')!;
  await act(async()=>{reactProps(input).onChange({target:{value:'NO_MATCH'}});await settle();});
  await click('Week'); expect(cards('week-block')).toHaveLength(0);
  expect(reactProps(find(e=>e.tagName==='INPUT'&&reactProps(e).type==='search')!).value).toBe('NO_MATCH');
});

it('retains authorized conflict context without rendering another teacher meeting in Week or Day',async()=>{
  const data=fixture(); data.sessions=[data.sessions[0],{...data.sessions[0],id:'substitute',class_id:'c2',teacher_id:'other'}];
  data.classes[1].teacher_id='other';
  await mount(data); await click('Week');
  expect(cards('week-block')).toHaveLength(1);
  expect(cards('week-list-meeting')[0].textContent).toContain('Room overlap');
  expect(dom.document.body.textContent).not.toContain('DEMO-2');
  await click('Day'); expect(cards('dense-day-session')).toHaveLength(1);
  expect(cards('dense-day-session')[0].textContent).toContain('Room overlap');
});

it('distinguishes a user-filtered empty week from no own meetings',async()=>{
  await mount(); await click('Week');
  await change('Class status','paused');
  expect(cards('week-block')).toHaveLength(0);
  expect(find(e=>e.tagName==='P'&&reactProps(e).className==='week-empty')!.textContent).toBe('No meetings match these filters.');
  const list=find(e=>e.tagName==='SECTION'&&reactProps(e).className==='week-day-list')!;
  expect(list.textContent).toContain('No meetings match these filters.');
  expect(list.textContent).not.toContain('No sessions on this day.');
  await click('Day');
  expect(dom.document.body.textContent.split('No meetings match these filters.')).toHaveLength(2);
  expect(find(e=>e.tagName==='P'&&reactProps(e).className==='dense-day-total')!.textContent).toContain('0 sessions');
});

it('renders one legend for the combined Month and Day agenda',async()=>{
  await mount(); await click('Month');
  expect(elementsIn(dom.document.body).filter(e=>e.tagName==='UL'&&reactProps(e).className==='calendar-legend')).toHaveLength(1);
  await click('Day');
  expect(elementsIn(dom.document.body).filter(e=>e.tagName==='UL'&&reactProps(e).className==='calendar-legend')).toHaveLength(1);
});

it('does not carry an automatic Day lane branch into Week or its export',async()=>{
  await mount(); await click('Day'); await click('Rooms');
  expect(cards('day-lane-card')).toHaveLength(2);
  await click('Export this day');
  expect(vi.mocked(downloadText).mock.calls.at(-1)![1]).not.toContain('DEMO-3');
  await click('Week'); expect(cards('week-block')).toHaveLength(3);
  await click('Export this week');
  expect(vi.mocked(downloadText).mock.calls.at(-1)![1]).toContain('DEMO-3');
});
