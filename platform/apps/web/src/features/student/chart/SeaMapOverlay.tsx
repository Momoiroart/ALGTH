import { Navigation, Sailboat, type LucideIcon } from 'lucide-react';
import type { ChartAnchor } from './scene';
import { CHART_GRID } from './chartGrid';
import './sea-map.css';

/** C10b r2 (Relief: the desert's Set off still showed a sailboat): Pong rides off across the sand, no boat. */
export const DESERT_SET_OFF_ICON: LucideIcon = Navigation;

const LETTERS = 'ABCDEFGH';
/**
 * The sea map's ink on top of the drawn chart (the Owner 13 Oct, "a sea map ... like in sea of theives"): the grid's
 * letters and numbers, a compass rose, and for the island a child marks a red ink circle, a dashed course from where the
 * boat is, and the Set sail button. Pictures only (aria-hidden), but Set sail, a real button the keyboard reaches.
 */
export function SeaMapOverlay({ anchors, current, marked, title, onSail, sail, compass, paper = true, heading = 0, icon: Icon = Sailboat }: {
  anchors: ChartAnchor[]; current?: string; marked: string; title: string; onSail: () => void; sail: string; compass: string;
  /** The drawn chart's grid letters and compass; off over the live sea (the module chart keeps only the mark and Set sail). */
  paper?: boolean; heading?: number;
  /** C10b r2: the button's picture; the boat at sea, another (DESERT_SET_OFF_ICON) where Pong rides across the sand. */
  icon?: LucideIcon;
}) {
  const target = anchors.find(point => point.id === marked);
  const from = anchors.find(point => point.id === current && point.id !== marked);
  const cx = target?.cx ?? target?.x ?? 0, cy = target?.cy ?? target?.y ?? 0, w = Math.max(10, (target?.w ?? 12) * 1.08);
  // The course bows a little, like a hand-drawn line, and ends just outside the circle.
  const course = from && target ? (() => {
    const fx = from.cx ?? from.x, fy = from.cy ?? from.y; const dx = cx - fx, dy = cy - fy, length = Math.hypot(dx, dy) || 1;
    const ex = cx - dx / length * w * 0.5, ey = cy - dy / length * w * 0.35;
    return `M ${fx} ${fy} Q ${(fx + ex) / 2 - dy * 0.18} ${(fy + ey) / 2 + dx * 0.18} ${ex} ${ey}`;
  })() : null;
  return <div className="sea-map-ink">
    {paper && <>
      <div hidden={Math.abs(heading) > .01} className="sea-map-columns" aria-hidden="true">{Array.from({ length: CHART_GRID.columns }, (_, k) => <span key={k}>{LETTERS[k]}</span>)}</div>
      <div hidden={Math.abs(heading) > .01} className="sea-map-rows" aria-hidden="true">{Array.from({ length: CHART_GRID.rows }, (_, k) => <span key={k}>{k + 1}</span>)}</div>
      <svg style={{transform:`rotate(${heading}rad)`}} className="sea-map-compass" viewBox="-50 -50 100 100" role="img" aria-label={compass}>
        <circle r="44" className="ring"/><circle r="36" className="ring thin"/>
        <path d="M0 -46 L7 0 L0 46 L-7 0 Z" className="needle"/><path d="M-46 0 L0 7 L46 0 L0 -7 Z" className="needle side"/>
        <path d="M0 -46 L7 0 L-7 0 Z" className="north"/><text y="-30" textAnchor="middle">N</text>
      </svg>
    </>}
    {course && <svg className="sea-map-marks" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path key={`course-${marked}`} d={course} className="sea-map-course" vectorEffect="non-scaling-stroke"/>
    </svg>}
    {/* The circle, an ellipse the island's width, drawn in one hand stroke that overshoots its start a little. */}
    {target && <svg key={`circle-${marked}`} className="sea-map-ring" viewBox="0 0 160 100" style={{ left: `${cx}%`, top: `${cy}%`, width: `${w}%` }} aria-hidden="true">
      <path d="M 18 58 C 10 22, 70 6, 118 14 C 158 22, 160 70, 120 86 C 80 100, 20 92, 14 60 C 12 48, 22 36, 34 30" className="sea-map-circle" pathLength={100}/>
    </svg>}
    {/* Relief C10b LOW: the button keeps one line and stays inside the map (sea-map.css clamps --sail-x by its half width). */}
    {target && <button type="button" className="sea-map-sail" style={{ ['--sail-x' as string]: `${cx}%`, top: `${cy}%` }} onClick={onSail}>
      <Icon size={18} aria-hidden="true" data-icon={Icon === Sailboat ? 'sail' : 'set-off'}/><span>{sail}</span><span className="sea-map-sail-to">{title}</span>
    </button>}
  </div>;
}
