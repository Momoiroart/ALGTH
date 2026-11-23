// The grid lesson player (lessons.kind = 'grid'): Coding Knight Level 1 (Owner 20 Nov 11:24). Pong the knight walks a
// grid one tile per tap, lights the lanterns with the lightning button and ends on the camp flag; seven tasks on a trail.
// The rules are knight/rules.ts, the tasks knight/tasks.ts (each proved finishable), the words knight/copy.ts.
// Progress: the draft (code) is the stars per finished task as JSON, saved after every finished task. When all seven are
// finished the player records one run whose checks are the seven tasks, then asks complete_lesson: XP is written only
// there. Stars are the game's own.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Flame, RotateCcw, Sprout, Zap } from 'lucide-react';
import { FaceCard, GameZone, GridBoard, MoveDock, Pong, ProgramStrip, TaskTrail } from '@algorithmics/ui';
import type { GridCell, MoveKey, SpriteClip, TrailStop } from '@algorithmics/ui';
import { cue, isCalm, loadMotion } from '@algorithmics/course-sdk';
import { actionCommitAt, actionHoldFor } from './knight/actionFeel';
import { PONG_PORTRAIT } from '@algorithmics/posn/expedition';
import { kitFaces, kitMood, kitSprite } from './knight/kitSprite';
import type { Evidence, PlayerModule, PlayerProps } from '../players';
import { readBoard, startState, starsFor, tap } from './knight/rules';
import type { Outcome, State, Tap, Task } from './knight/rules';
import { KNIGHT_VERSION, knightTasks } from './knight/tasks';
import { knightCopy, type KnightCopy } from './knight/copy';
import { OASIS_VERSION, oasisTasks } from './knight/tasks-oasis';
import { oasisCopy, type OasisCopy } from './knight/copy-oasis';
import { CAVE_VERSION, caveTasks } from './knight/tasks-cave';
import { caveCopy, type CaveCopy } from './knight/copy-cave';
import { planCopy, type PlanCopy } from './knight/copy-plan';
import { PLAN_VERSION, planTasks, type PlanTask } from './knight/tasks-plan';
import { guardianCopy } from './knight/copy-guardians';
import { GUARDIAN_VERSION, guardianTasks } from './knight/tasks-guardians';
import crateArt from './knight/art/crate.webp';
import { oasisBloom } from './knight/growth';
import crabArt from './knight/art/crab.webp';
import pitArt from './knight/art/pit.webp';
import lanternArt from './knight/art/lantern.webp';
import flagArt from './knight/art/flag.webp';
import rockArt from './knight/art/rock.webp';
import seedArt from './knight/art/seed.webp';
import palmArt from './knight/art/palm.webp';
import flowerArt from './knight/art/flower.webp';
import wellArt from './knight/art/well.webp';
import './grid.css';

interface LessonConfig {
  slug: string;
  version: string;
  title: Record<'en' | 'th', string>;
  tasks: readonly TaskTask[];
  copy: Record<'en' | 'th', AnyCopy>;
  theme: 'desert' | 'frost' | 'star';
  obstacle?: 'cave';
  art: { lantern?: string; flag: string; rock: string; seed?: string; palm?: string; flower?: string; well?: string; crab?: string; pit?: string; crate?: string; guardian?: string; rubble?: string };
}
type AnyCopy = KnightCopy | OasisCopy | CaveCopy | PlanCopy;
type TaskTask = Task & { idea: { en: string; th: string }; fewest: number; solution?: readonly Tap[] };
const icon = (node: typeof ArrowLeft) => { const Icon = node; return <Icon aria-hidden strokeWidth={2.25} />; };

const LESSONS: Record<string, LessonConfig> = {
  'ck-l1': {
    slug: 'ck-l1',
    version: KNIGHT_VERSION,
    title: { en: 'Coding Knight · Level 1', th: 'อัศวินนักโค้ด · ด่านที่ 1' },
    tasks: knightTasks,
    copy: knightCopy,
    theme: 'desert',
    art: { lantern: lanternArt, flag: flagArt, rock: rockArt },
  },
  'ck-l2': {
    slug: 'ck-l2',
    version: OASIS_VERSION,
    title: { en: 'Coding Knight · Level 2 · Bring the oasis back', th: 'อัศวินนักโค้ด · ด่านที่ 2 · ชุบชีวิตโอเอซิส' },
    tasks: oasisTasks,
    copy: oasisCopy,
    theme: 'desert',
    art: { flag: flagArt, rock: rockArt, seed: seedArt, palm: palmArt, flower: flowerArt, well: wellArt },
  },
  'ck-l3': {
    slug: 'ck-l3',
    version: CAVE_VERSION,
    title: { en: 'Coding Knight · Level 3 · The crab cave', th: 'อัศวินนักโค้ด · ด่านที่ 3 · ถ้ำปู' },
    tasks: caveTasks,
    copy: caveCopy,
    theme: 'desert',
    obstacle: 'cave',
    art: { lantern: lanternArt, flag: flagArt, rock: rockArt, crab: crabArt, pit: pitArt },
  },
  'ck-l4': {
    slug: 'ck-l4',
    version: PLAN_VERSION,
    title: { en: 'Coding Knight · Level 4 · Plan then go', th: 'อัศวินนักโค้ด · ด่านที่ 4 · วางแผนแล้วลุย' },
    tasks: planTasks,
    copy: planCopy,
    theme: 'desert',
    obstacle: 'cave',
    art: { flag: flagArt, rock: rockArt, crate: crateArt },
  },
  'ck-l5': {
    slug: 'ck-l5',
    version: GUARDIAN_VERSION,
    title: { en: 'Coding Knight · Level 5 · Stone guardians', th: 'อัศวินนักโค้ด · ด่านที่ 5 · ผู้พิทักษ์หิน' },
    tasks: guardianTasks,
    copy: guardianCopy,
    theme: 'desert',
    obstacle: 'cave',
    art: { flag: flagArt, rock: rockArt, crate: crateArt },
  },
};
const DEFAULT_LESSON = LESSONS['ck-l1']!;
type Stars = Record<string, number>;

/** The saved draft: stars per finished task. Anything else (an old or empty draft) starts the level fresh. */
export function readDraft(code: string, tasks: readonly TaskTask[] = knightTasks): Stars {
  try {
    const value = JSON.parse(code) as { v?: number; stars?: Record<string, unknown> };
    if (value?.v !== 2 || !value.stars) return {};
    return Object.fromEntries(Object.entries(value.stars).filter(([id, n]) => tasks.some((t) => t.id === id) && typeof n === 'number' && n >= 1 && n <= 3)) as Stars;
  } catch { return {}; }
}
export const writeDraft = (stars: Stars) => JSON.stringify({ v: 2, stars });
/** The first task not finished yet (or the last one when all are). */
export function firstOpen(stars: Stars, tasks: readonly TaskTask[] = knightTasks): number {
  const i = tasks.findIndex((t) => !stars[t.id]);
  return i < 0 ? tasks.length - 1 : i;
}
/** A trail stop's state: the task on the board, a finished one, one that can be played (the one before it is finished),
 *  or one still locked. */
export function stopState(stars: Stars, i: number, current: number, tasks: readonly TaskTask[] = knightTasks): TrailStop['state'] {
  if (i === current) return 'now';
  if (stars[tasks[i].id]) return 'done';
  return i === 0 || stars[tasks[i - 1].id] ? 'open' : 'ahead';
}

/** The evidence of a finished level: one check per task, passed when it has stars. */
export function levelEvidence(stars: Stars, attempts: number, prediction: Evidence['prediction'], version = KNIGHT_VERSION, tasks: readonly TaskTask[] = knightTasks, lessonSlug = 'ck-l1'): Evidence {
  const checks = tasks.map((task, i) => ({ id: task.id, label: { en: `Stage ${i + 1}`, th: `ด่านย่อยที่ ${i + 1}` }, passed: !!stars[task.id] }));
  return { result: { error: null }, checks, passed: checks.every((c) => c.passed), contentVersion: version, lessonId: lessonSlug,
    code: writeDraft(stars), attempts, hintsUsed: 0, answerRevealed: false, prediction };
}

function sayFor(outcome: Outcome, t: AnyCopy): string | null {
  switch (outcome.kind) {
    case 'blocked': return outcome.by === 'crab' ? ('crab' in t.say ? t.say.crab : t.say.rock) : outcome.by === 'rock' ? t.say.rock : outcome.by === 'gap' ? t.say.gap : t.say.edge;
    case 'scared-crab': return 'scared' in t.say ? t.say.scared(outcome.left) : null;
    case 'no-crab': return 'noCrab' in t.say ? t.say.noCrab : null;
    case 'pit-trap': return 'pit' in t.say ? t.say.pit : null;
    case 'no-lantern': return 'noLantern' in t.say ? t.say.noLantern : null;
    case 'already-lit': return 'already' in t.say ? t.say.already : null;
    case 'lit': return 'lit' in t.say ? t.say.lit(outcome.shown) : null;
    case 'no-bed': return 'noBed' in t.say ? t.say.noBed : null;
    case 'already-planted': return 'alreadyPlanted' in t.say ? t.say.alreadyPlanted : null;
    case 'well-early': return 'wellEarly' in t.say ? t.say.wellEarly(outcome.left) : null;
    case 'planted': return 'planted' in t.say ? t.say.planted(outcome.grew, outcome.left) : null;
    case 'moved': return (!outcome.won && outcome.bedsLeft !== undefined && 'needBeds' in t.say) ? t.say.needBeds(outcome.bedsLeft) : null;
    default: return null;
  }
}

type PlanTap = 'left' | 'right' | 'up' | 'down' | 'push' | 'sword';
type PlanDraft = { version: 1; complete: string[]; queue: PlanTap[] };
const PLAN_TAPS: readonly PlanTap[] = ['left', 'right', 'up', 'down', 'push', 'sword'];
function readPlanDraft(raw: string, tasks: readonly PlanTask[]): PlanDraft {
  try {
    const parsed = JSON.parse(raw) as PlanDraft;
    if (parsed.version !== 1 || !Array.isArray(parsed.complete) || !Array.isArray(parsed.queue)) return { version: 1, complete: [], queue: [] };
    return {
      version: 1,
      complete: parsed.complete.filter((id): id is string => typeof id === 'string' && tasks.some(task => task.id === id)),
      queue: parsed.queue.filter((tap): tap is PlanTap => PLAN_TAPS.includes(tap as PlanTap)),
    };
  } catch { return { version: 1, complete: [], queue: [] }; }
}
const writePlanDraft = (draft: PlanDraft) => JSON.stringify(draft);

function GridPlayer({ slug, locale, initialCode, initialAttempts = 0, initialCompleted, initialPrediction, onProgress, onRun, onComplete }: PlayerProps) {
  const cfg = LESSONS[slug] ?? DEFAULT_LESSON;
  const tasks = cfg.tasks;
  const t = cfg.copy[locale];
  const [stars, setStars] = useState<Stars>(() => readDraft(initialCode, tasks));
  const [index, setIndex] = useState(() => firstOpen(readDraft(initialCode, tasks), tasks));
  const task = tasks[index];
  const board = useMemo(() => readBoard(task), [task]);
  const [state, setState] = useState<State>(() => startState(board));
  const [line, setLine] = useState<{ text: string; mood: 'right' | 'look' | 'idle' }>({ text: t.say.start, mood: 'idle' });
  const [shownLine, setShownLine] = useState<{ text: string; mood: 'right' | 'look' | 'idle' }>({ text: t.say.start, mood: 'idle' });
  const [clip, setClip] = useState<SpriteClip>('idle');
  const [beat, setBeat] = useState(0);
  const [mood, setMood] = useState<'bump' | 'win' | undefined>();
  const [tileEffect, setTileEffect] = useState<{ kind: 'seed' | 'water' | 'torch' | 'pit'; beat: number; at: { x: number; y: number } } | undefined>();
  const effectBeat = useRef(0);
  // Kit faces the way he last walked (his strips face right; left mirrors them).
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [attempts, setAttempts] = useState(initialAttempts);
  const [saving, setSaving] = useState<'idle' | 'busy' | 'failed' | 'done'>(initialCompleted ? 'done' : 'idle');
  const clipTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // A plant or torch changes the world at the contact frame, not at the tap, so the shown board lags the rules.
  const [shown, setShown] = useState<State>(() => startState(board));
  const [visualGrowth, setVisualGrowth] = useState<Record<string, 'sprout'>>({});
  const commitTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const growthTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => { clearTimeout(commitTimer.current); clearTimeout(growthTimer.current); }, []);
  /** How long Kit stays shown on a pit tile before he climbs back to the start (the kit-pit-fall beat). */
  const PIT_FALL = 450;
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
  const allDone = tasks.every((x) => stars[x.id]);

  const open = useCallback((i: number) => {
    const next = tasks[i];
    const fresh = startState(readBoard(next));
    clearTimeout(commitTimer.current); clearTimeout(growthTimer.current);
    setIndex(i); setState(fresh); setShown(fresh); setLine({ text: t.say.start, mood: 'idle' }); setShownLine({ text: t.say.start, mood: 'idle' }); setMood(undefined); setClip('idle'); setFacing('right');
    // On a phone the Next stage button is under the board: bring the new board back into view (self-score 390/375/360).
    const stage = stageRef.current;
    if (stage && stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: 'start', behavior: isCalm() ? 'auto' : 'smooth' });
  }, [locale, tasks, t.say.start]);
  // A language switch rewrites the idle line in the new language.
  useEffect(() => {
    setLine((was) => (was.mood === 'idle' ? { text: t.say.start, mood: 'idle' } : was));
    setShownLine((was) => (was.mood === 'idle' ? { text: t.say.start, mood: 'idle' } : was));
  }, [t]);

  const play = useCallback((what: Tap) => {
    if (state.won) return;
    if (what === 'left' || what === 'right') setFacing(what);
    const { state: next, outcome } = tap(board, state, what);
    const say = sayFor(outcome, t);
    const actionFeedback = outcome.kind === 'planted' || outcome.kind === 'scared-crab';
    const feedback = say ? { text: say, mood: (outcome.kind === 'lit' || actionFeedback) ? 'right' as const : 'look' as const } : null;
    setState(next);
    clearTimeout(clipTimer.current);
    clearTimeout(commitTimer.current);
    clearTimeout(growthTimer.current);
    setVisualGrowth({});
    // The rules move at once (so the next tap is answered straight away); the picture waits for Kit's body.
    // A pit sends Kit back to the start at once in the rules, but the picture falls where he stepped first.
    const calm = isCalm();
    const commitClip: SpriteClip | null = outcome.kind === 'planted' ? 'plant' : outcome.kind === 'scared-crab' ? 'torch' : null;
    if (outcome.kind === 'pit-trap' && !calm) {
      // Show Kit on the pit tile he stepped onto, then climb him back to the start after the fall.
      const step = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[what as 'left' | 'right' | 'up' | 'down'];
      setShown({ ...next, at: { x: state.at.x + step[0], y: state.at.y + step[1] } });
      if (feedback) setShownLine(feedback);
      commitTimer.current = setTimeout(() => setShown(next), PIT_FALL);
    } else if (outcome.kind === 'planted' && !calm) {
      const plantedAt = actionCommitAt('plant', false);
      commitTimer.current = setTimeout(() => {
        // Plant and its success feedback land together at the measured kneeling contact frame.
        setShown(next);
        if (feedback) setShownLine(feedback);
        setVisualGrowth({ [`${state.at.x},${state.at.y}`]: 'sprout' });
        growthTimer.current = setTimeout(() => {
          setVisualGrowth({});
          setShown(next);
        }, 420);
      }, plantedAt);
    } else if (commitClip && !calm) {
      commitTimer.current = setTimeout(() => {
        setShown(next);
        if (feedback) setShownLine(feedback);
      }, actionCommitAt(commitClip, calm));
    } else {
      // A plain step (or any calm page) shows at once, so the next tap starts from the right place.
      setShown(next);
      if (feedback) setShownLine(feedback);
    }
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
    if (feedback && !actionFeedback) setShownLine(feedback);
    const effectKind = outcome.kind === 'planted' ? outcome.grew === 'well' ? 'water' : 'seed'
      : outcome.kind === 'scared-crab' ? 'torch'
        : outcome.kind === 'pit-trap' ? 'pit' : null;
    const effectPoint = outcome.kind === 'planted' ? state.at : outcome.kind === 'scared-crab' ? outcome.at : { x: state.at.x + (what === 'right' ? 1 : what === 'left' ? -1 : 0), y: state.at.y + (what === 'down' ? 1 : what === 'up' ? -1 : 0) };
    if (effectKind) setTileEffect({ kind: effectKind, beat: ++effectBeat.current, at: effectPoint });
    if (outcome.kind === 'pit-trap') {
      setMood('bump'); setBeat((b) => b + 1); setClip('look-again'); cue('look');
      clipTimer.current = setTimeout(() => { setMood(undefined); setClip('idle'); }, 700);
    } else if (outcome.kind === 'blocked' || outcome.kind === 'no-lantern' || outcome.kind === 'already-lit' || outcome.kind === 'no-bed' || outcome.kind === 'already-planted' || outcome.kind === 'well-early' || outcome.kind === 'no-crab') {
      setMood('bump'); setBeat((b) => b + 1); setClip('look-again'); cue('look');
    } else if (outcome.kind === 'planted') {
      setMood(undefined); setClip('plant');
      cue(outcome.grew === 'well' ? 'row' : 'seed');
      clipTimer.current = setTimeout(() => setClip('idle'), actionHoldFor('plant', isCalm()));
    } else if (outcome.kind === 'scared-crab') {
      setMood(undefined); setClip('torch');
      cue('place');
      clipTimer.current = setTimeout(() => setClip('idle'), actionHoldFor('torch', isCalm()));
    } else if (outcome.kind === 'lit') {
      setMood(undefined); setClip('cheer'); cue('point');
      clipTimer.current = setTimeout(() => setClip('idle'), 1800);
    } else {
      setMood(undefined); setClip('walk'); cue('step');
      clipTimer.current = setTimeout(() => setClip('idle'), 260);
    }
    if (say) {
      const immediate = { text: say, mood: (outcome.kind === 'lit' || outcome.kind === 'planted' || outcome.kind === 'scared-crab') ? 'right' as const : 'look' as const };
      const pending = actionFeedback ? { text: t.say.start, mood: 'idle' as const } : immediate;
      setLine(pending);
      if (!actionFeedback) setShownLine(immediate);
    }
  }, [attempts, board, onProgress, stars, state, t, task]);

  const finish = async () => {
    if (!allDone || saving === 'busy') return;
    setSaving('busy');
    try {
      const evidence = levelEvidence(stars, Math.max(1, attempts), initialPrediction ?? null, cfg.version, tasks, cfg.slug);
      await onRun(evidence);
      await onComplete(evidence);
      setSaving('done'); setLine({ text: t.say.allDone, mood: 'right' }); cue('pass');
    } catch { setSaving('failed'); setLine({ text: t.say.saveFailed, mood: 'look' }); }
  };

  // Arrow keys move and Space triggers the stage's action (light or plant), unless a text field or button has focus.
  useEffect(() => {
    // Space is the stage's own action: plant (Level 2), torch (Level 3), else light. A cave finale with both light and
    // torch keeps Space on the torch; the lantern stays on its button.
    const actionKey: Tap = board.keys.includes('plant') ? 'plant' : board.keys.includes('torch') ? 'torch' : 'light';
    const keys: Record<string, Tap> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', ' ': actionKey };
    const onKey = (event: KeyboardEvent) => {
      const what = keys[event.key];
      const el = event.target as HTMLElement | null;
      if (!what || !board.keys.includes(what) || event.altKey || event.ctrlKey || event.metaKey || el?.closest('input, textarea, select, [contenteditable=true]')) return;
      if ((what === 'light' || what === 'plant' || what === 'torch') && el?.closest('button, a')) return;
      event.preventDefault(); play(what);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [board, play]);

  const cells: GridCell[][] = Array.from({ length: board.height }, (_, y) => Array.from({ length: board.width }, (_, x) => {
    // A hidden path tile is nothing until its lantern is lit, then sand that glows once as it appears.
    const kind = board.tile({ x, y });
    if (kind === 'hidden') return board.open({ x, y }, state.lit) ? { kind: 'sand', fresh: true } : { kind: 'gap' };
    if (kind === 'bed') {
      const id = `${x},${y}`;
      return { kind: 'bed', bedKind: board.bedKind({ x, y }), planted: shown.planted.includes(id), growth: visualGrowth[id] };
    }
    if (kind === 'crab') return { kind: 'crab', scared: shown.scared.includes(`${x},${y}`) };
    if (kind === 'pit') return { kind: 'pit' };
    if (kind === 'guardian') return state.clearedGuardians.includes(`${x},${y}`) ? { kind: 'rubble', guardianState: 'rubble' } : { kind: 'guardian', guardianState: 'intact' };
    return { kind, lit: kind === 'lantern' && state.lit.includes(`${x},${y}`) };
  }));
  const stops: TrailStop[] = tasks.map((x, i) => ({ id: x.id, label: String(i + 1), stars: stars[x.id], state: stopState(stars, i, index, tasks) }));
  const dockKeys: Record<MoveKey, { name: string; icon: ReactNode }> = {
    left: { name: t.keys.left, icon: icon(ArrowLeft) }, right: { name: t.keys.right, icon: icon(ArrowRight) },
    up: { name: t.keys.up, icon: icon(ArrowUp) }, down: { name: t.keys.down, icon: icon(ArrowDown) },
    light: { name: 'light' in t.keys ? t.keys.light : '', icon: icon(Zap) },
    torch: { name: 'torch' in t.keys ? t.keys.torch : '', icon: icon(Flame) },
    plant: { name: 'plant' in t.keys ? t.keys.plant : '', icon: icon(Sprout) },
    push: { name: 'push' in t.keys ? t.keys.push : '', icon: 'P' },
    sword: { name: 'sword' in t.keys ? String(t.keys.sword) : '', icon: '⚔' },
  };
  const last = index === tasks.length - 1;
  const kitNow = kitMood({ won: shown.won, taps: shown.taps, bump: mood === 'bump', cheered: clip === 'cheer' });
  const bloom = 'beds' in t && oasisBloom({ beds: board.beds.length, planted: shown.planted.length, well: shown.planted.some(id => board.beds.some(b => `${b.x},${b.y}` === id && board.bedKind(b) === 'well')) });

  // One tick per stage: a finished stage is right, the rest still open (a stage has no wrong state; a bump is a look).
  const ticks = tasks.map((tk, i) => ({
    state: stars[tk.id] ? ('right' as const) : ('open' as const),
    label: t.taskOf(i + 1, tasks.length),
  }));

  // C3: the dock never changes between playing and winning (same buttons, same size); a win only disables the moves.
  const dockContent = (
    <div className="ck-dock-wrap">
      <MoveDock keys={dockKeys} show={board.keys} onTap={play} disabled={state.won} />
      <p className="ck-keys">{typeof t.keysHint === 'function' ? t.keysHint() : t.keysHint}</p>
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
        previousLabel={'trailPrevious' in t ? t.trailPrevious : undefined} nextLabel={'trailNext' in t ? t.trailNext : undefined}
        onPick={(id) => { const i = tasks.findIndex((x) => x.id === id); if (i >= 0) open(i); }} />
    </header>
    <div className="ck-main">
      <div ref={stageRef} className="ck-stage-wrap">
        <GameZone label={t.board} theme={cfg.theme} obstacle={cfg.obstacle} dock={dockContent} motion={motion} overlay={winCard} bloom={bloom}
          position={{ x: shown.at.x / Math.max(1, board.width - 1), y: shown.at.y / Math.max(1, board.height - 1) }}>
          <GridBoard cells={cells} at={shown.at} art={cfg.art} label={t.board} mood={mood} beat={beat} effect={tileEffect}
            reading={'crabs' in t ? (t as CaveCopy).reading(shown.at.y + 1, shown.at.x + 1, shown.scared.length, board.crabs.length)
              : 'beds' in t ? (t as OasisCopy).reading(shown.at.y + 1, shown.at.x + 1, shown.planted.length, board.beds.length)
              : (t as KnightCopy).reading(shown.at.y + 1, shown.at.x + 1, shown.lit.length, board.lanterns.length)}
            knight={<Pong sprite={kitSprite} clip={clip} face={facing} key={`${clip}-${beat}`} />} />
        </GameZone>
      </div>
      <aside className="ck-card" aria-labelledby="ck-task-title">
        <div className="ck-card-head">
          <figure className="ck-kit"><img className="ck-kit-face" data-mood={kitNow} src={kitFaces[kitNow]} alt="" width={64} height={64} /><figcaption className="ck-kit-name">{t.kitName}</figcaption></figure>
          <p className="ck-chip">{t.taskOf(index + 1, tasks.length)}</p>
        </div>
        <h2 id="ck-task-title" className="ck-idea">{'taskComplete' in t && shown.planted.length > 0
          ? shown.planted.length === board.beds.length ? t.taskComplete : t.taskNext(board.beds.length - shown.planted.length)
          : task.idea[locale]}</h2>
        <ul className="ck-meters">
          {board.lanterns.length > 0 && 'lanterns' in t && <li>{(t as KnightCopy | CaveCopy).lanterns(shown.lit.length, board.lanterns.length)}</li>}
          {board.beds.length > 0 && 'beds' in t && <li>{(t as OasisCopy).beds(shown.planted.length, board.beds.length)}</li>}
          {board.crabs.length > 0 && 'crabs' in t && <li>{(t as CaveCopy).crabs(shown.scared.length, board.crabs.length)}</li>}
          <li>{t.taps(shown.taps)}</li>
          <li>{t.fewest(task.fewest)}</li>
        </ul>
        <FaceCard
          face={<img src={PONG_PORTRAIT} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
          name={t.pongName}
          line={shownLine.text}
          lineKey={`${index}-${beat}-${shown.planted.length}-${shown.scared.length}-${shown.lit.length}`}
          mood={state.won ? 'right' : mood === 'bump' ? 'wrong' : shownLine.mood === 'right' ? 'right' : 'idle'}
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

function PlanPlayer({ slug, locale, initialCode, initialAttempts = 0, onProgress, onRun, onComplete }: PlayerProps) {
  const cfg = LESSONS[slug] ?? LESSONS['ck-l4']!;
  const t = cfg.copy[locale] as PlanCopy;
  const tasks = slug === 'ck-l5' ? guardianTasks : planTasks;
  const [draft, setDraft] = useState(() => readPlanDraft(initialCode, tasks));
  const [index, setIndex] = useState(() => Math.min(readPlanDraft(initialCode, tasks).complete.length, tasks.length - 1));
  const task = tasks[index];
  const board = useMemo(() => readBoard(task), [task]);
  const [state, setState] = useState(() => startState(board));
  const [queue, setQueue] = useState<PlanTap[]>(draft.queue);
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(-1);
  const [failed, setFailed] = useState(-1);
  const [line, setLine] = useState(t.say.start);
  const [clip, setClip] = useState<SpriteClip>('idle');
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const playTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [saving, setSaving] = useState<'idle' | 'busy' | 'failed' | 'done'>('idle');
  const [attempts, setAttempts] = useState(initialAttempts);
  const stageRef = useRef<HTMLDivElement>(null);
  const mainAfter = useRef<HTMLButtonElement>(null);
  const [motion, setMotion] = useState<Awaited<ReturnType<typeof loadMotion>>>(null);
  useEffect(() => { let live = true; void loadMotion().then(gsap => { if (live) setMotion(gsap); }); return () => { live = false; }; }, []);
  useEffect(() => () => clearTimeout(playTimer.current), []);
  const stops: TrailStop[] = tasks.map((item, i) => ({ id: item.id, label: String(i + 1), state: i < draft.complete.length ? 'done' : i === index ? 'now' : 'ahead' }));
  const cells: GridCell[][] = Array.from({ length: board.height }, (_, y) => Array.from({ length: board.width }, (_, x) => {
    const p = { x, y };
    const crateHere = !!state.crates[`${x},${y}`];
    if (crateHere) return { kind: 'crate' };
    if (board.tile(p) === 'crate') return { kind: 'sand' };
    if (board.tile(p) === 'gap' && state.filledGaps.includes(`${x},${y}`)) return { kind: 'sand', fresh: true };
    const kind = board.tile(p);
    if (kind === 'pit') return { kind: 'pit' };
    if (kind === 'guardian') return state.clearedGuardians.includes(`${x},${y}`) ? { kind: 'rubble', guardianState: 'rubble' } : { kind: 'guardian', guardianState: 'intact' };
    return { kind: kind === 'hidden' ? 'gap' : kind };
  }));

  const persist = (complete: string[], nextQueue: PlanTap[], count: number) => {
    const code = writePlanDraft({ version: 1, complete, queue: nextQueue });
    onProgress({ code, attempts: count });
  };
  const enqueue = useCallback((tap: MoveKey) => {
    if (playing || !PLAN_TAPS.includes(tap as PlanTap)) return;
    const next: PlanTap[] = [...queue, tap as PlanTap];
    setQueue(next); persist(draft.complete, next, attempts);
  }, [playing, queue, draft.complete, attempts]);
  const shortcut = board.keys.includes('sword') ? 'sword' : board.keys.includes('push') ? 'push' : undefined;
  useEffect(() => {
    const keys: Record<string, PlanTap> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    const onKey = (event: KeyboardEvent) => {
      const what = event.key === ' ' ? shortcut : keys[event.key];
      const target = event.target as HTMLElement | null;
      if (!what || event.altKey || event.ctrlKey || event.metaKey || target?.closest('input,textarea,select,[contenteditable=true],button,a')) return;
      event.preventDefault(); enqueue(what);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enqueue, shortcut]);
  const remove = (at: number) => {
    if (playing) return;
    const next = queue.filter((_, i) => i !== at);
    setQueue(next); persist(draft.complete, next, attempts);
  };
  const clear = () => {
    if (playing) return;
    setQueue([]); setFailed(-1); setActive(-1); setLine(t.say.start); persist(draft.complete, [], attempts);
  };
  const resetStage = () => {
    clearTimeout(playTimer.current); setPlaying(false); setQueue([]); setFailed(-1); setActive(-1); setState(startState(board)); setClip('idle'); setLine(t.say.start); setSaving('idle'); persist(draft.complete, [], attempts);
  };
  const play = () => {
    if (!queue.length || playing) return;
    setPlaying(true); setFailed(-1); setLine(t.say.start);
    let current = startState(board);
    const program = [...queue];
    const count = attempts + 1;
    setAttempts(count);
    const runStep = (i: number) => {
      if (i >= program.length) {
        setPlaying(false); setActive(-1); setState(current); setQueue([]);
        if (!current.won) { setLine(t.say.start); persist(draft.complete, [], count); return; }
        const completed = [...draft.complete, task.id];
        const best = { ...Object.fromEntries(completed.map(id => [id, 1])), ...Object.fromEntries(draft.complete.map(id => [id, 3])) };
        const code = writePlanDraft({ version: 1, complete: completed, queue: [] });
        setDraft({ version: 1, complete: completed, queue: [] });
        setQueue([]); setLine(t.say.won(starsFor(current.taps, task.fewest), current.taps, task.fewest));
        onProgress({ code, attempts: count });
        // Level 4 contains the approved 12-stage arc. Do not complete the lesson from a partial task-plan.
        if (completed.length === 12 && tasks.length === 12) {
          const evidence = levelEvidence(best, count, null, cfg.version, tasks, slug);
          setSaving('busy');
          void onRun(evidence).then(() => onComplete(evidence)).then(() => setSaving('done')).catch(() => setSaving('failed'));
        }
        return;
      }
      const what = program[i];
      setActive(i);
      if (what === 'left' || what === 'right') setFacing(what);
      const result = tap(board, current, what);
      current = result.state;
      setState(current);
      if (result.outcome.kind === 'blocked' || result.outcome.kind === 'pit-trap' || result.outcome.kind === 'no-crate' || result.outcome.kind === 'no-guardian' || result.outcome.kind === 'gate-closed') {
        setPlaying(false); setFailed(i); setActive(-1); setClip('look-again');
        setLine(result.outcome.kind === 'blocked' && result.outcome.by === 'rock' ? t.say.rock
          : result.outcome.kind === 'no-crate' ? t.say.noCrate
            : result.outcome.kind === 'no-guardian' ? (t.say.noGuardian ?? t.say.start)
              : result.outcome.kind === 'gate-closed' ? (t.say.gateClosed?.(result.outcome.guardiansLeft) ?? t.say.start) : t.say.gap);
        return;
      }
      setClip(what === 'push' || what === 'sword' ? 'cheer' : 'walk');
      if (result.outcome.kind === 'pushed-crate') setLine(result.outcome.filled ? t.say.bridge : t.say.pushed);
      if (result.outcome.kind === 'guardian-cleared') setLine(t.say.guardianCleared?.(result.outcome.cleared) ?? t.say.start);
      playTimer.current = setTimeout(() => { setClip('idle'); runStep(i + 1); }, isCalm() ? 0 : 360);
    };
    runStep(0);
  };
  const finish = async () => {
    if (saving === 'busy') return;
    setSaving('busy');
    const stars = Object.fromEntries(draft.complete.map(id => [id, 3]));
    try { const evidence = levelEvidence(stars, Math.max(1, attempts), null, cfg.version, tasks, slug); await onRun(evidence); await onComplete(evidence); setSaving('done'); }
    catch { setSaving('failed'); }
  };
  const last = index === tasks.length - 1;
  const winCard = state.won ? <div className="ck-after" role="group" aria-label={t.nextTask}>
    {!last && <button type="button" className="ck-btn ck-btn-big" data-main="" ref={mainAfter} onClick={() => { const nextIndex = index + 1; const next = tasks[nextIndex]; setIndex(nextIndex); setState(startState(readBoard(next))); setQueue([]); setFailed(-1); setActive(-1); setLine(t.say.start); setClip('idle'); }}>{t.nextTask}</button>}
    {last && <button type="button" className="ck-btn ck-btn-big" data-main="" ref={mainAfter} onClick={() => void finish()}>{saving === 'busy' ? t.say.saving : t.finish}</button>}
    <button type="button" className="ck-btn" onClick={resetStage}>{t.replay}</button>
  </div> : undefined;
  const dockKeys: Partial<Record<MoveKey, { name: string; icon: ReactNode }>> = { left: { name: t.keys.left, icon: icon(ArrowLeft) }, right: { name: t.keys.right, icon: icon(ArrowRight) }, up: { name: t.keys.up, icon: icon(ArrowUp) }, down: { name: t.keys.down, icon: icon(ArrowDown) }, push: { name: t.keys.push, icon: 'P' }, ...(t.keys.sword ? { sword: { name: t.keys.sword, icon: '⚔' } } : {}) };
  return <section className="ck" lang={locale}>
    <header className="ck-head"><p className="ck-level">{t.level}</p><TaskTrail stops={stops} label={t.trail} stateName={s => t.stopState(s.state, s.stars)} overflowHint={t.overflowHint} previousLabel={t.trailPrevious} nextLabel={t.trailNext} onPick={() => undefined} /></header>
    <div className="ck-main"><div ref={stageRef} className="ck-stage-wrap">
      <GameZone label={t.board} theme={cfg.theme} obstacle={cfg.obstacle} header={<ProgramStrip label={t.program} steps={queue.map((key, i) => ({ id: `${i}-${key}`, key, label: key === 'push' ? t.keys.push : key === 'sword' ? (t.keys.sword ?? 'Sword') : t.keys[key] }))} active={active} failed={failed} playing={playing} playLabel={t.play} clearLabel={t.clear} onPlay={play} onClear={clear} onRemove={remove} />} dock={<div className="ck-dock-wrap"><MoveDock keys={dockKeys} show={board.keys as MoveKey[]} onTap={enqueue} disabled={playing} /><p className="ck-keys">{t.keysHint(shortcut ? t.keys[shortcut] : undefined)}</p></div>} motion={motion} overlay={winCard} position={{ x: state.at.x / Math.max(1, board.width - 1), y: state.at.y / Math.max(1, board.height - 1) }}>
        <GridBoard cells={cells} at={state.at} art={cfg.art} label={t.board} reading={t.reading(state.at.y + 1, state.at.x + 1)} knight={<Pong sprite={kitSprite} clip={clip} face={facing} />} />
      </GameZone>
    </div><aside className="ck-card"><div className="ck-card-head"><figure className="ck-kit"><img className="ck-kit-face" src={kitFaces[kitMood({ won: state.won, taps: state.taps, bump: failed >= 0, cheered: clip === 'cheer' })]} alt="" width={64} height={64}/><figcaption className="ck-kit-name">{t.kitName}</figcaption></figure><p className="ck-chip">{t.taskOf(index + 1, tasks.length)}</p></div>
      <h2 className="ck-idea">{task.idea[locale]}</h2><ul className="ck-meters"><li>{t.queued(queue.length)}</li><li>{t.fewest(task.fewest)}</li></ul>
      <FaceCard face={<img src={PONG_PORTRAIT} alt="" style={{ width:'100%',height:'100%',objectFit:'cover' }}/>} name={t.pongName} line={line} lineKey={`${index}-${state.taps}-${active}-${failed}`} mood={failed >= 0 ? 'wrong' : state.won ? 'right' : 'idle'} hint={t.hint(index + 1)} ticks={[]} ticksLabel={t.pongTicks}/>
      {!state.won && <div className="ck-actions"><button type="button" className="ck-btn" onClick={resetStage}>{t.reset}</button></div>}
    </aside></div>
  </section>;
}

function CodingKnightPlayer(props: PlayerProps) {
  return props.slug === 'ck-l4' || props.slug === 'ck-l5' ? <PlanPlayer {...props} /> : <GridPlayer {...props} />;
}
export const player: PlayerModule = {
  find: (slug) => {
    const cfg = LESSONS[slug];
    return cfg ? { title: { ...cfg.title }, starter: '' } : undefined;
  },
  Player: CodingKnightPlayer,
};
