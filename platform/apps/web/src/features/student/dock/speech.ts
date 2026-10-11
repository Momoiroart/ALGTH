import type { StudentCopy } from '../../../i18n/student.en';
import type { CourseMap } from '../courseMapModel';
import { nextLesson } from '../courseMapModel';
import { levelFor, XP_PER_LEVEL, type Highlights } from '../highlights';

/** Only facts already loaded for this learner; no invented progress or reward promises. */
export function highlightLines(map: CourseMap | undefined, highlights: Highlights | undefined, locale: string, t: StudentCopy, day = Math.floor(Date.now() / 86_400_000)) {
  const title = (value: Record<string, string>) => value[locale] || value.en || '';
  const lines: string[] = [];
  const mastered = map?.lessons.filter(lesson => lesson.state === 'mastered') ?? [];
  if (!mastered.length && !highlights?.badges.length) lines.push(t.tickerWelcome);
  const next = map && nextLesson(map.lessons);
  if (next) lines.push(t.tickerNext(title(next.title)));
  if (highlights) {
    lines.push(t.tickerXp(XP_PER_LEVEL - highlights.xp % XP_PER_LEVEL, levelFor(highlights.xp) + 1));
    if (mastered.length) lines.push(t.tickerStars(mastered.length));
    for (const badge of highlights.badges.slice(0, 3)) lines.push(t.tickerBadge(title(badge.name)));
    for (const lesson of mastered.slice(-3).reverse()) lines.push(t.tickerMastered(title(lesson.title)));
    if (highlights.compliments.length) lines.push(title(highlights.compliments[day % highlights.compliments.length]!));
  }
  return lines.length ? lines : [t.tickerWelcome];
}
