import type { StudentCopy } from '../../../i18n/student.en';
import circuitCover from '../chart/assets/ck8-circuit/ck8-world1-cover.webp';
import circuitBanner from '../chart/assets/ck8-circuit/ck8-world1-banner.webp';
export { circuitCover, circuitBanner };
import type { IslandLook } from '../chart/islandLooks';
import { learningScene, moduleScene, type LearningScene } from '../chart/learningScenes';
import { desertCoursePlace, isDesertCourse } from '../chart/desertPlaces';

/** Presentation only. UUIDs and lesson contracts, never a module's array position, identify a world. */
export interface KnightWorld {
  readonly moduleId: string;
  readonly lessons: readonly string[];
  readonly narrativeKey: 'knight' | 'knightFrost' | 'knightWorksheets';
  readonly storyKey: 'module-knight-1' | 'module-knight-2' | 'module-knight-3';
  readonly island: IslandLook;
}
export const KNIGHT_WORLD_REGISTRY: readonly KnightWorld[] = [
  { moduleId: 'e1900000-0000-4000-8000-000000000001', lessons: ['ck-l1', 'ck-l2', 'ck-l3', 'ck-l4', 'ck-l5'], narrativeKey: 'knight', storyKey: 'module-knight-1', island: { models: ['knight'], tint: '#9366ea', flag: '#663bc4' } },
  { moduleId: 'e1900000-0000-4000-8000-000000000002', lessons: ['ck-l6', 'ck-l7', 'ck-l8'], narrativeKey: 'knightFrost', storyKey: 'module-knight-2', island: { models: ['beacon'], tint: '#7fb2ee', flag: '#3b6fd8' } },
  { moduleId: 'e1900000-0000-4000-8000-000000000003', lessons: ['ck-l9', 'ck-l10', 'ck-l11', 'ck-l12'], narrativeKey: 'knightWorksheets', storyKey: 'module-knight-3', island: { models: ['meadow'], tint: '#e2a33a', flag: '#c98a4b' } },
];
export function knightWorld(moduleId: string, slugs: readonly string[] = []): KnightWorld | undefined {
  return KNIGHT_WORLD_REGISTRY.find(world => world.moduleId === moduleId)
    ?? (slugs.length ? KNIGHT_WORLD_REGISTRY.find(world => slugs.every(slug => world.lessons.includes(slug))) : undefined);
}
export function knightWorldTitle(moduleId: string, slugs: readonly string[], t: StudentCopy): string | undefined {
  if (slugs.some(slug => slug.startsWith('ck8-w1-'))) return t.circuitWorldTitle;
  const world = knightWorld(moduleId, slugs);
  return world ? t.knightWorldTitles[world.narrativeKey] : undefined;
}

const sources = import.meta.glob<string>('../chart/assets/story-r12/*.webp', { eager: true, query: '?url', import: 'default' });
const illustration = (name: string) => sources[`../chart/assets/story-r12/${name}.webp`];
const questSources = import.meta.glob<string>('../chart/assets/quest-r16/*.webp', { eager: true, query: '?url', import: 'default' });
export const courseStoryArt = (course: 'luau' | 'posn' | 'other' | 'knight') => questSources[`../chart/assets/quest-r16/course-${course}.webp`];
const seaPictures = import.meta.glob<string>('../chart/assets/sea-map-r1/island-*.webp', { eager: true, query: '?url', import: 'default' });
const desertPictures = import.meta.glob<string>('../chart/assets/desert-map-r1/place-*.webp', { eager: true, query: '?url', import: 'default' });
export const islandPicture = (model = 'meadow') => seaPictures[`../chart/assets/sea-map-r1/island-${model}.webp`] ?? seaPictures['../chart/assets/sea-map-r1/island-meadow.webp'];
export function courseCoverArt(slug: string): string | undefined {
  const key = slug.toLowerCase();
  if (isDesertCourse(key)) return desertPictures[`../chart/assets/desert-map-r1/place-${desertCoursePlace(key)}.webp`] ?? islandPicture();
  const family = key === 'coding-knight' ? 'knight' : /posn|fastx|python/.test(key) ? 'posn' : /luau|roblox/.test(key) ? 'luau' : undefined;
  return (family ? courseStoryArt(family) : undefined) ?? islandPicture();
}
export function moduleStoryKey(moduleId: string, slugs: string[]) {
  const world = knightWorld(moduleId, slugs);
  if (world) return world.storyKey;
  const luau = /^e1000000-0000-4000-8000-00000000000([1-5])$/.exec(moduleId);
  if (luau) return `module-luau-${luau[1]}`;
  const scene = moduleScene(slugs);
  return scene === 'meadow' ? 'module-posn-loops' : scene === 'garden' ? 'module-posn-nested' : scene === 'train' ? 'module-posn-arrays' : undefined;
}
export const moduleStoryArt = (moduleId: string, slugs: string[]) => {
  if (slugs.some(slug => slug.startsWith('ck8-w1-'))) return circuitBanner;
  const key = moduleStoryKey(moduleId, slugs);
  if (key === 'module-knight-1') return illustration('module-knight-1-clean') ?? illustration(key);
  return key ? illustration(key) : undefined;
};
export const companionStoryArt = (friend: string, form: 'base' | 'evolved') =>
  (form === 'base' ? illustration(`companion-${friend}-cute`) : undefined) ?? illustration(`companion-${friend}-${form}`);
const KNIGHT_WAYPOINT_KEYS: Readonly<Record<string, string>> = {
  'ck-l1': 'knight-lantern', 'ck-l2': 'knight-oasis', 'ck-l3': 'knight-cave', 'ck-l4': 'knight-crate', 'ck-l5': 'knight-guardian',
  'ck-l6': 'knight-cave', 'ck-l7': 'knight-crate', 'ck-l8': 'knight-guardian',
  'ck-l9': 'knight-lantern', 'ck-l10': 'knight-oasis', 'ck-l11': 'knight-cave', 'ck-l12': 'knight-guardian',
};
export function lessonWaypointKey(slug: string) {
  if (KNIGHT_WAYPOINT_KEYS[slug]) return KNIGHT_WAYPOINT_KEYS[slug];
  const scene = learningScene(slug);
  if (scene === 'meadow') return 'longan';
  if (scene === 'garden' || scene === 'train') return scene;
  if (scene !== 'bridge') return undefined;
  if (['leaderstats-coins', 'load-score', 'save-score'].includes(slug)) return 'save';
  if (['return-value', 'module-tools', 'reward-module'].includes(slug)) return 'tools';
  if (['touch-gate', 'kill-brick', 'teleport-pad'].includes(slug)) return 'gate';
  return 'bridge';
}
export interface FrostWaypoint { readonly slug: string; readonly art: string; readonly alphaPending: true }
export const FROST_WAYPOINTS: readonly FrostWaypoint[] = [
  { slug: 'ck-l6', art: new URL('../players/knight/art/prop-ice-block.webp', import.meta.url).href, alphaPending: true },
  { slug: 'ck-l7', art: new URL('../players/knight/art/prop-gold-key.webp', import.meta.url).href, alphaPending: true },
  { slug: 'ck-l8', art: new URL('../players/knight/art/prop-baby-dragon.webp', import.meta.url).href, alphaPending: true },
];
export const lessonWaypointArt = (slug: string) => {
  const frost = FROST_WAYPOINTS.find(entry => entry.slug === slug);
  if (frost) return frost.art;
  const key = lessonWaypointKey(slug);
  return key ? illustration(`waypoint-${key}`) : undefined;
};
export function moduleNarrativeKey(moduleId: string, slugs: string[]): LearningScene | 'knightFrost' | 'knightWorksheets' | 'luau1' | 'luau2' | 'luau3' | 'luau4' | 'luau5' {
  const world = knightWorld(moduleId, slugs);
  if (world) return world.narrativeKey;
  const luau = /^e1000000-0000-4000-8000-00000000000([1-5])$/.exec(moduleId);
  return luau ? `luau${luau[1]}` as 'luau1' | 'luau2' | 'luau3' | 'luau4' | 'luau5' : moduleScene(slugs);
}

/** Catalogue only: no archive path, import or assumption that any candidate is cleared for use. */
export interface ArchiveCandidate {
  readonly id: 'desert' | 'kingdom' | 'kit' | 'dao' | 'chest';
  readonly license: 'pending-license';
  readonly availability: 'unverified';
}
export const ARCHIVE_CATALOGUE: readonly ArchiveCandidate[] = [
  { id: 'desert', license: 'pending-license', availability: 'unverified' },
  { id: 'kingdom', license: 'pending-license', availability: 'unverified' },
  { id: 'kit', license: 'pending-license', availability: 'unverified' },
  { id: 'dao', license: 'pending-license', availability: 'unverified' },
  { id: 'chest', license: 'pending-license', availability: 'unverified' },
];
