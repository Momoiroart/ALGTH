// The same Mars scene, rendered ahead of time for Lite, reduced motion and devices without WebGL.
// Tile anchors exported with the still keep the Rover and its run result on the correct tile.
import type { CameraView } from './MarsCamera';
import type { Cell, RoverRun } from '@algorithmics/posn/rover';
import type { MarsMission } from '@algorithmics/posn/mars';
import { marsCopy } from './copy';
import roverStill from './art/rover-still.webp';
import basecamp from '../../harbor/assets/mars-basecamp-cover.webp';
import points from './art/still-points.json';

const stills = import.meta.glob<string>('./art/still-*.webp', { eager: true, query: '?url', import: 'default' });
// Only these two paths still match the baked pictures.
const missionIds = ['straight', 'turn'];

/** rover-still.webp is drawn from above with the Rover's front pointing down the picture (south). */
const ROT = { s: 0, e: -90, n: 180, w: 90 } as const;
export function MarsBoard({ mission, run, locale, cameraView = 'story' }: {
  cameraView?: CameraView;
  mission: MarsMission; run: RoverRun | null; locale: 'en' | 'th';
}) {
  const t = marsCopy[locale];
  const map = mission.map, cells: Cell[] = [...map.tiles, ...map.docks, ...(map.beacons ?? []), ...(mission.route ?? [])];
  const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...ys) - 1, Math.max(...ys) + 1];
  const S = 64, W = (x1 - x0 + 1) * S, H = (y1 - y0 + 1) * S;
  const px = ([x, y]: Cell) => ({ x: (x - x0) * S, y: (y1 - y) * S });
  const walked = new Set((run?.steps ?? [{ at: map.start }]).map(s => s.at.join(',')));
  const end = run ? run.end : map.start, facing = run ? run.facing : map.facing;
  const done = run?.passed && run.dropped;
  const id = missionIds.indexOf(mission.id);
  const label = run ? t.where(run) : t.startAt;
  // Same status line as the 3D stage ("Rover at the dock" / "Rover at tile n of m"), so Lite and Full read alike.
  const where = run?.passed ? t.atDock : t.at(Math.max(1, (run?.steps.filter(s => s.did === 'forward').length ?? 0) + 1), map.tiles.length + map.docks.length);
  if (id >= 0 && cameraView === 'story') return <><div className="mars-board mars-board-still" role="img" aria-label={label}>
    {(['wide', 'phone'] as const).map(size => <div key={size} className={`mars-still-${size}`}>
      <img className="mars-still-backdrop" src={stills[`./art/still-${id}-${size}.webp`]} alt=""/>
      {points[`${id}-${size}` as keyof typeof points]?.map(p => {
        const key = p.cell.join(','), isDock = map.docks.some(d => d.join(',') === key), isRover = key === end.join(',');
        return <span key={key} className="mars-still-point" data-walked={walked.has(key) || undefined}
          data-lit={(done && done[0] === p.cell[0] && done[1] === p.cell[1]) || undefined} style={{ left: `${p.x}%`, top: `${p.y}%` }}>
          {isRover && <img src={roverStill} alt="" style={{ transform: `rotate(${ROT[facing]}deg)` }}/>}
          {/* The same name tags as the 3D stage, so the 2D still reads at a glance (QA 6eeb35c3: Lite 390 end 85). */}
          {/* The dock keeps its tag when the Rover parks on it (the end frame), like the 3D stage. */}
          {isDock && <span className="mars-still-tag" data-kind="dock" aria-hidden="true">{t.dock}</span>}
          {isRover && <span className="mars-still-tag" data-kind="rover" aria-hidden="true">{t.rover}</span>}
        </span>;
      })}
    </div>)}
  </div><p className="mars-where" aria-hidden="true">{where}</p></>;
  // Later missions have different tile coordinates. Keep the interactive route separate from
  // the terrain and use an image element because Lite removes CSS background images.
  return <div className="mars-board mars-board-basecamp">
    <img className="mars-terrain" src={basecamp} alt=""/>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <g transform={cameraView === 'story' ? `translate(0 ${H * .14}) scale(1 .72)` : undefined}>
      {map.tiles.map(c => { const p = px(c); const lit = walked.has(c.join(','));
        return <g key={c.join(',')}><rect x={p.x + 4} y={p.y + 10} width={S - 8} height={S - 8} rx="8" fill="#7d4430"/>
          <rect x={p.x + 4} y={p.y + 4} width={S - 8} height={S - 8} rx="8" fill={lit ? '#f6e4cb' : '#e9cfb2'} stroke={lit ? '#9fe3f7' : '#c9e7f0'} strokeWidth={lit ? 4 : 2}/></g>; })}
      {map.docks.map(c => { const p = px(c); const lit = done && run!.dropped![0] === c[0] && run!.dropped![1] === c[1];
        return <g key={'d' + c.join(',')}><circle cx={p.x + S / 2} cy={p.y + S / 2} r={S / 2 - 6} fill="#efe3cf" stroke={lit ? '#9fe3f7' : '#9d4028'} strokeWidth={lit ? 10 : 4}/>
          <rect x={p.x + S / 2 - 6} y={p.y + S / 2 - 10} width="12" height="20" rx="3" fill={lit ? '#c9e7f0' : '#35202a'}/></g>; })}
      {mission.route?.map(c => { const p = px(c);
        return <circle key={'p' + c.join(',')} className="mars-plan-dot" data-plan-dot="" cx={p.x + S / 2} cy={p.y + S / 2} r={S / 5}
          fill="none" stroke="#12516a" strokeWidth="3" strokeDasharray="5 5"/>;
      })}
      {mission.map.beacons?.map(c => { const p = px(c);
        return <g key={'b' + c.join(',')} className="mars-beacon" data-beacon={c.join(',')}>
          <circle cx={p.x + S / 2} cy={p.y + S / 2} r={S / 5} fill="#ffbf00" opacity=".85"/>
          <circle cx={p.x + S / 2} cy={p.y + S / 2} r={S / 8} fill="#35202a"/>
        </g>;
      })}
      {(() => { const p = px(end); return <image href={roverStill} x={p.x + 6} y={p.y + 6} width={S - 12} height={S - 12}
        transform={`rotate(${ROT[facing]} ${p.x + S / 2} ${p.y + S / 2})`}/>; })()}
      </g>
    </svg>
  </div>;
}
