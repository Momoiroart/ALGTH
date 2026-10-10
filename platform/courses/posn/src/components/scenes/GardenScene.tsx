// The nested-loops island, Moon Garden (Lantern Isles brief 1.2; the Owner, 10 Oct 10:30: "I should see the garden plot in
// the middle, not a black row with a small flower"). A light tilled soil plot always fills the middle of the stage, even
// before any round is written; the child's committed rounds are planted in it: a bed (a wooden-edged furrow) per outer
// value the child wrote, a plot per inner round in it. A seed sprouts only when every box of its round fits; a look again
// gets a "?" stake and nothing wilts; a round with a box the code cannot check (beyond the printed output) stays a seed. Fog lies over the far side until
// the child's end check fits, then the lanterns rise and the tower lights. Every drawn value is the child's own (sceneModel,
// brief R5): the stakes and plant tags show what the child wrote. The variables are cream seed-packet cards.
// Tumtum and Mok are the Owner-approved masters from the shared art package (@algorithmics/lantern-art); the explorer is
// the learner's own avatar, handed in by the app. Only these three have idle life (brief R9, check 43).
import { useEffect, useRef, type ReactNode } from 'react';
import { FriendArt, type Pose } from '@algorithmics/lantern-art';
import { Boxed } from '../Prose.tsx';
import { sourceName } from '../CodeStage.tsx';
import { norm } from '../../trace-core.ts';
import type { SlotState } from '../../stage/scene.ts';
import type { GameSceneProps } from './index.ts';
import { useStops } from './primitives.tsx';
import { VAR_COLOURS as COLOURS } from './colours.ts';

/** The beds drawn at once (brief R10): the latest ones; older beds show as "⋮" (no count). */
const BED_WINDOW = 4;
/** The plots drawn in a bed: its latest ones; older plots in it show as "⋮" (never a number, brief R5). */
const PLOT_WINDOW = 6;

/** A plot's plant: a seed in the soil, a sprout once its round fits, a seed with a "?" stake to look again. */
function Plant({ state }: { state: SlotState | 'next' }) {
  return (
    <svg className="garden-plant" data-state={state} viewBox="0 0 32 36" width="30" height="34" aria-hidden="true" focusable="false">
      <ellipse cx="16" cy="31" rx="10" ry="3" fill="#8a6440" opacity=".45"/>
      {state !== 'next' && <ellipse className="garden-seed" cx="16" cy="28" rx="4" ry="3" fill="#e8c27a" stroke="#5b4026" strokeWidth="1.4"/>}
      {state === 'walked' && <g className="garden-sprout">
        <path d="M16 27 L16 13" stroke="#2f7d45" strokeWidth="2.4" strokeLinecap="round"/>
        <path d="M16 19 Q8 17 7 10 Q14 11 16 17 Z" fill="#7ad08f" stroke="#2f7d45" strokeWidth="1.2"/>
        <path d="M16 16 Q24 13 25 7 Q18 8 16 14 Z" fill="#7ad08f" stroke="#2f7d45" strokeWidth="1.2"/>
        <circle cx="16" cy="10" r="3.2" fill="#fff4c2" stroke="#b07a1a" strokeWidth="1.2"/>
      </g>}
      {state === 'look' && <g className="garden-ask">
        <path d="M25 31 L25 15" stroke="#8a6440" strokeWidth="2.2"/>
        <rect x="17" y="1" width="16" height="15" rx="3" fill="#fff" stroke="#b45309" strokeWidth="1.6"/>
        <text x="25" y="12.6" textAnchor="middle" fontSize="12" fontWeight="800" fill="#8a3f06">?</text>
      </g>}
    </svg>
  );
}

export function GardenMarker({ happy }: { happy: boolean }) {
  return <Plant state={happy ? 'walked' : 'saved'}/>;
}

/** The sky band: a fence and the lantern tower; the tower lights and lanterns rise when the goal is reached. */
function Sky({ lit }: { lit: boolean }) {
  return (
    <div className="garden-sky" aria-hidden="true">
      <svg className="garden-fence" viewBox="0 0 200 20" preserveAspectRatio="none" focusable="false">
        <path d="M0 12 H200 M0 17 H200" stroke="#b08a5a" strokeWidth="2"/>
        {Array.from({ length: 11 }, (_, k) => <path key={k} d={`M${k * 20 + 2} 20 V6 l2 -3 l2 3 V20`} fill="#d8b98c" stroke="#8a6440" strokeWidth="1"/>)}
      </svg>
      <svg className="garden-tower" data-lit={lit || undefined} viewBox="0 0 40 60" width="34" height="52" focusable="false">
        <path d="M12 58 L16 20 H24 L28 58 Z" fill="#e9dcc4" stroke="#8a6440" strokeWidth="1.5"/>
        <path d="M10 20 L20 8 L30 20 Z" fill="#c75b3a" stroke="#7a3320" strokeWidth="1.5"/>
        <circle className="garden-tower-lamp" cx="20" cy="27" r="4.5" fill={lit ? '#ffd36e' : '#f3ead8'} stroke="#8a6440" strokeWidth="1.2"/>
      </svg>
      {lit && <span className="garden-lanterns">{[0, 1, 2].map(k => (
        <svg key={k} className="garden-lantern" style={{ ['--k' as string]: k }} viewBox="0 0 16 22" width="16" height="22" focusable="false">
          <path d="M5 3 H11 M8 3 V5" stroke="#8a3f06" strokeWidth="1.2"/>
          <rect x="3" y="5" width="10" height="13" rx="5" fill="#ffb347" stroke="#8a3f06" strokeWidth="1.2"/>
          <path d="M6 20 H10" stroke="#8a3f06" strokeWidth="1.2"/>
        </svg>
      ))}</span>}
    </div>
  );
}

export function GardenScene({ t, locale, recipe, rows, names, at, row: r, col, example, target, current, view, source, roundOf, onPick, onChoose, stoneRef, soft, model, phase, explorer }: GameSceneProps) {
  // An unchecked box cheers with the fits mood, but its words stay saved / fits your pattern, never right (Relief 08:25 P1).
  const moodWord = (mood: string) => (mood === 'fits' ? `, ${soft === 'pattern' ? t.softPattern : soft === 'saved' ? t.softSaved : t.stageFits}` : mood === 'look' ? `, ${t.stageLook}` : '');
  const mood = view?.mark === 'fits' ? 'fits' : view?.mark === 'look' ? 'look' : 'idle';
  // Beds: a start column for both loops groups the rounds by the child's outer value (2564 Q3's y then x, model.beds);
  // a table whose inner loop runs inside one row plants one full-width furrow per round, staked with its loop value.
  const loop = recipe.loop;
  const startOf = (name: string | undefined) => (name ? recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === name) : -1);
  const innerCol = loop?.outer ? startOf(loop.name) : -1;
  const grouped = startOf(loop?.outer) >= 0 && innerCol >= 0;
  const round = new Map(model.rounds.map(each => [each.row, each]));
  const stake = (name: string, value: string) => `${name} = ${value || '?'}`;
  // A table whose inner loop runs inside one row (2564 Q1) plants all its rounds in one furrow, each plot tagged with its
  // loop value, and the next plot and the fog close the same furrow (Relief 16:39 P2 16: a bed per round left ~2 in view).
  const allBeds = grouped
    ? model.beds.map(bed => ({ key: stake(loop!.outer!, bed.key), rows: bed.rows, whole: false }))
    : model.rounds.length ? [{ key: loop ? loop.name : '', rows: model.rounds.map(slot => slot.row), whole: true }] : [];
  // A bed keeps its key (its own first round) as its window moves, so a new plot never redraws the plots before it.
  const beds = allBeds.slice(-BED_WINDOW).map(bed => ({ ...bed, first: bed.rows[0], more: bed.rows.length > PLOT_WINDOW, rows: bed.rows.slice(-PLOT_WINDOW) }));
  const next = model.next ? model.nextRow : -1;
  const stops = [...beds.flatMap(bed => bed.rows), ...(next >= 0 ? [next] : [])];
  // The chosen round is marked current only where it is drawn; otherwise the last stop keeps the tab stop, claiming nothing.
  const chosen = stops.includes(r) ? r : -1;
  const tabStop = chosen >= 0 ? chosen : stops.at(-1) ?? -1;
  const keys = useStops(stops, col, onChoose);
  // The plant tag: the child's inner value (grouped), else the value of the box being written in that round.
  const tagOf = (row: number) => norm(rows[row]?.[grouped ? innerCol : loop ? loop.column : col]) || '?';
  // One furrow: the next plot closes the last bed; grouped beds keep a bed of their own for the next round.
  const inline = !grouped && beds.length > 0;
  const word = (each: SlotState) => (each === 'walked' ? `, ${t.gameDone}` : each === 'look' ? `, ${t.stageLook}` : `, ${t.softSaved}`);
  // The helpers stand at the bed of the chosen round (brief 1.2: the explorer points, Tumtum plants): Tumtum cheers on a value
  // that fits (or a saved one), thinks on a look again, and waits otherwise. Every bed keeps their column, so the beds never shift.
  // When the chosen round is not drawn (behind the "⋮"), the helpers wait at the next bed, idle: no pose for a round not shown.
  const helperRow = chosen >= 0 ? chosen : next;
  const tumtum: Pose = chosen < 0 ? 'idle' : mood === 'look' ? 'look' : mood === 'fits' ? 'fits' : 'idle';
  const helpers = (here: boolean) => (
    <span className="garden-helpers" aria-hidden="true">
      {here && <>
        {explorer && <span className="garden-explorer"><span className="garden-breathe">{explorer}</span></span>}
        <span className="garden-tumtum"><FriendArt friend="tumtum" pose={tumtum} className="garden-breathe"/></span>
      </>}
    </span>
  );
  // Where the soil scrolls on its own (a fitted laptop page), the chosen plot is kept in view: only the soil scrolls, never
  // the page (Relief 15:32 P1 10: the latest and chosen beds must stay visible).
  const soilRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = soilRef.current; const now = box?.querySelector<HTMLElement>('[data-now]') ?? box?.querySelector<HTMLElement>('[data-next]');
    if (!box || !now) return;
    // The whole bed of the chosen plot (its stake and helpers too: Relief 16:39 P2 15), once layout has settled.
    const bed = now.closest('.garden-bed') ?? now;
    const keep = (frame: Element, axis: 'x' | 'y', target: Element) => {
      const view = frame.getBoundingClientRect(); const spot = target.getBoundingClientRect();
      const [start, end, viewStart, viewEnd] = axis === 'y' ? [spot.top, spot.bottom, view.top, view.bottom] : [spot.left, spot.right, view.left, view.right];
      const shift = start < viewStart ? start - viewStart - 8 : end > viewEnd ? end - viewEnd + 8 : 0;
      if (axis === 'y') frame.scrollTop += shift; else frame.scrollLeft += shift;
    };
    // The plot's own furrow first (sideways), then the soil (up and down, the whole bed).
    let frame = 0;
    const run = () => {
      const furrow = now.closest('.garden-furrow');
      // One furrow (2564 Q1), the chosen round the latest or the next: its end comes into view, so the chosen plot, the
      // next plot, the fog and Mok are seen together (Relief 16:39 P2 20).
      const atEnd = inline && (chosen === next || chosen === model.rounds.at(-1)?.row);
      if (furrow && furrow.scrollWidth > furrow.clientWidth) { if (atEnd) furrow.scrollLeft = furrow.scrollWidth; else keep(furrow, 'x', now); }
      if (box.scrollHeight > box.clientHeight) keep(box, 'y', bed);
    };
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(run); });
    return () => cancelAnimationFrame(frame);
  }, [chosen, model.mok, beds.length]);
  // The fog lies beyond the next plot, Mok at its edge: one place past the child's newest round, so Mok's place is the
  // committed rounds and nothing else (brief R2, check 16), and the fog never covers a written plot.
  const fog = <span className="garden-fog" aria-hidden="true"><span className="garden-mok"><FriendArt friend="mok" pose={model.mok > 0 ? 'retreat' : 'idle'} className="garden-breathe"/></span></span>;
  const plot = (row: number, label: string, art: ReactNode, extra: Record<string, unknown>) => (
    <button key={row} ref={stoneRef(row)} type="button" className="garden-plot" data-stop={row} data-now={row === chosen || undefined} {...extra}
      tabIndex={row === tabStop ? 0 : -1} aria-current={row === chosen ? 'step' : undefined} aria-label={label}
      onClick={() => onPick(row, col)} onKeyDown={event => keys.onKeyDown(event, row)}>{art}</button>
  );
  return (
    <div className="trace-game-scene trace-garden" data-goal={model.goal} data-beat={phase === 'idle' ? undefined : phase} style={{ ['--mok' as string]: model.mok }}>
      <Sky lit={model.goal === 'reached'}/>
      {/* At the goal the fog is gone and Mok is blown away across the sky (pose away), never bigger or stronger. */}
      {model.goal === 'reached' && <span className="garden-mok" data-away="" aria-hidden="true"><FriendArt friend="mok" pose="away"/></span>}
      {/* The variables as seed packets: the one being written speaks its sum, as the slimes do. */}
      <div className="garden-packets">
        {names.map((name, k) => {
          const value = at(name); const isTarget = k === target; const own = isTarget ? mood : 'idle';
          const pick = recipe.cells.findIndex(cell => cell.target === name);
          return (
            <button key={name} type="button" className="garden-packet" data-target={isTarget || undefined} data-mood={own} data-source={k === source || undefined}
              style={{ ['--band' as string]: COLOURS[k % COLOURS.length] }} disabled={r < example} aria-label={`${name} = ${value || '?'}${moodWord(own)}`} onClick={() => onPick(r, pick)}>
              <code className="garden-packet-name" translate="no" lang="en" dir="ltr" aria-hidden="true">{name}</code>
              <code className="garden-packet-value" translate="no" lang="en" dir="ltr" aria-hidden="true">{value || '?'}</code>
            </button>
          );
        })}
      </div>
      {/* What the box being written works out, on its own line under the packets (Relief 15:32 P2 12: a chip over a packet
          covered its neighbour and ran past the frame): the child's own numbers in the sum, its source, or the code line. */}
      {target >= 0 && (
        <p className="garden-sum" aria-hidden="true">
          {view?.filled ? <><code className="garden-sum-name" translate="no" lang="en" dir="ltr">{names[target]} =</code>{' '}<code translate="no" lang="en" dir="ltr"><Boxed text={view.filled} locale={locale}/></code></>
            : view?.from ? sourceName(t, recipe.cells[view.from.column], roundOf(r + view.from.row))
            : current.text ? <code translate="no" lang="en" dir="ltr"><Boxed text={current.text} locale={locale}/></code> : '?'}
        </p>
      )}
      {/* The soil plot: always there, beds of the child's committed rounds in it, the plain next plot, fog beyond. */}
      <div ref={soilRef} className="garden-soil" role="group" aria-label={t.gameTrack}>
        {/* The beds sit in one block that centres itself while it fits and scrolls from its top when it does not. */}
        <div className="garden-beds">
        {allBeds.length > beds.length && <span className="garden-earlier" aria-hidden="true" title={t.sceneEarlier}>⋮</span>}
        {/* Tilled soil before any round: texture only, never a count. */}
        {!beds.length && <span className="garden-tilled" aria-hidden="true"><i/><i/><i/></span>}
        {beds.map(bed => (
          <div key={`${bed.key}-${bed.first}`} className="garden-bed" data-whole={bed.whole || undefined}>
            {helpers(bed.rows.includes(helperRow) || (inline && helperRow === next))}
            <code className="garden-stake" translate="no" lang="en" dir="ltr" aria-hidden="true">{bed.key}</code>
            <span className="garden-furrow">
              {bed.more && <span className="garden-earlier" aria-hidden="true" title={t.sceneEarlier}>⋮</span>}
              {bed.rows.map(row => {
                const each = round.get(row)?.state ?? 'saved';
                // The plant grows on a sprout (every box the code can check fits); the words keep the round's own state.
                const grown: SlotState = each === 'look' ? 'look' : round.get(row)?.sprout ? 'walked' : 'saved';
                return plot(row, `${roundOf(row)}${word(each)}`, <>
                  <Plant state={grown}/><code className="garden-tag" translate="no" lang="en" dir="ltr" aria-hidden="true">{tagOf(row)}</code>
                </>, { 'data-state': each });
              })}
              {inline && next >= 0 && <>{plot(next, t.sceneNext, <Plant state="next"/>, { 'data-next': '' })}{fog}</>}
            </span>
          </div>
        ))}
        {!inline && next >= 0 && (
          <div className="garden-bed" data-next="">
            {helpers(helperRow === next)}
            <span className="garden-stake-space" aria-hidden="true"/>
            <span className="garden-furrow">
              {plot(next, t.sceneNext, <Plant state="next"/>, { 'data-next': '' })}
              {fog}
            </span>
          </div>
        )}
        </div>
        {model.goal === 'look' && <b className="garden-goal-sign" aria-hidden="true">?</b>}
        {model.goal === 'saved' && <b className="garden-goal-sign" aria-hidden="true">{t.softSaved}</b>}
      </div>
    </div>
  );
}
