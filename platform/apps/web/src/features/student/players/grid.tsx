// The grid lesson player (lessons.kind = 'grid'): Coding Knight Level 1 (Owner 20 Nov 11:24). Pong the knight walks a
// grid one tile per tap, lights the lanterns with the lightning button and ends on the camp flag; seven tasks on a trail.
// The rules are knight/rules.ts, the tasks knight/tasks.ts (each proved finishable), the words knight/copy.ts.
// Progress: the draft (code) is the stars per finished task as JSON, saved after every finished task. When all seven are
// finished the player records one run whose checks are the seven tasks, then asks complete_lesson: XP is written only
// there. Stars are the game's own.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Zap } from 'lucide-react';
import { FaceCard, GameZone, GridBoard, MoveDock, Pong, TaskTrail } from '@algorithmics/ui';
import type { GridCell, MoveKey, SpriteClip, TrailStop } from '@algorithmics/ui';
import { cue, isCalm, loadMotion } from '@algorithmics/course-sdk';
import { PONG_PORTRAIT } from '@algorithmics/posn/expedition';
import { kitFaces, kitMood, kitSprite } from './knight/kitSprite';
import type { Evidence, PlayerModule, PlayerProps } from '../players';
import { readBoard, startState, starsFor, tap } from './knight/rules';
import type { Outcome, State, Tap } from './knight/rules';
import { KNIGHT_VERSION, knightTasks } from './knight/tasks';
import { knightCopy } from './knight/copy';
import lanternArt from './knight/art/lantern.webp';
import flagArt from './knight/art/flag.webp';
import rockArt from './knight/art/rock.webp';
import './grid.css';

const LESSON = { slug: 'ck-l1', title: { en: 'Coding Knight · Level 1', th: 'อัศวินนักโค้ด · ด่านที่ 1' } } as const;
const art = { lantern: lanternArt, flag: flagArt, rock: rockArt };
type Stars = Record<string, number>;

/** The saved draft: stars per finished task. Anything else (an old or empty draft) starts the level fresh. */
export function readDraft(code: string): Stars {
  try {
    const value = JSON.parse(code) as { v?: number; stars?: Record<string, unknown> };
    // v1 drafts were the 7-task layout: their stars do not belong to the 12 stages, so they start fresh.
    if (value?.v !== 2 || !value.stars) return {};
    return Object.fromEntries(Object.entries(value.stars).filter(([id, n]) => knightTasks.some((t) => t.id === id) && typeof n === 'number' && n >= 1 && n <= 3)) as Stars;
  } catch { return {}; }
}
export const writeDraft = (stars: Stars) => JSON.stringify({ v: 2, stars });
/** The first task not finished yet (or the last one when all are). */
export function firstOpen(stars: Stars): number {
  const i = knightTasks.findIndex((t) => !stars[t.id]);
  return i < 0 ? knightTasks.length - 1 : i;
}
/** A trail stop's state: the task on the board, a finished one, one that can be played (the one before it is finished),
 *  or one still locked. */
export function stopState(stars: Stars, i: number, current: number): TrailStop['state'] {
  if (i === current) return 'now';
  if (stars[knightTasks[i].id]) return 'done';
  return i === 0 || stars[knightTasks[i - 1].id] ? 'open' : 'ahead';
}

/** The evidence of a finished level: one check per task, passed when it has stars. */
export function levelEvidence(stars: Stars, attempts: number, prediction: Evidence['prediction']): Evidence {
  const checks = knightTasks.map((task, i) => ({ id: task.id, label: { en: `Stage ${i + 1}`, th: `ด่านย่อยที่ ${i + 1}` }, passed: !!stars[task.id] }));
  return { result: { error: null }, checks, passed: checks.every((c) => c.passed), contentVersion: KNIGHT_VERSION, lessonId: LESSON.slug,
    code: writeDraft(stars), attempts, hintsUsed: 0, answerRevealed: false, prediction };
}

function sayFor(outcome: Outcome, t: (typeof knightCopy)['en']): string | null {
  switch (outcome.kind) {
    case 'blocked': return outcome.by === 'rock' ? t.say.rock : outcome.by === 'gap' ? t.say.gap : t.say.edge;
    case 'no-lantern': return t.say.noLantern;
    case 'already-lit': return t.say.already;
    case 'lit': return t.say.lit(outcome.shown);
    default: return null;
  }
}

function GridPlayer({ locale, initialCode, initialAttempts = 0, initialCompleted, initialPrediction, onProgress, onRun, onComplete }: PlayerProps) {
  const t = knightCopy[locale];
  const [stars, setStars] = useState<Stars>(() => readDraft(initialCode));
  const [index, setIndex] = useState(() => firstOpen(readDraft(initialCode)));
  const task = knightTasks[index];
  const board = useMemo(() => readBoard(task), [task]);
  const [state, setState] = useState<State>(() => startState(board));
  const [line, setLine] = useState<{ text: string; mood: 'right' | 'look' | 'idle' }>({ text: t.say.start, mood: 'idle' });
  const [clip, setClip] = useState<SpriteClip>('idle');
  const [beat, setBeat] = useState(0);
  const [mood, setMood] = useState<'bump' | 'win' | undefined>();
  // Kit faces the way he last walked (his strips face right; left mirrors them).
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [attempts, setAttempts] = useState(initialAttempts);
  const [saving, setSaving] = useState<'idle' | 'busy' | 'failed' | 'done'>(initialCompleted ? 'done' : 'idle');
  const clipTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stageRef = useRef<HTMLDivElement>(null);
  const [motion, setMotion] = useState<Awaited<ReturnType<typeof loadMotion>>>(null);
  useEffect(() => { let live = true; void loadMotion().then(gsap => { if (live) setMotion(gsap); }); return () => { live = false; }; }, []);
  useEffect(() => () => clearTimeout(clipTimer.current), []);
  // A win disables the move keys, so focus goes to the win card's main button; leaving the card returns it to the dock.
  const mainAfter = useRef<HTMLButtonElement>(null);
  const wasWon = useRef(false);
  useEffect(() => {
    const zone = stageRef.current;
    if (state.won) { (mainAfter.current ?? zone?.querySelector<HTMLButtonElement>('.ck-after button'))?.focus({ preventScroll: true }); wasWon.current = true; }
    else if (wasWon.current) { wasWon.current = false; zone?.querySelector<HTMLButtonElement>('.kit-move-key:not(:disabled)')?.focus({ preventScroll: true }); }
  }, [state.won]);
  const allDone = knightTasks.every((x) => stars[x.id]);

  const open = useCallback((i: number) => {
    const next = knightTasks[i];
    setIndex(i); setState(startState(readBoard(next))); setLine({ text: t.say.start, mood: 'idle' }); setMood(undefined); setClip('idle'); setFacing('right');
    // On a phone the Next stage button is under the board: bring the new board back into view (self-score 390/375/360).
    const stage = stageRef.current;
    if (stage && stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: 'start', behavior: isCalm() ? 'auto' : 'smooth' });
  }, [locale]);
  // A language switch rewrites the idle line in the new language.
  useEffect(() => { setLine((was) => (was.mood === 'idle' ? { text: t.say.start, mood: 'idle' } : was)); }, [t]);

  const play = useCallback((what: Tap) => {
    if (state.won) return;
    if (what === 'left' || what === 'right') setFacing(what);
    const { state: next, outcome } = tap(board, state, what);
    setState(next);
    clearTimeout(clipTimer.current);
    if (outcome.kind === 'moved' && outcome.won) {
      {
        const got = starsFor(next.taps, task.fewest);
        const best = { ...stars, [task.id]: Math.max(stars[task.id] ?? 0, got) };
        const runs = attempts + 1;
        setStars(best); setAttempts(runs); setMood('win'); setClip('cheer');
        setLine({ text: t.say.won(got, next.taps, task.fewest), mood: 'right' });
        onProgress({ code: writeDraft(best), attempts: runs });
        cue('win');
        return;
      }
    }
    const say = sayFor(outcome, t);
    if (outcome.kind === 'blocked' || outcome.kind === 'no-lantern' || outcome.kind === 'already-lit') {
      setMood('bump'); setBeat((b) => b + 1); setClip('look-again'); cue('look');
    } else if (outcome.kind === 'lit') {
      setMood(undefined); setClip('cheer'); cue('right');
    } else {
      setMood(undefined); setClip('walk'); cue('tap');
      clipTimer.current = setTimeout(() => setClip('idle'), 260);
    }
    if (say) setLine({ text: say, mood: outcome.kind === 'lit' ? 'right' : 'look' });
  }, [attempts, board, onProgress, stars, state, t, task]);

  const finish = async () => {
    if (!allDone || saving === 'busy') return;
    setSaving('busy');
    try {
      const evidence = levelEvidence(stars, Math.max(1, attempts), initialPrediction ?? null);
      await onRun(evidence);
      await onComplete(evidence);
      setSaving('done'); setLine({ text: t.say.allDone, mood: 'right' }); cue('pass');
    } catch { setSaving('failed'); setLine({ text: t.say.saveFailed, mood: 'look' }); }
  };

  // Arrow keys move and Space lights, unless a text field or a button that uses the key has focus.
  useEffect(() => {
    const keys: Record<string, Tap> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', ' ': 'light' };
    const onKey = (event: KeyboardEvent) => {
      const what = keys[event.key];
      const el = event.target as HTMLElement | null;
      if (!what || !board.keys.includes(what) || event.altKey || event.ctrlKey || event.metaKey || el?.closest('input, textarea, select, [contenteditable=true]')) return;
      if (what === 'light' && el?.closest('button, a')) return;
      event.preventDefault(); play(what);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [board, play]);

  const cells: GridCell[][] = Array.from({ length: board.height }, (_, y) => Array.from({ length: board.width }, (_, x) => {
    // A hidden path tile is nothing until its lantern is lit, then sand that glows once as it appears.
    const kind = board.tile({ x, y });
    if (kind === 'hidden') return board.open({ x, y }, state.lit) ? { kind: 'sand', fresh: true } : { kind: 'gap' };
    return { kind, lit: kind === 'lantern' && state.lit.includes(`${x},${y}`) };
  }));
  const stops: TrailStop[] = knightTasks.map((x, i) => ({ id: x.id, label: String(i + 1), stars: stars[x.id], state: stopState(stars, i, index) }));
  const icon = (node: typeof ArrowLeft) => { const Icon = node; return <Icon aria-hidden strokeWidth={2.25} />; };
  const dockKeys: Record<MoveKey, { name: string; icon: ReactNode }> = {
    left: { name: t.keys.left, icon: icon(ArrowLeft) }, right: { name: t.keys.right, icon: icon(ArrowRight) },
    up: { name: t.keys.up, icon: icon(ArrowUp) }, down: { name: t.keys.down, icon: icon(ArrowDown) }, light: { name: t.keys.light, icon: icon(Zap) },
  };
  const last = index === knightTasks.length - 1;
  const kitNow = kitMood({ won: state.won, taps: state.taps, bump: mood === 'bump', cheered: clip === 'cheer' });

  // One tick per stage: a finished stage is right, the rest still open (a stage has no wrong state; a bump is a look).
  const ticks = knightTasks.map((tk, i) => ({
    state: stars[tk.id] ? ('right' as const) : ('open' as const),
    label: t.taskOf(i + 1, knightTasks.length),
  }));

  // C3: the dock never changes between playing and winning (same buttons, same size); a win only disables the moves.
  const dockContent = (
    <div className="ck-dock-wrap">
      <MoveDock keys={dockKeys} show={board.keys} onTap={play} disabled={state.won} />
      <p className="ck-keys">{t.keysHint}</p>
    </div>
  );
  const winCard = state.won ? (
    <div className="ck-after" role="group" aria-labelledby="ck-after-title">
      <p id="ck-after-title" className="ck-after-title">{line.text}</p>
      <div className="ck-after-actions">
        {!last && <button ref={mainAfter} type="button" className="ck-btn ck-btn-big" data-main="" onClick={() => open(index + 1)}>{t.nextTask}<ArrowRight aria-hidden strokeWidth={2.25} /></button>}
        {last && allDone && saving !== 'done' && <button ref={mainAfter} type="button" className="ck-btn ck-btn-big" data-main="" disabled={saving === 'busy'} onClick={() => void finish()}>{saving === 'busy' ? t.say.saving : t.finish}</button>}
        <button type="button" className="ck-btn" onClick={() => open(index)}><RotateCcw aria-hidden strokeWidth={2.25} />{t.replay}</button>
      </div>
    </div>
  ) : undefined;

  return <section className="ck" lang={locale}>
    <header className="ck-head">
      <p className="ck-level">{t.level}</p>
      <TaskTrail stops={stops} label={t.trail} stateName={(s) => t.stopState(s.state, s.stars)}
        onPick={(id) => { const i = knightTasks.findIndex((x) => x.id === id); if (i >= 0) open(i); }} />
    </header>
    <div className="ck-main">
      <div ref={stageRef} className="ck-stage-wrap">
        <GameZone label={t.board} theme="desert" dock={dockContent} motion={motion} overlay={winCard}
          position={{ x: state.at.x / Math.max(1, board.width - 1), y: state.at.y / Math.max(1, board.height - 1) }}>
          <GridBoard cells={cells} at={state.at} art={art} label={t.board} mood={mood} beat={beat}
            reading={t.reading(state.at.y + 1, state.at.x + 1, state.lit.length, board.lanterns.length)}
            knight={<Pong sprite={kitSprite} clip={clip} face={facing} key={`${clip}-${beat}`} />} />
        </GameZone>
      </div>
      <aside className="ck-card" aria-labelledby="ck-task-title">
        <div className="ck-card-head">
          <figure className="ck-kit"><img className="ck-kit-face" data-mood={kitNow} src={kitFaces[kitNow]} alt="" width={64} height={64} /><figcaption className="ck-kit-name">{t.kitName}</figcaption></figure>
          <p className="ck-chip">{t.taskOf(index + 1, knightTasks.length)}</p>
        </div>
        <h2 id="ck-task-title" className="ck-idea">{task.idea[locale]}</h2>
        <ul className="ck-meters">
          {board.lanterns.length > 0 && <li>{t.lanterns(state.lit.length, board.lanterns.length)}</li>}
          <li>{t.taps(state.taps)}</li>
          <li>{t.fewest(task.fewest)}</li>
        </ul>
        <FaceCard
          face={<img src={PONG_PORTRAIT} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
          name={t.pongName}
          line={line.text}
          lineKey={`${index}-${beat}`}
          mood={state.won ? 'right' : mood === 'bump' ? 'wrong' : line.mood === 'right' ? 'right' : 'idle'}
          hint={t.hint(index + 1)}
          ticks={ticks}
          ticksLabel={t.pongTicks}
        />
        {!state.won && <div className="ck-actions">
          <button type="button" className="ck-btn" onClick={() => open(index)}><RotateCcw aria-hidden strokeWidth={2.25} />{t.reset}</button>
        </div>}
      </aside>
    </div>
  </section>;
}

export const player: PlayerModule = {
  find: (slug) => (slug === LESSON.slug ? { title: { ...LESSON.title }, starter: '' } : undefined),
  Player: GridPlayer,
};
