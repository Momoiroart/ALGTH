// Quest banner layer sets: ONE module-to-layer map for the 973a6d0d banner slot. A module with a set renders the
// QuestBannerLayers stack; a module without one keeps the current banner untouched. Only sets the Director cleared reach
// learners; tests inject their own map through the QuestPicker `bannerLayerSets` prop.
import type { BannerLayersArt } from './QuestBannerLayers';
import m1Bg from './assets/banner-ck-m1-v2/ck-m1-bg.webp?url';
import m1Mid from './assets/banner-ck-m1-v2/ck-m1-mid.webp?url';
import m1Char from './assets/banner-ck-m1-v2/ck-m1-char.webp?url';
import m1Fg from './assets/banner-ck-m1-v2/ck-m1-fg.webp?url';
import m1Still from './assets/banner-ck-m1-v2/ck-m1-still.webp?url';
import m1Peek from './assets/banner-ck-m1-v2/ck-m1-peek.webp?url';
import m1Beat1Under from './assets/banner-ck-m1-v2/ck-m1-beat1-under.webp?url';
import m1Beat1Still from './assets/banner-ck-m1-v2/ck-m1-beat1-still.webp?url';
import m1Beat2Under from './assets/banner-ck-m1-v2/ck-m1-beat2-under.webp?url';
import m1Beat2Still from './assets/banner-ck-m1-v2/ck-m1-beat2-still.webp?url';

/** `peek` (Art 1ab368dd): optional 1440x280 still framed for the phone story strip (quest-peek, 140 px tall, <=720 px wide),
 *  shown with cover at 50% 50% so every phone width shows its full height. Without it the strip uses `still` in a 16:5 box. */
export type BannerLayerSet = BannerLayersArt & { alt: { th: string; en: string }; peek?: string };
export type BannerLayerSets = Readonly<Record<string, BannerLayerSet>>;

/** Module wallpaper key ('ck-m1', 'ck-m2', ...) -> accepted layer set.
 *  ck-m1: Art pack ck-m1-v2 (Owner re-staging: a story along the track into depth; Director f21670f1 / a7589cce),
 *  camera and cast = CAST_ONLY_LAYOUTS v3. Talk: beat 1 warm light runs along the sand track from the lantern (ground
 *  light, under the cast); beat 2 the cave opening lights from inside (under the cast). Lite / reduced motion show each
 *  beat's same-camera still. QA and Owner review the built app. */
export const QUEST_BANNER_LAYER_SETS: BannerLayerSets = {
  'ck-m1': {
    bg: m1Bg, mid: m1Mid, char: m1Char, fg: m1Fg, still: m1Still, peek: m1Peek,
    beats: [{}, { under: [m1Beat1Under], still: m1Beat1Still }, { under: [m1Beat2Under], still: m1Beat2Still }],
    alt: {
      th: 'ยามโพล้เพล้ที่ขอบทะเลทราย คิตยืนบนทางทรายใกล้ตะเกียงแคมป์ มองขึ้นไปทางผู้พิทักษ์หินที่ยืนข้างปากถ้ำ ปูตัวเล็กอยู่ข้างทาง',
      en: 'At dusk on the desert edge, Kit stands on the sand path by the camp lantern, looking up toward a stone guardian beside a cave mouth, with a small crab by the path.',
    },
  },
};

export function bannerLayerSet(key: string | undefined, sets: BannerLayerSets = QUEST_BANNER_LAYER_SETS): BannerLayerSet | undefined {
  return key ? sets[key] : undefined;
}
