import { describe, expect, it, vi } from 'vitest';
import { loadMeetingReports, parseMeetingReports } from './meetingReportsModel';
const session = '00000000-0000-4000-8000-000000000001', id = '00000000-0000-4000-8000-000000000002';
const report = { id, status: 'submitted', present: 1, absent: 2, unrecorded: 3, guests: 2 };
const payload = (r: unknown = report) => [{ session_id: session, reports: [r] }];
describe('meeting report boundary', () => {
  it('keeps recorded absences, gaps and guests separate', () => {
    expect(parseMeetingReports(payload(),[session])[0].reports[0]).toEqual(report);
  });
  it('projects no names, comments, pay or other backend extras', () => {
    const result = parseMeetingReports([{ ...payload()[0], author: 'CANARY', reports: [{ ...report, comment: 'CANARY', author_id: id, teacher: 'CANARY', paid: 20 }] }],[session]);
    expect(JSON.stringify(result)).not.toContain('CANARY'); expect(result).toEqual(payload());
  });
  it('only a complete successful empty report array means not reported', () => {
    expect(parseMeetingReports([{ session_id: session, reports: [] }],[session])).toHaveLength(1);
    for (const value of [[],null,{},[{ session_id:session }],payload().concat(payload())]) expect(() => parseMeetingReports(value,[session])).toThrow();
  });
  it.each(['draft','imported'])('withholds %s counts', status => {
    expect(() => parseMeetingReports(payload({ ...report,status }),[session])).toThrow();
    expect(parseMeetingReports(payload({ ...report,status,present:null,absent:null,unrecorded:null,guests:null }),[session])[0].reports[0].present).toBeNull();
  });
  it.each([{ absent:-1 },{ present:1.5 },{ guests:51 },{ unrecorded:200 },{ present:null },{ status:'absent' },{ id:'bad' }])('refuses invalid counts/status/id %j', patch => {
    expect(() => parseMeetingReports(payload({ ...report,...patch }),[session])).toThrow();
  });
  it('refuses wrong or duplicate meetings and reports', () => {
    expect(() => parseMeetingReports(payload(),[id])).toThrow();
    expect(() => parseMeetingReports(payload(),[session,session])).toThrow();
    expect(() => parseMeetingReports([{ session_id: session, reports: [report,report] }],[session])).toThrow();
  });
  it('keeps multiple authors as independent reports, without a combined total', () => {
    const other = { ...report,id:'00000000-0000-4000-8000-000000000003',status:'approved' };
    expect(parseMeetingReports([{ session_id:session,reports:[report,other] }],[session])[0].reports).toEqual([report,other]);
  });
  it('refuses a truncated or oversized response', () => {
    const rows = Array.from({ length:501 },(_,n) => ({ ...report,id:`00000000-0000-4000-8000-${String(n).padStart(12,'0')}` }));
    expect(() => parseMeetingReports([{ session_id:session,reports:rows }],[session])).toThrow();
    expect(() => parseMeetingReports(payload(),[session,id])).toThrow();
  });
  it('reads only the narrow RPC and treats transport/refusal as unknown', async () => {
    const rpc = vi.fn().mockResolvedValue({ data:payload(),error:null });
    await expect(loadMeetingReports({ rpc } as never,[session])).resolves.toEqual(payload());
    expect(rpc).toHaveBeenCalledWith('meeting_report_summaries',{ p_sessions:[session] });
    rpc.mockResolvedValue({ data:payload(),error:{ code:'42501' } });
    await expect(loadMeetingReports({ rpc } as never,[session])).rejects.toThrow();
    await expect(loadMeetingReports({ rpc } as never,[])).rejects.toThrow();
  });
});
