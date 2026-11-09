/**
 * Q7 G2 (plan docs/proposals/2026-11-10-hkico-lesson-games-plan.md, row G2): Pong acts the run's line on his trail, the
 * way Wun acts it in the meadow. Pure: it reads only the line the player already builds from the runner's real steps
 * (SceneBeat.tsx actorBeat), never a key, a check or a grade. One move per beat kind, each a different shape, so a still
 * (reduced motion, Motion off) still reads; the 3D desert plays the matching clip from Pong's own set (pong.glb: hop, wave,
 * pop-point), the flat trail moves his still (trek.css).
 */

/** carry: a box changes (he lifts it); nod / tilt: a test is True / False; lap: a new round; speak: a print; wobble: an error. */
export type TrekMove = 'carry' | 'nod' | 'tilt' | 'lap' | 'speak' | 'wobble';
/** The clips the 3D Pong plays (pong.glb; scratchAssets.test.ts pins them). */
export type TrekClip = 'hop' | 'wave' | 'pop-point';
export interface TrekBeat {
  /** The line's key (step and beat): a new key acts again, the same key never twice. */
  key: string;
  move: TrekMove;
  clip: TrekClip;
  /** Every other step mirrors the move, so the same kind twice in a row still reads as new. */
  alt: boolean;
}
/** The line as the player builds it (PyStepsPlayer `line`). */
export interface TrekLine { key: string; kind: string; ok?: boolean; alt: boolean }

const MOVES: Readonly<Record<string, readonly [TrekMove, TrekClip]>> = {
  var: ['carry', 'hop'], round: ['lap', 'hop'], print: ['speak', 'wave'], error: ['wobble', 'pop-point'],
};

/** The beat for a line; none for a quiet line (idle) or no line. */
export function trekBeat(line?: TrekLine): TrekBeat | undefined {
  if (!line) return undefined;
  const pick: readonly [TrekMove, TrekClip] | undefined = line.kind === 'test' ? (line.ok ? ['nod', 'hop'] : ['tilt', 'pop-point']) : MOVES[line.kind];
  return pick ? { key: line.key, move: pick[0], clip: pick[1], alt: line.alt } : undefined;
}

/** A point in the scene (CSS px from the scene's padding box top left). */
export interface TrekPoint { x: number; y: number }
/** Where the beats hang on Pong: the print bubble at his head, the box sign at his paws (he carries it). */
export interface TrekAnchor { head: TrekPoint; paws: TrekPoint }

/** The flat still's head and paws as fractions of the still's box (pong-trail.webp, 256 px square: head top 9% down, the
 * body's middle 57% across, the paws 50% down). */
export const STILL_HEAD = { x: 0.57, y: 0.09 } as const;
export const STILL_PAWS = { x: 0.57, y: 0.5 } as const;

/** The anchor of a box (its screen rect) in the scene's rect: the still's head and paws. */
export const stillAnchor = (box: { left: number; top: number; width: number; height: number }, scene: { left: number; top: number }): TrekAnchor => ({
  head: { x: box.left - scene.left + box.width * STILL_HEAD.x, y: box.top - scene.top + box.height * STILL_HEAD.y },
  paws: { x: box.left - scene.left + box.width * STILL_PAWS.x, y: box.top - scene.top + box.height * STILL_PAWS.y },
});

/** The 3D Pong's anchor: his projected head point and the middle of his screen box (canvas px), moved into the scene. */
export const castAnchor = (head: TrekPoint, body: { x: number; y: number; w: number; h: number } | null, canvas: { left: number; top: number }, scene: { left: number; top: number }): TrekAnchor => {
  const dx = canvas.left - scene.left, dy = canvas.top - scene.top;
  const paws = body ? { x: body.x + body.w / 2, y: body.y + body.h / 2 } : { x: head.x, y: head.y + 40 };
  return { head: { x: head.x + dx, y: head.y + dy }, paws: { x: paws.x + dx, y: paws.y + dy } };
};

/** Whether an anchor moved enough (2 px) to lay the beats out again; a render per breath would be waste. */
export const anchorMoved = (was: TrekAnchor | null, now: TrekAnchor | null) => {
  if (!was || !now) return was !== now;
  return [[was.head, now.head], [was.paws, now.paws]].some(([a, b]) => Math.abs(a!.x - b!.x) >= 2 || Math.abs(a!.y - b!.y) >= 2);
};

/** The layout SceneBeat takes (its `wun` is the bubble's head, each slime the sign's spot): Pong is all of them. */
export const trekLayout = (anchor: TrekAnchor) => ({ wun: anchor.head, slimes: [anchor.paws, anchor.paws, anchor.paws] });
