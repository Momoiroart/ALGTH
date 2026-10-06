import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe,expect,it,vi } from 'vitest';
import { DayReportIndicator,DayReportIndicators,loadDayReportSummaries } from './DayReportIndicators';
import type { ReportSummary } from './meetingReportsModel';
const row:ReportSummary={ id:'synthetic',status:'submitted',present:4,absent:2,unrecorded:1,guests:3 };
const state=vi.hoisted(()=>({ data:[{session_id:'meeting',reports:[] as unknown[]}],isPending:false,isFetching:false,isError:false }));
vi.mock('@tanstack/react-query',()=>({useQuery:()=>state}));
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>({roles:['admin'],profile:{org_id:'org'},session:{user:{id:'admin'}},locale:'en'})}));
const render=(rows?:ReportSummary[])=>renderToStaticMarkup(createElement(DayReportIndicator,{ rows,locale:'en' }));
describe('count-only lane badge',()=>{
 it('keeps last good counts during background fetching without announcing loading, then hides them on error',()=>{
  state.data=[{session_id:'meeting',reports:[row]}];state.isFetching=true;
  const page=()=>renderToStaticMarkup(createElement(DayReportIndicators,{ids:['meeting'],children:render=>createElement('button',{},render('meeting'))}));
  expect(page()).toContain('Recorded absent: 2');expect(page()).not.toContain('role="status"');expect(page()).not.toContain('Reports unknown');
  state.isError=true;expect(page()).not.toContain('Recorded absent: 2');expect(page()).toContain('Reports unknown');
  state.isError=false;state.isFetching=false;
 });
 it('distinguishes unknown, none and draft from an absence',()=>{
  expect(render()).toContain('Reports unknown');expect(render([])).toContain('Not reported');
  const draft=render([{ ...row,status:'draft',present:null,absent:null,unrecorded:null,guests:null }]);expect(draft).toContain('Draft');expect(draft).not.toContain('absent');
 });
 it('shows an explicit absent count and missing rows separately',()=>{
  const html=render([row]);expect(html).toContain('Recorded absent: 2');expect(html).toContain('Not recorded: 1');
 });
 it('never sums multiple authors or exposes their identities',()=>{
  const html=render([row,{ ...row,id:'CANARY',absent:5 }]);expect(html).toContain('2 reports');expect(html).not.toContain('absent');expect(html).not.toContain('CANARY');
 });
});
describe('bounded day summary reads',()=>{
 const keys=Array.from({length:201},(_,n)=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`);
 const good=(_name:string,args:{p_sessions:string[]})=>Promise.resolve({data:args.p_sessions.map(session_id=>({session_id,reports:[]})),error:null});
 it('returns every meeting past one server page, in batches up to 100',async()=>{
  const rpc=vi.fn(good); const result=await loadDayReportSummaries({rpc} as never,keys);
  expect(result).toHaveLength(201);expect(rpc.mock.calls.map(c=>c[1].p_sessions.length)).toEqual([100,100,1]);
 });
 it('does not return earlier counts when a later batch is denied or missing',async()=>{
  const rpc=vi.fn(good).mockImplementationOnce(good).mockResolvedValueOnce({data:[],error:null});
  await expect(loadDayReportSummaries({rpc} as never,keys)).rejects.toThrow();
  expect(rpc).toHaveBeenCalledTimes(2);
 });
 it('refuses unbounded input before a request',async()=>{
  const rpc=vi.fn(good);await expect(loadDayReportSummaries({rpc} as never,Array(1001).fill(keys[0]))).rejects.toThrow();expect(rpc).not.toHaveBeenCalled();
 });
});
