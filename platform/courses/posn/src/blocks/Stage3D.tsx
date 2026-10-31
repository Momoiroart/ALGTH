// Desert C0 (Owner 30 Oct 20:31, plan 7a): the 3D desert stage for HKICO Scratch L1, with SpriteStage's own props. It is
// loaded lazily by Stage3DSlot.tsx (so three.js never reaches the lesson chunk) and takes the 2D stage's exact box: a
// hidden 480x360 SVG keeps the layout the pysteps.css stage rules give the 2D stage, and the canvas layer sits over it.
// Pong's speech bubble, Nana's line, the labels and the bird's-eye toggle are HTML over the canvas, placed after every
// drawn frame (no React render per frame). Screen readers get the same caption as the 2D stage.
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { mountDesert, type Anchor, type Box, type DesertFrame, type DesertView } from './desert3d.ts';
import { DESERT_COPY, gapLabel, nanaLine, oasisLabel, oasisState, pongChip, stageActing, type OasisState } from './scratch3d.ts';
import { stageText, stageTextTh, type SpriteStage } from './SpriteStage.tsx';
import { still } from '../components/scenes/beat.ts';
import type { Point } from './sprite.ts';
import './blocks.css';
import './stage3d.css';

export type StageProps = ComponentProps<typeof SpriteStage>;
const caption = { en: { text: stageText, goal: 'goal' }, th: { text: stageTextTh, goal: 'จุดหมายคือ' } };
/** The view chosen last on this page (a new step keeps it). */
let lastView: '3d' | 'top' = '3d';
type Walks = readonly (readonly Point[])[];
const NO_WALKS: Walks = [];
/** What the scene last drew: its flags, and the run frame (walks) and verdict (pass) it drew them for (null: none yet). */
interface Seen { prints: boolean; settled: boolean; gap: boolean; cheering: boolean; walks: Walks | null; pass: boolean | null }
const SEEN_KEYS = ['prints', 'settled', 'gap', 'cheering', 'walks', 'pass'] as const;
/** A scene that draws nothing this long while Pong acts (off screen, a hidden tab, stuck) drops data-acting: nothing waits. */
export const STALL_MS = 1200;

/** Places an overlay at a canvas point (centred above it when `above`), kept inside the canvas; hidden when off it. */
function pin(el: HTMLElement | null, at: Anchor, width: number, height: number, above = false) {
  if (!el) return;
  if (!at.on) { el.style.visibility = 'hidden'; return; }
  const w = el.offsetWidth, h = el.offsetHeight;
  const x = Math.min(Math.max(at.x - w / 2, 4), Math.max(4, width - w - 4));
  const y = above ? Math.min(Math.max(at.y - h, 4), Math.max(4, height - h - 4)) : Math.min(Math.max(at.y - h / 2, 4), Math.max(4, height - h - 4));
  el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  el.style.visibility = 'visible';
}
/** Writes a screen box as data-box="x y w h" (CSS px from the canvas' top left), or removes it. */
function mark(el: HTMLElement | null, box: Box | null) {
  if (!el) return;
  if (box) el.setAttribute('data-box', `${box.x} ${box.y} ${box.w} ${box.h}`); else el.removeAttribute('data-box');
}

export default function Stage3D({ run, label, goal, cheer, done, step, locale = 'en', mood, notYet, quiet, compact, onLost }: StageProps & { onLost: () => void }) {
  const t = DESERT_COPY[locale];
  const { sprite, strokes, walks = NO_WALKS } = run;
  const pass = !!(done || cheer);
  const state: OasisState = oasisState({ goal, at: sprite, pass, notYet });
  const end: Point = [sprite.x, sprite.y];
  const goalAt: Point | undefined = goal ? [goal.x, goal.y] : undefined;
  const [view, setView] = useState<'3d' | 'top'>(lastView);
  const [seen, setSeen] = useState<Seen>({ prints: false, settled: true, gap: false, cheering: false, walks: null, pass: null });
  const [stalled, setStalled] = useState<{ walks: Walks; pass: boolean } | null>(null);

  const figure = useRef<HTMLElement>(null), sizer = useRef<SVGSVGElement>(null), layer = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null);
  const pongSays = useRef<HTMLDivElement>(null), nanaSays = useRef<HTMLDivElement>(null), camp = useRef<HTMLSpanElement>(null);
  const goalTag = useRef<HTMLSpanElement>(null), gapTag = useRef<HTMLSpanElement>(null);
  const pongBox = useRef<HTMLSpanElement>(null), nanaBox = useRef<HTMLSpanElement>(null), oasisBox = useRef<HTMLSpanElement>(null);
  const desert = useRef<DesertView | null>(null);
  const lost = useRef(onLost); lost.current = onLost;
  const flags = useRef(seen);
  // The run frame and verdict last sent to the scene (its frames report on them), and when it last drew.
  const shown = useRef<{ walks: Walks; pass: boolean } | null>(null), drawnAt = useRef(0);

  // The layer takes the hidden SVG's box: the same size and place the 2D stage has in every layout.
  useLayoutEffect(() => {
    const box = figure.current, svg = sizer.current, over = layer.current;
    if (!box || !svg || !over) return;
    const fit = () => {
      const f = box.getBoundingClientRect(), s = svg.getBoundingClientRect();
      if (!s.width || !s.height) return;
      over.style.left = `${s.left - f.left - box.clientLeft}px`; over.style.top = `${s.top - f.top - box.clientTop}px`;
      over.style.width = `${s.width}px`; over.style.height = `${s.height}px`;
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(fit); watch.observe(svg); watch.observe(box);
    return () => watch.disconnect();
  }, []);

  // One canvas per mount, made here and removed on unmount (a round trip leaves no canvas behind).
  useEffect(() => {
    const where = host.current; if (!where) return;
    const canvas = document.createElement('canvas'); canvas.className = 'stage3d-canvas'; canvas.setAttribute('aria-hidden', 'true');
    where.appendChild(canvas);
    const onFrame = (frame: DesertFrame) => {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      pin(pongSays.current, frame.anchors.pong, width, height, true);
      pin(nanaSays.current, frame.anchors.nana, width, height, true);
      pin(camp.current, frame.anchors.camp, width, height, true);
      pin(goalTag.current, frame.anchors.goal, width, height, true);
      pin(gapTag.current, frame.anchors.gap, width, height);
      mark(pongBox.current, frame.boxes.pong); mark(nanaBox.current, frame.boxes.nana); mark(oasisBox.current, frame.boxes.oasis);
      drawnAt.current = performance.now();
      const on = shown.current;
      const now: Seen = { prints: frame.prints > 0, settled: frame.settled, gap: frame.gap, cheering: frame.cheering, walks: on?.walks ?? null, pass: on?.pass ?? null };
      // A React render only when a flag changes (or the scene first draws a new run frame or verdict), never per frame.
      if (SEEN_KEYS.some(key => now[key] !== flags.current[key])) { flags.current = now; setSeen(now); }
    };
    let made: DesertView | null = null;
    try { made = mountDesert(canvas, { onFrame, onLost: () => lost.current() }); }
    catch { canvas.remove(); lost.current(); return; }
    desert.current = made;
    return () => { desert.current = null; made?.dispose(); canvas.remove(); };
  }, []);

  // The run frame, the goal and the verdict go to the scene at once (the verdict never waits for Pong).
  useEffect(() => {
    shown.current = { walks, pass }; setStalled(was => was && null);
    desert.current?.set({ sprite, walks, goal, pass, notYet: !!notYet, step });
  }, [sprite, walks, goal, pass, notYet, step]);
  useEffect(() => { desert.current?.bird(view === 'top'); lastView = view; }, [view]);

  // data-acting (stageActing, scratch3d.ts): from this render's own props, so the commit that starts a run already says
  // 'walk'; the scene's frames then carry it to 'cheer' and to none. Still poses never act.
  const stuck = !!stalled && stalled.walks === walks && stalled.pass === pass;
  const acting = stageActing({
    still: still(), stalled: stuck, run: !!walks[0]?.length, found: state === 'found',
    freshWalks: seen.walks !== walks, freshPass: seen.pass !== pass, settled: seen.settled, cheering: seen.cheering,
  });
  // A stage that stops drawing while Pong acts (paused off screen, a hidden tab, stuck) gives up after STALL_MS.
  useEffect(() => {
    if (!acting) return;
    const since = performance.now(), key = { walks, pass };
    const watch = setInterval(() => {
      if (performance.now() - Math.max(since, drawnAt.current) > STALL_MS) { clearInterval(watch); setStalled(key); }
    }, 250);
    return () => clearInterval(watch);
  }, [acting, walks, pass]);

  // Pong says what the sprite says (the 2D stage's rule: nothing after a Check that did not pass, and nothing until the
  // child's own Run, Owner 31 Oct c0b); Nana speaks once he arrives.
  const bubble = notYet || quiet ? '' : sprite.saying.slice(0, 40);
  const nana = state === 'mirage' || seen.settled ? nanaLine(state, goalAt, end, locale) : '';
  const gap = goalAt && seen.gap ? gapLabel(goalAt, end) : '';
  return (
    <figure ref={figure} className="sprite-stage stage3d" translate="no" dir="ltr" data-stage3d="oasis" data-view={view}
      data-pass={pass || undefined} data-mood={mood ?? (cheer ? 'proud' : 'ready')} data-footprints={seen.prints || undefined} data-acting={acting}>
      <svg ref={sizer} className="stage3d-sizer" viewBox="-240 -180 480 360" aria-hidden="true" focusable="false"/>
      <div ref={layer} className="stage3d-layer">
        <div ref={host} className="stage3d-host"/>
        <div className="stage3d-over" aria-hidden="true" lang={locale}>
          <span ref={pongBox} className="stage3d-actor" data-actor="pong"/>
          <span ref={nanaBox} className="stage3d-actor" data-actor="nana"/>
          <span ref={oasisBox} className="stage3d-actor" data-oasis={state}/>
          <span ref={camp} className="stage3d-pin stage3d-tag">{t.camp}</span>
          {goalAt && <span ref={goalTag} className="stage3d-pin stage3d-tag stage3d-goal" data-state={state}>{oasisLabel(state, goalAt, locale)}</span>}
          {gap && <span ref={gapTag} className="stage3d-pin stage3d-gap" data-gap={gap}>{gap}</span>}
          {bubble && <div ref={pongSays} className="stage3d-pin stage3d-bubble" data-stage-bubble="pong" lang="en">{bubble}</div>}
          {nana && <div ref={nanaSays} className="stage3d-pin stage3d-bubble stage3d-nana" data-stage-bubble={bubble ? undefined : 'nana'}>{nana}</div>}
          <span className="stage3d-chip">{pongChip(sprite.x, sprite.y, locale)}</span>
        </div>
        {!compact && <div className="stage3d-views" role="group" aria-label={t.view} lang={locale}>
          <button type="button" data-stage-view="3d" aria-pressed={view === '3d'} onClick={() => setView('3d')}>{t.play}</button>
          <button type="button" data-stage-view="top" aria-pressed={view === 'top'} onClick={() => setView('top')}>{t.bird}</button>
        </div>}
      </div>
      <figcaption className="trace-sr" lang={locale}>{label}: {caption[locale].text({ sprite, strokes })}{goal && `; ${caption[locale].goal} x ${goal.x}, y ${goal.y}, direction ${goal.direction}`}{nana && `; ${nana}`}{gap && `; ${t.gap(gap)}`}</figcaption>
    </figure>
  );
}
