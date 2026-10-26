// The 480×360 sprite stage (H0 part 2) as one SVG that shrinks to fit a phone: the x and y axes, each pen stroke, the
// sprite (our own arrow, pointing its way) and its speech bubble. Screen readers get the same facts as a caption.
import type { Sprite, SpriteRun } from './sprite.ts';
import './blocks.css';

const W = 240, H = 180;

/** The stage in words: where the sprite stopped, which way it points, what it says and how many pen strokes it drew. */
export const stageText = ({ sprite, strokes }: Pick<SpriteRun, 'sprite' | 'strokes'>) =>
  `sprite at x ${sprite.x}, y ${sprite.y}, pointing in direction ${sprite.direction}` +
  (sprite.saying ? `, saying "${sprite.saying}"` : '') + (strokes.length ? `, ${strokes.length} pen stroke${strokes.length > 1 ? 's' : ''}` : '');

/** goal (HKICO M5): where the case wants the sprite to stop, drawn as a faint sprite under a flag. cheer: the Check passed,
 *  so the sprite hops once with a ring (blocks.css; none under reduced motion or the calm setting). */
export function SpriteStage({ run, label, goal, cheer }: { run: Pick<SpriteRun, 'sprite' | 'strokes'>; label: string; goal?: Pick<Sprite, 'x' | 'y' | 'direction'>; cheer?: boolean }) {
  const { sprite, strokes } = run;
  // Screen y points down, the stage's points up.
  const sx = sprite.x, sy = -sprite.y;
  // shortcut: bubble width from the character count (no text measuring), fine for the short lines lessons say.
  const bubble = sprite.saying.slice(0, 40); const width = bubble.length * 10 + 24;
  const bx = Math.min(Math.max(sx + 14, -W + 4), W - width - 4), by = Math.min(Math.max(sy - 58, -H + 4), H - 42);
  return (
    <figure className="sprite-stage" translate="no" lang="en" dir="ltr" data-cheer={cheer || undefined}>
      <svg viewBox={`${-W} ${-H} ${2 * W} ${2 * H}`} aria-hidden="true">
        <rect className="sprite-stage-floor" x={-W} y={-H} width={2 * W} height={2 * H}/>
        <path className="sprite-stage-axis" d={`M${-W} 0H${W}M0 ${-H}V${H}`}/>
        {goal && <g className="sprite-stage-goal" transform={`translate(${goal.x} ${-goal.y})`}>
          <path className="sprite-stage-flag" d="M0 -12V-44L20 -37L0 -30"/>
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
      </svg>
      <figcaption className="trace-sr">{label}: {stageText(run)}{goal && `; goal x ${goal.x}, y ${goal.y}, direction ${goal.direction}`}</figcaption>
    </figure>
  );
}
