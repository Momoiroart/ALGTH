// The scene engine's primitives (Lantern Isles brief R1, R2, R4, R10): Track (rounds as stones, a plain next stone, the
// fog, Mok and the goal), Grid (beds of plots for nested loops), Pointer (a lamp over the child's index) and Holder (a
// variable's tag). Each draws only a SceneModel (stage/scene.ts): the child's committed rounds, their states and the
// child's own text; a scene gives the art (characters, props) as children. Any course with a StageRecipe uses them.
import type { KeyboardEvent, ReactNode } from 'react';
import type { PlayerCopy } from '../../copy.ts';
import type { SceneHolder, SceneModel, SlotState } from '../../stage/scene.ts';

const stateWord = (t: PlayerCopy, state: SlotState) => (state === 'walked' ? `, ${t.gameDone}` : state === 'look' ? `, ${t.stageLook}` : state === 'saved' ? `, ${t.softSaved}` : '');

/**
 * Arrow keys move between the stops a group draws (one tab stop): chooses that round and focuses its stop. The scene
 * is drawn again for the new round, so the stop is found by its round inside the game frame, which stays (Relief 12:06).
 */
export function useStops(rows: readonly number[], col: number, onChoose: (row: number, col: number) => void) {
  const onKeyDown = (event: KeyboardEvent<HTMLElement>, row: number) => {
    const at = rows.indexOf(row);
    const to = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? rows[at + 1] : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? rows[at - 1] : undefined;
    if (to === undefined) return;
    event.preventDefault(); onChoose(to, col);
    const frame = event.currentTarget.closest('.trace-game') ?? event.currentTarget.parentElement;
    requestAnimationFrame(() => frame?.querySelector<HTMLButtonElement>(`[data-stop="${to}"]`)?.focus());
  };
  return { onKeyDown };
}

/**
 * The rounds as a track (R2): the child's committed rounds (the last six; older ones as an "earlier rounds" strip), one
 * plain next stone with no number, then fog with Mok at its edge, and the goal at the far end, fogged until the child's
 * end-check cell fits. The explorer stands on the chosen round's stone. Every stone is a button; one tab stop.
 */
export function Track({ t, model, roundOf, onPick, onChoose = onPick, stoneRef, explorer, mok, goal, face }: {
  t: PlayerCopy; model: SceneModel; roundOf: (row: number) => string;
  onPick: (row: number, col: number) => void;
  /** Chooses a round without moving focus (the arrow keys); defaults to onPick. */
  onChoose?: (row: number, col: number) => void;
  /** The frame's handle on a stone (it pops the one just walked). */
  stoneRef?: (row: number) => (node: HTMLButtonElement | null) => void;
  explorer?: ReactNode; mok?: ReactNode; goal?: ReactNode;
  /**
   * What a committed stone shows (default: its round number). A scene may show the child's own value there (Longan Meadow:
   * the counter as typed, GPT S10); it must come from the child's rows, never a computed value. The next stone stays blank.
   */
  face?: (row: number) => ReactNode;
}) {
  const next = model.next ? model.nextRow : -1;
  const stops = [...model.slots.map(slot => slot.row), ...(next >= 0 ? [next] : [])];
  const chosen = stops.includes(model.row) ? model.row : stops.at(-1) ?? -1;
  const keys = useStops(stops, model.col, onChoose);
  const stop = (row: number, label: string, body: ReactNode, extra: Record<string, unknown>) => (
    <button key={row} ref={stoneRef?.(row)} type="button" className="scene-stone" data-stop={row} data-now={row === chosen || undefined} {...extra}
      tabIndex={row === chosen ? 0 : -1} aria-current={row === chosen ? 'step' : undefined} aria-label={label}
      onClick={() => onPick(row, model.col)} onKeyDown={event => keys.onKeyDown(event, row)}>
      {body}{row === chosen && explorer && <span className="scene-explorer" aria-hidden="true">{explorer}</span>}
    </button>
  );
  return (
    <div className="scene-track" role="group" aria-label={t.gameTrack} data-goal={model.goal}>
      {model.earlier.length > 0 && <span className="scene-earlier" aria-hidden="true" title={t.sceneEarlier}>···</span>}
      {model.slots.map(slot => stop(slot.row, `${roundOf(slot.row)}${stateWord(t, slot.state)}`, <span className="scene-stone-n">{face ? face(slot.row) : slot.row + 1}</span>, { 'data-state': slot.state }))}
      {next >= 0 && stop(next, t.sceneNext, null, { 'data-next': '' })}
      <span className="scene-fog" aria-hidden="true">{model.goal !== 'reached' && mok && <span className="scene-mok">{mok}</span>}</span>
      <span className="scene-goal" data-state={model.goal} aria-hidden="true">
        {goal}
        {model.goal === 'look' && <b className="scene-goal-sign">?</b>}
        {model.goal === 'saved' && <b className="scene-goal-chip">{t.softSaved}</b>}
      </span>
    </div>
  );
}

/** Nested loops (Grid): a bed per outer round the child wrote, a plot per committed round in it, then the plain next plot. */
export function Grid({ t, model, roundOf, onPick, onChoose = onPick, plot }: {
  t: PlayerCopy; model: SceneModel; roundOf: (row: number) => string;
  onPick: (row: number, col: number) => void;
  onChoose?: (row: number, col: number) => void;
  /** The art in a plot (a sprout, a flower), drawn from that round's state only. */
  plot?: (row: number, state: SlotState) => ReactNode;
}) {
  const state = new Map(model.slots.map(slot => [slot.row, slot.state]));
  const next = model.next ? model.nextRow : -1;
  const rows = [...model.beds.flatMap(bed => bed.rows), ...(next >= 0 ? [next] : [])];
  const chosen = rows.includes(model.row) ? model.row : rows.at(-1) ?? -1;
  const keys = useStops(rows, model.col, onChoose);
  const button = (row: number, label: string, body: ReactNode, extra: Record<string, unknown>) => (
    <button key={row} type="button" className="scene-plot" data-stop={row} data-now={row === chosen || undefined} {...extra}
      tabIndex={row === chosen ? 0 : -1} aria-current={row === chosen ? 'step' : undefined} aria-label={label}
      onClick={() => onPick(row, model.col)} onKeyDown={event => keys.onKeyDown(event, row)}>{body}</button>
  );
  return (
    <div className="scene-grid" role="group" aria-label={t.gameTrack} data-goal={model.goal}>
      {model.beds.map(bed => (
        <div key={`${bed.key}-${bed.rows[0]}`} className="scene-bed">
          <span className="scene-bed-key" aria-hidden="true" translate="no">{bed.key}</span>
          {bed.rows.map(row => {
            const each = state.get(row) ?? 'saved';
            return button(row, `${roundOf(row)}${stateWord(t, each)}`, plot?.(row, each), { 'data-state': each });
          })}
        </div>
      ))}
      {next >= 0 && <div className="scene-bed" data-next="">{button(next, t.sceneNext, null, { 'data-next': '' })}</div>}
    </div>
  );
}

/**
 * An index (Pointer): a lamp over the stop whose label is the child's own value of the index at the chosen cell. The
 * stops come from the scene: code literals (a literal array size) or the values the child wrote (model.index.values).
 */
export function Pointer({ model, stops, render }: { model: SceneModel; stops: readonly string[]; render: (stop: string, lit: boolean) => ReactNode }) {
  const at = model.index?.text ?? '';
  return (
    <div className="scene-pointer" aria-hidden="true">
      {stops.map(stop => <span key={stop} className="scene-pointer-stop" data-lit={stop === at || undefined}>{render(stop, stop === at)}</span>)}
    </div>
  );
}

/** A variable (Holder): its art, sized by the child's number against the child's own largest one, and its tag. */
export function Holder({ t, holder, disabled, onPick, children }: { t: PlayerCopy; holder: SceneHolder; disabled?: boolean; onPick: () => void; children?: ReactNode }) {
  const word = holder.mark === 'fits' ? `, ${t.stageFits}` : holder.mark === 'look' ? `, ${t.stageLook}` : holder.mark === 'saved' ? `, ${t.softSaved}` : holder.mark === 'pattern' ? `, ${t.softPattern}` : '';
  return (
    <button type="button" className="scene-holder" data-mark={holder.mark} data-active={holder.active || undefined} disabled={disabled}
      style={{ ['--size' as string]: holder.size ?? 0.5 }} aria-label={`${holder.name} = ${holder.text || '?'}${word}`} onClick={onPick}>
      <span className="scene-holder-art" aria-hidden="true">{children}</span>
      <span className="scene-holder-tag" aria-hidden="true" translate="no">{holder.name} = {holder.text || '?'}</span>
    </button>
  );
}
