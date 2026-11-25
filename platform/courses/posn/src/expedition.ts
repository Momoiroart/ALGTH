// P2 (Owner 13 Nov GO): what the HKICO course page says about each lesson before it opens: the lesson's game, where on
// Pong's expedition it happens, who is in it, and whether it is the place's exam day. Presentation only, from the lesson
// cards in islands-hkico.ts; never access, progress or grading. A light entry (type-only imports there), so the course
// page reads it without loading a player.
import type { Copy } from './types.ts';
import { hkicoIsland } from './pysteps/islands-hkico.ts';
import type { TrekPlace } from './pysteps/trek.ts';

export type ExpeditionGame = 'trail' | 'stage' | 'exam';
export type ExpeditionCast = 'pong' | 'pong-nana';
export interface ExpeditionLesson {
  /** The lesson's game name, as its own card tells it ("Counting water at camp"). */
  title: Copy;
  /** trail: Pong walks the desert trail; stage: Pong is the sprite on a block stage; exam: the place's exam day. */
  game: ExpeditionGame;
  /** Where on the trail the game ends; the Scratch stage lessons have no place. */
  place?: TrekPlace;
  /** Pong is in every lesson; Nana works with Pong in her workshop. */
  cast: ExpeditionCast;
  /** P9: how many real HKICO paper questions the lesson holds (its steps with a source line). */
  paper: number;
}

/** P9: each lesson's real HKICO paper questions, counted from the steps with a `source` (a module's exam day holds 5).
 * Kept here so the course page needs no lesson file; expedition.test.ts keeps it equal to the lessons. */
const PAPER: Readonly<Record<string, number>> = {
  'hkico-sc1-l4': 1, 'hkico-bl1-l4': 1,
  'hkico-py1-l1': 1, 'hkico-py1-l2': 1, 'hkico-py1-l3': 1, 'hkico-py1-l4': 1, 'hkico-py1-l5': 1, 'hkico-py1-final': 5,
  'hkico-py2-l1': 1, 'hkico-py2-l2': 1, 'hkico-py2-l3': 1, 'hkico-py2-l4': 1, 'hkico-py2-final': 5,
  'hkico-py3-l1': 1, 'hkico-py3-l2': 1, 'hkico-py3-l3': 1, 'hkico-py3-l4': 1, 'hkico-py3-l5': 1, 'hkico-py3-final': 5,
  'hkico-py4-l1': 1, 'hkico-py4-l2': 1, 'hkico-py4-l3': 1, 'hkico-py4-l4': 1, 'hkico-py4-l5': 1, 'hkico-py4-final': 5,
  'hkico-py5-l1': 1, 'hkico-py5-l2': 1, 'hkico-py5-l3': 1, 'hkico-py5-l4': 1, 'hkico-py5-l5': 1, 'hkico-py5-final': 5,
};

const exam = (slug: string) => /-final$/i.test(slug);

export function expeditionLesson(slug: string): ExpeditionLesson | undefined {
  const island = hkicoIsland(slug);
  if (!island) return undefined;
  return {
    title: island.title,
    game: exam(slug) ? 'exam' : island.game === 'trail' ? 'trail' : 'stage',
    place: island.place,
    cast: island.place === 'nana' ? 'pong-nana' : 'pong',
    paper: PAPER[slug] ?? 0,
  };
}

/** Pong, the sand seal in the green scarf (the trail stage's own portrait, project-owned, 256 px, transparent). */
export const PONG_PORTRAIT = new URL('./pysteps/pong-cute-trail.webp', import.meta.url).href;
