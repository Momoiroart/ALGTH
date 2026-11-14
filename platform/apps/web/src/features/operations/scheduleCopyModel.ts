import type { SupabaseClient } from '@supabase/supabase-js';
export type ScheduleAction = 'preview' | 'copy' | 'select';
export type SchedulePreview = { text: string; snapshot: string; checked_at: string; count: number; released: boolean; changed: boolean };
export const scheduleErrors = ['disabled', 'denied', 'invalid', 'labels', 'large', 'empty', 'failed'] as const;
export type ScheduleError = typeof scheduleErrors[number];
export function scheduleError(error: unknown): ScheduleError {
  const r = error as { message?: string; code?: string } | null;
  const name = r?.message?.replace(/^schedule_export_/, '');
  if (scheduleErrors.includes(name as ScheduleError)) return name as ScheduleError;
  return r?.code === '42501' ? 'denied' : 'failed';
}
/** No raw calendar rows or arbitrary server fields enter the copy component. */
export async function loadScheduleCopy(client: SupabaseClient, classId: string, round: number, locale: string,
 action: ScheduleAction, expected: string | null = null): Promise<SchedulePreview> {
  const r = await client.rpc('class_schedule_copy', { p_class: classId, p_round: round, p_locale: locale,
    p_action: action, p_expected: expected }).retry(false);
  if (r.error) throw r.error;
  const v = r.data;
  if (!v || typeof v.text !== 'string' || !v.text.length || v.text.length > 150000
    || typeof v.snapshot !== 'string' || !/^[0-9a-f]{64}$/.test(v.snapshot)
    || typeof v.checked_at !== 'string' || !Number.isFinite(Date.parse(v.checked_at))
    || !Number.isInteger(v.count) || v.count < 1 || v.count > 500
    || typeof v.released !== 'boolean' || typeof v.changed !== 'boolean'
    || (action === 'preview' ? v.released || v.changed : v.released === v.changed)
    || (v.released && v.snapshot !== expected)) throw new Error('schedule_export_failed');
  return { text: v.text, snapshot: v.snapshot, checked_at: v.checked_at, count: v.count, released: v.released, changed: v.changed };
}

/** No raw calendar rows or arbitrary server fields enter the change notice component. */
export async function loadSessionChangeNotice(client: SupabaseClient, sessionId: string, locale: string,
 action: ScheduleAction, expected: string | null = null): Promise<SchedulePreview> {
  const r = await client.rpc('session_change_notice', { p_session: sessionId, p_locale: locale,
    p_action: action, p_expected: expected }).retry(false);
  if (r.error) throw r.error;
  const v = r.data;
  if (!v || typeof v.text !== 'string' || !v.text.length || v.text.length > 150000
    || typeof v.snapshot !== 'string' || !/^[0-9a-f]{64}$/.test(v.snapshot)
    || typeof v.checked_at !== 'string' || !Number.isFinite(Date.parse(v.checked_at))
    || !Number.isInteger(v.count) || v.count < 1 || v.count > 500
    || typeof v.released !== 'boolean' || typeof v.changed !== 'boolean'
    || (action === 'preview' ? v.released || v.changed : v.released === v.changed)
    || (v.released && v.snapshot !== expected)) throw new Error('schedule_export_failed');
  return { text: v.text, snapshot: v.snapshot, checked_at: v.checked_at, count: v.count, released: v.released, changed: v.changed };
}
