// P3 child side (GPT; PLAN_NOW P3). What the parent sees about each linked child on the invite page, after sign-in:
// lessons done, the latest lesson and the next class. Rows come from the parent's own reads (RLS: verified
// guardian_links only); this file only sums them up, so it is tested without a network.

export type Label = Record<string, string> | null | undefined;
export type ChildRow = { id: string; display_name: string | null };
export type ProgressRow = { student_id: string; lesson_id: string; status: string; completed_at: string | null };
export type MemberRow = { student_id: string; class_id: string };
export type LessonRow = { id: string; title: Label };
export type ClassRow = { id: string; name: string | null };
export type SessionRow = { class_id: string; starts_at: string };

export type ChildSummary = {
  id: string;
  name: string;
  initial: string;
  lessonsDone: number;
  latestLesson: string | null;
  nextClass: { className: string; startsAt: string } | null;
};

const BANGKOK = 'Asia/Bangkok';

/** The title in the parent's language, else English, else nothing. */
export const labelText = (value: Label, locale: 'th' | 'en') => value?.[locale] || value?.en || value?.th || '';

/** The first letter a reader sees (a Thai leading vowel counts as written), upper case for Latin names. */
export function nameInitial(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '?';
  const Segmenter = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter;
  const first = Segmenter ? new Segmenter(undefined, { granularity: 'grapheme' }).segment(trimmed)[Symbol.iterator]().next().value?.segment ?? '' : [...trimmed][0];
  return (first || '?').toLocaleUpperCase();
}

/** The lessons a child finished, the latest by when it was finished. A lesson counted twice counts once. */
export function lessonsFinished(progress: readonly ProgressRow[], childId: string) {
  const done = progress.filter(row => row.student_id === childId && row.status === 'completed');
  const ids = new Set(done.map(row => row.lesson_id));
  const latest = done.filter(row => row.completed_at).sort((a, b) => Date.parse(b.completed_at!) - Date.parse(a.completed_at!))[0];
  return { count: ids.size, latestLessonId: latest?.lesson_id ?? null };
}

/** One summary per child, in the order the children came. Meetings already started are not "next". */
export function summarizeChildren(input: {
  children: readonly ChildRow[];
  progress: readonly ProgressRow[];
  members: readonly MemberRow[];
  lessons: readonly LessonRow[];
  classes: readonly ClassRow[];
  sessions: readonly SessionRow[];
  locale: 'th' | 'en';
  now: number;
}): ChildSummary[] {
  return input.children.map(child => {
    const name = child.display_name?.trim() || '';
    const { count, latestLessonId } = lessonsFinished(input.progress, child.id);
    const latest = latestLessonId ? labelText(input.lessons.find(lesson => lesson.id === latestLessonId)?.title, input.locale) : '';
    const classIds = new Set(input.members.filter(row => row.student_id === child.id).map(row => row.class_id));
    const next = input.sessions
      .filter(row => classIds.has(row.class_id) && Date.parse(row.starts_at) >= input.now)
      .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))[0];
    const className = next ? input.classes.find(row => row.id === next.class_id)?.name?.trim() || '' : '';
    return {
      id: child.id,
      name,
      initial: nameInitial(name),
      lessonsDone: count,
      latestLesson: latest || null,
      nextClass: next ? { className, startsAt: next.starts_at } : null,
    };
  });
}

/** "Sat 21 Nov, 10:00" / "ส. 21 พ.ย. 10:00", always in Bangkok time, the school's clock. */
export function classTime(startsAt: string, locale: 'th' | 'en'): string {
  return new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: BANGKOK,
  }).format(new Date(startsAt));
}
