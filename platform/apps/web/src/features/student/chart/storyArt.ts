import { learningScene, moduleScene, type LearningScene } from './learningScenes';

// Purpose-made R12 illustrations. Keeping this manifest here lets art updates avoid UI changes.
const sources = import.meta.glob<string>('./assets/story-r12/*.webp', { eager: true, query: '?url', import: 'default' });
const illustration = (name: string) => sources[`./assets/story-r12/${name}.webp`];
const questSources = import.meta.glob<string>('./assets/quest-r16/*.webp', { eager: true, query: '?url', import: 'default' });
export const courseStoryArt = (course: 'luau' | 'posn' | 'other' | 'knight') => questSources[`./assets/quest-r16/course-${course}.webp`];
/** The course's own cover picture by slug (54dd2030: the /learn course cards had none). Undefined when no cover exists. */
export const courseCoverArt = (slug: string) =>
  courseStoryArt(slug === 'coding-knight' ? 'knight' : slug === 'posn' || slug === 'luau' ? slug : 'other');
export function moduleStoryKey(moduleId: string, slugs: string[]) {
  const knightModule = /^e1900000-0000-4000-8000-00000000000([1-3])$/.exec(moduleId);
  if (knightModule) return `module-knight-${knightModule[1]}`;
  if (slugs.length && slugs.every(s => /^ck-l(?:6|7|8)$/.test(s))) return 'module-knight-2';
  if (slugs.length && slugs.every(s => /^ck-l(?:9|10|11|12)$/.test(s))) return 'module-knight-3';
  if (slugs.some(s => /^ck-l[1-5]$/.test(s))) return 'module-knight-1';
  const luau = /^e1000000-0000-4000-8000-00000000000([1-5])$/.exec(moduleId);
  if (luau) return `module-luau-${luau[1]}`;
  const scene = moduleScene(slugs);
  return scene === 'meadow' ? 'module-posn-loops' : scene === 'garden' ? 'module-posn-nested' : scene === 'train' ? 'module-posn-arrays' : undefined;
}
export const moduleStoryArt = (moduleId: string, slugs: string[]) => {
  const key = moduleStoryKey(moduleId, slugs);
  if (key === 'module-knight-1') return illustration('module-knight-1-clean') ?? illustration(key);
  return key ? illustration(key) : undefined;
};
export const companionStoryArt = (friend: string, form: 'base' | 'evolved') =>
  (form === 'base' ? illustration(`companion-${friend}-cute`) : undefined) ?? illustration(`companion-${friend}-${form}`);
export function lessonWaypointKey(slug: string) {
  if (slug === 'ck-l1') return 'knight-lantern';
  if (slug === 'ck-l2') return 'knight-oasis';
  if (slug === 'ck-l3') return 'knight-cave';
  if (slug === 'ck-l4') return 'knight-crate';
  if (slug === 'ck-l5') return 'knight-guardian';
  if (slug === 'ck-l6') return 'knight-cave';
  if (slug === 'ck-l7') return 'knight-crate';
  if (slug === 'ck-l8') return 'knight-guardian';
  if (slug === 'ck-l9') return 'knight-lantern';
  if (slug === 'ck-l10') return 'knight-oasis';
  if (slug === 'ck-l11') return 'knight-cave';
  if (slug === 'ck-l12') return 'knight-guardian';
  const scene = learningScene(slug);
  if (scene === 'meadow') return 'longan';
  if (scene === 'garden' || scene === 'train') return scene;
  if (scene !== 'bridge') return undefined;
  if (['leaderstats-coins', 'load-score', 'save-score'].includes(slug)) return 'save';
  if (['return-value', 'module-tools', 'reward-module'].includes(slug)) return 'tools';
  if (['touch-gate', 'kill-brick', 'teleport-pad'].includes(slug)) return 'gate';
  return 'bridge';
}
const frostWaypoints: ReadonlyMap<string, string> = new Map([
  ['ck-l6', new URL('../players/knight/art/prop-ice-block.webp', import.meta.url).href],
  ['ck-l7', new URL('../players/knight/art/prop-gold-key.webp', import.meta.url).href],
  ['ck-l8', new URL('../players/knight/art/prop-baby-dragon.webp', import.meta.url).href],
]);
export const lessonWaypointArt = (slug: string) => {
  const frost = frostWaypoints.get(slug);
  if (frost) return frost;
  const key = lessonWaypointKey(slug);
  return key ? illustration(`waypoint-${key}`) : undefined;
};
export function moduleNarrativeKey(moduleId: string, slugs: string[]): LearningScene | 'knightFrost' | 'knightWorksheets' | 'luau1' | 'luau2' | 'luau3' | 'luau4' | 'luau5' {
  const knight = moduleStoryKey(moduleId, slugs);
  if (knight === 'module-knight-2') return 'knightFrost';
  if (knight === 'module-knight-3') return 'knightWorksheets';
  if (knight === 'module-knight-1') return 'knight';
  const luau = /^e1000000-0000-4000-8000-00000000000([1-5])$/.exec(moduleId);
  return luau ? `luau${luau[1]}` as 'luau1' | 'luau2' | 'luau3' | 'luau4' | 'luau5' : moduleScene(slugs);
}
