import { describe, expect, it } from 'vitest';
import { buildPeriodBoard, calculateWeekendBalance, workloadLevel, type PeriodOptions } from './periodBoardModel';
import type { DenseDayInput } from '../denseDayModel';
const room = (id: string, branch = 'Samyan') => ({ id, name: id.toUpperCase(), branch, active: true });
const session = (id: string, date = '2026-10-24', start = '10:00', end = '11:00') => ({
  id, class_id: 'class', room_id: 'r1', teacher_id: 't1', status: 'scheduled',
  starts_at: `${date}T${start}:00+07:00`, ends_at: `${date}T${end}:00+07:00`,
});
const base: DenseDayInput = { selectedDate: '2026-10-24', classes: [{ id: 'class', code: 'C101' }],
  profiles: [], rooms: [room('r1'), room('r2', 'Ekkamai')], sessions: [] };
const options: PeriodOptions = { view: 'week', coverage: { from: '2026-10-18T00:00:00+07:00', to: '2026-10-25T00:00:00+07:00' } };

describe('period board coverage and date bounds', () => {
  it('keeps loaded empty days at zero and unknown days null', () => {
    const board = buildPeriodBoard(base, { ...options, coverage: { from: '2026-10-24T00:00:00+07:00', to: options.coverage!.to } });
    expect(board.days.map(day => day.date)).toEqual(['2026-10-18','2026-10-19','2026-10-20','2026-10-21','2026-10-22','2026-10-23','2026-10-24']);
    expect(board.days[0]).toMatchObject({ available: false, records: null, counts: null, issues: [], agenda: [], heat: [] });
    expect(board.days[6]).toMatchObject({ available: true, records: 0, counts: { total: 0, actionable: 0 } });
    expect(board.rows[0].cells.map(cell => cell.records)).toEqual([null,null,null,null,null,null,0]);
    expect(board.maxCellCount).toBe(0);
  });
  it.each([{}, { unavailable: true }, { coverage: { from: 'bad', to: 'bad' } }])('does not show stale records as loaded for %j', override => {
    const supplied = Object.keys(override).length ? { ...options, ...override } : { view: 'week' as const };
    const board = buildPeriodBoard({ ...base, sessions: [session('a')] }, supplied);
    expect(board.days.every(day => !day.available && day.records === null && day.agenda.length === 0)).toBe(true);
  });
  it('requires the entire day and retains cross-month Sunday-first weeks', () => {
    const board = buildPeriodBoard({ ...base, selectedDate: '2026-10-01' }, {
      view: 'week', coverage: { from: '2026-09-27T01:00:00+07:00', to: '2026-10-03T23:00:00+07:00' },
    });
    expect(board.days[0].date).toBe('2026-09-27'); expect(board.days[6].date).toBe('2026-10-03');
    expect(board.days.map(day => day.available)).toEqual([false,true,true,true,true,true,false]);
  });
  it('uses actual month length and rejects malformed selected dates', () => {
    expect(buildPeriodBoard({ ...base, selectedDate: '2028-02-14' }, { view: 'month' }).days).toHaveLength(29);
    expect(() => buildPeriodBoard({ ...base, selectedDate: '2026-02-30' }, options)).toThrow('Invalid calendar date');
  });
});

describe('period issue identity and display scope', () => {
  it('keeps shared-only matrix reviews neutral while preserving the total', () => {
    const board = buildPeriodBoard({ ...base, sessions: [
      { ...session('a'), room_shared: true },
      { ...session('b'), room_shared: true, teacher_id: 't2' },
    ] }, options);
    expect(board.rows.find(row => row.id === 'r1')?.cells[6]).toMatchObject({ records: 2, issueCount: 1, actionableCount: 0, approvedCount: 1 });
    expect(board.days[6].primaryIssueId).toBeNull();
    expect(board.days[6].counts).toMatchObject({ actionable: 0, approved: 1 });
    const unknown = buildPeriodBoard(base, { view: 'week' });
    expect(unknown.rows[0].cells[0].actionableCount).toBeNull();
    expect(unknown.rows[0].cells[0].approvedCount).toBeNull();
    expect(unknown.days[0].primaryIssueId).toBeNull();
  });
  it('counts pair issues separately from affected records and retains hidden counterparts', () => {
    const a = session('a'), b = { ...session('b'), room_id: 'r2' };
    const board = buildPeriodBoard({ ...base, sessions: [a] }, { ...options, allSessions: [b, a], branchKey: 'branch:samyan' });
    const day = board.days[6];
    expect(day.records).toBe(1);
    expect(day.counts).toMatchObject({ total: 1, overlap: 1, cover: 0, actionable: 1 });
    expect(day.issues[0].id).toBe('teacher:a:b');
    expect(day.primaryIssueId).toBe('teacher:a:b');
    expect(day.issues[0].entries.map(entry => entry.session.id)).toEqual(['a','b']);
    expect(day.agenda.map(entry => entry.session.id)).toEqual(['a']);
    expect(board.rows).toHaveLength(1);
    expect(board.rows[0].cells[6]).toMatchObject({ records: 1, issueCount: 1 });
  });
  it('keeps mixed neutral, cancelled separate, and cover actionable first', () => {
    const rows = [
      { ...session('a'), room_shared: true, teacher_overlap_ok: true },
      { ...session('b'), room_shared: true },
      { ...session('cover', '2026-10-24', '12:00', '13:00'), teacher_id: null },
      { ...session('cancel'), status: 'cancelled' },
    ];
    const day = buildPeriodBoard({ ...base, sessions: rows }, options).days[6];
    expect(day.counts).toEqual({ overlap: 0, cover: 1, shared: 0, permitted: 0, mixed: 1, approved: 1, cancelled: 1, total: 2, actionable: 1 });
    expect(day.issues.map(issue => issue.kind)).toEqual(['cover','mixed']);
    expect(day.primaryIssueId).toBe('cover:cover');
    expect(day.heat[10]).toBe(2); expect(day.heat[11]).toBe(0); expect(day.heat[12]).toBe(1);
  });
  it('separates approved cross-room teacher overlaps and keeps action totals independent of display lens', () => {
    const rows = [
      { ...session('a'), teacher_overlap_ok:true },
      { ...session('b'), room_id:'r2' },
      { ...session('c','2026-10-24','12:00','13:00'), teacher_id:'t2' },
      { ...session('d','2026-10-24','12:00','13:00'), teacher_id:'t2', room_id:'r2' },
    ];
    for (const lens of ['rooms','teachers'] as const) {
      const day = buildPeriodBoard({ ...base,sessions:rows }, { ...options,lens }).days[6];
      expect(day.counts).toMatchObject({ actionable:1, approved:1, permitted:1, overlap:1, total:2 });
      expect(day.primaryIssueId).toBe('teacher:c:d');
    }
  });
  it('does not count wholly hidden issues and keeps teacher rows aligned by ID', () => {
    const a = session('a'), b = session('b'), visible = { ...session('v', '2026-10-23'), teacher_id: 't2' };
    const board = buildPeriodBoard({ ...base, sessions: [visible] }, { ...options, lens: 'teachers', allSessions: [a,b,visible] });
    expect(board.days[6].counts?.total).toBe(0);
    expect(board.rows.map(row => row.id)).toEqual(['t2']);
    expect(board.rows[0].cells.map(cell => cell.records)).toEqual([0,0,0,0,0,1,0]);
  });
  it('clips overnight heat per date and never exports raw pupil or note fields', () => {
    const overnight = { ...session('night', '2026-10-23', '23:30', '23:59'), ends_at: '2026-10-24T01:00:00+07:00',
      pupil_name: 'PRIVATE_CANARY', notes: 'PRIVATE_CANARY' };
    const board = buildPeriodBoard({ ...base, sessions: [overnight] }, options);
    expect(board.days[5].heat[23]).toBe(1);
    expect(board.days[6].heat[0]).toBe(1); expect(board.days[6].heat[1]).toBe(0);
    expect(JSON.stringify(board)).not.toContain('PRIVATE_CANARY');
    expect(board.days[5].agenda[0].session.id).toBe('night');
    expect(board.days[6].agenda[0].session.id).toBe('night');
  });
});

describe('period workload and teacher switch', () => {
  it('maps the busiest hour against rooms at the stated thresholds', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(peak => workloadLevel(peak, 6)))
      .toEqual(['free','quiet','quiet','busy','busy','veryBusy','veryBusy','veryBusy']);
  });
  it('scopes rooms by branch, ignores cancelled meetings and stays unknown when not loaded', () => {
    const rooms = [room('r1'), room('r2'), room('r3'), { ...room('r4'), active: false }, room('e1', 'Ekkamai')];
    const sessions = [session('a'), { ...session('b'), room_id: 'r2', teacher_id: 't2' }, { ...session('c'), room_id: 'r3', status: 'cancelled' }];
    const all = buildPeriodBoard({ ...base, rooms, sessions }, options).days;
    expect(all[6].workload).toEqual({ level: 'busy', peak: 2, rooms: 4 });
    expect(all[5].workload).toEqual({ level: 'free', peak: 0, rooms: 4 });
    expect(all[6].teacherSwitch).toBe(0);
    const samyan = buildPeriodBoard({ ...base, rooms, sessions }, { ...options, branchKey: 'branch:samyan' }).days[6];
    expect(samyan.workload).toEqual({ level: 'busy', peak: 2, rooms: 3 });
    const unknown = buildPeriodBoard({ ...base, rooms, sessions }, { view: 'week' }).days[6];
    expect(unknown).toMatchObject({ workload: null, teacherSwitch: null });
    expect(buildPeriodBoard({ ...base, rooms: [], sessions }, options).days[6].workload).toBeNull();
  });
  it('counts teacher overlaps and cover gaps but not approved overlaps', () => {
    const rows = [
      { ...session('a'), teacher_overlap_ok: true }, { ...session('b'), room_id: 'r2' },
      { ...session('c', '2026-10-24', '12:00', '13:00'), teacher_id: 't2' },
      { ...session('d', '2026-10-24', '12:00', '13:00'), teacher_id: 't2', room_id: 'r2' },
      { ...session('e', '2026-10-24', '15:00', '16:00'), teacher_id: null },
    ];
    expect(buildPeriodBoard({ ...base, sessions: rows }, options).days[6].teacherSwitch).toBe(2);
  });
});

describe('teacher weekend balance matrix calculation', () => {
  it('correctly classifies weekend balance statuses via calculateWeekendBalance', () => {
    expect(calculateWeekendBalance(0, 0)).toEqual({ sat: 0, sun: 0, total: 0, status: 'quiet' });
    expect(calculateWeekendBalance(4, 4)).toEqual({ sat: 4, sun: 4, total: 8, status: 'overloaded' });
    expect(calculateWeekendBalance(5, 3)).toEqual({ sat: 5, sun: 3, total: 8, status: 'overloaded' });
    expect(calculateWeekendBalance(3, 0)).toEqual({ sat: 3, sun: 0, total: 3, status: 'satHeavy' });
    expect(calculateWeekendBalance(4, 2)).toEqual({ sat: 4, sun: 2, total: 6, status: 'satHeavy' });
    expect(calculateWeekendBalance(0, 3)).toEqual({ sat: 0, sun: 3, total: 3, status: 'sunHeavy' });
    expect(calculateWeekendBalance(1, 3)).toEqual({ sat: 1, sun: 3, total: 4, status: 'sunHeavy' });
    expect(calculateWeekendBalance(2, 2)).toEqual({ sat: 2, sun: 2, total: 4, status: 'balanced' });
    expect(calculateWeekendBalance(3, 2)).toEqual({ sat: 3, sun: 2, total: 5, status: 'balanced' });
  });

  it('aggregates weekend sessions per teacher row when lens is teachers', () => {
    // 2026-10-18 is Sunday (day 0), 2026-10-24 is Saturday (day 6)
    const sessions = [
      session('sun1', '2026-10-18', '09:00', '10:00'),
      session('sat1', '2026-10-24', '10:00', '11:00'),
      session('sat2', '2026-10-24', '11:00', '12:00'),
      session('sat3', '2026-10-24', '13:00', '14:00'),
    ];
    const board = buildPeriodBoard({ ...base, sessions }, { ...options, lens: 'teachers' });
    const teacherRow = board.rows.find(r => r.id === 't1');
    expect(teacherRow).toBeDefined();
    expect(teacherRow?.weekendBalance).toEqual({
      sat: 3,
      sun: 1,
      total: 4,
      status: 'satHeavy',
    });
  });

  it('omits weekendBalance when lens is rooms', () => {
    const board = buildPeriodBoard({ ...base, sessions: [session('sat1', '2026-10-24')] }, { ...options, lens: 'rooms' });
    expect(board.rows[0].weekendBalance).toBeUndefined();
  });
});

