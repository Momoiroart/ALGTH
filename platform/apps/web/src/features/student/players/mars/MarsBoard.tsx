// The Mars stage without 3D (Lite, reduced motion, no WebGL, or a failed 3D load): the same tiles, docks and Rover as a
// warm top-down board in SVG, drawn from the mission data, so the lesson works the same. A run shows its final place at
// once (no animation) with the walked tiles lit.
import { useEffect, type MutableRefObject } from 'react';
import type { Cell, RoverRun } from '@algorithmics/posn/rover';
import type { MarsMission } from '@algorithmics/posn/mars';
import { marsCopy } from './copy';
import roverStill from './art/rover-still.webp';

/** rover-still.webp is drawn from above with the Rover's front pointing down the picture (south). */
const ROT = { s: 0, e: -90, n: 180, w: 90 } as const;
export function MarsBoard({ mission, run, locale, api }: {
  mission: MarsMission; run: RoverRun | null; locale: 'en' | 'th';
  api: MutableRefObject<{ play(run: RoverRun): Promise<void>; reset(): void } | null>;
}) {
  const t = marsCopy[locale];
  useEffect(() => { api.current = { play: async () => {}, reset: () => {} }; return () => { api.current = null; }; }, [api]);
  const map = mission.map, cells: Cell[] = [...map.tiles, ...map.docks];
  const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...ys) - 1, Math.max(...ys) + 1];
  const S = 64, W = (x1 - x0 + 1) * S, H = (y1 - y0 + 1) * S;
  const px = ([x, y]: Cell) => ({ x: (x - x0) * S, y: (y1 - y) * S });
  const walked = new Set((run?.steps ?? [{ at: map.start }]).map(s => s.at.join(',')));
  const end = run ? run.end : map.start, facing = run ? run.facing : map.facing;
  const done = run?.passed && run.dropped;
  return <div className="mars-board">
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={run ? t.where(run) : t.startAt}>
      <defs><radialGradient id="mars-board-sand" cx="40%" cy="30%" r="80%"><stop offset="0" stopColor="#d2835a"/><stop offset="1" stopColor="#a9533a"/></radialGradient></defs>
      <rect width={W} height={H} rx="18" fill="url(#mars-board-sand)"/>
      {map.tiles.map(c => { const p = px(c); const lit = walked.has(c.join(','));
        return <g key={c.join(',')}><rect x={p.x + 4} y={p.y + 8} width={S - 8} height={S - 8} rx="8" fill="#7d4430"/>
          <rect x={p.x + 4} y={p.y + 4} width={S - 8} height={S - 8} rx="8" fill={lit ? '#f6e4cb' : '#e9cfb2'} stroke={lit ? '#9fe3f7' : '#c9e7f0'} strokeWidth={lit ? 4 : 2}/></g>; })}
      {map.docks.map(c => { const p = px(c); const lit = done && run!.dropped![0] === c[0] && run!.dropped![1] === c[1];
        return <g key={'d' + c.join(',')}><circle cx={p.x + S / 2} cy={p.y + S / 2} r={S / 2 - 6} fill="#efe3cf" stroke={lit ? '#9fe3f7' : '#c9e7f0'} strokeWidth={lit ? 6 : 3}/>
          <rect x={p.x + S / 2 - 6} y={p.y + S / 2 - 10} width="12" height="20" rx="3" fill={lit ? '#c9e7f0' : '#35202a'}/></g>; })}
      {(() => { const p = px(end); return <image href={roverStill} x={p.x + 6} y={p.y + 6} width={S - 12} height={S - 12}
        transform={`rotate(${ROT[facing]} ${p.x + S / 2} ${p.y + S / 2})`}/>; })()}
    </svg>
  </div>;
}
