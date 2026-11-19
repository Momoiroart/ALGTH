// P3 child side reads (GPT). The parent's own reads, the same tables and filters as /family (FamilyPage): verified
// guardian_links first, so RLS returns only this parent's children. Nothing here runs before sign-in.
import type { SupabaseClient } from '@supabase/supabase-js';
import { summarizeChildren, type ChildSummary, type ClassRow, type LessonRow, type MemberRow, type ProgressRow, type SessionRow } from './childSummary';

type Reply<T> = { data: T[] | null; error: unknown };
const rows = <T,>(reply: Reply<T>): T[] => { if (reply.error) throw reply.error; return reply.data ?? []; };

export async function loadChildSummaries(client: SupabaseClient, guardianId: string, locale: 'th' | 'en', now = Date.now()): Promise<ChildSummary[]> {
  const links = rows<{ student_id: string }>(await client.from('guardian_links').select('student_id').eq('guardian_id', guardianId).not('verified_at', 'is', null));
  const ids = [...new Set(links.map(link => link.student_id))];
  if (!ids.length) return [];
  const [profiles, progress, members] = await Promise.all([
    client.from('profiles').select('id,display_name').in('id', ids),
    client.from('lesson_progress').select('student_id,lesson_id,status,completed_at').in('student_id', ids),
    client.from('class_members').select('student_id,class_id').in('student_id', ids),
  ]);
  const children = rows<{ id: string; display_name: string | null }>(profiles);
  const progressRows = rows<ProgressRow>(progress);
  const memberRows = rows<MemberRow>(members);
  const lessonIds = [...new Set(progressRows.filter(row => row.status === 'completed').map(row => row.lesson_id))];
  const classIds = [...new Set(memberRows.map(row => row.class_id))];
  const [lessons, classes, sessions] = await Promise.all([
    lessonIds.length ? client.from('lessons').select('id,title').in('id', lessonIds) : Promise.resolve({ data: [], error: null }),
    classIds.length ? client.from('classes').select('id,name').in('id', classIds) : Promise.resolve({ data: [], error: null }),
    classIds.length ? client.from('sessions').select('class_id,starts_at').in('class_id', classIds).eq('status', 'scheduled').gte('starts_at', new Date(now).toISOString()).order('starts_at').limit(50) : Promise.resolve({ data: [], error: null }),
  ]);
  // Children in the order the links came, so the page does not reshuffle between visits.
  const byId = new Map(children.map(child => [child.id, child]));
  return summarizeChildren({
    children: ids.map(id => byId.get(id) ?? { id, display_name: null }),
    progress: progressRows,
    members: memberRows,
    lessons: rows<LessonRow>(lessons as Reply<LessonRow>),
    classes: rows<ClassRow>(classes as Reply<ClassRow>),
    sessions: rows<SessionRow>(sessions as Reply<SessionRow>),
    locale,
    now,
  });
}
