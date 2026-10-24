import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Language, PartId, SceneState } from '../types';
import type { Cosmetics, Hat, Prop } from '../lib/rewards';
import { crossingReach, reactionOf, runnerX, type Verdict } from '../lib/effects';
import { boxFaces, builderAt, builderDown, builderX, CLOUDS, cube, distance, GROUND, outline, PART_BOXES, PART_IDS, partLook, project, rimBox, ringBox, SCENERY, scaleAt, upgradeBoxes, VIEW_BOX, walkSeconds, type Box } from '../lib/flat';
import { playgroundCopy } from '../copy';

// Graphics Lite's world (the Owner, 24 Oct 11:36): the 3D scene of components/World.tsx drawn flat (lib/flat.ts), with
// the same props, the same state and the same beats, and no three.js. React draws it only when the scene changes; the
// motion is CSS only (playground.css), keyed to each event, so nothing moves at rest and reduced motion jumps to the end.

const SKIN = '#f1c9a5', INK = '#241a12', HAIR = '#5a3b2a', CHEEK = '#e98c86';
type Hop = { kind: 'beat' | 'ready' | 'celebrate' | 'fits' | 'look'; n: number };
type Layer = { depth: number; key: string; node: ReactNode };

const faces = (box: Box, key: string): Layer => ({ depth: distance(box), key, node: <g key={key}>{boxFaces(box).map((face, i) => <polygon key={i} points={face.points} fill={face.fill}/>)}</g> });

/** A hat on the builder's head (World.tsx's styles), else the hard hat. Local units are world units, y up is negative. */
function HatShape({ hat }: { hat: Hat | null }) {
  const c = hat?.color ?? '#f3c94b';
  switch (hat?.style) {
    case 'cap': return <g fill={c}><rect x={-.45} y={-3.08} width={.9} height={.32} rx={.12}/><rect x={0} y={-2.84} width={.62} height={.1} rx={.04}/></g>;
    case 'crown': return <polygon fill={c} points="-.45,-2.72 .45,-2.72 .45,-3.3 .3,-3.08 .15,-3.34 0,-3.08 -.15,-3.34 -.3,-3.08 -.45,-3.3"/>;
    case 'party': return <g><polygon fill={c} points="-.48,-2.78 .48,-2.78 0,-3.84"/><circle cx={0} cy={-3.88} r={.14} fill="#ffe27a"/></g>;
    case 'halo': return <ellipse cx={0} cy={-3.3} rx={.42} ry={.12} fill="none" stroke={c} strokeWidth={.09}/>;
    case 'bow': return <g fill={c}><polygon points="-.06,-2.92 -.5,-3.12 -.5,-2.72"/><polygon points=".06,-2.92 .5,-3.12 .5,-2.72"/><rect x={-.08} y={-3} width={.16} height={.16}/></g>;
    default: return <g><path d="M-.62 -2.62A.62 .52 0 0 1 .62 -2.62Z" fill="#f3c94b"/><rect x={-.78} y={-2.68} width={1.56} height={.13} rx={.05} fill="#e0b23a"/><rect x={-.07} y={-3.12} width={.14} height={.5} fill="#e0b23a"/></g>;
  }
}
/** The builder (the Owner's look B): legs, body and arms in the learner's colours, a round head with a smile, a hat. */
function Builder({ cosmetics }: { cosmetics: Cosmetics }) {
  return <g className="flat-builder-figure">
    <rect x={-.39} y={-.98} width={.32} height={.98} rx={.16} fill={cosmetics.pants}/>
    <rect x={.07} y={-.98} width={.32} height={.98} rx={.16} fill={cosmetics.pants}/>
    <rect x={-.74} y={-1.7} width={.24} height={.72} rx={.12} fill={cosmetics.shirt}/>
    <rect x={.5} y={-1.7} width={.24} height={.72} rx={.12} fill={cosmetics.shirt}/>
    <circle cx={-.62} cy={-.96} r={.13} fill={SKIN}/><circle cx={.62} cy={-.96} r={.13} fill={SKIN}/>
    <rect x={-.48} y={-1.8} width={.96} height={1} rx={.34} fill={cosmetics.shirt}/>
    <circle cx={0} cy={-2.4} r={.66} fill={HAIR}/>
    <circle cx={0} cy={-2.32} r={.62} fill={SKIN}/>
    <circle cx={-.22} cy={-2.36} r={.07} fill={INK}/><circle cx={.22} cy={-2.36} r={.07} fill={INK}/>
    <circle cx={-.38} cy={-2.16} r={.1} fill={CHEEK} opacity={.7}/><circle cx={.38} cy={-2.16} r={.1} fill={CHEEK} opacity={.7}/>
    <path d="M-.15 -2.12Q0 -2 .15 -2.12" fill="none" stroke={INK} strokeWidth={.05} strokeLinecap="round"/>
    <HatShape hat={cosmetics.hat}/>
  </g>;
}
/** A learner's decoration (World.tsx's prop shapes), standing at its place on the island. */
function propLayer(prop: Prop, i: number): Layer {
  const [px, pz] = [prop.position?.[0] ?? -10, prop.position?.[1] ?? 2], key = `prop-${prop.id ?? i}`, c = prop.color;
  if (prop.shape === 'tree' || prop.shape === 'lamp') {
    const boxes = prop.shape === 'tree' ? [cube(.5, 2, .5, '#6d4b56', px, 1.1, pz, .175), cube(1.9, 1.9, 1.9, c, px, 2.8, pz)] : [cube(.22, 2.6, .22, '#94b7b7', px, 1.3, pz, .175), cube(.55, .55, .55, c, px, 2.75, pz)];
    return { depth: distance(boxes[0]!), key, node: <g key={key}>{boxes.map((box, j) => <g key={j}>{boxFaces(box).map((face, k) => <polygon key={k} points={face.points} fill={face.fill}/>)}</g>)}</g> };
  }
  const y = prop.shape === 'balloon' ? 2.2 : 1, [sx, sy, depth] = project([px, y, pz]), s = scaleAt([px, y, pz]);
  const shape = prop.shape === 'balloon' ? <g><line x1={0} y1={.5} x2={0} y2={2.2} stroke="#7a5560" strokeWidth={.05}/><circle r={.55} fill={c}/></g>
    : prop.shape === 'crystal' ? <polygon points="0,-.62 .42,0 0,.62 -.42,0" fill={c}/>
    : prop.shape === 'star' ? <polygon points={Array.from({ length: 10 }, (_, p) => { const a = Math.PI / 2 + p * Math.PI / 5, r = p % 2 ? .25 : .6; return `${(Math.cos(a) * r).toFixed(3)},${(-Math.sin(a) * r).toFixed(3)}`; }).join(' ')} fill={c}/>
    : prop.shape === 'gem' ? <polygon points="0,-.5 .43,-.25 .43,.25 0,.5 -.43,.25 -.43,-.25" fill={c}/>
    : <circle r={.5} fill={c}/>;
  return { depth, key, node: <g key={key} transform={`translate(${sx.toFixed(2)} ${sy.toFixed(2)}) scale(${s.toFixed(3)})`}>{shape}</g> };
}

export function WorldFlat({ state, selected, onSelect, lang, cosmetics, metrics, upgrades = [], focus = null, verdict = null, running = false, children }: {
  state: SceneState; selected: PartId; onSelect: (id: PartId) => void; lang: Language; cosmetics: Cosmetics;
  metrics?: Record<string, number>; upgrades?: readonly string[]; focus?: { object: PartId; step: number } | null;
  verdict?: Verdict | null; running?: boolean; children?: ReactNode;
}) {
  // The builder's beats (World.tsx's react()): each replay step, Run pressed, and a fresh verdict. A new key replays the CSS.
  const [hop, setHop] = useState<Hop | null>(null);
  const bump = (kind: Hop['kind']) => setHop(last => ({ kind, n: (last?.n ?? 0) + 1 }));
  useEffect(() => { if (focus) bump('beat'); }, [focus?.step, focus?.object]);
  useEffect(() => { if (running) bump('ready'); }, [running]);
  const lastRun = useRef(verdict?.run);
  useEffect(() => { if (verdict && verdict.run !== lastRun.current) bump(reactionOf(verdict)); lastRun.current = verdict?.run; }, [verdict]);
  // The thunk: a part that turns solid during its own beat settles its rim, as in the 3D.
  const [thunk, setThunk] = useState<{ id: PartId; step: number } | null>(null);
  const lastState = useRef(state);
  useEffect(() => {
    if (focus && !lastState.current[focus.object].CanCollide && state[focus.object].CanCollide) setThunk({ id: focus.object, step: focus.step });
    lastState.current = state;
  }, [state]);
  // Where the builder stands; a crossing walks at the 3D's pace, anything else eases there.
  const x = builderX(state, verdict, metrics), walking = runnerX(metrics) === undefined && crossingReach(state, verdict) !== null;
  const lastX = useRef(x);
  // Fixed per move, so a re-render mid-walk keeps the walk's own length.
  const seconds = useMemo(() => (walking ? walkSeconds(lastX.current, x) : .6), [x, walking]);
  useEffect(() => { lastX.current = x; }, [x]);
  const at = builderAt(x);

  const parts: Layer[] = PART_IDS.map(id => {
    const look = partLook(state[id]), settled = thunk?.id === id;
    return { depth: distance(PART_BOXES[id]), key: id, node: <g key={id} className="flat-part" data-part={id} data-beat={focus?.object === id ? '' : undefined} onClick={() => onSelect(id)}>
      <g className="flat-fill" style={{ opacity: look.opacity }}>{boxFaces(PART_BOXES[id], look.color).map((face, i) => <polygon key={i} points={face.points} style={{ fill: face.fill }}/>)}</g>
      <g key={settled ? `thunk-${thunk!.step}` : 'rim'} className={`flat-rim${settled ? ' flat-thunk' : ''}`} data-rim={look.rim}>{boxFaces(rimBox(id)).map((face, i) => <polygon key={i} points={face.points}/>)}</g>
      <polygon className="flat-hit" points={outline(PART_BOXES[id])}/>
    </g> };
  });
  const layers = [...SCENERY.map((box, i) => faces(box, `s${i}`)), ...upgradeBoxes(upgrades).map((box, i) => faces(box, `u${i}`)), ...cosmetics.props.map(propLayer), ...parts].sort((a, b) => b.depth - a.depth);
  const builder = <g key="builder" className="flat-builder" style={{ transform: `translate(${at.x}px, ${at.y}px) scale(${at.scale})`, ['--walk' as string]: `${seconds}s`, ['--walk-ease' as string]: walking ? 'linear' : 'ease-out' }}>
    <g className="flat-health" data-down={builderDown(metrics) ? '' : undefined}>
      <g key={hop ? `${hop.kind}-${hop.n}` : 'still'} className="flat-hop" data-hop={hop?.kind}><Builder cosmetics={cosmetics}/></g>
    </g>
  </g>;
  const target = focus?.object ?? selected;
  const label = lang === 'en' ? 'Bridge scene. Select objects using Explorer below.' : 'ฉากสะพาน เลือกวัตถุได้จาก Explorer ด้านล่าง';
  return <div className="world-shell world-flat">
    <svg className="flat-scene" role="img" aria-label={label} viewBox={VIEW_BOX} preserveAspectRatio="xMidYMid meet">
      <polygon className="flat-ground" points={GROUND}/>
      {CLOUDS.map((box, i) => faces(box, `c${i}`).node)}
      {layers.filter(layer => layer.depth > at.depth).map(layer => layer.node)}
      {builder}
      {layers.filter(layer => layer.depth <= at.depth).map(layer => layer.node)}
      <polygon key={focus ? `ring-${focus.step}` : 'ring'} className={`flat-ring${focus ? ' flat-pulse' : ''}`} points={outline(ringBox(target))}/>
    </svg>
    <p className="world-flat-note">{playgroundCopy[lang].worldLite}</p>
    {children}
  </div>;
}
