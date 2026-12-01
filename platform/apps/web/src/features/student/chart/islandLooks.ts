// How a course or a module looks on the sea (the Owner 13 Oct: "make this to prepare for future course and module too. at
// least for the upcoming exam list"). One registry, read by the course chart and the module chart, so a new course or
// module appears as its own island without new code. The exam list (TEAM_CHAT 9 Oct): POSN theory and practical, HKICO
// (Scratch, Blockly, Python), Python, Luau. Anything else gets a stable look of its own from its id (same every visit).
// Presentation only: never access, progress or completion.
import type { ModelName } from '../../auth/journey/models';
import type { LearningScene } from './learningScenes';
import type { DesertModel, DesertPlace } from './desertPlaces';
import { KNIGHT_WORLD_REGISTRY, knightWorld } from '../assets/assetRegistry';

/** The islands drawn for one stop, a colour wash over them (a new course's own colour), and its flag. */
export type IslandLook = { models: readonly (ModelName | DesertModel)[]; tint?: string; flag: string };

/** Compatibility list; canonical identity belongs to the registry, never this array's position. */
export const KNIGHT_WORLDS: readonly IslandLook[] = KNIGHT_WORLD_REGISTRY.map(world => world.island);

/** C10b: a desert stop is its own place, no wash; its flag says done (green), where Pong is now (orange) or ahead (sand). */
export const DESERT_FLAGS = { done: '#2f8f5b', current: '#f08c3a', ahead: '#c98a4b' } as const;
export function desertLook(place: DesertPlace, state: { done: boolean; current: boolean }): IslandLook {
  return { models: [place], flag: state.done ? DESERT_FLAGS.done : state.current ? DESERT_FLAGS.current : DESERT_FLAGS.ahead };
}

/** The exam list's families, first match wins (course slugs, lower case). POSN Python (posn-python) is Python's family,
 * so Python comes before POSN; HKICO Python stays HKICO's. */
const COURSES: readonly { match: RegExp; look: IslandLook }[] = [
  { match: /posn.*(practi|prac\b)|practical/, look: { models: ['train', 'garden'], flag: '#e0673a' } },
  { match: /hkico|scratch|blockly/, look: { models: ['meadow', 'beacon', 'dock'], tint: '#f4b26a', flag: '#f08c3a' } },
  { match: /python|fastxpson/, look: { models: ['garden', 'dock'], tint: '#7fb2ee', flag: '#3b6fd8' } },
  { match: /posn|olymp|สอวน/, look: { models: ['meadow', 'garden', 'train'], flag: '#d9a441' } },
  { match: /coding-knight|knight/, look: { models: ['beacon', 'meadow'], tint: '#9366ea', flag: '#663bc4' } },
  { match: /luau|roblox/, look: { models: ['dock', 'beacon'], flag: '#3f8fd4' } },
];
/** Colours and islands a course or module without its own look picks from. */
const PALETTE = ['#e07a5f', '#81b29a', '#f2cc8f', '#6fa8dc', '#b388eb', '#f28482', '#7bc6b5', '#d4a5c9'] as const;
const BASES: readonly ModelName[] = ['meadow', 'garden', 'train', 'dock', 'beacon'];

/** FNV-1a: a stable number from an id, so a look never changes between visits or devices. */
export function lookHash(id: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
const own = (id: string, count: number): IslandLook => {
  const h = lookHash(id); const first = BASES[h % BASES.length]!, second = BASES[(h >>> 7) % BASES.length]!;
  const colour = PALETTE[(h >>> 3) % PALETTE.length]!;
  return { models: count > 1 && second !== first ? [first, second] : [first], tint: colour, flag: colour };
};

/** A course's archipelago: its exam family's islands, or a look of its own. */
export function courseLook(slug: string, id = slug): IslandLook {
  const key = slug.toLowerCase();
  return COURSES.find(each => each.match.test(key))?.look ?? own(id, 2);
}
/** A module's island: its friend's island for the POSN topics, otherwise one of its own (Luau's bridges alternate dock and beacon). */
export function moduleLook(scene: LearningScene | undefined, id: string, index: number, slugs: readonly string[] = []): IslandLook {
  const world = knightWorld(id, slugs);
  if (world) return world.island;
  if (scene === 'knight') return KNIGHT_WORLDS[0]!;
  if (scene === 'meadow' || scene === 'garden' || scene === 'train') return { models: [scene], flag: '#d9a441' };
  if (scene === 'bridge') return { models: [index % 2 ? 'beacon' : 'dock'], tint: PALETTE[index % PALETTE.length], flag: '#3f8fd4' };
  return own(id, 1);
}
