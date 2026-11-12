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
}

const exam = (slug: string) => /-final$/i.test(slug);

export function expeditionLesson(slug: string): ExpeditionLesson | undefined {
  const island = hkicoIsland(slug);
  if (!island) return undefined;
  return {
    title: island.title,
    game: exam(slug) ? 'exam' : island.game === 'trail' ? 'trail' : 'stage',
    place: island.place,
    cast: island.place === 'nana' ? 'pong-nana' : 'pong',
  };
}

/** Pong, the sand seal in the green scarf (the trail stage's own portrait, project-owned, 256 px, transparent). */
export const PONG_PORTRAIT = new URL('./pysteps/pong-trail.webp', import.meta.url).href;
