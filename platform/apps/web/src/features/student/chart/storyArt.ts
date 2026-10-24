import { learningScene, moduleScene, type LearningScene } from './learningScenes';

// Purpose-made R12 illustrations. Keeping this manifest here lets art updates avoid UI changes.
const sources = import.meta.glob<string>('./assets/story-r12/*.webp', { eager: true, query: '?url', import: 'default' });
const illustration = (name: string) => sources[`./assets/story-r12/${name}.webp`];
const questSources = import.meta.glob<string>('./assets/quest-r16/*.webp', { eager: true, query: '?url', import: 'default' });
export const courseStoryArt = (course: 'luau' | 'posn' | 'other') => questSources[`./assets/quest-r16/course-${course}.webp`];
export function moduleStoryKey(moduleId: string, slugs: string[]) {
  const luau = /^e1000000-0000-4000-8000-00000000000([1-5])$/.exec(moduleId);
  if (luau) return `module-luau-${luau[1]}`;
  const scene = moduleScene(slugs);
  return scene === 'meadow' ? 'module-posn-loops' : scene === 'garden' ? 'module-posn-nested' : scene === 'train' ? 'module-posn-arrays' : undefined;
}
export const moduleStoryArt = (moduleId: string, slugs: string[]) => {
  const key = moduleStoryKey(moduleId, slugs);
  return key ? illustration(key) : undefined;
};
export const companionStoryArt = (friend: string, form: 'base' | 'evolved') => illustration(`companion-${friend}-${form}`);
export function lessonWaypointKey(slug: string) {
  const scene = learningScene(slug);
  if (scene === 'meadow') return 'longan';
  if (scene === 'garden' || scene === 'train') return scene;
  if (scene !== 'bridge') return undefined;
  if (['leaderstats-coins', 'load-score', 'save-score'].includes(slug)) return 'save';
  if (['return-value', 'module-tools', 'reward-module'].includes(slug)) return 'tools';
  if (['touch-gate', 'kill-brick', 'teleport-pad'].includes(slug)) return 'gate';
  return 'bridge';
}
export const lessonWaypointArt = (slug: string) => {
  const key = lessonWaypointKey(slug);
  return key ? illustration(`waypoint-${key}`) : undefined;
};
export function moduleNarrativeKey(moduleId: string, slugs: string[]): LearningScene | 'luau1' | 'luau2' | 'luau3' | 'luau4' | 'luau5' {
  const luau = /^e1000000-0000-4000-8000-00000000000([1-5])$/.exec(moduleId);
  return luau ? `luau${luau[1]}` as 'luau1' | 'luau2' | 'luau3' | 'luau4' | 'luau5' : moduleScene(slugs);
}
