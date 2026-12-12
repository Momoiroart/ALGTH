import { isMarsSlug, type MarsSlug } from '@algorithmics/posn/mars';
import { expansionFor, marsStops } from '../../atlas/expansion';
import { markerFor } from '../../atlas/expansionArt';
import { mapLink, type MapLesson } from '../../courseMapModel';
import { marsQuestCopy } from './marsQuestCopy';

// Light positions in each 240 × 260 painted Atlas station. Keep the landing landmark identical.
const signals = {
  'mars-m1l1': [[172, 166], [98, 163]],              // battery → airlock
  'mars-m1l2': [[75, 143], [142, 143]],             // matching solar wings
  'mars-m1l3': [[84, 153], [104, 135], [145, 135]], // turn on the planning table
  'mars-m1l4': [[162, 22], [147, 100], [61, 161]],  // receiver → base
  'mars-m1l5': [[54, 159], [187, 159], [120, 114]], // two sides → gallery sign
} as const satisfies Record<MarsSlug, readonly (readonly [number, number])[]>;

type Selection = {
  course: { id: string; slug: string };
  unit: string;
  quests: readonly MapLesson[];
  chosenId?: string;
  classId: string;
};

/** M-03. Pass the picker's scoped rows. Undefined preserves its normal module cover and map link. */
export function marsQuestPreview({ course, unit, quests, chosenId, classId }: Selection) {
  if (!chosenId || expansionFor(course, unit) !== 'mars') return;
  // marsStops checks uniqueness, course/module, seeded L1–4 IDs and current content version.
  // Pin the art revision as well: future lesson recuts must explicitly opt in.
  const stop = marsStops(quests).find(({ lesson }) => lesson.id === chosenId);
  if (!stop || stop.lesson.contentVersion !== 'mars-m1-2026-12-v2') return;
  const { slug, id } = stop.lesson;
  if (!isMarsSlug(slug)) return;
  // The original Atlas predates the exhibition seed (20261212140000_mars_m1l5_showpiece.sql).
  if (slug === 'mars-m1l5' && id !== 'f3000000-0000-4000-8000-000000000005') return;
  const image = markerFor(slug).still;
  if (!image) return;

  return {
    slug, image, name: stop.name, lines: marsQuestCopy[slug], lights: signals[slug],
    // A-05. Explicit star activation only. Locked pins can be inspected, never launched here.
    // Reuse the real Atlas query and return path. No invented modules, XP or lesson URLs.
    surfaceLink: {
      to: mapLink(classId, unit, course.id) + '&view=atlas&stop=' + encodeURIComponent(slug),
      state: { marsArrival: slug },
    },
  };
}

export type MarsQuestPreview = NonNullable<ReturnType<typeof marsQuestPreview>>;
