// The 480×360 sprite stage (H0 part 2) as one SVG that shrinks to fit a phone: the x and y axes, each pen stroke, the
// sprite (the lesson's own round body with its nose, pointing its way, and an upright face) and its speech bubble.
// Screen readers get the same facts as a caption.
import { useEffect, useId, useRef, useState, type ReactElement } from 'react';
import type { Point, Sprite, SpriteRun } from './sprite.ts';
import { bumped, collected, FIREFLIES, ROCKS, type World } from './world.ts';
import { CAMP, missLabel, nanaLine, oasisState, RULER_TICK, rulerOf, stormOf, WRONG_ENDS, type OasisState } from './scratch3d.ts';
import type { Locale } from '../types.ts';
import './blocks.css';

const W = 240, H = 180;

/** The stage in words: where the sprite stopped, which way it points, what it says and how many pen strokes it drew. */
export const stageText = ({ sprite, strokes }: Pick<SpriteRun, 'sprite' | 'strokes'>) =>
  `sprite at x ${sprite.x}, y ${sprite.y}, pointing in direction ${sprite.direction}` +
  (sprite.saying ? `, saying "${sprite.saying}"` : '') + (strokes.length ? `, ${strokes.length} pen stroke${strokes.length > 1 ? 's' : ''}` : '');
// x and y stay as the blocks show them (Relief M5 minor: the caption was English in Thai); direction is ทิศทาง in Thai (m2).
export const stageTextTh = ({ sprite, strokes }: Pick<SpriteRun, 'sprite' | 'strokes'>) =>
  `ตัวละครอยู่ที่ x ${sprite.x}, y ${sprite.y} หันไปทิศทาง ${sprite.direction}` +
  (sprite.saying ? ` พูดว่า "${sprite.saying}"` : '') + (strokes.length ? ` ลากเส้นปากกาแล้ว ${strokes.length} เส้น` : '');
const copy = {
  en: { text: stageText, goal: 'goal', dir: 'direction', flies: (got: number, all: number) => `fireflies lit: ${got} of ${all}`, chip: 'fireflies lit',
    bump: (n: number) => (n > 1 ? `the sprite bumped into ${n} rocks` : 'the sprite bumped into a rock') },
  th: { text: stageTextTh, goal: 'จุดหมายคือ', dir: 'ทิศทาง', flies: (got: number, all: number) => `หิ่งห้อยสว่างแล้ว ${got} จาก ${all} ตัว`, chip: 'หิ่งห้อยที่สว่าง',
    bump: (n: number) => `ตัวละครชนก้อนหิน ${n} ก้อน` },
} satisfies Record<Locale, unknown>;

/** The sprite's moment (stage mock v2): ready before a run, watching while it plays, cheering when the screen matches the
 *  example, puzzled after a Check that did not pass, proud once it passed. Each has a face and one short move (blocks.css). */
export type Mood = 'ready' | 'watching' | 'cheering' | 'puzzled' | 'proud';
const FACE: Record<Mood, ReactElement> = {
  ready: <><circle cx="-8" cy="-5" r="3.4"/><circle cx="8" cy="-5" r="3.4"/><path d="M-8 6Q0 13 8 6" fill="none"/></>,
  watching: <><circle cx="-11" cy="-6" r="3.4"/><circle cx="5" cy="-6" r="3.4"/><path d="M-7 8h8" fill="none"/></>,
  cheering: <><path d="M-11 -4l3 -4 3 4M5 -4l3 -4 3 4" fill="none"/><path d="M-9 4Q0 18 9 4Z"/></>,
  puzzled: <><circle cx="-8" cy="-5" r="3"/><circle cx="8" cy="-5" r="3"/><path d="M4 -12l8 -2" fill="none"/><path d="M-6 9q3 -3 6 0t6 0" fill="none"/></>,
  proud: <><path d="M-11 -4q3 -4 6 0M5 -4q3 -4 6 0" fill="none"/><path d="M-9 5Q0 15 9 5" fill="none"/></>,
};
const spark = (x: number, y: number, r: number) =>
  `M${x} ${y - r}L${x + 0.3 * r} ${y - 0.3 * r}L${x + r} ${y}L${x + 0.3 * r} ${y + 0.3 * r}L${x} ${y + r}L${x - 0.3 * r} ${y + 0.3 * r}L${x - r} ${y}L${x - 0.3 * r} ${y - 0.3 * r}Z`;
const NOSE = 'M10 -8L38 -3L42 0L38 3L10 8Z';

/** The grid numbers' size in stage units for a stage drawn `width` px wide: about 13 px on screen at any width (Relief M5
 *  minor 1: 6 px on a phone, 25 px on a tablet), at most 32 units so -200 stays inside; 0 hides them on a stage under 150 px. */
export const tickSize = (width: number) => (width < 150 ? 0 : Math.min(32, Math.max(11, Math.round(13 * 2 * W / width))));
const r1 = (n: number) => Math.round(n * 10) / 10;
const SHORE = 'C-200 149-160 163-120 155S-40 151 0 157S80 149 120 155S200 151 240 157';
const RIPPLES = [[-170, -60, 40, 0.5], [160, 20, 46, 0.5], [-60, 90, 70, 0.22], [70, -80, 60, 0.22], [-190, 110, 30, 0.5], [190, -100, 36, 0.5]] as const;
const BLADES = Array.from({ length: 20 }, (_, i) => -228 + 23 * i)
  .map(x => `M${x} ${-156 + (x % 3)}l3 -8M${x + 4} ${-155 + (x % 3)}l-1 -9M${x + 8} -156l-3 -7`).join('');

/** A lesson's small world (world.ts): the Beacon's sandy coast, grass along the top, the sea with its foam along the
 *  bottom, the rocks and the lighthouse in the top right corner, whose lamp and beam light with the lantern. */
function Scenery({ id, beam, bumps }: { id: string; beam: boolean; bumps: readonly number[] }) {
  return <g aria-hidden="true">
    <rect x={-W} y={-H} width={2 * W} height={2 * H} fill={`url(#${id}s)`}/>
    {RIPPLES.map(([x, y, rx, o]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={rx / 4} fill="#fff6dd" opacity={o}/>)}
    <path d="M-240 -180H240V-156C200-148 160-161 120-152S40-150 0-157S-80-148-120-155S-200-149-240-157Z" fill="#a9c97b"/>
    <path d={BLADES} stroke="#7da454" strokeWidth="2" strokeLinecap="round" fill="none"/>
    <path d="M-240 180V144C-200 138-160 150-120 143S-40 139 0 145S80 138 120 143S200 139 240 145V180Z" fill="#e2c38c"/>
    <path className="sprite-stage-sea" d={`M-240 180V156${SHORE}V180Z`} fill={`url(#${id}w)`}/>
    <path className="sprite-stage-foam" d={`M-240 156${SHORE}`} stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".85"/>
    <path d="M-200 170c12-4 24-4 36 0M60 168c12-4 24-4 36 0" stroke="#bfe6ef" strokeWidth="2" strokeLinecap="round" fill="none"/>
    {ROCKS.map(([x, y, r], i) => <g key={`${x} ${y}`}>
      <g className="sprite-stage-rock" data-bump={bumps.includes(i) || undefined}>
        <ellipse cx={x + 2} cy={-y + r * 0.6} rx={r * 1.2} ry={r * 0.45} fill="#000" opacity=".14"/>
        <ellipse cx={x} cy={-y} rx={r * 1.15} ry={r * 0.88} fill="#8b909a"/>
        <ellipse cx={x - r * 0.3} cy={-y - r * 0.3} rx={r * 0.5} ry={r * 0.32} fill="#b9bec8"/>
      </g>
      {/* Card 7: a bumped rock gets a small star (the caption says it in words). */}
      {bumps.includes(i) && <path className="sprite-stage-bumpmark" d={spark(x + r, -y - r, 8)} fill="#fff" stroke="#5b4a3a" strokeWidth="1.5" strokeLinejoin="round"/>}
    </g>)}
    <g className="sprite-stage-beacon" stroke="#5b4a3a" strokeWidth="1.5">
      {beam && <path className="sprite-stage-beam" d="M201 -166L60 -120L80 -96Z" fill={`url(#${id}b)`} stroke="none"/>}
      <ellipse cx="206" cy="-128" rx="20" ry="6" fill="#7f848e" stroke="none"/>
      <path d="M198 -130L201 -162H211L214 -130Z" fill="#fbfaf6"/>
      <path d="M199.2 -143H212.8L213.3 -137H198.7ZM200.6 -156H211.4L211.8 -150H200.2Z" fill="#d6453d" stroke="none"/>
      <rect x="200" y="-170" width="12" height="8" rx="2" fill={beam ? '#ffd84d' : '#5b5d6b'}/>
      <path d="M198 -170L206 -177L214 -170Z" fill="#d6453d"/>
    </g>
  </g>;
}

/** The grid at every 50 steps and its numbers on small tags (every 100 on a compact stage); `fs` is their size in units. */
function Grid({ fs, compact }: { fs: number; compact?: boolean }) {
  const lines = [-200, -150, -100, -50, 50, 100, 150, 200];
  const step = compact ? 100 : 50;
  const tag = (x: number, y: number, n: number) => {
    const w = r1(fs * 0.62 * String(n).length + fs * 0.7);
    return <g key={`${x} ${y}`}>
      <rect className="sprite-stage-tag" x={r1(x - w / 2)} y={r1(y - fs * 0.72)} width={w} height={r1(fs * 1.3)} rx={r1(fs * 0.5)}/>
      <text className="sprite-stage-tick" style={{ fontSize: fs }} x={x} y={r1(y + fs * 0.3)} textAnchor="middle">{n}</text>
    </g>;
  };
  return <g aria-hidden="true">
    <path className="sprite-stage-grid" d={lines.map(n => `M${n} -150V150${Math.abs(n) < 150 ? `M-200 ${n}H200` : ''}`).join('')}/>
    {fs > 0 && lines.filter(n => n % step === 0).map(n => tag(n, fs + 4, n))}
    {fs > 0 && lines.filter(n => n % step === 0 && Math.abs(n) < 150).map(n => tag(r1(-fs * 1.4), -n, n))}
  </g>;
}

/** The desert's labels (ruler numbers, Nana's line, the miss label) in stage units for a stage drawn `width` px wide: at
 *  least 13.5 px on screen (Owner 31 Oct 19:17 item 2), so at most 44 units from 150 px up and 51 on the phone's 128 px
 *  stage (R3); 0 under 100 px. The compact stage keeps 0 under 150 px (its miss label 44, the rest hidden). */
export const labelSize = (width: number) => (width < 100 ? 0 : Math.ceil(13.5 * 2 * W / width));
type Box = { x: number; y: number; w: number; h: number };
const hits = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/** Keep the usual seat when clear; otherwise take the nearest clear seat beside or below the occupied boxes. */
const clearSeat = (box: Box, taken: readonly Box[]): Box => {
  if (!taken.some(other => hits(box, other))) return box;
  const xs = [box.x, -W + 4, W - 4 - box.w, ...taken.flatMap(b => [b.x - box.w - 1, b.x + b.w + 1])];
  const ys = [box.y, -H + 4, H - 4 - box.h, ...taken.flatMap(b => [b.y - box.h - 1, b.y + b.h + 1])];
  return xs.flatMap(x => ys.map(y => ({ ...box, x, y })))
    .filter(b => b.x >= -W + 4 && b.x + b.w <= W - 4 && b.y >= -H + 4 && b.y + b.h <= H - 4 && !taken.some(other => hits(b, other)))
    .sort((a, b) => Math.hypot(a.x - box.x, a.y - box.y) - Math.hypot(b.x - box.x, b.y - box.y))[0] ?? box;
};
// shortcut: label widths from the character count (Thai marks above and below the line take no width), a little generous.
const THAI_MARK = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/;
const textW = (text: string, fs: number) => fs * 0.6 * [...text].filter(c => !THAI_MARK.test(c)).length;
/** Words on one line, or on two when wider than `room` units: cut at " x:", else after a comma, else at the space that
 *  keeps the longer line shortest. */
const wrap2 = (text: string, fs: number, room: number): string[] => {
  const spaces: number[] = [];
  for (let at = text.indexOf(' '); at >= 0; at = text.indexOf(' ', at + 1)) spaces.push(at);
  if (textW(text, fs) <= room || !spaces.length) return [text];
  const longer = (at: number) => Math.max(textW(text.slice(0, at), 1), textW(text.slice(at + 1), 1));
  const cut = text.indexOf(' x:') > 0 ? text.indexOf(' x:') : text.indexOf(', ') > 0 ? text.indexOf(', ') + 1
    : spaces.reduce((best, at) => (longer(at) < longer(best) ? at : best));
  return [text.slice(0, cut), text.slice(cut + 1)];
};
/** Words on as many lines as `room` units need (FIX-U: Nana's line beside the monitors), "x: 50" kept together. */
const wrapTo = (text: string, fs: number, room: number) => text.split(' ')
  .reduce<string[]>((words, word) => (words.at(-1)?.endsWith(':') ? [...words.slice(0, -1), `${words.at(-1)} ${word}`] : [...words, word]), [])
  .reduce<string[]>((lines, word) => (lines.length && textW(`${lines.at(-1)} ${word}`, fs) <= room
    ? [...lines.slice(0, -1), `${lines.at(-1)} ${word}`] : [...lines, word]), []);
/** A label on a light tag with dark words (over 7:1), one or two lines `gap` apart, its box in stage units. */
function Tag({ box, lines, fs, gap = 1.2, tone = 'sand', ...data }: { box: Box; lines: string[]; fs: number; gap?: number; tone?: 'sand' | 'miss' | 'lit'; [data: `data-${string}`]: string | number | undefined }) {
  const miss = tone === 'miss', lit = tone === 'lit';
  return <g {...data}>
    <rect x={r1(box.x)} y={r1(box.y)} width={r1(box.w)} height={r1(box.h)} rx={r1(fs * 0.45)} fill={miss ? '#fff4f1' : lit ? '#ffe7a6' : '#fffaf0'}
      stroke={miss ? '#c0392b' : lit ? '#b5462a' : '#8a6a3c'} strokeWidth={lit ? 2.5 : 1.5}/>
    {lines.map((text, i) => <text key={i} x={r1(box.x + box.w / 2)} y={r1(box.y + fs * (1.12 + gap * i))} textAnchor="middle" style={{ fontSize: fs }}
      fontFamily="system-ui,sans-serif" fontWeight="700" fill={miss ? '#9a2a14' : '#3a2a14'}>{text}</text>)}
  </g>;
}
const tagBox = (lines: string[], fs: number, x = 0, y = 0, gap = 1.2): Box =>
  ({ x, y, w: Math.max(...lines.map(text => textW(text, fs))) + fs * 0.9, h: fs * (1.6 + gap * (lines.length - 1)) });
/** The Scratch monitors CodeTask lays over the stage (`.pc-game > ul > li`, FIX-U), only those over the stage, in stage
 *  units and 4 px wider on every side, so no label comes within 4 px of one. */
const MONITOR_GAP = 4;
const monitorBoxes = (stage: SVGSVGElement, list: Element): Box[] => {
  const r = stage.getBoundingClientRect(), cw = stage.clientWidth || r.width, ch = stage.clientHeight || r.height;
  const s = Math.min(cw / (2 * W), ch / (2 * H));
  if (!s) return [];
  // The drawn stage inside the border (the viewBox keeps 4:3 and sits in the middle).
  const left = r.left + stage.clientLeft + (cw - 2 * W * s) / 2, top = r.top + stage.clientTop + (ch - 2 * H * s) / 2;
  const gap = MONITOR_GAP / s + 0.1;
  return [...list.querySelectorAll(':scope > li')].map(li => li.getBoundingClientRect())
    .filter(m => m.width > 0 && m.height > 0 && m.left < left + 2 * W * s && m.right > left && m.top < top + 2 * H * s && m.bottom > top)
    .map(m => ({ x: r1((m.left - left) / s - W - gap), y: r1((m.top - top) / s - H - gap), w: r1(m.width / s + 2 * gap), h: r1(m.height / s + 2 * gap) }));
};
/** The phone clue's line in px (PHONE-06): two lines and the border end 34 px down, 5 px above Pong's knobs. */
const CLUE_LINE = 14;
const monitorList = (stage: SVGSVGElement | null) => stage?.closest('.pc-game')?.querySelector(':scope > ul') ?? null;
const sameBoxes = (a: readonly Box[], b: readonly Box[]) => JSON.stringify(a) === JSON.stringify(b);
/** Pong's bubble on a desert stage under 347 px (R3, FIX-T): the words at the labels' size (two lines when one is too wide,
 *  smaller only if a line still does not fit), right above Pong with its tail on Pong's head. away: the oasis' side
 *  (1 east, -1 west), so the bubble ends at the pond's near edge, 10 units from Pong; 0 leans it a little east.
 *  monitors (FIX-U): a bubble that would touch one moves just beside it and its tail leans back to Pong (the third value). */
function smallBubble(text: string, fs: number, sx: number, sy: number, away = 0, monitors: readonly Box[] = []): [Box, ReactElement, boolean] {
  const lines = wrap2(text, fs, 2 * W - 8 - 0.9 * fs);
  const bf = Math.min(fs, Math.floor((2 * W - 8) / (Math.max(...lines.map(line => textW(line, 1))) + 0.9)));
  const w = Math.max(...lines.map(line => textW(line, bf))) + 0.9 * bf, h = bf * (1.6 + 1.1 * (lines.length - 1));
  const tail = 0.4 * bf, r = r1(0.45 * bf), tw = 0.45 * bf;
  const left = away > 0 ? sx + 10 - w : away < 0 ? sx - 10 : sx - 0.3 * w;
  const fit = (at: number) => Math.min(Math.max(at, -W + 4), W - 4 - w), y = Math.max(sy - 36 - tail - h, -H + 4);
  const blocked = (at: number) => monitors.some(m => hits({ x: at, y, w, h: h + tail }, m));
  const beside = blocked(fit(left)) ? monitors.flatMap(m => [fit(m.x + m.w + 1), fit(m.x - w - 1)]).filter(at => !blocked(at))
    .sort((a, b) => Math.abs(a - fit(left)) - Math.abs(b - fit(left)))[0] : undefined;
  const x = beside ?? fit(left), lean = beside === undefined ? 0 : 1.5 * tail;
  const tx = Math.min(Math.max(sx - tw / 2, x + r), x + w - r - tw), tip = Math.min(Math.max(sx, tx - lean), tx + tw + lean);
  const d = `M${r1(x + r)} ${r1(y)}H${r1(x + w - r)}a${r} ${r} 0 0 1 ${r} ${r}V${r1(y + h - r)}a${r} ${r} 0 0 1 ${-r} ${r}` +
    `H${r1(tx + tw)}L${r1(tip)} ${r1(y + h + tail)}L${r1(tx)} ${r1(y + h)}H${r1(x + r)}a${r} ${r} 0 0 1 ${-r} ${-r}V${r1(y + r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
  return [{ x, y, w, h: h + tail }, <g className="sprite-stage-bubble">
    <path d={d}/>
    {lines.map((line, i) => <text key={i} x={r1(x + w / 2)} y={r1(y + bf * (1.12 + 1.1 * i))} textAnchor="middle" style={{ fontSize: bf }}>{line}</text>)}
  </g>, beside !== undefined];
}
/** The oasis' side of a sprite stopped at `sx`: east (1) unless the stage edge or the y ruler is there (-1). */
const pondSide = (sx: number, ruler?: ReturnType<typeof rulerOf>) =>
  (sx + 110 > W - 4 || (ruler?.y && ruler.y.at > sx && ruler.y.at < sx + 116) ? -1 : 1);
/** How far Pong's drawing reaches west and east of its middle, in units: the body (24 and its stroke), the ears inside
 *  that, and the nose (NOSE turned to `direction`, with its stroke). */
const pongReach = (direction: number): [west: number, east: number] => {
  const turn = (direction - 90) * Math.PI / 180;
  const nose = ([[10, -8], [38, -3], [42, 0], [38, 3], [10, 8]] as const).map(([x, y]) => x * Math.cos(turn) - y * Math.sin(turn));
  return [Math.min(-26, Math.min(...nose) - 1), Math.max(26, Math.max(...nose) + 1)];
};
/** The step's wrong stops (scratch3d.ts WRONG_ENDS, keyed by step id) belong to sc1-l1, the lantern lesson: the other
 *  desert lessons (25a) share the step ids fix and write but not those stops. */
const wrongEnds = (step?: string, world?: World) => (!world || world === 'lantern' ? WRONG_ENDS[step ?? ''] ?? [] : []);
/** 25a sc1-l2: the compass in the sand round Pong, in units (its ring, and the four Scratch directions on it). */
const COMPASS_R = 58;
const COMPASS = [[0, '0'], [90, '90'], [180, '180'], [-90, '-90']] as const;
/** A Scratch direction as a screen vector: 0 up, 90 right, 180 down, -90 left. */
const toward = (direction: number): [number, number] => [Math.sin(direction * Math.PI / 180), -Math.cos(direction * Math.PI / 180)];
/** 25a: Pong's tracks along each move of the run, a print every 16 units on alternate sides of the line, at most 160. */
const PRINT_STEP = 16, PRINT_MAX = 160;
const footprints = (walks: readonly (readonly Point[])[]) => {
  const prints: [x: number, y: number, angle: number][] = [];
  let side = 1;
  for (const walk of walks) for (let i = 1; i < walk.length; i++) {
    const [x1, y1] = walk[i - 1], [x2, y2] = walk[i];
    const dx = x2 - x1, dy = y1 - y2, length = Math.hypot(dx, dy);
    if (!length) continue;
    const ux = dx / length, uy = dy / length, angle = r1(Math.atan2(uy, ux) * 180 / Math.PI);
    for (let d = PRINT_STEP / 2; d < length && prints.length < PRINT_MAX; d += PRINT_STEP, side = -side)
      prints.push([r1(x1 + ux * d - uy * 4 * side), r1(-y1 + uy * d + ux * 4 * side), angle]);
  }
  return prints;
};
/** 25a sc1-l3: a glowing stone where each move ended (screen units), in order; one within 14 units of an earlier stone is
 *  left out (Pong back on a stone lights no new one), at most 12. */
const STONE_NEAR = 14, STONE_MAX = 12;
const glowStones = (walks: readonly (readonly Point[])[]) => {
  const stones: Point[] = [];
  for (const walk of walks) for (let i = 1; i < walk.length && stones.length < STONE_MAX; i++) {
    const [x, y] = [walk[i][0], -walk[i][1]];
    if (!stones.some(([sx, sy]) => Math.hypot(sx - x, sy - y) < STONE_NEAR)) stones.push([x, y]);
  }
  return stones;
};
/** 25a sc1-l4: the wooden signposts at camp (scratch3d.ts CAMP), one board per variable, at most 4, each name and value cut
 *  to 12 characters. */
const SIGN_MAX = 4, SIGN_CHARS = 12;
const clip = (text: string) => (text.length > SIGN_CHARS ? `${text.slice(0, SIGN_CHARS - 1)}…` : text);
const FRONDS = [[-24, 8], [24, 8], [-17, -9], [17, -9], [0, -16]] as const;
const palm = (x: number, y: number, h: number, lean: number) => <g key={x}>
  <path d={`M${x} ${y}q${lean * 0.2} ${-h * 0.5} ${lean} ${-h}`} stroke="#8a5a2b" strokeWidth="4" strokeLinecap="round" fill="none"/>
  <path d={FRONDS.map(([dx, dy]) => `M${x + lean} ${y - h}q${dx * 0.5} ${dy - 10} ${dx} ${dy}q${-dx * 0.4} -4 ${-dx} ${-dy}Z`).join('')} fill="#3f8f3a" stroke="#2c6a28" strokeWidth="1"/>
</g>;

/** The 2D desert (sandstorm fix, Owner 31 Oct 19:17), for reduced motion, Lite and every 3D fallback: plain sand, a still
 *  sand band (the storm) over the far side of the track with a clear hole round the sprite, the sand ruler, and the oasis
 *  only once the sprite stopped on the goal (a pond beside it, never under it). A wrong stop gets a red cross and one label
 *  under the sprite. Labels are placed in a fixed order (bubble, miss label, oasis, Nana's line, ruler numbers) and a
 *  ruler number that would touch an earlier one is left out. Nothing here moves, so reduced motion and Lite match.
 *  small: a stage under 150 px (R3), where the miss label may take two lines and Nana's line is the HTML `clue` box,
 *  shown (the third value) only where it touches nothing. monitors (FIX-U): the Scratch monitors over the stage, taken
 *  before everything else; pondAt: the east edge of a bubble moved beside them, which the pond keeps clear of; unit: one
 *  px in stage units; direction: where Pong's nose points. */
function desertParts({ id, state, goal, at, direction, step, fs, miss, nana, bubble, small, clue, monitors, pondAt, unit, world, walks, vars }: {
  id: string; state: OasisState; goal?: Point; at: Point; direction: number; step?: string; fs: number; miss: string; nana: string;
  bubble: Box | null; small: boolean; clue: Box | null; monitors: readonly Box[]; pondAt?: number; unit: number;
  world?: World; walks: readonly (readonly Point[])[]; vars?: Readonly<Record<string, string | number>>;
}): [ground: ReactElement | null, labels: ReactElement, clueShown: boolean] {
  const [sx, sy] = [at[0], -at[1]];
  const lf = fs || 44;
  const taken: Box[] = [...monitors, ...(bubble ? [bubble] : [])];
  const wrong = wrongEnds(step, world);
  // As the 3D desert has them: the storm over the step's stops, the ruler also to a wrong stop.
  const ruler = goal && rulerOf(goal, wrong, state === 'wrong' ? at : undefined), storm = goal && stormOf(goal, wrong);
  // The ruler runs under the miss label, its numbers below it and inside the stage.
  const rulerY = Math.min(Math.max(60, Math.ceil(Math.max(sy, 0) + 46 + 1.6 * lf)), Math.floor(H - 14 - 1.6 * fs));
  let missTag: ReactElement | null = null, nanaTag: ReactElement | null = null, oasis: ReactElement | null = null;
  if (miss) {
    const lines = small ? wrap2(miss, lf, 2 * W - 8 - 0.9 * lf) : [miss], gap = small ? 1.1 : 1.2;
    const under = tagBox(lines, lf, 0, 0, gap);
    under.x = Math.min(Math.max(sx - under.w / 2, -W + 4), W - 4 - under.w); under.y = Math.min(sy + 40, H - 4 - under.h);
    // Under a monitor it takes the nearest clear seat instead (FIX-U).
    const box = monitors.some(m => hits(under, m)) ? clearSeat(under, taken) : under;
    taken.push(box);
    missTag = <Tag box={box} lines={lines} fs={lf} gap={gap} tone="miss" data-miss={miss}/>;
  }
  if (state === 'found') {
    // The pond east of the sprite unless the stage edge or the y ruler is there, a step clear of its ears, and east of a
    // bubble that moved beside the monitors (FIX-U).
    const side = pondSide(sx, ruler), cy = sy - 38;
    const cx = side > 0 && pondAt !== undefined ? Math.min(Math.max(sx + 60, pondAt + 51), W - 52) : sx + 60 * side;
    taken.push({ x: cx - 50, y: cy - 78, w: 100, h: 106 });
    oasis = <g className="sprite-stage-oasis">
      <ellipse cx={cx} cy={cy} rx="50" ry="28" fill="#9cc26b"/>
      {palm(cx + 22 * side, cy - 14, 46, 6 * side)}{palm(cx - 18 * side, cy - 18, 36, -5 * side)}
      <ellipse cx={cx} cy={cy + 4} rx="36" ry="20" fill="#4aa8c9" stroke="#2f7f9f" strokeWidth="2"/>
      <ellipse cx={cx - 8} cy={cy - 2} rx="15" ry="4" fill="#fff" opacity=".5"/>
    </g>;
  }
  // The cross beside Pong's feet, clear of the shadow and of the miss label (D5). On the phone those 12 units are 3 px, so
  // there it is 7 px corner to corner with a 2 px stroke, at Pong's middle on the side away from the nose, 2 px clear of
  // Pong, the labels and the stage's edge (FIX-U D5 at 390 px).
  let cross = { d: `M${sx - 36} ${sy + 20}l12 12m0 -12l-12 12`, stroke: 4 };
  if (state === 'wrong' && small) {
    const size = 7 * unit, stroke = 2 * unit, room = 2 * unit, half = (size + stroke) / 2;
    const [west, east] = pongReach(direction);
    const sides = [sx + west - room - half, sx + east + room + half];
    if (-west > east) sides.reverse();
    const seats = sides.map(cx => ({ cx, box: { x: cx - half - room, y: sy - half - room, w: 2 * (half + room), h: 2 * (half + room) } }))
      .filter(({ box }) => box.x >= -W && box.x + box.w <= W);
    const seat = seats.find(({ box }) => !taken.some(other => hits(box, other))) ?? seats[0];
    if (seat) {
      taken.push(seat.box);
      const a = r1(size);
      cross = { d: `M${r1(seat.cx - a / 2)} ${r1(sy - a / 2)}l${a} ${a}m0 ${-a}l${-a} ${a}`, stroke: r1(stroke) };
    }
  }
  // The clue keeps clear of Pong too (knobs to ears, nose and shadow), and 4 px more on every side (PHONE-06).
  const near = 4 * unit;
  const clueShown = !!clue && ![...taken, { x: sx - 42 - near, y: sy - 35 - near, w: 84 + 2 * near, h: 67 + 2 * near }].some(other => hits(clue, other));
  if (clue && clueShown) taken.push(clue);
  if (nana && fs && !small) {
    const cut = nana.indexOf(' x:');
    const one = textW(nana, fs) + fs * 0.9 > 2 * W - 16 && cut > 0 ? [nana.slice(0, cut), nana.slice(cut + 1)] : [nana];
    const seat = (lines: string[]) => { const box = tagBox(lines, fs, 0, -H + 8); box.x = Math.max(-W + 8, W - 8 - box.w); return box; };
    let lines = one, box = seat(one);
    if (!monitors.length) { if (taken.some(other => hits(box, other))) box.x = -W + 8; }
    else {
      // FIX-U: the top right beside the monitors in one or two lines, else the nearest clear seat (under them), never on
      // Pong or the ruler.
      const avoid = [...taken, { x: sx - 42, y: sy - 35, w: 84, h: 67 }, ...(ruler ? [{ x: -W, y: rulerY - 8, w: 2 * W, h: H - rulerY + 8 }] : [])];
      const clear = (b: Box) => !avoid.some(other => hits(b, other));
      const right = Math.max(-W + 8, ...monitors.filter(m => m.y < 0).map(m => m.x + m.w + 1));
      const options = [one, wrap2(nana, fs, 2 * W - 16 - 0.9 * fs), wrapTo(nana, fs, W - 8 - right - 0.9 * fs)];
      const pick = options.filter(ls => ls.length <= 2).map(ls => [ls, seat(ls)] as const).find(([, b]) => clear(b))
        ?? options.map(ls => [ls, clearSeat(seat(ls), avoid)] as const).find(([, b]) => clear(b));
      if (pick) [lines, box] = pick;
    }
    taken.push(box);
    nanaTag = <Tag box={box} lines={lines} fs={fs} data-nana={nana}/>;
  }
  const labels = <g aria-hidden="true">
    {state === 'wrong' && <path className="sprite-stage-cross" d={cross.d} stroke="#c0392b" strokeWidth={cross.stroke} strokeLinecap="round"/>}
    {missTag}{nanaTag}
  </g>;
  // 25a: the lesson's own marks in the sand, placed after the ruler's numbers (which they never push out).
  const prints = world === 'dock' ? footprints(walks) : [];
  const trail = prints.length > 0 && <g className="sprite-stage-prints" data-prints={prints.length} fill="#b98f55" opacity=".85">
    {prints.map(([x, y, angle], i) => <ellipse key={i} cx={x} cy={y} rx="4.2" ry="2.4" transform={`rotate(${angle} ${x} ${y})`}/>)}
  </g>;
  const pongBox = { x: sx - 42, y: sy - 35, w: 84, h: 67 };
  /** A tag at the first clear seat (centres): inside the stage, off Pong and off every earlier label; null where none is. */
  const seatTag = (lines: string[], seats: readonly (readonly [number, number])[]) => {
    const size = tagBox(lines, fs);
    for (const [cx, cy] of seats) {
      const box = { ...size, x: r1(cx - size.w / 2), y: r1(cy - size.h / 2) };
      const inside = box.x >= -W + 2 && box.x + box.w <= W - 2 && box.y >= -H + 2 && box.y + box.h <= H - 2;
      if (inside && ![...taken, pongBox].some(other => hits(box, other))) { taken.push(box); return box; }
    }
    return null;
  };
  const worldLayer = (numbers: ReactElement[]) => {
    if (world === 'fireflies') {
      // sc1-l4: a wooden signpost at camp, a board for each variable ("d: 90"), stacked up the post from the sand and then
      // below it where the monitors or a label hold the space; none on the phone's small stage.
      const lines = small || !fs || !vars ? [] : Object.entries(vars).slice(0, SIGN_MAX).map(([name, value]) => `${clip(name)}: ${clip(String(value))}`);
      if (!lines.length) return null;
      const widest = Math.max(...lines.map(line => tagBox([line], fs).w));
      const postX = r1(Math.min(Math.max(CAMP[0], -W + 6 + widest / 2), W - 6 - widest / 2)), foot = -CAMP[1] + 26;
      const { h } = tagBox(['d'], fs), rows = Array.from({ length: 2 * SIGN_MAX + 2 }, (_, k) => k);
      const seats = [...rows.map(k => foot - 12 - h / 2 - k * (h + 6)), ...rows.map(k => foot + 10 + h / 2 + k * (h + 6))].map(y => [postX, r1(y)] as const);
      // Seated last first, so the first variable reads at the top of the post.
      const boards = [...lines].reverse().flatMap(line => { const box = seatTag([line], seats); return box ? [{ line, box }] : []; }).reverse();
      if (!boards.length) return null;
      const top = Math.min(...boards.map(b => b.box.y)) - 4, bottom = Math.max(foot, ...boards.map(b => b.box.y + b.box.h));
      return <>
        <g className="sprite-stage-signs" data-signs={boards.length}>
          <path d={`M${postX} ${r1(top)}V${r1(bottom)}`} stroke="#7a5230" strokeWidth="5" strokeLinecap="round"/>
          <ellipse cx={postX} cy={foot} rx="12" ry="3.5" fill="#000" opacity=".18"/>
          {boards.map(({ line, box }) => <g key={line} data-sign={line}>
            <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="3" fill="#ecc98e" stroke="#7a5230" strokeWidth="2"/>
            <path d={`M${r1(box.x + 4)} ${r1(box.y + box.h - 4)}H${r1(box.x + box.w - 4)}`} stroke="#c9a46a" strokeWidth="1.2"/>
            <text x={r1(box.x + box.w / 2)} y={r1(box.y + box.h / 2 + fs * 0.36)} textAnchor="middle" fontSize={fs} fontFamily="system-ui,sans-serif" fontWeight="700" fill="#2b1d12">{line}</text>
          </g>)}
        </g>
        {numbers}
      </>;
    }
    if (world === 'path') {
      // sc1-l3: a glowing stone where each move ended, its number (1, 2, 3 ...) beside it: up right, up left, down right,
      // down left, else just past Pong where the stone is under him; none on the phone's small stage.
      const stones = glowStones(walks);
      if (!stones.length) return null;
      const tags = small || !fs ? [] : stones.flatMap(([x, y], i) => {
        const text = String(i + 1), { w, h } = tagBox([text], fs);
        const box = seatTag([text], [[x + 12 + w / 2, y - 10 - h / 2], [x - 12 - w / 2, y - 10 - h / 2], [x + 12 + w / 2, y + 10 + h / 2],
          [x - 12 - w / 2, y + 10 + h / 2], [sx + 46 + w / 2, y], [sx - 46 - w / 2, y], [x, sy - 39 - h / 2], [x, sy + 36 + h / 2]]);
        return box ? [<Tag key={text} box={box} lines={[text]} fs={fs} data-stone={i + 1}/>] : [];
      });
      return <>
        <g className="sprite-stage-stones" data-stones={stones.length}>
          {stones.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}>
            <circle r="22" fill={`url(#${id}g)`}/>
            <ellipse cy="2" rx="9" ry="6.5" fill="#fff1b8" stroke="#a8741f" strokeWidth="2"/>
            <ellipse cx="-3" cy="0" rx="3.5" ry="1.8" fill="#fff" opacity=".8"/>
          </g>)}
        </g>
        {numbers}{tags}
      </>;
    }
    if (world !== 'dock') return null;
    // sc1-l2: the compass under Pong (0 up, 90 right, 180 down, -90 left), its needle along Pong's direction; each
    // direction's number on the ring, moved out along it until clear of Pong, the stage's edge and every earlier label.
    const point = (direction: number, r: number) => { const [vx, vy] = toward(direction); return [r1(sx + vx * r), r1(sy + vy * r)] as const; };
    const turn = (d: number) => ((d % 360) + 540) % 360 - 180;
    const tags = small || !fs ? [] : COMPASS.flatMap(([mark, text]) => {
      // The number Pong faces sits beyond the needle's tip, or beside the tip where a ruler number holds that spot.
      const size = tagBox([text], fs), [ax, ay] = toward(mark);
      const facing = turn(mark) === turn(direction);
      const from = facing ? COMPASS_R + 14 + Math.abs(ax) * size.w / 2 + Math.abs(ay) * size.h / 2 : COMPASS_R;
      const seats = [from, from + 10, from + 20, from + 30].map(r => point(mark, r));
      if (facing) {
        const [tx, ty] = point(mark, COMPASS_R + 6), side = Math.abs(ay) * size.w / 2 + Math.abs(ax) * size.h / 2 + 12;
        seats.push([r1(tx - ay * side), r1(ty + ax * side)], [r1(tx + ay * side), r1(ty - ax * side)]);
      }
      const box = seatTag([text], seats);
      return box ? [<Tag key={text} box={box} lines={[text]} fs={fs} tone={facing ? 'lit' : 'sand'} data-compass={mark} data-facing={facing || undefined}/>] : [];
    });
    const [tipX, tipY] = point(direction, COMPASS_R + 12), [baseX, baseY] = point(direction, COMPASS_R - 4), [vx, vy] = toward(direction);
    const [fromX, fromY] = point(direction, 46);
    return <>
      <g className="sprite-stage-compass" data-direction={direction}>
        <circle cx={sx} cy={sy} r={COMPASS_R} fill="none" stroke="#8a6a3c" strokeWidth="2" strokeDasharray="7 5" opacity=".8"/>
        <path d={COMPASS.map(([d]) => { const [x1, y1] = point(d, COMPASS_R - 7), [x2, y2] = point(d, COMPASS_R + 7); return `M${x1} ${y1}L${x2} ${y2}`; }).join('')}
          stroke="#6b4f2a" strokeWidth="3" strokeLinecap="round"/>
        <path d={`M${fromX} ${fromY}L${baseX} ${baseY}`} stroke="#b5462a" strokeWidth="3" strokeLinecap="round"/>
        <path d={`M${tipX} ${tipY}L${r1(baseX - vy * 8)} ${r1(baseY + vx * 8)}L${r1(baseX + vy * 8)} ${r1(baseY - vx * 8)}Z`} fill="#b5462a" stroke="#6b2414" strokeWidth="1.5" strokeLinejoin="round"/>
      </g>
      {numbers}{tags}
    </>;
  };
  if (!goal || !ruler || !storm) {
    const marks = worldLayer([]);
    return [marks || trail ? <g aria-hidden="true">{trail}{marks}</g> : null, labels, clueShown];
  }
  const steps = (from: number, to: number) => Array.from({ length: Math.floor((to - from) / RULER_TICK) + 1 }, (_, i) => from + i * RULER_TICK);
  const numbers: ReactElement[] = [], row1: Box[] = [], row2: [n: number, y: number][] = [];
  const tag = (key: string, n: number, box: Box) => {
    taken.push(box);
    numbers.push(<Tag key={key} box={box} lines={[String(n)]} fs={fs} data-ruler={n}/>);
  };
  const place = (key: string, n: number, box: Box) => { if (!taken.some(other => hits(box, other))) tag(key, n, box); };
  // The goal's number first, then the rest.
  const order = (list: number[]) => [goal[0], goal[1], ...list].filter((n, i, all) => list.includes(n) && all.indexOf(n) === i);
  if (fs) for (const n of order(ruler.x.numbers)) {
    const box = tagBox([String(n)], fs, 0, rulerY + 12);
    box.x = Math.min(Math.max(n - box.w / 2, -W + 2), W - 2 - box.w);
    if (!taken.some(other => hits(box, other))) { row1.push(box); tag(`x${n}`, n, box); continue; }
    // FIX-U: a number that would touch one takes a second row under the first where that fits (the 768 tablet's "100", as
    // the 3D stage has it), joined to its tick; the phone has no room for one.
    const below = { ...box, y: box.y + box.h + 2 };
    if (below.y + below.h > H - 2 || taken.some(other => hits(below, other))) continue;
    row2.push([n, below.y]);
    tag(`x${n}`, n, below);
  }
  // A second-row number's line from its tick, unless a first-row tag is in the way.
  const leaders = row2.filter(([n]) => !row1.some(b => b.x <= n && n <= b.x + b.w)).map(([n, y]) => `M${n} ${rulerY + 9}V${r1(y)}`).join('');
  if (fs && ruler.y) for (const n of order(ruler.y.numbers)) {
    const box = tagBox([String(n)], fs, ruler.y.at + 12);
    box.y = Math.min(Math.max(-n - box.h / 2, -H + 2), H - 2 - box.h);
    place(`y${n}`, n, box);
  }
  const w = storm.maxX - storm.minX, top = -storm.maxY, h = storm.maxY - storm.minY;
  const ground = <g aria-hidden="true">
    <defs>
      <linearGradient id={`${id}d`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#d9b06a" stopOpacity="0"/><stop offset=".14" stopColor="#d9b06a" stopOpacity=".86"/><stop offset="1" stopColor="#cf9f55" stopOpacity=".9"/></linearGradient>
      <mask id={`${id}m`}><rect x={-W} y={-H} width={2 * W} height={2 * H} fill="#fff"/><circle cx={sx} cy={sy} r="44" fill="#000" opacity=".5"/><circle cx={sx} cy={sy} r="34" fill="#000"/></mask>
    </defs>
    {state !== 'found' && <g className="sprite-stage-storm" mask={`url(#${id}m)`}>
      <rect x={storm.minX} y={top} width={w} height={h} rx="18" fill={`url(#${id}d)`}/>
      <path d={[0.2, 0.4, 0.6, 0.8].map(f => `M${storm.minX + 12} ${r1(top + f * h)}q${r1(w / 4)} -6 ${r1(w / 2 - 12)} 0t${r1(w / 2 - 12)} 0`).join('')}
        stroke="#f6e3b8" strokeWidth="3" strokeLinecap="round" strokeDasharray="22 12" fill="none" opacity=".75"/>
    </g>}
    <g className="sprite-stage-ruler" stroke="#5a4630" strokeLinecap="round" fill="none">
      <path strokeWidth="2.5" d={`M${ruler.x.from} ${rulerY}H${ruler.x.to}`}/>
      <path strokeWidth="1.5" d={steps(ruler.x.from, ruler.x.to).map(x => `M${x} ${rulerY}v${ruler.x.numbers.includes(x) || !(x % 50) ? 9 : 5}`).join('')}/>
      {leaders && <path strokeWidth="1.5" d={leaders}/>}
      {ruler.y && <><path strokeWidth="2.5" d={`M${ruler.y.at} ${-ruler.y.from}V${-ruler.y.to}`}/>
        <path strokeWidth="1.5" d={steps(ruler.y.from, ruler.y.to).map(y => `M${ruler.y!.at} ${-y}h${ruler.y!.numbers.includes(y) ? 9 : 5}`).join('')}/></>}
    </g>
    {trail}
    {worldLayer(numbers) ?? numbers}
    {oasis}
  </g>;
  return [ground, labels, clueShown];
}

/** Where every run starts (sprite.ts runSprite): the desert's quiet first look shows Pong here (m1). */
const START: Pick<SpriteRun, 'sprite' | 'strokes'> & { walks: readonly (readonly Point[])[] } =
  { sprite: { x: 0, y: 0, direction: 90, saying: '' }, strokes: [], walks: [] };

/** goal (HKICO M5): where the case wants the sprite to stop, drawn as a faint dashed outline until the sprite stands on it
 *  (and again after a Check that did not pass). cheer: the Check passed. mood: the sprite's face and move (CodeTask picks
 *  it; without one, proud on a pass, else ready). notYet: a Check did not pass, so the sprite's line is hidden and the
 *  outline shows where it should end. done: the step is solved (now or before), which keeps the lantern lit and hides the
 *  firefly count (Owner Q-M5-1 b). world: the lesson's small world: the goal is a lantern post or a dock, the sprite's
 *  walks lay a lit path, or the step's fireflies (world.ts) light up as its walks pass them. compact: the small live stage
 *  in the Code view, with every second number. quiet: the sprite's line waits for the child's own Run (Owner 31 Oct c0b:
 *  the fix step's run on open plays without it; the desert then shows Pong where every run starts, m1). size: the stage's
 *  drawn width in px until it is measured (server render and tests). monitors (FIX-U): the Scratch monitors' boxes in px
 *  from the drawn stage's top left (tests); without them the desert measures the ones CodeTask lays over it. Scenery
 *  never changes a Check. */
export function SpriteStage({ run, label, goal, cheer, done, world, step, locale = 'en', mood, notYet, compact, quiet, ended, desert, size, monitors, vars }: {
  run: Pick<SpriteRun, 'sprite' | 'strokes'> & { walks?: readonly (readonly Point[])[] }; label: string;
  goal?: Pick<Sprite, 'x' | 'y' | 'direction'>; cheer?: boolean; done?: boolean; world?: World; step?: string; locale?: Locale;
  mood?: Mood; notYet?: boolean; compact?: boolean; quiet?: boolean; ended?: boolean; desert?: boolean; size?: number;
  monitors?: readonly { x: number; y: number; w: number; h: number }[];
  /** 25a sc1-l4: the run's variables (name to value), shown on the camp's signposts in the 2D desert's fireflies world. */
  vars?: Readonly<Record<string, string | number>>;
}) {
  const shown = desert && quiet ? START : run;
  const { sprite, strokes, walks = [] } = shown;
  const t = copy[locale];
  const id = useId().replace(/[^\w-]/g, '');
  const svg = useRef<SVGSVGElement>(null);
  const [px, setPx] = useState(size ?? 240);
  useEffect(() => {
    const box = svg.current;
    if (!(world || desert) || !box || typeof ResizeObserver === 'undefined') return;
    const fit = () => { const { width } = box.getBoundingClientRect(); if (width) setPx(width); };
    const watch = new ResizeObserver(fit); watch.observe(box); fit();
    return () => watch.disconnect();
  }, [world, desert]);
  // FIX-U: the monitors over the desert, measured after every render (their values change their widths) and whenever they
  // wrap to a new size.
  const [seen, setSeen] = useState<Box[]>([]);
  useEffect(() => {
    if (!desert || !svg.current) return;
    const list = monitorList(svg.current), next = list ? monitorBoxes(svg.current, list) : [];
    setSeen(old => (sameBoxes(old, next) ? old : next));
  });
  useEffect(() => {
    const list = monitorList(svg.current);
    if (!desert || !list || typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(() => {
      const next = svg.current ? monitorBoxes(svg.current, list) : [];
      setSeen(old => (sameBoxes(old, next) ? old : next));
    });
    watch.observe(list);
    return () => watch.disconnect();
  }, [desert]);
  // small: the phone's 2D desert, 128 px wide in Lite and with reduced motion (R3), where every label keeps 13 px.
  const small = !!desert && !compact && px >= 100 && px < 150;
  const tick = tickSize(px), fs = small || px >= 150 ? labelSize(px) : 0;
  const face = mood ?? (cheer ? 'proud' : 'ready');
  const pass = !!(done || cheer);
  // desert: the HKICO Scratch desert in 2D (sandstorm fix), which keeps none of the coast.
  const flies = world === 'fireflies' && !desert ? FIREFLIES[step ?? ''] ?? [] : [];
  const lit = collected(flies, walks);
  const got = lit.filter(Boolean).length;
  const bumps = world && !desert ? bumped(walks) : [];
  const marker = world === 'lantern' || world === 'dock';
  // The coast at dusk where the lesson's light matters: the fireflies' night, the lantern's until it lights.
  const dusk = desert ? 0 : world === 'fireflies' ? 0.5 : world === 'lantern' ? (pass ? 0.1 : 0.42) : 0;
  const line = (points: readonly Point[]) => points.map(([x, y]) => `${x},${-y}`).join(' ');
  // Screen y points down, the stage's points up.
  const sx = sprite.x, sy = -sprite.y;
  const onGoal = goal && goal.x === sprite.x && goal.y === sprite.y;
  // The monitors as stage boxes 4 px wider on every side: the given px boxes, else the measured ones (FIX-U).
  const unit = 2 * W / px, gap = MONITOR_GAP * unit + 0.1;
  const blocked: readonly Box[] = !desert ? [] : monitors
    ? monitors.map(m => ({ x: r1(m.x * unit - W - gap), y: r1(m.y * unit - H - gap), w: r1(m.w * unit + 2 * gap), h: r1(m.h * unit + 2 * gap) }))
    : seen;
  // shortcut: bubble width from the character count (no text measuring), fine for the short lines lessons say.
  const bubble = notYet || quiet ? '' : sprite.saying.slice(0, 40); const bw = 26 + bubble.length * 10;
  const bx = Math.min(Math.max(sx + 22, -W + 16), W - bw - 16), above = Math.min(Math.max(sy - 76, -H + 4), H - 50);
  // A bubble under a monitor drops just below it (FIX-U).
  const over = blocked.filter(m => hits({ x: bx - 12, y: above, w: bw + 24, h: 46 }, m));
  const by = over.length ? Math.min(Math.max(...over.map(m => m.y + m.h)) + 1, H - 50) : above;
  // The desert's oasis as the 3D stage has it (scratch3d.ts), Nana's line and the one label under a wrong stop.
  const goalAt: Point | undefined = goal && [goal.x, goal.y], end: Point = [sprite.x, sprite.y];
  const state = oasisState({ goal, at: sprite, pass, notYet, ended: !!ended && !quiet });
  const nana = desert ? nanaLine(state, goalAt, end, locale, notYet) : '';
  const miss = desert && goalAt && state === 'wrong' ? missLabel(goalAt, end, locale) : '';
  // FIX-T: up to 346 px (the 768 tablet's 277 px stage) the plain bubble's 18 units are under 13 px on screen, so Pong's
  // bubble takes the labels' size there too, and on the goal it keeps to the side away from the oasis.
  const sized = small || (!!desert && !compact && px >= 150 && 18 * px < 13 * 2 * W);
  const away = sized && !small && state === 'found' && goalAt ? pondSide(sx, rulerOf(goalAt, wrongEnds(step, world))) : 0;
  const [talkBox, talk, shifted] = sized && bubble ? smallBubble(bubble, fs, sx, sy, away, blocked)
    : [bubble ? { x: bx - 12, y: by, w: bw + 24, h: 46 } : null, null, false];
  // On a small stage Nana's line is an HTML clue on the top left at 13 px (blocks.css .sprite-stage-clue): its box in stage
  // units from the same width shortcut, 6 px padding and 2 px border a side, 14 px a line (set on the clue itself, since
  // the player's own line height would win over blocks.css; PHONE-06).
  const clueLines = small && nana ? wrap2(nana, 13, px - 20) : [];
  const clue = clueLines.length
    ? { x: -W + 2 * unit, y: -H + 2 * unit, w: Math.min(px - 4, Math.max(...clueLines.map(line => textW(line, 13))) + 16) * unit, h: (clueLines.length * CLUE_LINE + 4) * unit }
    : null;
  const [ground, labels, clueShown] = desert
    ? desertParts({ id, state, goal: goalAt, at: end, direction: sprite.direction, step, fs, miss, nana, bubble: talkBox, small, clue, monitors: blocked, unit, world, walks, vars: quiet ? undefined : vars,
      pondAt: shifted && away > 0 && talkBox ? talkBox.x + talkBox.w : undefined })
    : [null, null, false];
  // The firefly count as a Scratch monitor in the bottom left; shortcut: widths from the character count.
  const cf = Math.max(16, tick), count = `${got} / ${flies.length}`;
  const lw = r1(cf * 0.56 * t.chip.length), cw = r1(cf * 0.62 * count.length + cf * 0.8), ch = r1(cf * 1.6);
  return (
    <figure className="sprite-stage" translate="no" dir="ltr" data-cheer={cheer || undefined} data-world={world}
      data-dusk={dusk > 0.3 || undefined} data-mood={face} data-pass={pass || undefined} data-compact={compact || undefined} data-bump={bumps.length > 0 || undefined}
      data-oasis={desert ? state : undefined} style={small ? { position: 'relative' } : undefined}>
      <svg ref={svg} viewBox={`${-W} ${-H} ${2 * W} ${2 * H}`} aria-hidden="true" lang="en">
        <defs>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f4e2bb"/><stop offset="1" stopColor="#ecd29e"/></linearGradient>
          <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6fc4d7"/><stop offset="1" stopColor="#2a78a0"/></linearGradient>
          <radialGradient id={`${id}g`}><stop offset="0" stopColor="#ffe9a3" stopOpacity=".95"/><stop offset=".45" stopColor="#ffd25a" stopOpacity=".45"/><stop offset="1" stopColor="#ffd25a" stopOpacity="0"/></radialGradient>
          <linearGradient id={`${id}b`} x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff3b0" stopOpacity=".75"/><stop offset="1" stopColor="#fff3b0" stopOpacity="0"/></linearGradient>
          {/* Own id "k": the storm patch already uses "d" for its sand gradient (Relief l4 read). */}
          {desert && world === 'fireflies' && <linearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c2a7a" stopOpacity=".5"/>
            <stop offset=".5" stopColor="#b04a86" stopOpacity=".2"/><stop offset="1" stopColor="#ff9a4d" stopOpacity=".16"/></linearGradient>}
        </defs>
        <rect className="sprite-stage-floor" x={-W} y={-H} width={2 * W} height={2 * H}/>
        {desert && <rect x={-W} y={-H} width={2 * W} height={2 * H} fill={`url(#${id}s)`}/>}
        {/* 25a sc1-l4: dusk over the sand, deep blue sky fading to a warm glow low down; the labels keep their own boards. */}
        {desert && world === 'fireflies' && <rect className="sprite-stage-dusk-sand" x={-W} y={-H} width={2 * W} height={2 * H} fill={`url(#${id}k)`}/>}
        {world && !desert && <Scenery id={id} beam={world === 'lantern' && pass} bumps={bumps}/>}
        {dusk > 0 && <rect className="sprite-stage-dusk" x={-W} y={-H} width={2 * W} height={2 * H} fill="#1b2350" opacity={dusk}/>}
        {!desert && (world ? <Grid fs={tick} compact={compact}/> : <path className="sprite-stage-axis" d={`M${-W} 0H${W}M0 ${-H}V${H}`}/>)}
        {(world || desert) && <path className="sprite-stage-axis" d="M-200 0H200M0 -150V150"/>}
        {ground}
        {world === 'path' && !desert && walks.map((walk, index) => walk.length > 1 && <g key={index}>
          <polyline className="sprite-stage-walk" points={line(walk)}/><polyline className="sprite-stage-trail" points={line(walk)}/>
        </g>)}
        {flies.map(([x, y], i) => <g key={i} className="sprite-stage-fly" data-lit={lit[i] || undefined} transform={`translate(${x} ${-y})`}>
          {lit[i]
            ? <g className="sprite-stage-rise"><circle r="20" fill={`url(#${id}g)`}/><ellipse cx="-4" cy="-4" rx="4" ry="2.5" fill="#fff" opacity=".7"/>
              <ellipse cx="4" cy="-4" rx="4" ry="2.5" fill="#fff" opacity=".7"/><circle r="5" fill="#fff4a8"/>
              <path className="sprite-stage-sparkle" d={spark(12, -13, 6)} fill="#ffd23f" stroke="#a86a00" strokeWidth="1.2" strokeLinejoin="round"/></g>
            : <><circle r="9" fill="none" stroke="#efe6b4" strokeWidth="1.5" strokeDasharray="2 3" opacity=".75"/><circle r="4" fill="#77744f"/></>}
        </g>)}
        {goal && world === 'lantern' && !desert && <g transform={`translate(${goal.x + 40} ${-goal.y})`}>
          <g className="sprite-stage-lantern" data-lit={pass || undefined}>
            {pass && <circle cy="-26" r="80" fill={`url(#${id}g)`}/>}
            <path d="M0 24V-16" stroke="#4a3322" strokeWidth="5" strokeLinecap="round"/><path d="M0 -16h-10" stroke="#4a3322" strokeWidth="3"/>
            <rect x="-21" y="-38" width="22" height="26" rx="6"/><path d="M-24 -38h28l-6 -7h-16Z" fill="#2b1d12"/>
            {pass && <circle cx="-10" cy="-25" r="5" fill="#fff6c8"/>}
          </g>
        </g>}
        {goal && world === 'dock' && !desert && <g className="sprite-stage-dock" transform={`translate(${goal.x} ${-goal.y})`}>
          <rect x="-34" y="-20" width="68" height="46" rx="4" fill="#c99157" stroke="#7a5230" strokeWidth="2"/>
          <path d="M-34 -10.8H34M-34 -1.6H34M-34 7.6H34M-34 16.8H34" stroke="#9a6a3c" strokeWidth="1.5"/>
          <path d="M-44 34q24 12 48 0l-6 -9h-36Z" fill="#e4572e" stroke="#7a2e18" strokeWidth="2"/>
          <path d="M-22 25V5L-8 22Z" fill="#fffaf0" stroke="#7a5230" strokeWidth="1.5"/>
          <path d="M30 24V-40" stroke="#5a3a20" strokeWidth="3.5" strokeLinecap="round"/>
          <path className={pass ? 'sprite-stage-rise' : undefined} d={`M31 ${pass ? -40 : 4}l22 7l-22 7Z`} fill="#2e7fd1" stroke="#18406b" strokeWidth="1.5"/>
        </g>}
        {goal && (notYet || !onGoal) && !desert && <g className="sprite-stage-goal" transform={`translate(${goal.x} ${-goal.y})`}>
          {!marker && <path className="sprite-stage-flag" d="M0 -24V-58L22 -50L0 -42"/>}
          <path d={NOSE} transform={`rotate(${goal.direction - 90})`}/><circle r="24"/>
        </g>}
        {strokes.map((stroke, index) => <polyline key={index} className="sprite-stage-pen" points={line(stroke)}/>)}
        <g transform={`translate(${sx} ${sy})`}>
          <ellipse cx="2" cy="27" rx="20" ry="5" fill="#000" opacity=".2"/>
          <g className={`sprite-stage-me sprite-stage-${face}`}>
            {/* Harbour crane boom pointer in sprite direction */}
            <g transform={`rotate(${sprite.direction - 90})`} className="sprite-stage-crane-arm">
              <path className="sprite-stage-nose" d={NOSE}/>
              <circle cx="38" cy="0" r="2.5" fill="#f8fafc" stroke="#b45309" strokeWidth="1.2"/>
              <path d="M18 -5L22 5M26 -3L30 3" stroke="#b45309" strokeWidth="1.2" strokeLinecap="round"/>
            </g>
            {/* Giraffe ossicones (horns) on top */}
            <g className="sprite-stage-horns">
              <path d="M-7 -18L-8 -30M7 -18L8 -30" className="sprite-stage-horn"/>
              <circle cx="-8" cy="-31" r="3.2" className="sprite-stage-horn-knob"/>
              <circle cx="8" cy="-31" r="3.2" className="sprite-stage-horn-knob"/>
            </g>
            {/* Giraffe perked ears */}
            <g className="sprite-stage-ears">
              <path d="M-17 -14C-27 -25 -25 -29 -17 -24C-13 -20 -13 -16 -15 -14Z" className="sprite-stage-ear"/>
              <path d="M-17 -16C-23 -23 -22 -26 -17 -22" stroke="#fed7aa" strokeWidth="2" strokeLinecap="round" fill="none"/>
              <path d="M17 -14C27 -25 25 -29 17 -24C13 -20 13 -16 15 -14Z" className="sprite-stage-ear"/>
              <path d="M17 -16C23 -23 22 -26 17 -22" stroke="#fed7aa" strokeWidth="2" strokeLinecap="round" fill="none"/>
            </g>
            {/* Giraffe head/body */}
            <circle className="sprite-stage-body" r="24"/>
            {/* Giraffe spots */}
            <g className="sprite-stage-spots">
              <path d="M-5 -13C-2 -16 2 -15 3 -12C4 -9 -1 -8 -4 -10Z" fill="#b45309" opacity=".85"/>
              <path d="M-18 -5C-16 -10 -11 -9 -12 -4C-13 0 -17 0 -18 -5Z" fill="#b45309" opacity=".85"/>
              <path d="M17 -7C18 -11 13 -11 12 -6C11 -2 16 -3 17 -7Z" fill="#b45309" opacity=".85"/>
              <path d="M-14 11C-13 7 -8 7 -9 12C-10 16 -15 15 -14 11Z" fill="#b45309" opacity=".85"/>
            </g>
            {/* Harbour crane helper bandana / safety collar */}
            <g className="sprite-stage-bandana">
              <path d="M-18 15C-10 23 10 23 18 15L16 22C8 28 -8 28 -16 22Z" fill="#0284c7" stroke="#0369a1" strokeWidth="1.5"/>
              <path d="M-14 18C-7 24 7 24 14 18" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none"/>
              <circle cx="0" cy="22" r="2.8" fill="#f59e0b" stroke="#b45309" strokeWidth="1"/>
            </g>
            {/* Giraffe muzzle */}
            <ellipse cx="0" cy="6" rx="13" ry="9" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.4"/>
            <ellipse cx="-4" cy="4.5" rx="1.4" ry="1" fill="#78350f"/>
            <ellipse cx="4" cy="4.5" rx="1.4" ry="1" fill="#78350f"/>
            <ellipse cx="-7" cy="-12" rx="7" ry="4" fill="#fff" opacity=".35"/>
            <g className="sprite-stage-face">{FACE[face]}</g>
            {face === 'proud' && <g fill="#ff9db0"><ellipse cx="-14" cy="4" rx="3.5" ry="2"/><ellipse cx="14" cy="4" rx="3.5" ry="2"/></g>}
            {face === 'cheering' && <path d={spark(-34, -26, 7) + spark(34, -30, 6) + spark(-38, 6, 5)} fill="#ffd23f" stroke="#a86a00" strokeWidth="1.2" strokeLinejoin="round"/>}
            {face === 'puzzled' && <g transform="translate(26 -34)"><circle r="12" fill="#fff" stroke="#d97706" strokeWidth="2.5"/>
              <text className="sprite-stage-ask" y="6" textAnchor="middle">?</text></g>}
          </g>
          {/* Card 2: Lite's finish, the star the sprite reached (blocks.css shows it in Lite only). */}
          {pass && onGoal && !desert && <path className="sprite-stage-winstar" d={spark(0, -58, 12)} fill="#ffd23f" stroke="#a86a00" strokeWidth="1.5" strokeLinejoin="round"/>}
        </g>
        {talk ?? (bubble && <g className="sprite-stage-bubble">
          <path d={`M${bx} ${by}h${bw}a12 12 0 0 1 12 12v10a12 12 0 0 1 -12 12h${-bw + 20}l-14 12l2 -12h-8a12 12 0 0 1 -12 -12v-10a12 12 0 0 1 12 -12Z`}/>
          <text x={bx + bw / 2 + 6} y={by + 23} textAnchor="middle">{bubble}</text>
        </g>)}
        {labels}
        {flies.length > 0 && !done && !compact && <g className="sprite-stage-count" transform={`translate(${-W + 8} ${r1(H - 8 - ch)})`}>
          <rect width={r1(cf * 0.9 + lw + cw)} height={ch} rx="6"/>
          <text x={r1(cf * 0.5)} y={r1(ch * 0.68)} style={{ fontSize: cf }} lang={locale}>{t.chip}</text>
          <rect className="sprite-stage-count-value" x={r1(cf * 0.6 + lw)} y="3" width={cw} height={r1(ch - 6)} rx="4"/>
          <text className="sprite-stage-count-value" x={r1(cf * 0.6 + lw + cw / 2)} y={r1(ch * 0.68)} style={{ fontSize: cf }} textAnchor="middle">{count}</text>
        </g>}
      </svg>
      {clueShown && <p className="sprite-stage-clue" data-clue={nana} aria-hidden="true" lang={locale} style={{ lineHeight: `${CLUE_LINE}px` }}>
        {clueLines.map(line => <span key={line} style={{ display: 'block', height: CLUE_LINE, lineHeight: `${CLUE_LINE}px`, whiteSpace: 'nowrap' }}>{line}</span>)}
      </p>}
      <figcaption className="trace-sr" lang={locale}>{label}: {t.text(shown)}{bumps.length > 0 && `; ${t.bump(bumps.length)}`}{goal && `; ${t.goal} x ${goal.x}, y ${goal.y}, ${t.dir} ${goal.direction}`}{nana && `; ${nana}`}{miss && `; ${miss}`}</figcaption>
      {flies.length > 0 && <p className="trace-sr" lang={locale} aria-live="polite">{t.flies(got, flies.length)}</p>}
    </figure>
  );
}
