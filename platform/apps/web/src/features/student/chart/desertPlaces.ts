// C10b (Owner 07:00, 16a 17a 18 20a): the HKICO courses' map is Pong's desert, not the sea. Each module is one of the
// expedition's places (the lesson cards' own places, islands-hkico.test.ts), and Pong rides our own sand creature there.
// Presentation only: never access, progress or completion. No three import, so the charts can read it eagerly.

/** The desert map's models (assets/desert-map-r1, Blender-built, project-owned). */
export const DESERT_MODELS = ['camp', 'tent', 'oasis', 'workshop', 'yard', 'rider', 'knight'] as const;
export type DesertModel = typeof DESERT_MODELS[number] | 'hkico-hall';
export type DesertPlace = Exclude<DesertModel, 'rider' | 'knight' | 'hkico-hall'>;
export const isDesertModel = (name: string): name is DesertModel => name === 'hkico-hall' || (DESERT_MODELS as readonly string[]).includes(name);
/** bca20099: the colour wash a stop puts on its islands. Only the shared generic islands (beacon, meadow, dock...) take it,
 *  so courses tell apart; an authored model (these desert-map models, incl. Knight's own knight.glb) keeps its Blender
 *  colours. Knight's look still carries #9366ea for its flag and the generic beacon/meadow fallback. */
export const islandTint = (name: string, tint: string | undefined) => isDesertModel(name) ? undefined : tint;

/** Only the HKICO courses cross the desert; POSN, Luau and robotics keep their sea. */
export const isDesertCourse = (slug: string | undefined) => /^hkico-/i.test(slug ?? '');

const PYTHON: Record<string, DesertPlace> = { py1: 'camp', py2: 'tent', py3: 'oasis', py4: 'workshop', py5: 'yard' };
/** A module's place from its lessons' slugs (hkico-py3-l2 is the oasis). Blockly and Scratch sit where the all-courses map
 * puts their course (desertCoursePlace, Relief 05:23 review 5): Scratch at camp, where its lesson 1 sets out, and Blockly
 * at the oasis, where its trail lessons walk. */
export function desertPlace(lessonSlugs: readonly string[]): DesertPlace {
  for (const slug of lessonSlugs) {
    const match = /^hkico-(py\d+|bl|sc)/i.exec(slug); if (!match) continue;
    const key = match[1]!.toLowerCase();
    if (PYTHON[key]) return PYTHON[key];
    return key === 'sc' ? 'camp' : 'oasis';
  }
  return 'camp';
}
/** 20a: the all-courses map puts the three HKICO courses as three stops on one desert island. */
export function desertCoursePlace(slug: string): DesertPlace {
  const key = slug.toLowerCase();
  return key.includes('scratch') ? 'camp' : key.includes('blockly') ? 'oasis' : 'workshop';
}
