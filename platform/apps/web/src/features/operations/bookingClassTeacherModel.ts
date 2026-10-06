import type { SupabaseClient } from '@supabase/supabase-js';

export type ClassTeacherResult = { teacherId: string | null; saved: boolean };

/** A recovery read never repeats a write, even after a lost successful reply. */
export async function readBookingClassTeacher(client: SupabaseClient, orgId: string, classId: string, chosen: string): Promise<ClassTeacherResult> {
  try {
    // This screen has an explicit Check again action; don't hide retry/backoff behind it.
    const r = await client.from('classes').select('id,teacher_id').eq('org_id', orgId).eq('id', classId).single().retry(false);
    if (r.error || r.data?.id !== classId || !(r.data.teacher_id === null || typeof r.data.teacher_id === 'string'))
      throw { code: 'assignment_unknown' };
    return { teacherId: r.data.teacher_id, saved: r.data.teacher_id === chosen };
  } catch { throw { code: 'assignment_unknown' }; }
}

/** Existing class RLS and teacher/course trigger are the only writer. Never overwrite another admin's assignment. */
export async function saveBookingClassTeacher(client: SupabaseClient, orgId: string, classId: string, teacherId: string): Promise<ClassTeacherResult> {
  if (!orgId || !classId || !teacherId) throw { code: '22023' };
  try {
    const r = await client.from('classes').update({ teacher_id: teacherId }).eq('org_id', orgId).eq('id', classId)
      .is('teacher_id', null).select('id,teacher_id').maybeSingle().retry(false);
    if (r.error) throw r.error;
    if (r.data?.id === classId && r.data.teacher_id === teacherId) return { teacherId, saved: true };
  } catch (error) {
    // These database errors prove the single-statement update rolled back.
    if (['22023', '42501', '55P03', '40001', '40P01', '23503', '23514', '55000'].includes(String((error as { code?: string })?.code))) throw error;
  }
  // Zero affected rows (concurrent assignment), malformed receipt or transport loss: read, don't resend.
  return readBookingClassTeacher(client, orgId, classId, teacherId);
}
