// The game view of "What the code does" (the Owner, 9 Oct 11:53 and 12:40: "make character more cute with more action.
// like in the penguin video or slime bubble sort. that make clear movement when you do right change but you get to the
// right direction"). Each variable is a slime of our own drawing, its value on its head and its size growing with it.
// The unit being written puts a speech bubble with its sum over its slime. A value that fits makes the slime hop, with
// its change floating up; a copy throws the number across; look again makes it wobble with a ?. Under them a path of the
// rounds: the leader steps forward for each round whose values all fit, and leaps to the flag when a far round is right.
// Techniques only from the Owner's reference videos (characters for values, sizes for amounts, a move for each change);
// no artwork, frames or words copied. Everything comes from the child's rows and the recipes: no points, no answers.
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cue, loadMotion } from '@algorithmics/course-sdk';
import { Flag } from 'lucide-react';
import type { PlayerCopy } from '../copy.ts';
import { fill, isDash, norm } from '../trace-core.ts';
import type { Locale } from '../types.ts';
import type { CellView, StageRecipe } from '../stage/model.ts';
import { softMark } from '../stage/jump.ts';
import { rowViews, sentMark, type StageFamily } from '../stage/run.ts';
import { roundStates, sceneModel } from '../stage/scene.ts';
import { valueAt } from './CodeStage.tsx';
import type { JumpState } from './JumpMath.tsx';
import { Boxed, Prose } from './Prose.tsx';
import { sceneFor } from './scenes/index.ts';
import { ACT_MS, still, useDirector, useLiveLine } from './scenes/beat.ts';
import { actCue, stageCue } from './feedback.ts';
import { newLook, stageFriendState, useHeldReaction } from './friendStates.ts';
import { actOf } from '../stage/world.ts';

/** The most round dots the path shows at once (Relief 14:19 P2 9): a window around the chosen round, then the flag. */
const PATH_WINDOW = 4;
/** How long the frame holds a round's cheer for the still scenes (Lite, reduced motion): a mark that shows, then goes. */
const CHEER_MS = 1600;
/** A box left for another box of the same round can still play its beat; a move to another round (Back, Next) never does. */
export const leftInRound = (left: { r: number; col: number }, r: number, col: number) => left.r === r && left.col !== col;

export function GameStage({ id, locale, t, example, recipe, family, rows, row: r, col, chars, charTargets, settled = () => true, jump, onPick, onChoose = onPick, module, quiet = false, code = [], run, say, explorer, replay = null, finale = 0, finished = false, runCheer = 0, failedSend = 0, failedFriend }: {
  /** "Run my answers" ended with every box checked and right (a count: each such run cheers once). */
  runCheer?: number;
  /** The attempt number of a sent answer that was not right (0 for none): the marks it brings never cheer. */
  failedSend?: number;
  /** The friend's encouraging pose after a failed hand-in, until the child edits again (defaults to any failed hand-in). */
  failedFriend?: boolean;
  id: string; locale: Locale; t: PlayerCopy; example: number; recipe: StageRecipe; family: StageFamily;
  rows: readonly (readonly string[])[]; row: number; col: number; chars: ReadonlySet<string>; charTargets: readonly boolean[];
  settled?: (column: number) => boolean; jump?: JumpState | null;
  onPick: (row: number, col: number) => void;
  /** Chooses a round without moving focus (the arrow keys on the stones); defaults to onPick. */
  onChoose?: (row: number, col: number) => void;
  /** The lesson's topic module (modules.ts slug): which scene fills the frame. */
  module?: string;
  /** The code as printed, for a scene that draws what the code shows (the letter train's array). */
  code?: readonly string[];
  /** A copy of the game (the phone's pinned strip): no sounds, no motion, so nothing plays twice. */
  quiet?: boolean;
  /** The "Run my answers" button, at the end of the frame's top bar; `say` replaces the game's line while it runs. */
  run?: ReactNode; say?: string;
  /** The round "Run my answers" is on while it runs (null otherwise). */
  replay?: number | null;
  /** A saved pass on this visit (its hand-in number), for the island's finale. */
  finale?: number;
  /** A saved pass whose right hand-in is on the sheet (this visit or an earlier one): Lite shows the scene finished. */
  finished?: boolean;
  /** The learner's explorer (the app's Avatar), passed to the scene. */
  explorer?: ReactNode;
}) {
  const views: CellView[] = rowViews(recipe, family, rows, r, chars, charTargets, settled);
  const roundOf = (row: number) => fill(t.round, { n: row + 1 });
  const current = recipe.cells[col]; const view = views[col];
  const names = [...new Set(recipe.cells.map(cell => cell.target).filter(Boolean))];
  const lastColumn = (name: string) => { let last = -1; recipe.cells.forEach((cell, c) => { if (cell.target === name) last = c; }); return last; };
  /** A variable's value at the chosen cell, as the clear view says it (never a carry the lesson withholds). */
  const at = (name: string) => valueAt(recipe, rows, name, r, col).value;
  // The change the chosen value made, floated over its slime when it fits: from the same variable's latest value earlier
  // in this row, else from the row before (Relief 14:19 P2 10: 2560 Q1's y = y+1 is +1, not +2 from the row before).
  const beforeOf = (name: string) => {
    if (current.kind !== 'start') for (let c = col - 1; c >= 0; c--) if (recipe.cells[c].target === name) return norm(rows[r]?.[c]);
    return norm(rows[r - 1]?.[lastColumn(name)]);
  };
  const before = current?.target ? beforeOf(current.target) : '';
  const now = norm(rows[r]?.[col]);
  const change = view?.mark === 'fits' && /^-?\d+$/.test(now) && /^-?\d+$/.test(before) ? Number(now) - Number(before) : null;
  // A copy's source slime: where the thrown number starts.
  const source = view?.from && recipe.cells[view.from.column]?.target ? names.indexOf(recipe.cells[view.from.column].target) : -1;
  const target = current?.target ? names.indexOf(current.target) : -1;
  // The engine's model (stage/scene.ts): what every scene draws. A round counts as walked only when every cell of it
  // fits (brief R7); a round with a look again or a cell the code cannot check is not (nor one still being typed).
  const input = { recipe, family, rows, row: r, col, example, chars, charTargets, settled, code };
  const model = sceneModel(input);
  const states = roundStates(input).map(state => state === 'given' || state === 'walked');
  let leader = 0; for (let k = 0; k < rows.length && states[k]; k++) leader = k;
  // A window of the path around the chosen round, so a long table never grows the panel.
  const from = Math.max(0, Math.min(r - Math.floor(PATH_WINDOW / 2), rows.length - PATH_WINDOW));
  const shown = rows.map((_, k) => k).slice(from, from + PATH_WINDOW);
  const { Scene, Marker, roundCue, fitsCue, ownTrack, freshPerRound } = sceneFor(module, recipe);
  const dots = useRef<(HTMLButtonElement | null)[]>([]);
  const walkedCount = states.filter(Boolean).length; const lastWalked = useRef(walkedCount); const lastFailed = useRef(failedSend);
  // One tab stop for the path: the arrow keys move between rounds (Relief 14:19 P3).
  const step = (event: KeyboardEvent, k: number) => {
    const next = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? k + 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? k - 1 : null;
    if (next === null || next < example || next >= rows.length) return;
    event.preventDefault(); onChoose(next, col);
    requestAnimationFrame(() => dots.current[next]?.focus());
  };
  const goal = jump && jump.round > rows.length ? jump.round : null;
  const won = jump?.result === 'right';
  // The loop's check with the child's value and a True/False word in colour (the recon's videos 350 and 019): at the row's
  // start, or for a nested table as it runs at the row's end. A plain loop that is false here has ended: the slimes cheer.
  const loop = recipe.loop;
  const loopValues: Record<string, string> = {};
  if (loop) {
    loopValues[loop.name] = norm(rows[r]?.[loop.column]);
    const outer = loop.outer ? recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === loop.outer) : -1;
    if (loop.outer && outer >= 0) loopValues[loop.outer] = norm(rows[r]?.[outer]);
  }
  const loopUsable = Object.values(loopValues).every(value => value && !isDash(value));
  const loopCheck = loop ? loop.next ?? loop.check : '';
  const loopFilled = loop && loopUsable ? family.fill(loopCheck, loopValues, chars) : null;
  const loopHolds = loop && loopFilled && !loop.boxed ? family.holds(loopCheck, loopValues, chars) : null;
  // A plain loop false at this row's start, or a nested one whose inner and outer checks both fail at its end (P2 2).
  const outerHolds = loop?.outerNext && loopUsable ? family.holds(loop.outerNext, loopValues, chars) : null;
  // Only when the loop's own cell fits: a wrong start value is a look again, never the end (P2 7), and a cell the code cannot
  // check never ends the loop or cheers (Relief 21:57, plan 1.3: no computed end).
  const loopCellOk = !!loop && views[loop.column]?.mark === 'fits';
  const ended = !!loop && loopCellOk && loopHolds === false && (!loop.next || outerHolds === false);
  // The game's line, in the clear view's words (P2 11): the example, a cell with no check (a printed value is shown, never
  // marked), the end, the mark, or what to do next.
  const mine = norm(rows[r]?.[col]);
  // A box the stage cannot check still answers (the Owner 06:45): saved for any value, brighter when it fits the child's pattern.
  const softAt = (k: number, c: number) => (!recipe.cells[c]?.recipe && k >= example && settled(c) && sentMark(recipe, k, c) === null ? softMark(rows, k, c) : null);
  const soft = softAt(r, col);
  // A saved or own-pattern value gets a calm, neutral beat with its own words; only a checked fits cheers (the Owner, 10 Oct
  // 21:32, reversing 06:45). The scene gets the cell's real mark (view below), so it never plays the happy act for it.
  // The chosen box's beat and its sound (brief R3; the Owner, 9 Oct 20:40): when its mark settles on the same box, never
  // on a move to another box. Bright only for checked fits; own-pattern and saved stay neutral (S2). The pinned copy
  // (quiet) plays the beat without its sound, so a sound never plays twice and the phone's pinned scene still moves.
  const markOf = (kind: string | null, cell: CellView | undefined) => (kind ? `soft-${kind}` : cell?.mark === 'fits' || cell?.mark === 'look' ? cell.mark : null);
  const beatMark = markOf(soft, view);
  // The Director (v2 plan 3.0): the column's neutral act first (the same for any value), then the mark's react.
  const act = actOf(recipe, col);
  // The box chosen last render: when the focus leaves it for another box of the same round in the same moment its mark
  // settles (Tab or Enter at the end of typing, card 6 M3), its beat still plays, aimed at that box. A move to another
  // round (Back, Next) never plays one (Relief 27 Oct 11:41).
  const shownBox = useRef({ r, col }); const left = shownBox.current;
  useEffect(() => { shownBox.current = { r, col }; });
  const leftAct = actOf(recipe, left.col);
  const leftBeat = !leftInRound(left, r, col) ? undefined : { mark: markOf(softAt(r, left.col), views[left.col]), act: leftAct, actCue: actCue(leftAct) };
  const stage = useDirector(`${r}-${col}`, beatMark, act, actCue(act), stageCue, quiet, fitsCue === 'seed' || fitsCue === 'clack' || fitsCue === 'whistle' || fitsCue === 'beep' ? fitsCue : undefined, leftBeat);
  const phase = stage.phase;
  // The neutral act holds the verdict's words too: the line under the scene and the live line wait for the react.
  const holding = phase === 'highlight' || phase === 'act';
  // The game's live line (brief 3.13, check 56): the loop's end and the reached flag, from committed values, at most one every 2 s.
  const live = useLiveLine(won ? 'won' : ended && !holding ? 'ended' : '');
  // A round the child just finished right: its sound and its dot's pop are the verdict, so they wait for the commit's react
  // (v2 plan 3.0: never during the neutral act). A burst that cut the beat, or a still device, plays them without waiting.
  const tween = useRef<{ progress: (value: number) => { kill: () => void } } | null>(null);
  const roundDue = useRef<ReturnType<typeof setTimeout> | null>(null); const latest = useRef({ leader, roundCue }); latest.current = { leader, roundCue };
  // The round's cheer for the scene's characters (the Owner 14 Oct: "when you got sequence right no celebration from
  // character"): a count the scenes watch, raised with the round's sound, so it lands on the react and never in the act.
  const [cheer, setCheer] = useState(0); const [cheering, setCheering] = useState(false); const cheerOff = useRef<ReturnType<typeof setTimeout> | null>(null);
  const celebrate = () => {
    roundDue.current = null;
    setCheer(count => count + 1); setCheering(true);
    if (cheerOff.current) clearTimeout(cheerOff.current); cheerOff.current = setTimeout(() => setCheering(false), CHEER_MS);
    // The module's round sound plays even when the round's dot is outside the path's window (Relief P3).
    if (latest.current.roundCue) cue(latest.current.roundCue);
    const dot = dots.current[latest.current.leader];
    if (dot) void loadMotion().then(gsap => { if (gsap) { tween.current?.progress(1).kill(); tween.current = gsap.fromTo(dot, { scale: 1 }, { scale: 1.3, duration: 0.15, ease: 'power2.out', yoyo: true, repeat: 1, clearProps: 'transform' }); } });
  };
  useEffect(() => {
    const was = lastWalked.current; lastWalked.current = walkedCount;
    // Rounds marked right by an answer that was sent and is not right yet: the boxes show their marks, nobody cheers.
    const failed = failedSend !== lastFailed.current; lastFailed.current = failedSend;
    if (walkedCount <= was || quiet || failed) return;
    if (still()) { celebrate(); return; }
    if (roundDue.current) clearTimeout(roundDue.current);
    roundDue.current = setTimeout(celebrate, ACT_MS.highlight + ACT_MS.act.step! + ACT_MS.react);
  }, [walkedCount, quiet, failedSend]);
  // A run of the child's answers that ended clean, every box checked: the characters cheer for it too (the Owner 14 Oct).
  const ranClean = useRef(runCheer);
  useEffect(() => { if (runCheer > ranClean.current && !quiet) celebrate(); ranClean.current = runCheer; }, [runCheer, quiet]);
  useEffect(() => { if (phase === 'react' && roundDue.current) { clearTimeout(roundDue.current); celebrate(); } }, [phase]);
  useEffect(() => () => { if (roundDue.current) clearTimeout(roundDue.current); if (cheerOff.current) clearTimeout(cheerOff.current); tween.current?.progress(1).kill(); }, []);
  // The scene's friend (Student v2 P2): one state from the beat; only the new look sends it, so the old look's scenes are unchanged.
  const look = newLook();
  const friend = useHeldReaction(look ? stageFriendState({ phase, verdict: stage.verdict, cheering: cheering || won || finale > 0, failed: failedFriend ?? failedSend > 0, look }) : undefined);
  const [commitRow, commitCol] = stage.box ? stage.box.split('-').map(Number) : [NaN, NaN];
  const commit = Number.isFinite(commitRow) && Number.isFinite(commitCol) ? { row: commitRow!, col: commitCol!, cellId: `${id}-r${commitRow}-c${commitCol}` } : null;
  // A20 (v2 plan 10.4): before the child writes anything in this lesson, the game's line teaches the page's verbs.
  const blank = rows.slice(example).every(each => each.every(cell => !norm(cell)));
  // The line under the scene says the verdict with the scene, from the react on (Relief 00:28 P2 53); during the neutral
  // act it shows the child's own value being worked out.
  const says = holding ? (mine ? '…' : t.gameIdle) : ended ? t.gameEnded : r < example ? t.stageGiven
    : !current?.recipe ? (mine ? <>{current?.target ? <code translate="no" lang="en" dir="ltr">{current.target} = {mine}</code> : <>{t.stagePrints} <code translate="no" lang="en" dir="ltr">{mine}</code></>}{soft && <> · {soft === 'pattern' ? t.softPattern : t.softSaved}</>}</> : t.stageNoCheck)
    : view?.mark === 'fits' ? t.gameFits : view?.mark === 'look' ? t.gameLook
    : mine ? '…' : blank ? t.gameLegend : t.gameIdle;
  // A19 (v2 plan 10.4): the state in words over the game, with the child's own written rounds counted (never a loop value,
  // never a count the code decides). Visual only: the section keeps its name, and the stage's live region says each mark.
  const hud = <>{run && say ? t.hudRunning : r < example ? t.hudExample : t.hudWriting}{model.rounds.length > 0 && <span className="trace-game-count"> · {fill(t.hudWritten, { n: model.rounds.length })}</span>}</>;
  return (
    <section className="trace-game" aria-labelledby={`${id}-game`} data-beat={phase === 'idle' ? undefined : phase} data-cheer={cheering || won || undefined}>
      <div className="trace-game-top">
        <h4 id={`${id}-game`} className="trace-game-title"><span className="trace-sr">{t.gameTitle}</span><span aria-hidden="true">{hud}</span></h4>
        <span className="trace-game-round">{t.gameRound} {r + 1}</span>
        {loop && (
          <span className="trace-game-check">
            <code translate="no" lang="en" dir="ltr"><Boxed text={loopFilled ?? loopCheck} locale={locale}/></code>
            {/* The check with the child's own values only: no computed True/False (brief 13 and 20a; no child-written end-check column exists). */}
          </span>
        )}
        {run}
      </div>
      {/* The module's own scene in the shared frame (the game slot: scenes/index.ts). */}
      <Scene key={freshPerRound ? `round-${r}` : 'scene'} t={t} locale={locale} recipe={recipe} rows={rows} code={code} names={names} at={at} row={r} col={col} example={example} target={target} current={current} view={view}
        change={change} source={source} now={now} ended={ended} roundOf={roundOf} onPick={onPick} onChoose={onChoose}
        soft={soft} walked={states} gate={loop ? { text: loopFilled ?? loopCheck, holds: loopHolds } : null}
        stoneRef={k => node => { dots.current[k] = node; }} model={model} phase={phase} act={stage.act} verdict={stage.verdict} quiet={quiet} commit={commit} explorer={explorer} replay={replay} finale={finale} finished={finished} cheer={cheer} won={won} views={views} settled={settled} friend={friend}/>
      <p className="trace-game-says" aria-hidden="true">{say ?? says}</p>
      {/* The path of rounds: steps forward for each round that fits, toward the far goal. A scene with its own stones keeps
          only the far goal here, so there is one round tracker (brief B5). */}
      {ownTrack ? (goal || won) && (
        <div className="trace-game-path" data-won={won || undefined}>
          <span className="trace-game-goal" data-won={won || undefined} aria-hidden="true">
            {won && <span className="trace-game-leader" data-won=""><Marker happy/></span>}
            <Flag size={14}/>{goal ?? '?'}
          </span>
        </div>
      ) : (
      <div className="trace-game-path" role="group" aria-label={t.gameTrack} data-won={won || undefined}>
        {from > 0 && <span className="trace-game-dots" aria-hidden="true">···</span>}
        {shown.map(k => (
          <button key={k} ref={node => { dots.current[k] = node; }} type="button" className="trace-game-dot" data-now={k === r || undefined} data-walked={states[k] || undefined} disabled={k < example}
            tabIndex={k === r ? 0 : -1} aria-current={k === r ? 'step' : undefined}
            aria-label={`${roundOf(k)}${k < example ? '' : states[k] ? `, ${t.gameDone}` : ''}`} onClick={() => onPick(k, col)} onKeyDown={event => step(event, k)}>
            {k + 1}{k === leader && !won && <span className="trace-game-leader" aria-hidden="true"><Marker happy={!!states[k] && k > 0}/></span>}
          </button>
        ))}
        <span className="trace-game-dots" aria-hidden="true">···</span>
        <span className="trace-game-goal" data-won={won || undefined} aria-hidden="true">
          {won && <span className="trace-game-leader" data-won=""><Marker happy/></span>}
          <Flag size={14}/>{goal ?? '?'}
        </span>
      </div>
      )}
      {/* Confetti only on the win the game already has (the flag reached: Relief 07:06), visual only; calm shows none. */}
      {won && <div className="trace-confetti" aria-hidden="true">{Array.from({ length: 16 }, (_, k) => <i key={k} style={{ ['--k' as string]: k }}/>)}</div>}
      {won && <p className="trace-game-says" aria-hidden="true"><Prose text={fill(t.gameWon, { round: roundOf((goal ?? 1) - 1) })}/></p>}
      {/* The loop's end and the reached flag, said once to a screen reader (audit P2-5): the lines above are visual only,
          and the stage's live region says each mark. Always there, so a change in it is read out. */}
      <p className="trace-sr" aria-live="polite">{live === 'won' ? <Prose text={fill(t.gameWon, { round: roundOf((goal ?? 1) - 1) })}/> : live === 'ended' ? t.gameEnded : ''}</p>
    </section>
  );
}
