import { presentClassTeacher } from './classTeacherAccess';
import { useState } from 'react';
import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { opsEn } from '../../i18n/ops.en';
import { opsTh } from '../../i18n/ops.th';
import type { OpsCopy } from '../../i18n/ops.en';
import { readAllRows, uuidKeys, type CursorColumn } from './pagedRead';
import { opsSettingsRows } from './classFacts';
import { loadOperationalLabels, type OperationalLabels } from './operationalCourses';
import { useLocation } from 'react-router';
import { areaOf, type Area } from './areaPairs';
import { needsTeachingScope, rolesForArea, teachingScope } from './teachingScope';

// Every read goes through RLS with the signed-in user's session; there is no
// privileged client here. Rows are loosely typed because they come straight
// from PostgREST.
export type Row = Record<string, any>;
const tables = [
  'classes', 'profiles', 'user_roles', 'class_members', 'student_profiles', 'courses', 'course_versions', 'lessons',
  'modules', 'class_courses', 'class_lesson_access', 'lesson_progress', 'rooms', 'sessions', 'teaching_logs', 'attendance', 'pay_rates', 'payouts', 'audit_log',
] as const;
// Admin-only extras: legacy pupil refs, school switches, and pay-period locks.
// Only the first two support older backends; lock visibility must fail closed.
// Signed-in users cannot read sessions.cancel_reason (Relief 8 Oct 23:33 T), so meetings are read by named columns;
// staff read reasons through session_cancel_reasons or the staff calendar.
export const SESSION_COLUMNS = 'id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,status,created_at,room_shared,'
  + 'unscheduled,created_by,course_pay_source_id,course_pay_source_revision,round_number,round_meeting_number,room_share_requested,mixed_group_id,mixed_pay_mode,teacher_overlap_ok,'
  // cancelled_at (granted to signed-in users): a replacement must be booked after the cancellation (card 1, link_replacement).
  + 'cancelled_at';
export type OpsData = Record<(typeof tables)[number], Row[]> & OperationalLabels & { person_refs?: Row[]; ops_settings?: Row[] | null; pay_periods?: Row[] };

/** A write or uncertain reply must not leave a closed date range clickable. */
export function invalidateCalendarQueries(client: QueryClient, refetchType: 'active' | 'none' = 'active') {
  for (const key of ['calendar', 'calendar-metadata']) {
    client.removeQueries({ queryKey: [key], type: 'inactive' });
    void client.invalidateQueries({ queryKey: [key], refetchType });
  }
}

export function useOpsCopy() {
  return useAuth().locale === 'en' ? opsEn : opsTh;
}

type OpsClient = Awaited<ReturnType<typeof getSupabaseClient>>;
/** The school's switches (ops_settings) as the pages keep them: [] without the table, null for any other failed read. */
export const readOpsSettings = async (client: OpsClient) => opsSettingsRows(await client.from('ops_settings').select('*').order('org_id'));
/**
 * Every table the operations pages read, through RLS as the signed-in user. A plain function, so a test can check the
 * reads (Claude 04:25 R9 P3 #8): admins also read the pupils' refs page by page past PostgREST's max_rows, and the
 * school's switches, where a missing table is [] and any other failed read is null.
 */
export async function loadOpsData(client: OpsClient, roles: readonly string[], scope?: { area: Area; me?: string }): Promise<OpsData> {
  // Owner 14b: Teaching never reads office-only tables, and an admin who teaches sees only their own teaching rows.
  const area = scope?.area ?? 'office';
  const [base, labels] = await Promise.allSettled([loadOpsBase(client, rolesForArea(area, roles)), loadOperationalLabels(client)]);
  if (base.status === 'rejected') throw base.reason;
  if (labels.status === 'rejected') throw labels.reason;
  const data = { ...base.value, ...labels.value };
  return needsTeachingScope(area, roles) ? teachingScope(data, scope?.me) : data;
}

async function loadOpsBase(client: OpsClient, roles: readonly string[]): Promise<OpsData> {
  const composite: Partial<Record<typeof tables[number], CursorColumn[]>> = {
    student_profiles: uuidKeys('user_id'),
    user_roles: [...uuidKeys('user_id'), { column: 'role', kind: 'text' }, ...uuidKeys('org_id')],
    class_courses: uuidKeys('class_id', 'course_id', 'org_id'),
    class_members: uuidKeys('class_id', 'student_id', 'org_id'),
    class_lesson_access: uuidKeys('class_id', 'lesson_id', 'org_id'),
    lesson_progress: uuidKeys('student_id', 'lesson_id'),
    attendance: uuidKeys('log_id', 'student_id'),
  };
  const results = await Promise.all(tables.map(async t => {
    // RLS shows audit rows to admins only; skipping the read spares other roles a per-row has_role scan.
    if(t==='audit_log') {if(!roles.includes('admin'))return [];const r=await client.from(t).select('*').order('created_at',{ascending:false}).order('id').limit(200);if(r.error)throw new Error('load');return r.data??[];}
    return readAllRows<Row>(() => client.from(t).select(t === 'sessions' ? SESSION_COLUMNS : '*'), composite[t] ?? uuidKeys('id'));
  }));
  const data = Object.fromEntries(tables.map((t,i)=>[t,results[i]])) as unknown as OpsData;
  if (roles.includes('admin')) {
    // Refs and settings may be absent on an older backend; pay_periods is required.
    // A failed ops_settings read is null so the pay-lock panel stays hidden.
    [data.person_refs, data.ops_settings, data.pay_periods] = await Promise.all([
      readAllRows<Row>(() => client.from('person_refs').select('*'), [
        { column: 'source_ref', kind: 'text' }, ...uuidKeys('person_id', 'org_id'),
      ]).catch((error: unknown) => {
        const code = (error as { cause?: { code?: unknown } } | null)?.cause?.code;
        if (code === '42P01' || code === 'PGRST205') return [];
        throw error;
      }),
      readOpsSettings(client),
      // Core table: any failure prevents showing recovery controls from an
      // unknown lock state. Read every period through the existing admin RLS.
      readAllRows<Row>(() => client.from('pay_periods').select('*'), [...uuidKeys('org_id'), { column: 'start_date', kind: 'text' }]),
    ]);
  }
  // Historical reporting metadata is read-only. Current class management
  // follows the effective teacher handover and is enforced by core RLS.
  if (roles.includes('teacher')) {
    const context = await client.rpc('get_teaching_context');
    if (context.error) throw new Error('load');
    for (const table of ['classes','profiles','class_members'] as const) {
      const key = (row:Row) => table === 'class_members' ? `${row.class_id}:${row.student_id}` : row.id;
      const existing = new Set(data[table].map(key));
      for (const row of context.data?.[table] ?? []) if (!existing.has(key(row))) {
        data[table].push(row); existing.add(key(row));
      }
    }
  }
  data.classes = data.classes.map(row => presentClassTeacher(row));
  return data;
}

/** The operations cache key. The area is part of it, so Office and Teaching never share rows; the prefix
 * ['operations'] (or ['operations', me]) still reaches both. */
export const opsQueryKey = (me: string | undefined, area: Area) => ['operations', me, area] as const;

export function useOpsData() {
  const auth = useAuth();
  const area = areaOf(useLocation().pathname);
  const me = auth.session?.user.id;
  return useQuery({
    queryKey: opsQueryKey(me, area),
    enabled: !!auth.profile,
    queryFn: async () => loadOpsData(await getSupabaseClient(), auth.roles, { area, me }),
  });
}

type Result = { error: { code?: string } | null };
/**
 * showFailureMessage: false for dialogs with their own accessible error. failureMessage replaces the friendly text (a
 * function may pick it by the error, or leave it to friendlyError with undefined), and reloadOnFailure reloads the
 * data, for a write whose outcome is unsure after a failure (a pause).
 */
export type ActionOptions = { showFailureMessage?: boolean; failureMessage?: string | ((error: unknown) => string | undefined); reloadOnFailure?: boolean };

/** Runs one write, shows a status and reloads the data (useOpsAction's body, a plain function for tests). */
export async function runAction(fn: () => PromiseLike<Result>, ui: { setBusy: (busy: boolean) => void; setMessage: (text: string) => void;
  refetch: () => unknown; copy: OpsCopy }, success: string, options: ActionOptions = {}): Promise<boolean> {
  ui.setBusy(true);
  ui.setMessage('');
  try {
    const result = await fn();
    if (result.error) throw result.error;
    ui.setMessage(success);
    await ui.refetch();
    return true;
  } catch (error) {
    // Dialogs with their own accessible error should not leave a second
    // page-level failure behind when they close. Other actions keep it.
    const custom = typeof options.failureMessage === 'function' ? options.failureMessage(error) : options.failureMessage;
    if (options.showFailureMessage !== false) ui.setMessage(custom ?? friendlyError(error, ui.copy));
    if (options.reloadOnFailure) await Promise.resolve(ui.refetch()).catch(() => undefined);
    return false;
  } finally {
    ui.setBusy(false);
  }
}

/** Runs one write, shows a friendly status and reloads the data. */
export function useOpsAction(refetch: () => unknown) {
  const copy = useOpsCopy();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const run = (fn: () => PromiseLike<Result>, success: string = copy.saved, options: ActionOptions = {}) =>
    runAction(fn, { setBusy, setMessage, refetch: () => {
      // Moves, cancellations and bookings can renumber a round across months.
      // Closed lists remain disabled; only visible labels/lists refetch.
      void client.invalidateQueries({ queryKey: ['class-meetings'] });
      // Attendance keeps its single save/review path. Refresh visible summaries
      // and the existing move/withdraw report gate after a successful write.
      void client.invalidateQueries({ queryKey: ['meeting-reports'] });
      void client.invalidateQueries({ queryKey: ['calendar-session-report'] });
      // A write may affect any cached range/view, not only the active month.
      // Evict closed ranges so reopening one cannot render an old, clickable
      // meeting while its replacement fetch is in flight. Keep active observers.
      invalidateCalendarQueries(client, 'none');
      return refetch();
    }, copy }, success, options);
  // clear: a form that opens near the bottom of the page drops the last status first, so the sticky status never sits
  // over the control the user is about to use.
  return { busy, message, run, clear: () => setMessage('') };
}

/** A friendly message for a failed write, chosen by its code (7.6); the server's own text is never shown. */
export function friendlyError(error: unknown, copy: OpsCopy): string {
  const code = (error as { code?: unknown } | null)?.code, message = (error as { message?: unknown } | null)?.message;
  if (code === '55000' && message === 'Review all mixed class reports before locking pay period') return copy.mixedPeriodPending;
  if (code === '55000' && message === 'Mixed meetings must be cancelled and rebooked together') return copy.mixedMove;
  if (message === 'Teacher not eligible for course') return copy.courseTeacherIneligible;
  if (message === 'IL meeting must be 60 minutes') return copy.reasons['il-duration'];
  if (code === 'P0001' && message === 'Session has not ended') return copy.errors.sessionNotEnded;
  if (code === '55000' && message === 'Resolve unpriced reports before locking pay period') return copy.errors.unpricedPeriod;
  if (message === 'Class learns on another platform' || code === 'class_external_platform') return copy.errors.otherPlatform;
  if (message === 'Class teacher not allowed') return copy.errors.teacherNotAllowed;
  if (code === '55000' && message === 'A pupil has leave for this lesson. Withdraw it first.') return copy.errors.pupilLeave;
  if (code === '55000' && message === 'A pupil\'s make-up is booked in this meeting. Unbook it first.') return copy.errors.pupilVisitor;
  switch (code) {
    case '23P01': return copy.conflict;
    case 'account_not_eligible': return copy.errors.noLogin;
    case 'admin_target': return copy.errors.adminTarget;
    case '42501': case 'admin_required': case 'student_access_denied': case 'staff_account': return copy.errors.denied;
    case '23505': return copy.errors.duplicate;
    case '22023': case '22P02': case '23502': case '23514': case 'invalid_request': case 'invalid_json': return copy.errors.invalid;
    case '23503': case '55000': return copy.errors.unavailable;
    case '40001': case '40P01': case '55P03': return copy.errors.busy;
    case 'provision_cleanup_required': return copy.errors.cleanup;
    default: return copy.saveError;
  }
}

/**
 * The message when saving a class fails. Switching a class that has courses to learn.algonova.id is refused (23503,
 * K7), so it says what to do first (Claude 02:18 R9 P3 #7); anything else is friendlyError's.
 */
export function classSaveError(error: unknown, copy: OpsCopy, change: { toAlgonova: boolean; hasCourses: boolean }): string {
  const code = (error as { code?: unknown } | null)?.code;
  return code === '23503' && change.toAlgonova && change.hasCourses ? copy.errors.removeCourses : friendlyError(error, copy);
}

export async function rpc(name: string, args: Record<string, unknown>) {
  const client = await getSupabaseClient();
  return client.rpc(name, args);
}

export async function edge(name: string, body: Record<string, unknown>) {
  const client = await getSupabaseClient();
  const r = await client.functions.invoke(name, { body });
  if (r.error || !r.data?.ok) {
    // The function's refusal code (never its text) chooses the friendly message.
    let code: unknown = r.data?.error;
    const context = (r.error as { context?: unknown } | null)?.context;
    if (!code && context instanceof Response) code = await context.clone().json().then((value: { error?: unknown } | null) => value?.error, () => undefined);
    throw Object.assign(new Error('account'), { code: typeof code === 'string' && /^[a-z_]{3,40}$/.test(code) ? code : 'edge_failed' });
  }
  return r.data;
}

export const localized = (value: Row | undefined, locale: 'th' | 'en') => value?.[locale] || value?.en || '';
