import { localized, type OpsData, type Row } from './useOps';

/** One lesson chip: the token a report saves (the lesson slug, or its id when another course shares the slug), its number in its course, and its course. */
export type LessonChip = { token: string; id: string; number: number; title: string; courseId: string; courseTitle: string };

/** The class's lessons in teaching order: course, then module, then lesson (as Classes lists them). */
export function classLessons(data: OpsData, classId: unknown): Row[] {
  return data.lessons
    .filter((l) => data.class_courses.some((c) => c.class_id === classId && c.course_id === l.course_id))
    .sort((a, b) => {
      const course = (l: Row) => String(data.courses.find((c) => c.id === l.course_id)?.slug ?? '');
      const module = (l: Row) => Number(data.modules.find((m) => m.id === l.module_id)?.sort_order ?? 0);
      return course(a).localeCompare(course(b)) || module(a) - module(b) || a.sort_order - b.sort_order;
    });
}

/** The most lessons one report may name; save_teaching_log refuses more. */
export const MAX_LESSONS = 20;

export function lessonChips(data: OpsData, classId: unknown, locale: 'th' | 'en'): LessonChip[] {
  const seen = new Map<string, number>(), lessons = classLessons(data, classId);
  // Slugs are unique per course only, so a slug two of the class's courses share is saved as the lesson id instead.
  const shared = new Set(lessons.map((l) => String(l.slug)).filter((s, i, all) => all.indexOf(s) !== i));
  return lessons.map((l) => {
    const number = (seen.get(l.course_id) ?? 0) + 1;
    seen.set(l.course_id, number);
    return { token: shared.has(String(l.slug)) ? String(l.id) : String(l.slug), id: String(l.id), number, title: localized(l.title, locale), courseId: String(l.course_id),
      courseTitle: localized(data.courses.find((c) => c.id === l.course_id)?.title, locale) };
  });
}

const chipOf = (chips: LessonChip[], token: string) => chips.findIndex((c) => c.token === token || c.id === token);

/** The chip index of the furthest lesson in this class's latest earlier report that names a known lesson, or -1. */
export function reachedLesson(data: OpsData, session: Row, chips: LessonChip[]): number {
  if (!chips.length) return -1;
  const starts = new Date(session.starts_at).getTime();
  const earlier = data.sessions
    .filter((s) => s.class_id === session.class_id && s.id !== session.id && new Date(s.starts_at).getTime() < starts)
    .sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime());
  for (const s of earlier) {
    const reached = data.teaching_logs.filter((l) => l.session_id === s.id)
      .flatMap((l) => (l.lessons ?? []).map((t: string) => chipOf(chips, String(t)))).filter((i) => i >= 0);
    if (reached.length) return Math.max(...reached);
  }
  return -1;
}

/**
 * Plan a1 "lesson already chosen": the lesson after the furthest one in this class's latest earlier report, or the
 * first lesson when the class has no report yet. Nothing when that report already reached the last lesson.
 */
export function suggestedLessons(data: OpsData, session: Row, chips: LessonChip[]): string[] {
  const next = chips[reachedLesson(data, session, chips) + 1];
  return next ? [next.token] : [];
}

/** A saved report's tokens split into the chips they tick and the rest, which stay in "Other lessons". */
export function splitSavedLessons(tokens: readonly unknown[], chips: LessonChip[]) {
  const ticked: string[] = [], other: string[] = [];
  for (const raw of tokens) {
    const token = String(raw), i = chipOf(chips, token);
    if (i >= 0) ticked.push(chips[i].token); else other.push(token);
  }
  return { ticked, other };
}

/** The tokens a report sends: the ticked chips, then any typed in "Other lessons", each once. */
export function lessonTokens(ticked: readonly unknown[], other: unknown): string[] {
  const typed = String(other ?? '').split(/[,\s]+/).map((x) => x.trim()).filter(Boolean);
  return [...new Set([...ticked.map(String), ...typed])];
}

/**
 * Chips shown before "Show all": two before the first ticked one (else before `anchor`, the lesson reached last time)
 * and four after, plus every ticked chip.
 */
export function chipWindow(chips: LessonChip[], ticked: readonly string[], anchor = -1): Set<string> {
  if (chips.length <= 8) return new Set(chips.map((c) => c.token));
  const tickedAt = chips.findIndex((c) => ticked.includes(c.token));
  const first = Math.max(0, tickedAt >= 0 ? tickedAt : anchor);
  const start = Math.max(0, Math.min(first - 2, chips.length - 7));
  return new Set([...chips.slice(start, start + 7).map((c) => c.token), ...ticked]);
}
