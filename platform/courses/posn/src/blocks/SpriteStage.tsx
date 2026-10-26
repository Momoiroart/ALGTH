// The 480×360 sprite stage (H0 part 2) as one SVG that shrinks to fit a phone: the x and y axes, each pen stroke, the
// sprite (our own arrow, pointing its way) and its speech bubble. Screen readers get the same facts as a caption.
import type { Point, Sprite, SpriteRun } from './sprite.ts';
import { collected, FIREFLIES, ROCKS, SEA_Y, type World } from './world.ts';
import './blocks.css';

const W = 240, H = 180;

/** The stage in words: where the sprite stopped, which way it points, what it says and how many pen strokes it drew. */
export const stageText = ({ sprite, strokes }: Pick<SpriteRun, 'sprite' | 'strokes'>) =>
  `sprite at x ${sprite.x}, y ${sprite.y}, pointing in direction ${sprite.direction}` +
  (sprite.saying ? `, saying "${sprite.saying}"` : '') + (strokes.length ? `, ${strokes.length} pen stroke${strokes.length > 1 ? 's' : ''}` : '');

const TICKS = [-200, -150, -100, -50, 50, 100, 150, 200];
/** A lesson's small world (world.ts): the coast at dusk, the grid with its numbers, the sea, the rocks and the Beacon. */
function Scenery() {
  return <g aria-hidden="true">
    <path className="sprite-stage-grid" d={TICKS.map(n => `M${n} ${-H}V${H}${Math.abs(n) < H ? `M${-W} ${n}H${W}` : ''}`).join('')}/>
    {TICKS.filter(n => n % 100 === 0).map(n => <text key={n} className="sprite-stage-tick" x={n} y="16" textAnchor="middle">{n}</text>)}
    {[-100, 100].map(n => <text key={n} className="sprite-stage-tick" x="-6" y={-n + 5} textAnchor="end">{n}</text>)}
    <path className="sprite-stage-sea" d={`M${-W} ${-SEA_Y}q15 -6 30 0${'t30 0'.repeat(15)}V${H}H${-W}Z`}/>
    {ROCKS.map(([x, y, r]) => <ellipse key={`${x} ${y}`} className="sprite-stage-rock" cx={x} cy={-y} rx={r} ry={r * 0.7}/>)}
    <g className="sprite-stage-beacon">
      <path d="M-214 -72L-208 -146H-194L-188 -72Z"/><path className="sprite-stage-beacon-band" d="M-210 -96H-192M-209 -122H-193"/>
      <rect className="sprite-stage-beacon-lamp" x="-207" y="-162" width="12" height="16" rx="2"/><path d="M-210 -162L-201 -172L-192 -162Z"/>
    </g>
  </g>;
}

/** goal (HKICO M5): where the case wants the sprite to stop, drawn as a faint sprite under a flag. cheer: the Check passed,
 *  so the sprite hops once with a ring (blocks.css; none under reduced motion or the calm setting). world: the lesson's
 *  small world: the goal is a lantern post (lit when the Check passes) or a dock, the pen lays a lit path, or the fireflies
 *  the trail (the replay's places so far) has passed light up with a count. Scenery never changes a Check. */
export function SpriteStage({ run, label, goal, cheer, world, trail = [] }: { run: Pick<SpriteRun, 'sprite' | 'strokes'>; label: string; goal?: Pick<Sprite, 'x' | 'y' | 'direction'>; cheer?: boolean; world?: World; trail?: readonly Point[] }) {
  const { sprite, strokes } = run;
  const lit = world === 'fireflies' ? collected(trail) : [];
  const got = lit.filter(Boolean).length;
  const marker = world === 'lantern' || world === 'dock';
  // Screen y points down, the stage's points up.
  const sx = sprite.x, sy = -sprite.y;
  // shortcut: bubble width from the character count (no text measuring), fine for the short lines lessons say.
  const bubble = sprite.saying.slice(0, 40); const width = bubble.length * 10 + 24;
  const bx = Math.min(Math.max(sx + 14, -W + 4), W - width - 4), by = Math.min(Math.max(sy - 58, -H + 4), H - 42);
  return (
    <figure className="sprite-stage" translate="no" lang="en" dir="ltr" data-cheer={cheer || undefined} data-world={world}>
      <svg viewBox={`${-W} ${-H} ${2 * W} ${2 * H}`} aria-hidden="true">
        <rect className="sprite-stage-floor" x={-W} y={-H} width={2 * W} height={2 * H}/>
        {world && <Scenery/>}
        <path className="sprite-stage-axis" d={`M${-W} 0H${W}M0 ${-H}V${H}`}/>
        {world === 'fireflies' && FIREFLIES.map(([x, y], i) => <circle key={i} className="sprite-stage-fly" data-lit={lit[i] || undefined} cx={x} cy={-y} r="5"/>)}
        {goal && marker && <g transform={`translate(${goal.x} ${-goal.y})`}>
          {world === 'lantern'
            ? <g className="sprite-stage-lantern" data-lit={cheer || undefined}><path d="M-4 18V-48H12"/><rect x="6" y="-46" width="12" height="16" rx="3"/></g>
            : <path className="sprite-stage-dock" d="M-24 -16H24V16H-24ZM-24 -5H24M-24 6H24"/>}
        </g>}
        {goal && <g className="sprite-stage-goal" transform={`translate(${goal.x} ${-goal.y})`}>
          {!marker && <path className="sprite-stage-flag" d="M0 -12V-44L20 -37L0 -30"/>}
          <g transform={`rotate(${goal.direction - 90})`}><circle r="12"/><path d="M6 -7L20 0L6 7Z"/></g>
        </g>}
        {strokes.map((stroke, index) => <polyline key={index} className="sprite-stage-pen" points={stroke.map(([x, y]) => `${x},${-y}`).join(' ')}/>)}
        <g transform={`translate(${sx} ${sy}) rotate(${sprite.direction - 90})`}>
          {cheer && <circle className="sprite-stage-ring" r="12"/>}
          <g className="sprite-stage-me">
            <circle className="sprite-stage-body" r="12"/>
            <path className="sprite-stage-nose" d="M6 -7L20 0L6 7Z"/>
          </g>
        </g>
        {bubble && <g className="sprite-stage-bubble">
          <rect x={bx} y={by} width={width} height="38" rx="12"/>
          <text x={bx + 12} y={by + 25}>{bubble}</text>
        </g>}
        {world === 'fireflies' && <g className="sprite-stage-count">
          <circle className="sprite-stage-fly" data-lit cx={W - 70} cy={-H + 22} r="6"/><text x={W - 58} y={-H + 28}>{got} / {FIREFLIES.length}</text>
        </g>}
      </svg>
      <figcaption className="trace-sr">{label}: {stageText(run)}{goal && `; goal x ${goal.x}, y ${goal.y}, direction ${goal.direction}`}{world === 'fireflies' && `; fireflies lit: ${got} of ${FIREFLIES.length}`}</figcaption>
    </figure>
  );
}
