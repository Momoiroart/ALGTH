import type { BannerLayersArt } from './QuestBannerLayers';

export type QuestWallpaperKey = 'ck-m1' | 'ck-m2' | 'mars-m1' | 'hkico';
export type BannerLayerSet = BannerLayersArt & { alt: { th: string; en: string } };
export type BannerLayerSets = Readonly<Record<string, BannerLayerSet>>;

// Only URL strings are eager. In particular, a frozen scene never needs to fetch the moving poses.
const files = import.meta.glob<string>('./assets/banner-{ck-m1,ck-m2,mars-m1,hkico}-25d/*.webp', {
  eager: true, query: '?url&no-inline', import: 'default',
});

function pack(key: QuestWallpaperKey, th: string, en: string): BannerLayerSet {
  const url = (slot: string) => files[`./assets/banner-${key}-25d/${key}-${slot}.webp`]!;
  return {
    bg: url('bg'), mid: url('mid'), char: url('char'), fg: url('fg'),
    still: url('still'), peek: url('peek'), alt: { th, en },
    motion: {
      idle: { ambient: url('idle-ambient') },
      hover: { char: url('hover-char'), fx: url('hover-fx') },
      click: { char: url('click-char'), fx: url('click-fx') },
    },
  };
}

export const QUEST_BANNER_LAYER_SETS = {
  'ck-m1': pack('ck-m1',
    'คิตถือตะเกียงอยู่ข้างปูริมทะเลยามเย็น ทางทรายจากแคมป์ทอดไปยังถ้ำข้างผู้พิทักษ์หิน',
    'Kit holds a lantern beside a crab at sunset. A sandy path leads from camp to a cave by the stone guardian.'),
  'ck-m2': pack('ck-m2',
    'คิตถือกุญแจข้างลูกมังกรบนทางหิมะที่นำไปสู่ประตูปราสาท',
    'Kit holds a key beside a baby dragon on the snowy trail to the castle gate.'),
  'mars-m1': pack('mars-m1',
    'โรเวอร์จอดบนทางสีแดงใกล้เสาสัญญาณของฐานดาวอังคาร',
    'A rover waits on a red trail beside the Mars base and its antenna.'),
  hkico: pack('hkico',
    'สะพานข้ามน้ำใต้ต้นซากุระนำไปสู่หอสอบที่ประดับโคมไฟ',
    'A bridge beneath cherry blossoms leads to a lantern-lit exam hall.'),
} satisfies Record<QuestWallpaperKey, BannerLayerSet>;

export function bannerLayerSet(key: string | undefined, sets: BannerLayerSets = QUEST_BANNER_LAYER_SETS): BannerLayerSet | undefined {
  return key ? sets[key] : undefined;
}
