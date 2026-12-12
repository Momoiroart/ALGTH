import type { ComponentType } from 'react';
import type { MapLesson } from '../courseMapModel';

type Point = readonly [number, number];
export type AtlasStop = {
  slug: string;
  number: number;
  wide: Point;
  phone: Point;
  title: { th: string; en: string };
  goal: { th: string; en: string };
  art: {
    still: string;
    completed?: string;
    // Mounted only on the selected pin in Full. Keep the registered still underneath while loading.
    Active?: ComponentType<{ lesson: MapLesson }>;
  };
};
export type AtlasWorld = {
  key: 'ck-m1' | 'ck-m2';
  plates: { wide: string; phone: string };
  stops: readonly AtlasStop[];
};

const assets = import.meta.glob<string>('./art/*.webp', { eager: true, query: '?url', import: 'default' });
const image = (name: string) => assets[`./art/${name}.webp`]!;
function stop(number: number, wide: Point, phone: Point, th: string, en: string, goalTh: string, goalEn: string): AtlasStop {
  const slug = `ck-l${number}`;
  return { slug, number, wide, phone, title: { th, en }, goal: { th: goalTh, en: goalEn }, art: { still: image(slug) } };
}

// Contact points in the two original FigCraft frames, relative to the map below the masthead.
export const atlasSizes = { wide: [1440, 828], phone: [390, 772] } as const;
export const atlasWorlds: readonly AtlasWorld[] = [
  {
    key: 'ck-m1', plates: { wide: image('m1-wide'), phone: image('m1-phone') },
    stops: [
      stop(1, [136, 540], [100, 154], 'จุดไฟให้แคมป์', 'Light the camp', 'จุดตะเกียงให้คิตเห็นทางไปหาธง', 'Light the lanterns to find the flag.'),
      stop(2, [367, 325], [290, 236], 'ชุบชีวิตโอเอซิส', 'Restore the oasis', 'ปลูกต้นตาลให้ครบทุกแปลงแล้วไปหาธง', 'Plant every palm, then reach the flag.'),
      stop(3, [603, 482], [100, 326], 'ถ้ำปู', 'Crab cave', 'ใช้คบเพลิงให้ปูหลบแล้วเดินอ้อมหลุม', 'Use the torch to clear the crabs.'),
      stop(4, [768, 209], [289, 409], 'วางแผนแล้วลุย', 'Plan the route', 'วางแผนผลักลังลงช่องว่างแล้วข้ามไป', 'Push crates into the gaps to cross.'),
      stop(5, [966, 445], [100, 504], 'ผู้พิทักษ์หิน', 'Stone guardian', 'เรียงคำสั่งให้คิตผ่านผู้พิทักษ์หิน', 'Plan a way past the stone guardians.'),
    ],
  },
  {
    key: 'ck-m2', plates: { wide: image('m2-wide'), phone: image('m2-phone') },
    stops: [
      stop(6, [169, 520], [102, 181], 'สันน้ำแข็ง', 'Ice ridge', 'ใช้คำสั่งทำซ้ำพาคิตข้ามหิมะและเปิดทาง', 'Use Repeat to clear the icy path.'),
      stop(7, [502, 315], [283, 333], 'ประตูปราสาท', 'Castle gate', 'เก็บกุญแจแล้วเดินไปเปิดประตูปราสาท', 'Collect the key and unlock the gate.'),
      stop(8, [888, 493], [102, 485], 'หอคอยมังกร', 'Dragon tower', 'หลบปูไฟแล้วขึ้นหอคอยไปให้ถึงธง', 'Avoid the fire crabs and reach the flag.'),
    ],
  },
];

// No inferred access. A partial class sees only its own lessons. Mixed or future units keep LessonJourney.
export function atlasFor(courseSlug: string, lessons: readonly MapLesson[]) {
  if (courseSlug !== 'coding-knight' || !lessons.length) return;
  const slugs = new Set(lessons.map(lesson => lesson.slug));
  if (slugs.size !== lessons.length) return;
  return atlasWorlds.find(world => world.stops.filter(s => slugs.has(s.slug)).length === lessons.length);
}

export type AtlasMode = keyof typeof atlasSizes;
export const done = (lesson: MapLesson) => lesson.state === 'completed' || lesson.state === 'mastered';

// Follow FigCraft's curves. One path per adjacent pair lets progress change without redrawing the plate.
export function routePath(mode: AtlasMode, from: AtlasStop, to: AtlasStop) {
  const [x, y] = from[mode], [u, v] = to[mode];
  const leg = from.number - (from.number >= 6 ? 6 : 1);
  // Sample the same 40 segments as the layout file, including the steep turn from the cave to the bridge.
  return Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    const wideTurn = mode === 'wide' && from.number === 3;
    const px = x + (u - x) * (wideTurn ? t ** 2.5 : t);
    const wave = Math.sin(2 * Math.PI * t);
    const py = mode === 'phone' ? y + (v - y) * t ** 2.7 - 5 * wave
      : y + (v - y) * t + (wideTurn ? 0 : Math.sin(Math.PI * t) * (leg % 2 ? -49 : 61) + 13 * wave);
    return (i ? 'L' : 'M') + px.toFixed(1) + ' ' + py.toFixed(1);
  }).join(' ');
}
