import { describe, expect, it, vi } from 'vitest';
import { bulkAuthorityKey, bulkFailure, prepareBulkRequest, readBulkReceipt, refreshBulkData, sendBulkRequest } from './bulkAccessRequest';
import { acceptLatestSelection, changedSelectionIds, type AccessCourse } from './bulkLessonAccess';
import type { OpsData } from './useOps';

const course: AccessCourse = { courseId: 'course', versionId: 'v1', version: 'one', title: {}, lessons: [{ id: 'a' }, { id: 'b' }] };
const time = '2030-01-02T03:00:00.123456+00:00';
const items = [{ lessonId: 'a', state: 'open' as const, openAt: time }, { lessonId: 'b', state: 'locked' as const, openAt: null }];
const request = () => prepareBulkRequest('class', course, items, 'hidden', () => 'request-id');
const receipt = () => ({ class_id: 'class', course_id: 'course', version_id: 'v1', target: 'hidden', changed: 1, unchanged: 1, total: 2, replayed: false });
const actor = { id: 'teacher', orgId: 'school', active: true, roles: ['teacher'] };
const data = { classes: [{ id: 'class', org_id: 'school', teacher_id: 'teacher', status: 'active', learning_platform: 'ours' }] } as unknown as OpsData;

describe('W5 request and recovery contract', () => {
  it('sends only exact contract keys, raw microseconds and the explicitly chosen version', () => {
    expect(request()).toEqual({ p_class: 'class', p_course: 'course', p_version: 'v1', p_target: 'hidden', p_request: 'request-id',
      p_items: [{ lesson_id: 'a', expected_status: 'open', expected_open_at: time }, { lesson_id: 'b', expected_status: 'locked', expected_open_at: null }] });
    expect(Object.isFrozen(request().p_items[0])).toBe(true);
  });
  it('refuses empty, duplicate, foreign and oversized selections without drawing an action id', () => {
    const uuid = vi.fn();
    for (const selection of [[], [items[0], items[0]], [{ ...items[0], lessonId: 'foreign' }], Array(501).fill(items[0])]) {
      expect(() => prepareBulkRequest('class', course, selection, 'open', uuid)).toThrow();
    }
    expect(uuid).not.toHaveBeenCalled();
  });
  it('accepts 500 distinct items in one atomic call', () => {
    const many = Array.from({ length: 500 }, (_, i) => ({ ...items[0], lessonId: `lesson${i}` }));
    expect(prepareBulkRequest('class', { ...course, lessons: many.map(i => ({ id: i.lessonId })) }, many, 'open', () => 'id').p_items).toHaveLength(500);
  });
  it('draws a new id per confirmed action, never recapturing request payload on resend', async () => {
    const uuid = vi.fn().mockReturnValueOnce('first').mockReturnValueOnce('second');
    const action = prepareBulkRequest('class', course, items, 'hidden', uuid);
    const rpc = vi.fn().mockRejectedValueOnce(new Error('reply lost')).mockResolvedValueOnce({ data: { ...receipt(), replayed: true }, error: null });
    await expect(sendBulkRequest(action, async () => ({ rpc }), () => true)).rejects.toThrow('reply lost');
    const result = await sendBulkRequest(action, async () => ({ rpc }), () => true);
    expect(result.replayed).toBe(true);
    expect(rpc.mock.calls[0]).toEqual(['set_class_lesson_access_bulk', action]);
    expect(rpc.mock.calls[1][1]).toBe(action);
    expect(uuid).toHaveBeenCalledTimes(1);
    expect(prepareBulkRequest('class', course, items, 'open', uuid).p_request).toBe('second');
  });
  it('does not dispatch after actor/class changes while the client loads', async () => {
    let current = true; const rpc = vi.fn();
    await expect(sendBulkRequest(request(), async () => { current = false; return { rpc }; }, () => current)).rejects.toEqual({ code: 'scope_changed' });
    expect(rpc).not.toHaveBeenCalled();
  });
  it('discards a late receipt after a scope change', async () => {
    let current = true;
    await expect(sendBulkRequest(request(), async () => ({ rpc: async () => { current = false; return { data: receipt(), error: null }; } }), () => current))
      .rejects.toEqual({ code: 'scope_changed' });
  });
  it('rejects mismatched or malformed receipts instead of showing success', () => {
    for (const bad of [null, { ...receipt(), class_id: 'other' }, { ...receipt(), version_id: 'v2' }, { ...receipt(), target: 'open' },
      { ...receipt(), total: 1 }, { ...receipt(), changed: -1, unchanged: 3 }, { ...receipt(), changed: 1.5, unchanged: .5 }, { ...receipt(), replayed: 'false' }]) {
      expect(() => readBulkReceipt(bad, request())).toThrow();
    }
    expect(readBulkReceipt(receipt(), request()).total).toBe(2);
  });
  it('propagates server errors without a hidden retry or success', async () => {
    for (const code of ['40001', '42501', '55000', '22023', '40P01']) {
      const rpc = vi.fn().mockResolvedValue({ data: receipt(), error: { code } });
      await expect(sendBulkRequest(request(), async () => ({ rpc }), () => true)).rejects.toEqual({ code });
      expect(rpc).toHaveBeenCalledTimes(1);
    }
  });
  it('classifies refusal, busy and uncertain outcomes for different recovery actions', () => {
    expect(['40001', '42501', '55000', '22023', '40P01', '', 'PGRST202'].map(code => bulkFailure({ code })))
      .toEqual(['changed', 'denied', 'unavailable', 'invalid', 'busy', 'uncertain', 'unavailable']);
  });
  it('never publishes failed or old-actor reads; successful refresh publishes exactly once', async () => {
    const publish = vi.fn();
    await expect(refreshBulkData(async () => { throw new Error('read failed'); }, () => true, publish)).rejects.toThrow();
    let current = true;
    await expect(refreshBulkData(async () => { current = false; return data; }, () => current, publish)).rejects.toEqual({ code: 'scope_changed' });
    expect(publish).not.toHaveBeenCalled();
    expect(await refreshBulkData(async () => data, () => true, publish)).toBe(data);
    expect(publish).toHaveBeenCalledOnce();
  });
  it('retains stale choices until explicit acceptance, marking changes and dropping removed lessons only then', () => {
    const selected = new Map(items.map(i => [i.lessonId, i]));
    const fresh = [{ class_id: 'class', lesson_id: 'a', state: 'hidden', open_at: null }];
    expect(changedSelectionIds(selected, [{ id: 'a' }], fresh, 'class')).toEqual(['a', 'b']);
    expect(selected.get('a')?.openAt).toBe(time);
    expect([...acceptLatestSelection(selected, [{ id: 'a' }], fresh, 'class').values()])
      .toEqual([{ lessonId: 'a', state: 'hidden', openAt: null }]);
    expect(selected.size).toBe(2);
  });
  it('matches admin/current-teacher boundaries and invalidates scope on class authority changes', () => {
    const key = bulkAuthorityKey(data, 'class', actor);
    expect(key).not.toBeNull();
    for (const change of [{ teacher_id: 'other' }, { teacher_id: null }, { org_id: 'other' }, { status: 'archived' },
      { needs_admin_review: true }, { declined_at: 'date' }, { learning_platform: 'algonova' }]) {
      expect(bulkAuthorityKey({ ...data, classes: [{ ...data.classes[0], ...change }] }, 'class', actor)).toBeNull();
    }
    expect(bulkAuthorityKey(data, 'class', { ...actor, roles: ['parent'] })).toBeNull();
    expect(bulkAuthorityKey(data, 'class', { ...actor, active: false })).toBeNull();
    expect(bulkAuthorityKey({ ...data, classes: [{ ...data.classes[0], teacher_id: null, status: 'archived' }] }, 'class', { ...actor, roles: ['admin'] })).not.toBeNull();
  });
});


it('keeps lesson controls for both teachers before handover, then only the new teacher',()=>{
 vi.useFakeTimers();
 try {
  const pending={...data,classes:[{...data.classes[0],teacher_id:'teacher',class_target_teacher_id:'next',previous_teacher_id:'teacher',teacher_effective_from:'2026-11-01'}]};
  vi.setSystemTime(new Date('2026-10-31T16:59:59Z'));
  expect(bulkAuthorityKey(pending,'class',actor)).not.toBeNull();
  expect(bulkAuthorityKey(pending,'class',{...actor,id:'next'})).not.toBeNull();
  vi.setSystemTime(new Date('2026-10-31T17:00:00Z'));
  expect(bulkAuthorityKey(pending,'class',actor)).toBeNull();
  expect(bulkAuthorityKey(pending,'class',{...actor,id:'next'})).not.toBeNull();
 } finally {vi.useRealTimers();}
});
