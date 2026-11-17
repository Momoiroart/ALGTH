import type { Locale } from '../types.ts';

/**
 * Q7 G1 (Owner 10 Nov 00:14, plan docs/proposals/2026-11-10-hkico-lesson-games-plan.md): Pong's desert trail, the game
 * on every HKICO Blockly and Python lesson. Pure: the trail reads only the step results the player already keeps (right,
 * shown) and whether the lesson is complete. It never reads keys or hashes and never changes a grade.
 */

/** Where a lesson's trail ends: the C9 story card's place. */
export type TrekPlace = 'camp' | 'tent' | 'oasis' | 'nana' | 'yard';
/** walked: the step is right. shown: the step's answer was shown (Show me how), so its footprints stay pale. */
export type Leg = 'walked' | 'shown' | 'ahead';
export interface TrekState {
  /** One leg per step, in step order. */
  legs: Leg[];
  /** Legs walked, right or shown (Pong stands at the end of the last one). */
  walked: number;
  /** Of those, the legs whose answer was shown. */
  shown: number;
  /** Pong has reached the place: the lesson is complete (never only because every leg is walked). */
  arrived: boolean;
}
/** What a saved step result says, as far as the trail needs it. */
export interface TrekAnswer { correct?: boolean; shown?: boolean }

/**
 * The trail from the step results. A leg counts once its step is right or shown; `held` holds back steps whose verdict
 * the pupil does not see yet (Relief 01:09 N2: a leg moves only after a verdict the pupil already sees). A leg after an
 * open one still counts: the pupil may answer the steps in any order the player allows, and the count is what Pong walks.
 */
export function trekState(
  steps: readonly { id: string }[], answers: Readonly<Record<string, TrekAnswer | undefined>>, complete: boolean,
  held: ReadonlySet<string> = new Set(),
): TrekState {
  const legs = steps.map((step): Leg => {
    const answer = Object.hasOwn(answers, step.id) ? answers[step.id] : undefined;
    if (!answer || held.has(step.id) || !(answer.correct === true || answer.shown === true)) return 'ahead';
    return answer.shown ? 'shown' : 'walked';
  });
  const walked = legs.filter(leg => leg !== 'ahead').length;
  return { legs, walked, shown: legs.filter(leg => leg === 'shown').length, arrived: complete && steps.length > 0 };
}

/**
 * G1b (Relief 02:03 item 1): the steps to hold back, by step id. A step is held while its saved result is right but the
 * pupil has not seen that verdict yet (`seen`: the ids whose right verdict was on screen, or that were right when the
 * lesson opened). This holds a late code Check that ends while the pupil looks at an earlier step, not only the step on
 * screen, so a result the pupil has not seen never moves Pong.
 */
export function heldSteps(
  steps: readonly { id: string }[], answers: Readonly<Record<string, TrekAnswer | undefined>>, seen: ReadonlySet<string>,
): Set<string> {
  return new Set(steps.filter(({ id }) => Object.hasOwn(answers, id) && answers[id]?.correct === true && !seen.has(id)).map(({ id }) => id));
}

/** The gust count for the trail: `n` goes up once per new wrong try on the step on screen. */
export interface GustTrack { step?: string; tries: number; n: number }
/**
 * G1b (Relief 02:03 item 2): the sand gust blows once per NEW wrong try only. `tries` is the wrong tries the player shows
 * for the step on screen (0 when no wrong verdict shows). A new step, a reload or a return to a step that was already
 * wrong records its tries without a gust; only a rise in tries on the same step blows one.
 */
export function nextGust(prev: GustTrack | undefined, step: string | undefined, tries: number): GustTrack {
  if (!prev || prev.step !== step) return { step, tries, n: prev?.n ?? 0 };
  return { step, tries, n: tries > prev.tries ? prev.n + 1 : prev.n };
}

/** The trail's start on the desert stage, in Scratch steps: the camp (desert3d.ts CAMP_AT, trek.test.ts keeps them equal). */
export const TRAIL_START: readonly [number, number] = [-200, 0];
/** Where the trail ends, east of the camp inside the framed map (desert3d.ts ACTION), with room for the place round it. */
export const TRAIL_END: readonly [number, number] = [110, 30];

/**
 * The trail's `legs + 1` points from the start to the end (Scratch steps, whole numbers): a gentle arc north of the
 * straight line, so the footprint dots read as a path and never as a ruler.
 */
export function trailPoints(legs: number): [number, number][] {
  const n = Math.max(1, Math.floor(legs));
  const [x0, y0] = TRAIL_START, [x1, y1] = TRAIL_END;
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + 60 * Math.sin(Math.PI * t))];
  });
}

/** What the desert stage draws for a trail state (Stage3D's run, goal and trail props). */
export interface TrekFrame {
  /**
   * The trail's points, start to end: the start, one per leg end, then the place (G1b, Relief 02:03 item 3: the place is
   * its own point past the last leg, so Pong waits at the last dot until the lesson is complete).
   */
  dots: [number, number][];
  /** The legs in walking order: the walked and shown ones first (in step order), then the ones ahead. */
  legs: Leg[];
  /** Pong: at the end of the last walked leg, facing along it (Scratch direction: 90 is east, 0 is north). */
  sprite: { x: number; y: number; direction: number; saying: string };
  /** The one walk that brings Pong from the start to where he stands (empty before the first leg). */
  walks: [number, number][][];
  /** The place at the end of the trail. */
  goal: { x: number; y: number; direction: number };
  /** The lesson is complete: Pong stands at the place. */
  ended: boolean;
}

/** The frame the stage draws: Pong walks the legs in the order they were earned, so he never skips a dot. */
export function trekFrame(state: TrekState): TrekFrame {
  const n = state.legs.length, dots = trailPoints(n + 1);
  const legs = [...state.legs.filter(leg => leg !== 'ahead'), ...state.legs.filter(leg => leg === 'ahead')];
  // Every leg walked is the last dot, not the place: only the complete lesson takes the last step to the place.
  const walked = state.arrived ? dots.length - 1 : Math.min(state.walked, n);
  const [x, y] = dots[walked]!;
  const from = walked > 0 ? dots[walked - 1]! : undefined;
  const direction = from ? Math.round((Math.atan2(x - from[0], y - from[1]) * 180) / Math.PI) : 90;
  const [gx, gy] = dots[dots.length - 1]!;
  return {
    dots, legs: state.arrived ? legs.map(leg => (leg === 'ahead' ? 'walked' : leg)) : legs,
    sprite: { x, y, direction, saying: '' },
    walks: walked > 0 ? [dots.slice(1, walked + 1)] : [],
    goal: { x: gx, y: gy, direction: 90 }, ended: state.arrived,
  };
}

const places: Readonly<Record<TrekPlace, Readonly<Record<Locale, string>>>> = {
  camp: { en: 'camp', th: 'แคมป์' },
  tent: { en: 'the supply tent', th: 'เต็นท์เสบียง' },
  oasis: { en: 'the oasis', th: 'โอเอซิส' },
  nana: { en: 'Nana’s workshop', th: 'โรงช่างของนานา' },
  yard: { en: 'the sand-boat yard', th: 'อู่เรือทราย' },
};
export const trekPlace = (locale: Locale, place: TrekPlace) => places[place][locale];

/**
 * P6 (overnight brief, gate line 10): why Pong walks this trail, in words a Grade 5 reader follows: the errand at the
 * place (what the 3D desert grows there: the camp's lantern, the supply tent, the oasis's water, Nana's workshop, the
 * sand-boat yard), then what it became once he arrived.
 */
const errands: Readonly<Record<TrekPlace, Readonly<Record<'go' | 'done', Readonly<Record<Locale, string>>>>>> = {
  camp: {
    go: { en: 'Pong is walking back to camp to light the lantern.', th: 'ป๋องกำลังเดินกลับแคมป์ เพื่อไปจุดตะเกียง' },
    done: { en: 'The lantern at camp is lit.', th: 'ตะเกียงที่แคมป์สว่างแล้ว' },
  },
  tent: {
    go: { en: 'Pong is going to the supply tent to fetch food and water.', th: 'ป๋องกำลังไปเต็นท์เสบียง เพื่อไปเอาอาหารและน้ำ' },
    done: { en: 'Pong has food and water now.', th: 'ป๋องได้อาหารและน้ำแล้ว' },
  },
  oasis: {
    go: { en: 'Pong is looking for the oasis to fill his water bottle.', th: 'ป๋องกำลังตามหาโอเอซิส เพื่อเติมน้ำใส่ขวด' },
    done: { en: 'Pong’s water bottle is full.', th: 'ป๋องเติมน้ำเต็มขวดแล้ว' },
  },
  nana: {
    go: { en: 'Pong is going to Nana’s workshop to help fix the sand-boat.', th: 'ป๋องกำลังไปโรงช่างของนานา เพื่อช่วยซ่อมเรือทราย' },
    done: { en: 'Nana’s sand-boat is fixed.', th: 'เรือทรายของนานาซ่อมเสร็จแล้ว' },
  },
  yard: {
    go: { en: 'Pong is heading to the sand-boat yard to sail home.', th: 'ป๋องกำลังไปอู่เรือทราย เพื่อแล่นเรือกลับบ้าน' },
    done: { en: 'The sand-boat is ready to sail home.', th: 'เรือทรายพร้อมแล่นกลับบ้านแล้ว' },
  },
};
/** Who walks the trail. */
export const trekWho = (locale: Locale) => (locale === 'th' ? 'ป๋อง แมวน้ำทราย' : 'Pong the sand seal');
/** Why Pong walks this trail (or what came of it once he arrived). */
export const trekWhy = (locale: Locale, place: TrekPlace, arrived: boolean) => errands[place][arrived ? 'done' : 'go'][locale];
/** How the trail moves: a finished step (right, or its answer shown) walks him; a wrong try is safe. Relief 05:23 review 6:
 * the words cover a shown step too, and the EN trail is in "parts" (a Grade 5 word), as the TH is in ช่วง. */
export const trekHow = (locale: Locale) => (locale === 'th'
  ? 'ทำข้อไหนเสร็จ (ตอบถูก หรือดูเฉลยแล้ว) ป๋องเดินต่อ 1 ช่วง ถ้าตอบผิด แค่มีลมพัดทราย ป๋องรอเราอยู่'
  : 'Each step you finish (right, or with the answer shown) walks him one part. A wrong try only blows some sand; Pong waits for you.');
/**
 * Owner 14 Nov ("when win do not reveal the oasis"): once Pong is on his way, how far the place still is, and that each
 * step finished shows more of it (the 3D desert grows a part of it in on each one; he reaches it when the lesson is done).
 */
export function trekLeft(locale: Locale, state: TrekState, place: TrekPlace): string {
  const name = trekPlace(locale, place), left = Math.max(0, state.legs.length - state.walked), th = locale === 'th';
  if (left >= 2) return th ? `อีก ${left} ข้อถึง${name} ทำเสร็จแต่ละข้อ จะเห็น${name}ชัดขึ้นอีกนิด` : `${left} more steps to ${name}. Each one you finish shows more of it.`;
  if (left === 1) return th ? `ทำอีก 1 ข้อ ป๋องก็ถึง${name}แล้ว` : `Finish 1 more step and Pong reaches ${name}.`;
  return th ? `ทำบทเรียนให้จบ ป๋องก็ถึง${name}` : `Finish the lesson and Pong reaches ${name}.`;
}
/** The short count beside the part meter, with the parts whose answer was shown (the meter marks them too). */
export function trekCount(locale: Locale, state: TrekState): string {
  const total = state.legs.length, walked = Math.min(state.walked, total), shown = Math.min(state.shown, walked);
  if (state.arrived) return locale === 'th' ? 'ถึงแล้ว' : 'Arrived';
  if (locale === 'th') return `ช่วง ${walked} จาก ${total}${shown > 0 ? ` (ดูเฉลย ${shown})` : ''}`;
  return `Part ${walked} of ${total}${shown > 0 ? ` · ${shown} shown` : ''}`;
}

/** The live line for screen readers (the scene itself is aria-hidden): where Pong is on the trail, in words. */
export function trekLine(locale: Locale, state: TrekState, place: TrekPlace): string {
  const name = trekPlace(locale, place), total = state.legs.length;
  const th = locale === 'th';
  let line: string;
  if (state.arrived) line = th ? `ป๋องถึง${name}แล้ว` : `Pong reached ${name}.`;
  else if (state.walked === 0) line = th ? `ป๋องรออยู่ที่จุดเริ่มต้น อีก ${total} ช่วงถึง${name}` : `Pong waits at the start of the trail, ${total} ${total === 1 ? 'part' : 'parts'} from ${name}.`;
  else line = th ? `ป๋องเดินช่วงที่ ${state.walked} จาก ${total} ไปยัง${name}` : `Pong walked part ${state.walked} of ${total} toward ${name}.`;
  if (state.shown > 0) {
    line += th ? ` มี ${state.shown} ช่วงที่ดูเฉลย` : ` ${state.shown} ${state.shown === 1 ? 'part was' : 'parts were'} shown.`;
  }
  return line;
}
