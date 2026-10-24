import { describe, expect, it } from 'vitest';
import { classMonitorRows, monitorCounts, monitorState, reviewChanges } from './classMonitorModel';
import type { Row } from './useOps';

const now = Date.parse('2026-10-20T05:00:00Z');
const session = (id: string, starts: string, extra: Partial<Row> = {}) => ({ id, class_id: 'c1', teacher_id: 't1', status: 'scheduled', starts_at: starts, ...extra }) as Row;
const log = (sessionId: string, status: string, author = 't1') => ({ id: `l-${sessionId}-${author}`, session_id: sessionId, author_id: author, status }) as Row;

describe('class monitor', () => {
  it('gives each meeting one state', () => {
    expect(monitorState(session('s', '2026-10-21T05:00:00Z'), undefined, now)).toBe('upcoming');
    expect(monitorState(session('s', '2026-10-19T05:00:00Z'), undefined, now)).toBe('none');
    expect(monitorState(session('s', '2026-10-19T05:00:00Z'), log('s', 'rejected'), now)).toBe('rejected');
    expect(monitorState(session('s', '2026-10-19T05:00:00Z'), log('s', 'imported'), now)).toBe('approved');
  });

  it('lists this month only, skips cancelled meetings and archived or empty classes, and prefers the meeting teacher’s report', () => {
    const classes = [{ id: 'c1', name: 'Synthetic A', status: 'active' }, { id: 'c2', name: 'Empty', status: 'active' }, { id: 'c3', name: 'Old', status: 'archived' }] as Row[];
    const sessions = [
      session('s2', '2026-10-15T05:00:00Z'), session('s1', '2026-10-01T05:00:00Z'),
      session('cancel', '2026-10-08T05:00:00Z', { status: 'cancelled' }), session('sept', '2026-09-30T05:00:00Z'),
      session('old', '2026-10-02T05:00:00Z', { class_id: 'c3' }),
    ];
    const logs = [log('s2', 'approved', 'ta'), log('s2', 'submitted')];
    const rows = classMonitorRows(classes, sessions, logs, '2026-10', now);
    expect(rows.map(r => r.cls.id)).toEqual(['c1']);
    expect(rows[0].cells.map(c => `${c.session.id}:${c.state}`)).toEqual(['s1:none', 's2:submitted']);
    expect(monitorCounts(rows[0].cells)).toMatchObject({ none: 1, submitted: 1, approved: 0 });
  });

  it('places a meeting by its Bangkok day', () => {
    const rows = classMonitorRows([{ id: 'c1', status: 'active' }] as Row[], [session('late', '2026-09-30T18:00:00Z')], [], '2026-10', now);
    expect(rows[0].cells).toHaveLength(1);
  });
});

describe('reviewChanges', () => {
  const fixed = { lessons: ['L1', 'L2'], present: 7, total: 8, guests: 0, note: 'Same' } as unknown as Row;
  it('lists only the fields the teacher changed', () => {
    expect(reviewChanges({ lessons: ['L1'], present: 6, total: 8, guests: 0, note: 'Same' }, fixed)).toEqual([
      { field: 'lessons', before: 'L1', after: 'L1, L2' },
      { field: 'attendance', before: '6/8', after: '7/8' },
    ]);
  });
  it('shows nothing for a round without a snapshot (backfilled history)', () => {
    expect(reviewChanges({}, fixed)).toEqual([]);
    expect(reviewChanges(null, fixed)).toEqual([]);
  });
});
