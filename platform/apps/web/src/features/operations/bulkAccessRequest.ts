import { hasClassTeacherAccess } from './classTeacherAccess';
import type { AccessCourse, AccessSnapshot, BulkTarget } from './bulkLessonAccess';
import type { OpsData } from './useOps';

export const BULK_LIMIT = 500;
export type BulkActor = { id: string; orgId: string; active: boolean; roles: readonly string[] };
export type BulkRequest = Readonly<{
  p_class: string; p_course: string; p_version: string; p_target: BulkTarget; p_request: string;
  p_items: readonly Readonly<{ lesson_id: string; expected_status: AccessSnapshot['state']; expected_open_at: string | null }>[];
}>;
export type BulkReceipt = { class_id: string; course_id: string; version_id: string; target: BulkTarget;
  changed: number; unchanged: number; total: number; replayed: boolean };
export type BulkFailure = 'changed' | 'denied' | 'invalid' | 'unavailable' | 'busy' | 'uncertain';
export function bulkFailure(reason: unknown): BulkFailure {
  const code = (reason as { code?: string } | null)?.code;
  if (code === '40001') return 'changed';
  if (code === '42501' || code === 'scope_changed') return 'denied';
  if (code === '22023') return 'invalid';
  if (['55000', 'PGRST202', '42883'].includes(code ?? '')) return 'unavailable';
  if (['40P01', '55P03'].includes(code ?? '')) return 'busy';
  return 'uncertain';
}

/** A UI scope guard, not a replacement for the RPC's current authority checks. */
export function bulkAuthorityKey(data: OpsData, classId: string, actor: BulkActor): string | null {
  const c = data.classes.find(row => row.id === classId && row.org_id === actor.orgId);
  if (!actor.active || !actor.id || !actor.orgId || !c || c.declined_at || c.learning_platform === 'algonova') return null;
  if (!actor.roles.includes('admin') && !(actor.roles.includes('teacher') && hasClassTeacherAccess(c, actor.id)
    && ['active', 'paused'].includes(c.status) && c.needs_admin_review !== true)) return null;
  return JSON.stringify([actor.id, actor.orgId, [...actor.roles].sort(), classId, c.teacher_id,
    c.status, c.needs_admin_review, c.learning_platform, c.class_target_teacher_id, c.previous_teacher_id, c.teacher_effective_from]);
}

/** Draw the id once, at confirmation. Resends must pass this same frozen request. */
export function prepareBulkRequest(classId: string, course: AccessCourse, items: readonly AccessSnapshot[], target: BulkTarget,
  uuid: () => string = () => crypto.randomUUID()): BulkRequest {
  const allowed = new Set(course.lessons.map(l => l.id));
  if (!items.length || items.length > BULK_LIMIT || new Set(items.map(i => i.lessonId)).size !== items.length
    || items.some(i => !allowed.has(i.lessonId)) || !['open', 'hidden'].includes(target)) throw { code: '22023' };
  return Object.freeze({ p_class: classId, p_course: course.courseId, p_version: course.versionId, p_target: target,
    p_request: uuid(), p_items: Object.freeze(items.map(i => Object.freeze({ lesson_id: i.lessonId,
      expected_status: i.state, expected_open_at: i.openAt }))) });
}

export function readBulkReceipt(value: unknown, request: BulkRequest): BulkReceipt {
  const r = value as Partial<BulkReceipt> | null;
  if (!r || r.class_id !== request.p_class || r.course_id !== request.p_course || r.version_id !== request.p_version
    || r.target !== request.p_target || typeof r.replayed !== 'boolean'
    || !Number.isSafeInteger(r.changed) || !Number.isSafeInteger(r.unchanged) || !Number.isSafeInteger(r.total)
    || r.changed! < 0 || r.unchanged! < 0 || r.changed! + r.unchanged! !== r.total || r.total !== request.p_items.length)
    throw { code: 'unconfirmed_receipt' };
  return r as BulkReceipt;
}

type Client = { rpc: (name: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
/** Check scope again after the asynchronous client lookup, immediately before dispatch. No automatic write retry. */
export async function sendBulkRequest(request: BulkRequest, getClient: () => Promise<Client>, isCurrent: () => boolean): Promise<BulkReceipt> {
  if (!isCurrent()) throw { code: 'scope_changed' };
  const client = await getClient();
  if (!isCurrent()) throw { code: 'scope_changed' };
  const response = await client.rpc('set_class_lesson_access_bulk', request);
  if (!isCurrent()) throw { code: 'scope_changed' };
  if (response.error) throw response.error;
  return readBulkReceipt(response.data, request);
}

/** A failed read never replaces the visible snapshot or unlocks confirmation. */
export async function refreshBulkData(read: () => Promise<OpsData>, isCurrent: () => boolean,
  publish: (data: OpsData) => void): Promise<OpsData> {
  if (!isCurrent()) throw { code: 'scope_changed' };
  const data = await read();
  if (!isCurrent()) throw { code: 'scope_changed' };
  publish(data);
  return data;
}
