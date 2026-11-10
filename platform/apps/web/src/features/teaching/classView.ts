import type { getSupabaseClient } from '../../lib/backend-client';
import type { OpsData, Row } from '../operations/useOps';

/**
 * 14a "Show to the class" (the Owner 10 Nov 07:00, 27a and 28a). The projector view reads one thing from the server:
 * class_step_counts(p_session_id) (20261110080000). Only counts leave the database: no pupil name, id, answer or time.
 * hidden is true for a class of fewer than 4 pupils; steps is then always [].
 */
export type ClassStepCounts = { lessonId: string; classSize: number; steps: { stepId: string; finished: number }[]; hidden: boolean };

type Client = Awaited<ReturnType<typeof getSupabaseClient>>;

const count = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;

/** The RPC's jsonb as the view uses it; null when the meeting has no lesson. A malformed reply throws. */
export function mapClassStepCounts(raw: unknown): ClassStepCounts | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('class_step_counts: bad reply');
  const value = raw as Record<string, unknown>;
  if (value.lesson_id === null || value.lesson_id === undefined) return null;
  const classSize = count(value.class_size);
  if (typeof value.lesson_id !== 'string' || classSize === null || typeof value.hidden !== 'boolean' || !Array.isArray(value.steps)) {
    throw new Error('class_step_counts: bad reply');
  }
  // The server sends no rows when hidden; the view never shows a count for a small class, whatever arrives.
  const steps = value.hidden ? [] : value.steps.map(step => {
    const row = step as Record<string, unknown> | null;
    const finished = count(row?.finished);
    if (typeof row?.step_id !== 'string' || finished === null) throw new Error('class_step_counts: bad reply');
    return { stepId: row.step_id, finished };
  });
  return { lessonId: value.lesson_id, classSize, steps, hidden: value.hidden };
}

/** Counts for one meeting. Only the class's own teacher may call it; anyone else gets 42501 and this throws. */
export async function loadClassStepCounts(client: Client, sessionId: string): Promise<ClassStepCounts | null> {
  const reply = await client.rpc('class_step_counts', { p_session_id: sessionId });
  if (reply.error) throw new Error('class_step_counts', { cause: reply.error });
  return mapClassStepCounts(reply.data);
}

const time = (value: unknown) => typeof value === 'string' ? Date.parse(value) : Number.NaN;

/**
 * The meeting's lesson, by the server's rule: the class's latest open lesson at the meeting's start (state 'open',
 * open_at empty or at/before starts_at; the latest open_at first, then the furthest module and lesson). Used only to
 * decide whether Today shows the button; the server decides again when the view loads.
 */
export function meetingLesson(session: Row, data: Pick<OpsData, 'class_lesson_access' | 'lessons' | 'modules'>): string | null {
  const starts = time(session.starts_at);
  if (Number.isNaN(starts)) return null;
  const options = data.class_lesson_access.flatMap(access => {
    if (access.class_id !== session.class_id || access.org_id !== session.org_id || access.state !== 'open') return [];
    const opens = access.open_at == null ? -Infinity : time(access.open_at);
    if (Number.isNaN(opens) || opens > starts) return [];
    const lesson = data.lessons.find(row => row.id === access.lesson_id && row.org_id === access.org_id);
    const module = lesson && data.modules.find(row => row.id === lesson.module_id && row.org_id === lesson.org_id && row.course_id === lesson.course_id);
    return lesson && module ? [{ id: String(access.lesson_id), opens, module: Number(module.sort_order), lesson: Number(lesson.sort_order) }] : [];
  });
  options.sort((a, b) => b.opens - a.opens || b.module - a.module || b.lesson - a.lesson || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return options[0]?.id ?? null;
}

/** The full-screen class view of one meeting (route owned by the view; GPT START 10 Nov 07:50). */
export const showToClassHref = (sessionId: string, lessonId: string) =>
  `/teach/show/${encodeURIComponent(sessionId)}?lesson=${encodeURIComponent(lessonId)}`;
