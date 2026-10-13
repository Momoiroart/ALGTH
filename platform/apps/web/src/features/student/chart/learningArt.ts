import meadow from '../../auth/journey/assets/props-r3/maps/meadow.webp?url';
import garden from '../../auth/journey/assets/props-r3/maps/garden.webp?url';
import train from '../../auth/journey/assets/props-r3/maps/train.webp?url';
import bridge from './assets/luau-bridge.webp?url';
import { learningScene, type LearningScene } from './learningScenes';
export const learningArt: Record<LearningScene, string | undefined> = { meadow, garden, train, bridge, unknown: undefined };
export const lessonPlate = (slug: string) => learningArt[learningScene(slug)];
