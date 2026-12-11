// Quest banner layer sets: ONE module-to-layer map for the 973a6d0d banner slot. A module with a set renders the
// QuestBannerLayers stack; a module without one keeps the current banner untouched. The product map is empty until the
// Director accepts Art's banner-v2 files, so no synthetic/test art can reach the learner route; tests inject their own
// map through the QuestPicker `bannerLayerSets` prop.
import type { BannerLayersArt } from './QuestBannerLayers';

/** `peek` (Art 1ab368dd): optional 1440x280 still framed for the phone story strip (quest-peek, 140 px tall, <=720 px wide),
 *  shown with cover at 50% 50% so every phone width shows its full height. Without it the strip uses `still` in a 16:5 box. */
export type BannerLayerSet = BannerLayersArt & { alt: { th: string; en: string }; peek?: string };
export type BannerLayerSets = Readonly<Record<string, BannerLayerSet>>;

/** Module wallpaper key ('ck-m1', 'ck-m2', ...) -> accepted banner-v2 layer set. Accepting the art is a path-only edit. */
export const QUEST_BANNER_LAYER_SETS: BannerLayerSets = {};

export function bannerLayerSet(key: string | undefined, sets: BannerLayerSets = QUEST_BANNER_LAYER_SETS): BannerLayerSet | undefined {
  return key ? sets[key] : undefined;
}
