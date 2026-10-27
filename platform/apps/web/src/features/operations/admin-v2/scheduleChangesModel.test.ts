import { describe, expect, it } from 'vitest';
import { lookedUpChanges, scheduleChanges } from './scheduleChangesModel';

const now = Date.parse('2026-10-25T05:00:00Z');
const classes = [{ id: 'c1', name: 'Synthetic A' }];
const session = (id: string, starts_at: string, extra = {}) => ({ id, class_id: 'c1', teacher_id: 't1', status: 'cancelled', starts_at, ...extra });

describe('schedule changes (card o28-changes)', () => {
  it('reads the lookup rows and drops malformed ones', () => {
    expect(lookedUpChanges([
      { session_id: 's1', kind: 'moved', class_name: 'Synthetic A', old_starts_at: '2026-11-05T10:00:00Z', new_starts_at: '2026-11-06T10:00:00Z', old_room: null, new_room: 'Room 2' },
      { session_id: 's2', kind: 'cancelled', new_starts_at: '2026-11-06T10:00:00Z' },
      { session_id: 's3', kind: 'room' },
      null,
    ])).toEqual([{ id: 's1', kind: 'moved', className: 'Synthetic A', start: '2026-11-06T10:00:00Z', oldStart: '2026-11-05T10:00:00Z', oldRoom: null, newRoom: 'Room 2' }]);
    expect(lookedUpChanges({ error: 'x' })).toEqual([]);
  });

  it('adds own cancelled meetings of the next 14 days after the looked-up lines, soonest first', () => {
    const looked = lookedUpChanges([{ session_id: 's9', kind: 'new', class_name: 'Synthetic B', new_starts_at: '2026-11-01T10:00:00Z' }]);
    const lines = scheduleChanges([
      session('late', '2026-11-03T03:00:00Z'), session('soon', '2026-10-26T03:00:00Z'),
      session('past', '2026-10-24T03:00:00Z'), session('far', '2026-11-09T05:00:00Z'),
      session('other', '2026-10-27T03:00:00Z', { teacher_id: 't2' }), session('live', '2026-10-27T03:00:00Z', { status: 'scheduled' }),
    ], classes, 't1', now, looked);
    expect(lines.map(l => `${l.kind}:${l.id}`)).toEqual(['new:s9', 'cancelled:soon', 'cancelled:late']);
    expect(lines[1].className).toBe('Synthetic A');
    expect(scheduleChanges([session('soon', '2026-10-26T03:00:00Z')], classes, undefined, now)).toEqual([]);
  });
});
