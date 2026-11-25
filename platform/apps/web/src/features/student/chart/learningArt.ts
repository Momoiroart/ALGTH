import meadow from '../../auth/journey/assets/props-r3/maps/meadow.webp?url';
import garden from '../../auth/journey/assets/props-r3/maps/garden.webp?url';
import train from '../../auth/journey/assets/props-r3/maps/train.webp?url';
import bridge from './assets/luau-bridge.webp?url';
import { learningScene, type LearningScene } from './learningScenes';
import knight from './assets/story-r12/module-knight-1-clean.webp?url';
export const learningArt: Record<LearningScene, string | undefined> = { meadow, garden, train, bridge, knight, unknown: undefined };
import frost from './assets/story-r12/module-knight-2.webp?url';
import worksheets from './assets/story-r12/module-knight-3.webp?url';
export const lessonPlate = (slug: string) => /^ck-l[6-8]$/.test(slug) ? frost
  : /^ck-l(?:9|10|11|12)$/.test(slug) ? worksheets
  : learningArt[learningScene(slug)];
