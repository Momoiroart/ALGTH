import { describe, expect, it, vi } from 'vitest';
import type { OpsData } from '../useOps';
import { buildBatchAttendancePayload, findUnsubmittedSessions } from './batchAttendanceModel';
import { confirmPersistedBatch, persistBatchAttendance } from './persistBatchAttendance';

function fixture() {
  const data = {
    classes: [{ id: 'c', name: 'Synthetic class' }], profiles: [], student_profiles: [], pay_periods: [],
    sessions: ['s1', 's2'].map(id => ({ id, org_id: 'org', class_id: 'c', teacher_id: 't', starts_at: '2026-10-01T01:00:00Z', ends_at: '2026-10-01T02:00:00Z', status: 'scheduled' })),
    class_members: [{ org_id: 'org', class_id: 'c', student_id: 'p', joined_at: '2026-09-01T00:00:00Z' }],
    teaching_logs: [{ id: 'l', session_id: 's1', author_id: 't', status: 'draft', lessons: ['kept'], guests: 2, note: 'kept note', english: true, is_ta: false }],
    attendance: [{ log_id: 'l', student_id: 'p', present: false, comment: '[Excused] [Mastery: progressing] [Stars: 3] kept feedback' }],
  } as unknown as OpsData;
  const payload = buildBatchAttendancePayload(findUnsubmittedSessions(data, { teacherId: 't' }), ['s1', 's2']);
  return { data, payload };
}
const actor = { id: 't', roles: ['teacher', 'admin'] };

describe('persist batch attendance drafts', () => {
  it('saves via existing RPC retaining report metadata and grading tags; never submits or approves', async () => {
    const { data, payload } = fixture();
    const rpc = vi.fn().mockResolvedValue({ error: null, data: { id: 'saved' } });
    await persistBatchAttendance(payload, data, actor, rpc);
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(rpc).toHaveBeenNthCalledWith(1, 'save_teaching_log', expect.objectContaining({
      p_lessons: ['kept'], p_guests: 2, p_note: 'kept note', p_english: true,
      p_attendance: [{ student_id: 'p', present: false, comment: '[Excused] [Mastery: progressing] [Stars: 3] kept feedback' }],
    }));
  });
  it('refuses admin-only or another teacher before any writes', async () => {
    const { data, payload } = fixture(); const rpc = vi.fn();
    for (const denied of [{ id: 't', roles: ['admin'] }, { id: 'other', roles: ['teacher'] }]) {
      await expect(persistBatchAttendance(payload, data, denied, rpc)).rejects.toMatchObject({ savedSessionIds: [] });
    }
    expect(rpc).not.toHaveBeenCalled();
  });
  it('fails closed for missing period metadata and locked periods', async () => {
    const { data, payload } = fixture(); const rpc = vi.fn();
    for (const pay_periods of [undefined, [{ start_date: '2026-10-01', end_date: '2026-10-15', locked_at: 'locked' }]]) {
      await expect(persistBatchAttendance(payload, { ...data, pay_periods }, actor, rpc)).rejects.toThrow();
    }
    expect(rpc).not.toHaveBeenCalled();
  });
  it('retains partial-save evidence on RPC refusal; never resolves as success', async () => {
    const { data, payload } = fixture(); const rpc = vi.fn()
      .mockResolvedValueOnce({ error: null, data: { id: 'saved' } })
      .mockResolvedValueOnce({ error: { code: '42501' } });
    await expect(persistBatchAttendance(payload, data, actor, rpc)).rejects.toMatchObject({ savedSessionIds: ['s1'] });
  });
  it('rejects ambiguous empty RPC reply and transport failure', async () => {
    const { data, payload } = fixture();
    for (const rpc of [vi.fn().mockResolvedValue({ data: null, error: null }), vi.fn().mockRejectedValue(new Error('offline'))]) {
      await expect(persistBatchAttendance(payload, data, actor, rpc)).rejects.toMatchObject({ savedSessionIds: [] });
    }
  });
  it('requires a real callback and waits for persistence', async () => {
    const { payload } = fixture();
    await expect(confirmPersistedBatch(payload)).rejects.toThrow();
    let resolve!: () => void; const persist = vi.fn(() => new Promise<void>(done => { resolve = done; }));
    let complete = false;
    const saving = confirmPersistedBatch(payload, persist).then(() => { complete = true; });
    await Promise.resolve(); expect(complete).toBe(false);
    resolve(); await saving; expect(complete).toBe(true);
    await expect(confirmPersistedBatch(payload, async () => { throw new Error('refused'); })).rejects.toThrow('refused');
  });
});
