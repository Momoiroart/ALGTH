import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MeetingReportSummary } from './MeetingReports';
import { SelectedReport } from './SelectedReport';
import type { OpsData } from './useOps';
import type { ReportStatus, ReportSummary } from './meetingReportsModel';
const auth = vi.hoisted(() => ({ locale:'en',roles:['admin'],profile:{ org_id:'org' },session:{ user:{ id:'me' } } }));
vi.mock('../auth/AuthProvider', () => ({ useAuth:() => auth }));
const session = '00000000-0000-4000-8000-000000000001', id = '00000000-0000-4000-8000-000000000002';
const report: ReportSummary = { id,status:'submitted',present:1,absent:2,unrecorded:3,guests:4 };
const base = { data:[{ session_id:session,reports:[report] }],isError:false,isPending:false,isFetching:false };
const render = (state = base) => renderToStaticMarkup(createElement(MemoryRouter,null,createElement(MeetingReportSummary,{ sessionId:session,state,retry:vi.fn() })));
afterEach(() => { auth.locale='en'; auth.roles=['admin']; });
describe('meeting summary display', () => {
  it('shows separate explicit counts and a link to the exact report', () => {
    const html=render(); expect(html).toContain('Recorded absent</dt><dd>2'); expect(html).toContain('Not recorded</dt><dd>3'); expect(html).toContain(`href="/admin/logs?report=${id}"`);
  });
  it.each(['draft','imported'] as ReportStatus[])('does not confirm attendance from %s', status => {
    const html=render({ ...base,data:[{ session_id:session,reports:[{ ...report,status,present:null,absent:null,unrecorded:null,guests:null }] }] });
    expect(html).not.toContain('<dl'); expect(html).toContain('not confirmed');
  });
  it.each([{ isError:true },{ isError:true,isFetching:true }])('hides previous counts on an uncertain read %j', patch => {
    const html=render({ ...base,...patch }); expect(html).not.toContain('Recorded absent'); expect(html).not.toContain('Open report'); expect(html).not.toContain('Not reported');
  });
  it('keeps good counts and links while a background refresh is pending', () => {
    const html=render({ ...base,isFetching:true });
    expect(html).toContain('Recorded absent'); expect(html).toContain('Open report');
    expect(html).not.toContain('Checking reports'); expect(html).toContain('aria-busy="true"');
  });
  it('distinguishes no log from an incomplete response', () => {
    expect(render({ ...base,data:[{ session_id:session,reports:[] }] })).toContain('Not reported');
    expect(render({ ...base,data:[] })).toContain('Attendance is unknown');
  });
  it('never adds the report counts together', () => {
    const html=render({ ...base,data:[{ session_id:session,reports:[report,{ ...report,id:'other',status:'approved' }] }] });
    expect(html).toContain('Do not add their counts together'); expect(html).toContain('Report 2'); expect(html).toContain('Submitted'); expect(html).toContain('Approved');
  });
  it.each(['student','parent','teacher'])('does not render for %s even with cached admin data', role => { auth.roles=[role]; expect(render()).toBe(''); });
  it('renders Thai status and absence labels', () => { auth.locale='th'; const html=render(); expect(html).toContain('บันทึกว่าขาด'); expect(html).toContain('ส่งแล้ว'); });
});
describe('selected existing report', () => {
  const data = {
    teaching_logs:[{ ...report,org_id:'org',session_id:session,author_id:'author',lessons:[],note:'Synthetic note' }],
    sessions:[{ id:session,org_id:'org',status:'scheduled',starts_at:'2026-10-01T03:00:00Z' }],
    attendance:[{ org_id:'org',log_id:id,student_id:'pupil',present:false,comment:'Synthetic comment' }],
    profiles:[{ id:'pupil',org_id:'org',display_name:'Demo Pupil' },{ id:'author',org_id:'org',display_name:'Demo Author' }],
  } as unknown as OpsData;
  function selected(overrides: Partial<OpsData> = {}, reportId = id) {
    const review=vi.fn(() => createElement('span',null,'EXISTING_REVIEW'));
    const html=renderToStaticMarkup(createElement(MemoryRouter,null,createElement(SelectedReport,{ reportId,data:{ ...data,...overrides },review })));
    return { html,review };
  }
  it('uses the existing reviewer only for another author submitted scheduled report', () => { const { html,review }=selected(); expect(html).toContain('Demo Pupil'); expect(html).toContain('EXISTING_REVIEW'); expect(review).toHaveBeenCalledOnce(); });
  it.each(['draft','rejected','approved','imported'])('keeps %s read-only', status => {
    const { html,review }=selected({ teaching_logs:[{ ...data.teaching_logs[0],status }] });
    expect(review).not.toHaveBeenCalled(); expect(html).toContain('Demo Author'); expect(html).toContain('Synthetic comment');
    if (status==='draft' || status==='imported') expect(html).not.toContain('Recorded absent');
  });
  it('cannot bypass self-review or cancelled meeting guards via a deep link', () => {
    expect(selected({ teaching_logs:[{ ...data.teaching_logs[0],author_id:'me' }] }).review).not.toHaveBeenCalled();
    const result=selected({ sessions:[{ ...data.sessions[0],status:'cancelled' }] });
    expect(result.review).not.toHaveBeenCalled(); expect(result.html).toContain('report history only');
  });
  it('refuses cross-school, missing and malformed report selections', () => {
    for (const html of [selected({ teaching_logs:[{ ...data.teaching_logs[0],org_id:'other' }] }).html,selected({},'bad').html]) {
      expect(html).toContain('This report is unavailable'); expect(html).not.toContain('Demo Pupil');
    }
  });
  it.each(['student','parent','teacher'])('never exposes a named report for %s', role => { auth.roles=[role]; expect(selected().html).toBe(''); });
});
