// The grid lesson player (lessons.kind = 'grid'): Coding Knight Level 1 (Owner 20 Nov 11:24). Pong the knight walks a
// grid one tile per tap, lights the lanterns with the lightning button and ends on the camp flag; seven tasks on a trail.
// The rules are knight/rules.ts, the tasks knight/tasks.ts (each proved finishable), the words knight/copy.ts.
// Progress: the draft (code) is the stars per finished task as JSON, saved after every finished task. When all seven are
// finished the player records one run whose checks are the seven tasks, then asks complete_lesson: XP is written only
// there. Stars are the game's own.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Flame, Hand, Map as MapIcon, Minus, Plus, Repeat, RotateCcw, Sprout, Sword, Zap } from 'lucide-react';
import { FaceCard, GameZone, GridBoard, MoveDock, MoveDockDropContext, Pong, ProgramControls, ProgramStrip, programSlot, RepeatCountControl, TaskTrail } from '@algorithmics/ui';
import type { DockDragState, GridCell, MoveKey, SpriteClip, TrailStop } from '@algorithmics/ui';
import { cue, isCalm, loadMotion } from '@algorithmics/course-sdk';
import { actionCommitAt, actionHoldFor } from './knight/actionFeel';
import pongIdle from './knight/art/pong-face-idle.webp';
import pongHappy from './knight/art/pong-face-happy.webp';
import pongOops from './knight/art/pong-face-oops.webp';
import pongLook from './knight/art/pong-face-look.webp';
import { kitFaces, kitMood, kitSprite } from './knight/kitSprite';
import type { Evidence, PlayerModule, PlayerProps } from '../players';
import { readBoard, startState, starsFor, tap } from './knight/rules';
import type { Outcome, State, Tap, Task } from './knight/rules';
import { KNIGHT_VERSION, knightTasks } from './knight/tasks';
import { knightCopy, type KnightCopy } from './knight/copy';
import { OASIS_VERSION, oasisTasks } from './knight/tasks-oasis';
import { oasisCopy, type OasisCopy } from './knight/copy-oasis';
import { CAVE_STAGE_TASKS, CAVE_THEME, cavePicture } from './knight/caveStage';
import { CaveIntros, CRAB_STILLS } from './knight/CaveIntros';
import { CAVE_VERSION, caveTasks } from './knight/tasks-cave';
import { caveCopy, type CaveCopy } from './knight/copy-cave';
import { planCopy, type PlanCopy } from './knight/copy-plan';
import { CourtyardIntro } from './knight/CourtyardIntro';
import { COURTYARD_THEME, courtyardPicture } from './knight/courtyardStage';
import { IMPACT_MS, PUSH_MS } from '../stage-kit/courtyardMotion';
import { PLAN_VERSION, planTasks } from './knight/tasks-plan';
import { CIRCUIT_WORLD_VERSION, circuitTasks } from './knight/tasks-ck8-world1';
import { circuitStageCopy } from './knight/copy-ck8-world1';
import './knight/desertStage.css';
import { StageView, stageBackdrop } from '../stage-kit/StageView';
import { CommandTray, type Command } from './knight/CommandTray';
import { StepRibbon, type RibbonStep } from '../stage-kit/StepRibbon';
import type { StageDirection } from '../stage-kit/types';
import { campGroundSources, campPicture, campPlateSources, campTheme } from './knight/campStage';
import { OASIS_STAGE_TASKS, OASIS_THEME, oasisCells, oasisGrass, oasisPicture } from './knight/oasisStage';
import { groundTileAt } from '../stage-kit/groundTiles';
import { CampIntros, campKeysLine, campRibbonCopy, DRAG_FEATURE } from './knight/CampIntros';
import { OasisIntros } from './knight/OasisIntros';
import { useFirstTime } from '../intro/FeatureIntro';
import { CHIME_MS, CLEAR_MS } from '../stage-kit/guardianMotion';
import { GuardianIntro } from './knight/GuardianIntro';
import { GUARDIAN_THEME, guardianPicture, towardGuardian, type GuardianBeat } from './knight/guardianStage';
import { guardianCopy } from './knight/copy-guardians';
import { GUARDIAN_VERSION, guardianTasks } from './knight/tasks-guardians';
import { FrostIntro } from './knight/FrostIntro';
import { FROST_THEME, frostPicture, frostPreview } from './knight/frostStage';
import { frostCopy } from './knight/copy-frost';
import { FROST_VERSION, frostTasks } from './knight/tasks-frost';
import { CastleIntro } from './knight/CastleIntro';
import { castleCopy, castleReading } from './knight/copy-castle';
import { CASTLE_THEME, castlePicture, castlePreview, type CastleBeat } from './knight/castleStage';
import { CASTLE_BEAT_MS, KEY_AT, OPEN_AT } from '../stage-kit/castleMotion';
import { CASTLE_VERSION, castleTasks } from './knight/tasks-castle';
import { DRAGON_THEME, dragonPicture, dragonPreview, usesTowerScene } from './knight/dragonStage';
import { DragonIntro } from './knight/DragonIntro';
import { dragonCopy, towerIdeas } from './knight/copy-dragon';
import { FLARE_MS, TORCH_MS } from '../stage-kit/dragonMotion';
import { DRAGON_VERSION, dragonTasks } from './knight/tasks-dragon';
import { WorksheetPlayer } from './knight/WorksheetPlayer';
import { useGameFeel } from './knight/useGameFeel';
import { KnightLessonEnd } from './knight/KnightLessonEnd';
import { WinCelebration } from './knight/WinCelebration';
import { HOLD_TICK_MS, ghostPath, holdCount } from './knight/gameFeel';
import { worksheetLessons } from './knight/tasks-worksheets';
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
import iceArt from './knight/art/prop-ice-block.webp';
import keyArt from './knight/art/prop-gold-key.webp';
import gateArt from './knight/art/prop-castle-gate.webp';
import dragonArt from './knight/art/prop-baby-dragon.webp';
import guardianArt from './knight/art/prop-guardian.webp';
import './grid.css';

interface LessonConfig {
  slug: string;
  version: string;
  title: Record<'en' | 'th', string>;
  tasks: readonly TaskTask[];
  copy: Record<'en' | 'th', AnyCopy>;
  theme: 'desert' | 'frost' | 'star' | 'custom';
  /** One story line under the lesson title (fix pass 14: each module its own story). */
  story: { en: string; th: string };
  obstacle?: 'cave';
  art: { lantern?: string; flag: string; rock: string; seed?: string; palm?: string; flower?: string; well?: string; crab?: string; pit?: string; crate?: string; guardian?: string; rubble?: string; key?: string; lock?: string };
}
type AnyCopy = KnightCopy | OasisCopy | CaveCopy | PlanCopy;
type TaskTask = Task & { idea: { en: string; th: string }; fewest: number; solution?: readonly Tap[] };
const icon = (node: typeof ArrowLeft) => { const Icon = node; return <Icon aria-hidden strokeWidth={2.25} />; };
const fewerIcon = icon(Minus), moreIcon = icon(Plus);
/** How long the scene keeps the win to itself after the run ends: Kit cheers at the flag before any card covers it
 * (Director pass 7 Dec: the phone must read Kit and the flag first, and the card must not hide the command bar). */
export const WIN_BEAT_MS = 1400;
/** Prevent Thai loanwords like "แคมป์" from splitting mid-word ("แคม/ป์") on narrow viewports while keeping exact textContent. */
function keepThaiWords(text: string, locale: 'en' | 'th') {
  if (locale !== 'th' || !text.includes('แคมป์')) return text;
  const parts = text.split(/(แคมป์)/g);
  return parts.map((part, i) => part === 'แคมป์' ? <span key={i} className="ck-nowrap">{part}</span> : part);
}
/** The ribbon's icon for a step (the same icons as the dock keys). */
const TAP_ICONS: Record<Tap, typeof ArrowLeft> = { left: ArrowLeft, right: ArrowRight, up: ArrowUp, down: ArrowDown, light: Zap, torch: Flame, plant: Sprout, push: Hand, sword: Sword };
const dockIcon = (tap: Tap) => icon(TAP_ICONS[tap]);

const LESSONS: Record<string, LessonConfig> = {
  'ck-l1': {
    slug: 'ck-l1',
    story: { en: 'Night is falling on the desert. Help Kit light the camp lanterns before dark.', th: 'ทะเลทรายใกล้มืดแล้ว ช่วยอัศวินคิดจุดตะเกียงที่แคมป์ให้ทันก่อนค่ำนะ' },
    version: KNIGHT_VERSION,
    title: { en: 'Coding Knight · Lesson 1', th: 'อัศวินนักโค้ด · บทที่ 1' },
    tasks: knightTasks,
    copy: knightCopy,
    theme: 'desert',
    art: { lantern: lanternArt, flag: flagArt, rock: rockArt },
  },
  'ck-l2': {
    slug: 'ck-l2',
    story: { en: 'The oasis has dried up. Plant the seeds and fill the well so it blooms again.', th: 'โอเอซิสแห้งไปหมดแล้ว ปลูกเมล็ดและเติมน้ำในบ่อให้กลับมาเขียวอีกครั้ง' },
    version: OASIS_VERSION,
    title: { en: 'Coding Knight · Lesson 2 · Bring the oasis back', th: 'อัศวินนักโค้ด · บทที่ 2 · ชุบชีวิตโอเอซิส' },
    tasks: oasisTasks,
    copy: oasisCopy,
    theme: 'desert',
    art: { flag: flagArt, rock: rockArt, seed: seedArt, palm: palmArt, flower: flowerArt, well: wellArt },
  },
  'ck-l3': {
    slug: 'ck-l3',
    story: { en: 'Crabs guard the dark cave. Light the way and find a safe path to the flag.', th: 'ปูเฝ้าถ้ำมืดอยู่ จุดไฟส่องทางแล้วหาทางที่ปลอดภัยไปให้ถึงธง' },
    version: CAVE_VERSION,
    title: { en: 'Coding Knight · Lesson 3 · The crab cave', th: 'อัศวินนักโค้ด · บทที่ 3 · ถ้ำปู' },
    tasks: caveTasks,
    copy: caveCopy,
    theme: 'desert',
    obstacle: 'cave',
    art: { lantern: lanternArt, flag: flagArt, rock: rockArt, crab: crabArt, pit: pitArt },
  },
  'ck-l4': {
    slug: 'ck-l4',
    story: { en: 'Plan every step first, then press Play and watch Kit go.', th: 'วางแผนทุกก้าวก่อน แล้วกดเล่นดูอัศวินคิดออกเดินทาง' },
    version: PLAN_VERSION,
    title: { en: 'Coding Knight · Lesson 4 · Plan then go', th: 'อัศวินนักโค้ด · บทที่ 4 · วางแผนแล้วลุย' },
    tasks: planTasks,
    copy: planCopy,
    theme: 'desert',
    obstacle: 'cave',
    art: { flag: flagArt, rock: rockArt, crate: crateArt, pit: pitArt },
  },
  'ck-l5': {
    slug: 'ck-l5',
    story: { en: 'Stone guardians stand in the road. Plan a way past them.', th: 'ผู้พิทักษ์หินยืนขวางทางอยู่ วางแผนหาทางผ่านไปให้ได้' },
    version: GUARDIAN_VERSION,
    title: { en: 'Coding Knight · Lesson 5 · Stone guardians', th: 'อัศวินนักโค้ด · บทที่ 5 · ผู้พิทักษ์หิน' },
    tasks: guardianTasks,
    copy: guardianCopy,
    theme: 'desert',
    obstacle: 'cave',
    art: { flag: flagArt, rock: rockArt, crate: crateArt, guardian: guardianArt },
  },
  'ck-l6': {
    slug: 'ck-l6',
    story: { en: 'Snow covers the peaks. Use Repeat to march far with fewer blocks.', th: 'หิมะปกคลุมยอดเขา ใช้คำสั่งทำซ้ำเพื่อเดินไกลด้วยบล็อกน้อยลง' },
    version: FROST_VERSION,
    title: { en: 'Coding Knight · Lesson 6 · Snowy peaks', th: 'อัศวินนักโค้ด · บทที่ 6 · ยอดเขาหิมะ' },
    tasks: frostTasks,
    copy: frostCopy,
    theme: 'frost',
    art: { flag: flagArt, rock: rockArt, guardian: iceArt },
  },
  'ck-l7': {
    slug: 'ck-l7',
    story: { en: 'The castle is locked tight. Find the keys and open every door.', th: 'ปราสาทถูกล็อกไว้แน่น หากุญแจแล้วเปิดประตูให้ครบทุกบาน' },
    version: CASTLE_VERSION,
    title: { en: 'Coding Knight · Lesson 7 · The castle of keys', th: 'อัศวินนักโค้ด · บทที่ 7 · ปราสาทแห่งกุญแจ' },
    tasks: castleTasks,
    copy: castleCopy,
    theme: 'frost',
    art: { flag: flagArt, rock: rockArt, key: keyArt, lock: gateArt },
  },
  'ck-l8': {
    slug: 'ck-l8',
    story: { en: 'A dragon sleeps at the top of the tower. Climb up with a clever program.', th: 'มังกรหลับอยู่บนยอดหอคอย เขียนโปรแกรมฉลาด ๆ ปีนขึ้นไปให้ถึง' },
    version: DRAGON_VERSION,
    title: { en: 'Coding Knight · Lesson 8 · The dragon tower', th: 'อัศวินนักโค้ด · บทที่ 8 · หอคอยมังกร' },
    tasks: dragonTasks,
    copy: dragonCopy,
    theme: 'star',
    art: { flag: flagArt, rock: rockArt, crab: crabArt },
  },
};
const DEFAULT_LESSON = LESSONS['ck-l1']!;
type Stars = Record<string, number>;

/** The saved draft: stars per finished task. Anything else (an old or empty draft) starts the level fresh. */
// CK8 appended World 1 (Owner 2 Dec 2026): each stage is its own lesson row, so each slug carries one authored task.
// The engine, dock and completion contract are the accepted Knight ones; only ids, version and titles are new.
circuitTasks.forEach((task, index) => {
  const slug = `ck8-w1-s${String(index + 1).padStart(2, '0')}`;
  LESSONS[slug] = {
    slug, version: CIRCUIT_WORLD_VERSION,
    title: { en: `World 1 · Stage ${index + 1}`, th: `โลกที่ 1 · ด่านที่ ${index + 1}` },
    story: task.idea, tasks: [task], copy: circuitStageCopy(index + 1), theme: 'custom',
    art: { flag: '', rock: '' },
  };
});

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
  const checks = tasks.map((task, i) => ({ id: task.id, label: { en: `Step ${i + 1}`, th: `ขั้นที่ ${i + 1}` }, passed: !!stars[task.id] }));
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

type PlanTap = 'left' | 'right' | 'up' | 'down' | 'push' | 'sword' | 'torch';
type PlanItem = PlanTap | { tap: PlanTap; times: number };
type PlanDraft = { version: 1; complete: string[]; queue: PlanItem[]; stars?: Stars };
/** The live text is empty this long before a drop is said, so a repeated identical drop is read again. */
const DROP_SAY_GAP_MS = 100;
const PLAN_TAPS: readonly PlanTap[] = ['left', 'right', 'up', 'down', 'push', 'sword', 'torch'];
function readPlanDraft(raw: string, tasks: readonly Task[], supportsRepeat: boolean): PlanDraft {
  try {
    const parsed = JSON.parse(raw) as PlanDraft;
    if (parsed.version !== 1 || !Array.isArray(parsed.complete) || !Array.isArray(parsed.queue)) return { version: 1, complete: [], queue: [] };
    const complete = [...new Set(parsed.complete.filter(id => typeof id === 'string' && tasks.some(task => task.id === id)))];
    const stageKeys = tasks[Math.min(complete.length, tasks.length - 1)]?.keys ?? [];
    const allowed = (action: PlanTap) => PLAN_TAPS.includes(action) && stageKeys.includes(action);
    return {
      version: 1,
      complete,
      stars: Object.fromEntries(tasks.flatMap(({ id }) => {
        const value = parsed.stars?.[id];
        return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 3 ? [[id, value]] : [];
      })),
      queue: parsed.queue.filter(item => typeof item === 'string' ? allowed(item) : supportsRepeat && item && allowed(item.tap) && Number.isInteger(item.times) && item.times >= 2 && item.times <= 12),
    };
  } catch { return { version: 1, complete: [], queue: [] }; }
}
const writePlanDraft = (draft: PlanDraft) => JSON.stringify(draft);

function Mission({ goal, guidance, failed, title, level, stage, story, hints, reset, onReset, menu, camera, children, meter, playing }: {
  goal: ReactNode; guidance: ReactNode; failed: boolean; title: string; level: string; stage: ReactNode;
  story: ReactNode; hints: string; reset: string; onReset: () => void; menu: React.RefObject<HTMLDetailsElement | null>;
  camera: (slot: HTMLDivElement | null) => void; children: ReactNode; meter?: string; playing?: boolean;
}) {
  return <div className="ck-mission">
    <div className="ck-goal">
      <img src={failed ? pongOops : playing ? pongLook : pongIdle} alt="" width="40" height="40"/>
      <div><h2 className="ck-idea">{goal}</h2>
        <p role="status" data-fault={failed || undefined}>{meter && <span className="ck-gardens">{meter} · </span>}<span className="ck-guidance">{guidance !== goal && guidance}</span></p>
      </div>
    </div>
    <div className="ck-view-tools">
      <details ref={menu} onKeyDown={e => {
        if (e.key === 'Escape') { e.currentTarget.open = false; e.currentTarget.querySelector('summary')?.focus(); }
      }}>
        <summary aria-label={title} title={title}>{stage}</summary>
        <div className="ck-journey">
          <strong>{level}</strong>
          <p className="ck-story">{story}</p>
          {children}
          <p>{hints}</p>
          <button type="button" className="ck-btn" onClick={onReset}><RotateCcw aria-hidden/>{reset}</button>
        </div>
      </details>
      <div ref={camera} className="ck-camera-slot"/>
    </div>
  </div>;
}

function editHint(locale: 'th' | 'en') {
  return locale === 'th' ? 'แตะก้อนที่จะแก้ แล้วแตะตำแหน่งใหม่หรือถังขยะ ลากย้ายได้ด้วย' : 'Tap a block, then its new place or the bin. You can also drag it.';
}

function GridPlayer({ slug, locale, topSlot, initialCode, initialAttempts = 0, initialCompleted, initialPrediction, onProgress, onRun, onComplete }: PlayerProps) {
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
  /** Cells Kit has walked off this run (QA #8436: the camp fallback board leaves footprints; a replay clears them). */
  const [walked, setWalked] = useState<readonly string[]>([]);
  const commitTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const growthTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const oasisContact = useRef<{ tile: string; interrupted: boolean; showFeedback: boolean } | null>(null);
  useEffect(() => () => { clearTimeout(commitTimer.current); clearTimeout(growthTimer.current); }, []);
  // The shared stage kit (Owner #11777): Lesson 1 plays in the 3D camp diorama; the program ribbon under it records
  // every step this run; the way Kit faces includes up and down; a new run snaps the scene back.
  // Lesson 2 (Oasis) plays its checkpoint stages on the same kit (STAGE-ADAPTER-SPEC.md); Camp-only extras (plates,
  // intros) stay on `campStage`.
  const campStage = slug === 'ck-l1';
  const oasisStage = slug === 'ck-l2' && OASIS_STAGE_TASKS.has(task.id);
  const caveStage = slug === 'ck-l3' && CAVE_STAGE_TASKS.has(task.id);
  const pilot = campStage || caveStage || oasisStage;
  const [program, setProgram] = useState<Command[]>([]);
  const [cursor, setCursor] = useState(-1);
  const [miss, setMiss] = useState(-1);
  const [finished, setFinished] = useState(false);
  const nextId = useRef(0);
  const trailMenu = useRef<HTMLDetailsElement>(null);
  const [cameraSlot, setCameraSlot] = useState<HTMLDivElement | null>(null);
  const enqueue = useCallback((what: Tap, at?: number) => {
    if (cursor !== -1 || state.won) return;
    if (trailMenu.current?.open) trailMenu.current.open = false;
    const item = { id: ++nextId.current, tap: what };
    setProgram(old => {
      const next = old.slice();
      next.splice(at ?? old.length, 0, item);
      return next;
    });
    setMiss(-1);
    setFinished(false);
  }, [cursor, state.won]);
  const onStage = campStage || oasisStage || caveStage;
  // Even on flat Oasis/Cave boards, the whole win card must clear the short mobile scene.
  const chapter = campStage || slug === 'ck-l2' || slug === 'ck-l3';
  const [ribbon, setRibbon] = useState<readonly RibbonStep[]>([]);
  const ribbonId = useRef(0);
  const [heading, setHeading] = useState<StageDirection | undefined>();
  const [run, setRun] = useState(0);
  const [litFrom, setLitFrom] = useState<{ x: number; y: number } | undefined>();
  const [stagePose, setStagePose] = useState<'torch' | undefined>();
  const poseTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(poseTimer.current), []);
  // Only a successful step counts, whichever input the learner chose.
  const [moved, setMoved] = useState<Tap>();
  const dragIntro = useFirstTime(DRAG_FEATURE);
  const finishInFlight = useRef(false);
  /** How long Kit stays shown on a pit tile before he climbs back to the start (the kit-pit-fall beat). */
  const PIT_FALL = 450;
  const stageRef = useRef<HTMLDivElement>(null);
  /** A dock key being dragged toward the scene (drop it there to play it). */
  const [dragging, setDragging] = useState<DockDragState<MoveKey> | null>(null);
  const { feel, tier: feelTier } = useGameFeel(stageRef);
  const [motion, setMotion] = useState<Awaited<ReturnType<typeof loadMotion>>>(null);
  useEffect(() => { let live = true; void loadMotion().then(gsap => { if (live) setMotion(gsap); }); return () => { live = false; }; }, []);
  useEffect(() => () => clearTimeout(clipTimer.current), []);
  // A win disables the move keys, so focus goes to the win card's main button; leaving the card returns it to the dock.
  const mainAfter = useRef<HTMLButtonElement>(null);
  const wasWon = useRef(false);
  // The win card mounts one beat after the win (Director pass 7 Dec: Kit and the flag read first on a phone, and the
  // card never covers the command ribbon), so focus follows the card, not the flag.
  const [winBeat, setWinBeat] = useState(false);
  useEffect(() => {
    if (!state.won) { setWinBeat(false); return; }
    const timer = setTimeout(() => setWinBeat(true), WIN_BEAT_MS);
    return () => clearTimeout(timer);
  }, [state.won, run]);
  useEffect(() => {
    const zone = stageRef.current;
    if (state.won && winBeat) { (mainAfter.current ?? zone?.querySelector<HTMLButtonElement>('.ck-after button'))?.focus({ preventScroll: true }); wasWon.current = true; }
    else if (!state.won && wasWon.current) { wasWon.current = false; zone?.querySelector<HTMLButtonElement>('.ck-source button:enabled, .kit-move-key:not(:disabled)')?.focus({ preventScroll: true }); }
  }, [state.won, winBeat]);
  const allDone = tasks.every((x) => stars[x.id]);

  const open = useCallback((i: number, keepPlan = false) => {
    if (trailMenu.current?.open) trailMenu.current.open = false;
    clearTimeout(clipTimer.current);
    if (!keepPlan) setProgram([]);
    setCursor(-1); setMiss(-1); setFinished(false);
    const next = tasks[i];
    const fresh = startState(readBoard(next));
    clearTimeout(commitTimer.current); clearTimeout(growthTimer.current);
    oasisContact.current = null;
    setVisualGrowth({});
    setWalked([]);
    setTileEffect(undefined);
    setMoved(undefined); setRibbon([]); setHeading(undefined); setRun(r => r + 1); setLitFrom(undefined); setStagePose(undefined); clearTimeout(poseTimer.current);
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
    if (what === 'left' || what === 'right' || what === 'up' || what === 'down') setHeading(what);
    const { state: next, outcome } = tap(board, state, what);
    if (pilot && (next.bumps > state.bumps || outcome.kind === 'already-lit' || outcome.kind === 'already-planted' || outcome.kind === 'well-early')) {
      setMiss(cursor);
      setCursor(-1);
    }
    if (next.won) setCursor(-1);
    if (campStage && outcome.kind === 'moved') setMoved(what);
    if (onStage) {
      const bumped = outcome.kind === 'blocked' || outcome.kind === 'no-lantern' || outcome.kind === 'already-lit' || outcome.kind === 'no-crab';
      const name = (t.keys as Partial<Record<Tap, string>>)[what] ?? what;
      if (!pilot) setRibbon(was => [...was, { id: String(++ribbonId.current), icon: dockIcon(what), label: name, state: bumped ? 'bump' : 'done' }]);
      if (outcome.kind === 'lit' || outcome.kind === 'scared-crab') {
        // Face the crab even when Kit arrived from above. The board changes at torch contact.
        if (outcome.kind === 'lit') setLitFrom(state.at);
        else if (outcome.at.x !== state.at.x) setHeading(outcome.at.x > state.at.x ? 'right' : 'left');
        else setHeading(outcome.at.y > state.at.y ? 'down' : 'up');
        setStagePose('torch'); clearTimeout(poseTimer.current);
        poseTimer.current = setTimeout(() => setStagePose(undefined), 900);
      }
    }
    const say = task.id === 'ck2-t1' && outcome.kind === 'moved' && !outcome.won && outcome.bedsLeft && 'beds' in t
      ? t.say.restartAtUnplantedFlag : sayFor(outcome, t);
    const actionFeedback = outcome.kind === 'planted' || outcome.kind === 'scared-crab';
    const feedback = say ? { text: say, mood: (outcome.kind === 'lit' || actionFeedback) ? 'right' as const : 'look' as const } : null;
    setState(next);
    const left = `${state.at.x},${state.at.y}`;
    if (outcome.kind !== 'pit-trap' && (next.at.x !== state.at.x || next.at.y !== state.at.y)) setWalked(was => was.includes(left) ? was : [...was, left]);
    clearTimeout(clipTimer.current);
    // Keep the Oasis contact deadline even if another tap interrupts the sprite.
    const pendingPlant = oasisContact.current;
    if (pendingPlant) {
      pendingPlant.interrupted = true;
      if (feedback) pendingPlant.showFeedback = false;
    } else clearTimeout(commitTimer.current);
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
      const tile = `${state.at.x},${state.at.y}`;
      const contact = (oasisStage || task.id === 'ck2-t1') ? { tile, interrupted: false, showFeedback: true } : null;
      oasisContact.current = contact;
      commitTimer.current = setTimeout(() => {
        // Contact changes the terrain without rewinding any movement that followed Plant.
        oasisContact.current = null;
        if (contact?.interrupted) setShown(current => ({ ...current, planted: next.planted }));
        else setShown(next);
        if (feedback && contact?.showFeedback !== false) setShownLine(feedback);
        setVisualGrowth({ [tile]: 'sprout' });
        growthTimer.current = setTimeout(() => {
          setVisualGrowth({});
          if (!contact) setShown(next);
        }, 420);
      }, actionCommitAt('plant', false));
    } else if (commitClip && !calm) {
      commitTimer.current = setTimeout(() => {
        setShown(next);
        if (feedback) setShownLine(feedback);
      }, actionCommitAt(commitClip, calm));
    } else {
      // A plain step (or any calm page) shows at once, so the next tap starts from the right place.
      setShown(pendingPlant ? { ...next, planted: next.planted.filter(tile => tile !== pendingPlant.tile) } : next);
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
        cue('win'); feel('win');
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
      setMood('bump'); setBeat((b) => b + 1); setClip('look-again'); cue('look'); feel('bump');
      clipTimer.current = setTimeout(() => { setMood(undefined); setClip('idle'); }, 700);
    } else if (outcome.kind === 'blocked' || outcome.kind === 'no-lantern' || outcome.kind === 'already-lit' || outcome.kind === 'no-bed' || outcome.kind === 'already-planted' || outcome.kind === 'well-early' || outcome.kind === 'no-crab') {
      setMood('bump'); setBeat((b) => b + 1); setClip('look-again'); cue('look'); feel('bump');
    } else if (outcome.kind === 'planted') {
      setMood(undefined); setClip('plant');
      cue(outcome.grew === 'well' ? 'row' : 'seed'); feel('plant');
      clipTimer.current = setTimeout(() => setClip('idle'), actionHoldFor('plant', isCalm()));
    } else if (outcome.kind === 'scared-crab') {
      setMood(undefined); setClip('torch');
      cue('place'); feel('torch');
      clipTimer.current = setTimeout(() => setClip('idle'), actionHoldFor('torch', isCalm()));
    } else if (outcome.kind === 'lit') {
      setMood(undefined); setClip('cheer'); cue('point'); feel('light');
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
  }, [attempts, board, onProgress, stars, state, t, task, onStage, pilot, cursor]); // eslint-disable-line react-hooks/exhaustive-deps

  // Each step uses the same rule and contact beats as direct play. Rewind only the
  // board on Play, leaving the editable plan in place for a second attempt.
  useEffect(() => {
    if (cursor < 0 || state.won) return;
    const previous = program[cursor - 1]?.tap;
    const delay = cursor === 0 ? 100 : isCalm() ? 270
      : previous === 'torch' ? actionCommitAt('torch', false) + 950 // 900 ms retreat + one capped frame to clear the tile.
      : previous === 'plant' ? actionCommitAt('plant', false) + 450
      : previous === 'light' ? 970 : 430;
    const timer = setTimeout(() => {
      const step = program[cursor];
      if (!step) { setCursor(-1); setFinished(true); return; }
      setCursor(cursor + 1);
      play(step.tap);
    }, delay);
    return () => clearTimeout(timer);
  }, [cursor, play, program, state.won]);

  const finish = async () => {
    if (!allDone || saving === 'done' || finishInFlight.current) return;
    finishInFlight.current = true;
    setSaving('busy');
    try {
      const evidence = levelEvidence(stars, Math.max(1, attempts), initialPrediction ?? null, cfg.version, tasks, cfg.slug);
      await onRun(evidence);
      await onComplete(evidence);
      setSaving('done'); setLine({ text: t.say.allDone, mood: 'right' }); cue('pass');
    } catch { setSaving('failed'); setLine({ text: t.say.saveFailed, mood: 'look' }); }
    finally { finishInFlight.current = false; }
  };

  // The two pilot chapters queue keyboard actions. Other direct-play boards still move immediately.
  useEffect(() => {
    // Space is the stage's own action: plant (Level 2), torch (Level 3), else light. A cave finale with both light and
    // torch keeps Space on the torch; the lantern stays on its button.
    const actionKey: Tap = board.keys.includes('plant') ? 'plant' : board.keys.includes('torch') ? 'torch' : 'light';
    const keys: Record<string, Tap> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', ' ': actionKey };
    const onKey = (event: KeyboardEvent) => {
      if (document.querySelector?.('.intro-cutscene[data-feature^="ck."], .ck-lesson-end[open]')) return;
      const what = keys[event.key];
      const el = event.target as HTMLElement | null;
      // Space on a focused dock key is the stage action, never a second press of that key (AppSheet tickets).
      const onDock = Boolean(el?.closest('.kit-move-dock'));
      if (event.key === ' ' && onDock) event.preventDefault();
      if (!what || !board.keys.includes(what) || event.altKey || event.ctrlKey || event.metaKey || el?.closest('input, textarea, select, [contenteditable=true]')) return;
      if ((what === 'light' || what === 'plant' || what === 'torch') && el?.closest('button, a') && !onDock) return;
      event.preventDefault();
      if (!pilot) play(what);
      else if (!event.repeat) enqueue(what);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [board, play, slug, enqueue, pilot]);

  // These exits are drawn only when their actual entrance opens. This is presentation, not a new win rule.
  const lanternEntrance = slug === 'ck-l1' ? task.id === 'ck-t6' ? { x: 5, y: 0 } : task.id === 'ck-t12' ? { x: 6, y: 0 } : undefined : undefined;
  const isDesertPilot = slug === 'ck-l1' && task.id === 'ck-t6';
  const oasisScene = oasisStage || (slug === 'ck-l2' && task.id === 'ck2-t1');
  const grassCells = oasisScene ? oasisGrass(board, shown, undefined, oasisStage) : undefined;
  const taskText = 'taskComplete' in t && shown.planted.length > 0
    ? shown.planted.length === board.beds.length ? t.taskComplete : t.taskNext(board.beds.length - shown.planted.length)
    : task.idea[locale];
  // Share the tile kind with 3D. The fallback sprite already includes perspective:
  // its soil rim must stay at the bottom even when the mesh turns.
  const oasisGround = oasisScene ? oasisCells(board, shown, visualGrowth) : undefined;
  const groundArt = (x: number, y: number) => {
    if (!oasisGround) return undefined;
    const { kind } = groundTileAt(oasisGround, { x, y });
    if (kind === 'sand') return undefined;
    return { src: `/ck8-kit/oasis/ck-oasis-tile-${kind}.webp`, quarter: 0 };
  };
  const cells: GridCell[][] = Array.from({ length: board.height }, (_, y) => Array.from({ length: board.width }, (_, x) => {
    // A hidden path tile is nothing until its lantern is lit, then sand that glows once as it appears.
    const kind = board.tile({ x, y });
    if (cfg.theme === 'custom') {
      const active = shown.lit.includes(`${x},${y}`);
      const open = kind === 'hidden' && board.open({ x, y }, shown.lit);
      const piece = kind === 'lantern' ? 'node' : kind === 'flag' ? 'beacon' : kind === 'rock' ? 'chip' : open ? 'bridge' : x === board.start.x && y === board.start.y ? 'dock' : undefined;
      return { kind: kind === 'hidden' ? open ? 'sand' : 'gap' : kind, lit: kind === 'lantern' && active,
        marker: piece && <span className="ck-circuit-marker" data-piece={piece} data-active={active || open || undefined} aria-hidden="true" /> };
    }
    if (kind === 'flag' && lanternEntrance && !board.open(lanternEntrance, shown.lit)) return { kind: 'gap', fog: true };
    if (kind === 'hidden') return board.open({ x, y }, shown.lit) ? { kind: 'sand', fresh: true } : { kind: 'gap', fog: !!lanternEntrance };
    const grass = grassCells?.has(`${x},${y}`) ?? false;
    if (kind === 'bed') {
      const id = `${x},${y}`;
      const bedKind = board.bedKind({ x, y });
      const planted = shown.planted.includes(id);
      // The repaired v2 sprites by exact state; the grown palm stays on its Tripo-derived webp.
      const bedArt = oasisScene && bedKind
        ? `/ck8-kit/oasis/${bedKind}-${visualGrowth[id] === 'sprout' ? 'dry' : planted ? (bedKind === 'flower' ? 'bloom' : bedKind === 'well' ? 'filled' : 'grown') : 'dry'}.webp`
        : undefined;
      return { kind: 'bed', bedKind, planted, growth: visualGrowth[id], grass, groundedPlant: oasisScene, bedArt, groundArt: groundArt(x, y) };
    }
    if (grass && (kind === 'sand' || kind === 'rock' || kind === 'flag')) return { kind, grass, groundArt: groundArt(x, y) };
    if (kind === 'crab') {
      const scared = shown.scared.includes(`${x},${y}`);
      return { kind, scared, marker: slug === 'ck-l3' && <img src={scared ? CRAB_STILLS.torch : CRAB_STILLS.idle} alt="" draggable={false}/> };
    }
    if (kind === 'pit') return { kind: 'pit' };
    if (kind === 'guardian') return state.clearedGuardians.includes(`${x},${y}`) ? { kind: 'rubble', guardianState: 'rubble' } : { kind: 'guardian', guardianState: 'intact' };
    return { kind, lit: kind === 'lantern' && shown.lit.includes(`${x},${y}`) };
  }));
  const stops: TrailStop[] = tasks.map((x, i) => ({ id: x.id, label: String(i + 1), stars: stars[x.id], state: stopState(stars, i, index, tasks) }));
  const dockKeys: Record<MoveKey, { name: string; icon: ReactNode }> = {
    left: { name: t.keys.left, icon: icon(ArrowLeft) }, right: { name: t.keys.right, icon: icon(ArrowRight) },
    up: { name: t.keys.up, icon: icon(ArrowUp) }, down: { name: t.keys.down, icon: icon(ArrowDown) },
    light: { name: 'light' in t.keys ? t.keys.light : '', icon: icon(Zap) },
    torch: { name: 'torch' in t.keys ? t.keys.torch : '', icon: icon(Flame) },
    plant: { name: 'plant' in t.keys ? t.keys.plant : '', icon: icon(Sprout) },
    push: { name: 'push' in t.keys ? t.keys.push : '', icon: icon(Hand) },
    sword: { name: 'sword' in t.keys ? String(t.keys.sword) : '', icon: icon(Sword) },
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
  // Drag is an extra (WCAG 2.5.7): a key dropped on the scene plays that move once, exactly like a tap.
  // On the stage (Lesson 1) the program ribbon under the scene is the main drop target (Owner #11777 CK 1ก); a drop on
  // the scene still plays the move too. Taps and the keyboard stay (WCAG 2.5.7).
  const dropTarget = () => onStage
    ? stageRef.current?.querySelector('.stage-ribbon') ?? null
    : stageRef.current?.querySelector('.kit-gamezone-scene') ?? null;
  const sceneDrop = { target: dropTarget, onDrop: (key: MoveKey) => play(key), onDragChange: setDragging };
  const ribbonWords = campRibbonCopy[locale];
  const dockContent = pilot ? (
    <CommandTray key={task.id + ':' + run} locale={locale} keys={board.keys} icons={dockKeys}
      commands={program} active={cursor < 0 ? -1 : Math.max(0, cursor - 1)} failed={miss} won={state.won}
      onAdd={enqueue} onEdit={next => { setProgram(next); setMiss(-1); setFinished(false); }}
      onPlay={() => { open(index, true); setCursor(0); }}
      onStop={() => open(index, true)} />
  ) : (
    <div className="ck-dock-wrap">
      {onStage && <StepRibbon steps={ribbon} label={ribbonWords.label} empty={ribbonWords.empty} count={ribbonWords.count(ribbon.length)}
        drop={dragging ? (dragging.over ? 'over' : 'ready') : undefined} hint={campStage && !initialCompleted && !dragIntro.seen} />}
      <MoveDockDropContext.Provider value={sceneDrop}>
        <MoveDock keys={dockKeys} show={board.keys} onTap={play} disabled={state.won} />
      </MoveDockDropContext.Provider>
      <p className="ck-keys">{onStage ? campKeysLine(locale, board.keys) : board.keys.some(key => key === 'light' || key === 'plant' || key === 'torch') || !('keysMoveOnly' in t) ? (typeof t.keysHint === 'function' ? t.keysHint() : t.keysHint) : t.keysMoveOnly}</p>
    </div>
  );
  const winCard = state.won && winBeat ? (
    <div className="ck-after" role="group" aria-labelledby="ck-after-title">
      <p id="ck-after-title" className="ck-after-title">{line.text}</p>
      <WinCelebration stars={starsFor(state.taps, task.fewest)} locale={locale} lamp={chapter} />
      <div className="ck-after-actions">
        {!last && <button ref={mainAfter} type="button" className="ck-btn ck-btn-big" data-main="" onClick={() => open(index + 1)}>{t.nextTask}<ArrowRight aria-hidden strokeWidth={2.25} /></button>}
        {last && allDone && saving !== 'done' && <button ref={mainAfter} type="button" className="ck-btn ck-btn-big" data-main="" disabled={saving === 'busy'} onClick={() => void finish()}>{saving === 'busy' ? t.say.saving : t.finish}</button>}
        <button type="button" className="ck-btn" onClick={() => open(index)}><RotateCcw aria-hidden strokeWidth={2.25} />{t.replay}</button>
      </div>
    </div>
  ) : undefined;

  const reading = 'crabs' in t ? (t as CaveCopy).reading(shown.at.y + 1, shown.at.x + 1, shown.scared.length, board.crabs.length)
    : 'beds' in t ? (t as OasisCopy).reading(shown.at.y + 1, shown.at.x + 1, shown.planted.length, board.beds.length)
    : (t as KnightCopy).reading(shown.at.y + 1, shown.at.x + 1, shown.lit.length, board.lanterns.length);
  // QA #8436: the camp fallback board marks the walked route and keeps a lantern sign in the tile corner, above Kit,
  // so the lantern's state reads even while Kit stands on it (static: no motion of its own).
  const campLantern = isDesertPilot ? board.lanterns[0] : undefined;
  const campMarks = isDesertPilot ? <>
    {walked.map(id => { const [x, y] = id.split(',').map(Number) as [number, number];
      return <span key={`step-${id}`} className="ck-trail-step" data-x={x} data-y={y} aria-hidden="true" style={{ '--gx': x + 1, '--gy': y + 1 } as CSSProperties}/>; })}
    {campLantern && <span className="ck-lantern-sign" data-lit={shown.lit.includes(`${campLantern.x},${campLantern.y}`) ? '' : undefined} aria-hidden="true"
      style={{ '--gx': campLantern.x + 1, '--gy': campLantern.y + 1 } as CSSProperties}><Flame strokeWidth={2.5}/></span>}
  </> : undefined;
  const flatBoard = <GridBoard cells={cells} at={shown.at} art={cfg.art} label={t.board} mood={mood} beat={beat} effect={tileEffect} marks={campMarks}
    reading={reading} knight={<Pong sprite={kitSprite} clip={clip} face={facing} key={`${clip}-${beat}`} />} />;
  const pictureFor = caveStage ? cavePicture : campPicture;
  const stagePicture = useMemo(() => oasisStage
    ? oasisPicture({ board, shown, growth: visualGrowth, clip: stagePose ?? clip, walked, run, bumpBeat: beat, facing: heading, bumped: mood === 'bump' })
    : pictureFor({ board, shown, clip: stagePose ?? clip, walked, run, bumpBeat: beat, facing: heading, bumped: mood === 'bump', litFrom }),
  [oasisStage, pictureFor, board, shown, visualGrowth, clip, stagePose, walked, run, beat, heading, mood, litFrom]);
  // No WebGL (or a scene that will not load): the same scene's still from the same camera, not the flat board. When no
  // exact-state still exists, the terrain-only ground keeps the diorama under the live board at every beat.
  // Oasis has no baked stills yet: without WebGL its live board shows (never a still that disagrees with the planted beds).
  const plate = campStage ? campPlateSources(task.id, shown) : undefined;
  const groundSources = campStage && !plate ? campGroundSources(task.id) : undefined;
  const ground = groundSources && <picture>
    <source media="(max-width: 900px)" srcSet={groundSources.small}/>
    <img src={groundSources.wide} alt="" draggable={false}/>
  </picture>;
  const still = plate && <picture>
    <source media="(max-width: 900px)" srcSet={plate.small}/>
    <img src={plate.wide} alt="" draggable={false}/>
  </picture>;
  const stageTheme = caveStage ? CAVE_THEME : oasisStage ? OASIS_THEME : campStage ? campTheme(task.id) : undefined;
  // A flat-only task in the same lesson keeps its environment even without a StageView.
  const backdrop = slug === 'ck-l2' ? stageBackdrop(OASIS_THEME) : slug === 'ck-l3' ? stageBackdrop(CAVE_THEME) : undefined;
  const scene = stageTheme
    ? <div className="ck-desert-stage" data-stage-theme={caveStage ? 'cave' : oasisStage ? 'oasis' : 'camp'}>
        <StageView key={task.id} cols={board.width} rows={board.height} theme={stageTheme}
          cameraSlot={pilot ? cameraSlot : null} locale={locale}
          picture={stagePicture} label={reading} fallback={flatBoard} still={still} ground={ground} boardKey={task.id}/>
      </div>
    : flatBoard;

  const thai = locale === 'th';
  const stageLabel = t.taskOf(index + 1, tasks.length);
  const goal = keepThaiWords(taskText, locale);
  const guidance = miss >= 0 || (oasisStage && (cursor >= 0 || (finished && shownLine.mood !== 'idle'))) ? shownLine.text : finished
    ? (thai ? 'ยังไม่ถึงธง เติมคำสั่งแล้วเล่นจากต้นทางอีกครั้ง' : 'Add more steps, then play again from the start.')
    : cursor >= 0 ? (shownLine.mood === 'right' ? shownLine.text : t.taskOf(Math.max(cursor, 1), program.length))
    : !program.length ? (thai ? 'ลากหรือแตะ · กดค้างเพื่อเพิ่มหลายก้าว' : 'Drag or tap · Hold to add more')
    : (thai ? 'เล่นจากจุดเริ่ม · ลากก้อนเพื่อย้าย' : 'Play from start · Drag blocks to move');
  const trail = <TaskTrail stops={stops} label={t.trail} stateName={(s) => t.stopState(s.state, s.stars)}
    previousLabel={'trailPrevious' in t ? t.trailPrevious : undefined} nextLabel={'trailNext' in t ? t.trailNext : undefined}
    onPick={(id) => { const i = tasks.findIndex((x) => x.id === id); if (i >= 0) open(i); }} />;

  return <section className="ck" lang={locale} data-pilot={pilot || undefined}>
    {pilot && topSlot && createPortal(<span data-lesson-current={index + 1} data-lesson-total={tasks.length}
      aria-label={stageLabel}>{index + 1}/{tasks.length}</span>, topSlot)}
    {!pilot && <header className="ck-head" data-module={cfg.theme}>
      <p className="ck-level">{t.level}</p>
      <p className="ck-story">{keepThaiWords(cfg.story[locale], locale)}</p>
      {trail}
      <p className="ck-task-line" aria-hidden="true">{keepThaiWords(oasisScene ? taskText : task.idea[locale], locale)}</p>
    </header>}
    <div className="ck-main">
      <div ref={stageRef} className="ck-stage-wrap" data-feel={feelTier} data-terrain={lanternEntrance ? 'lantern' : oasisScene ? 'oasis' : undefined} data-drop={dragging ? (dragging.over ? 'over' : 'ready') : undefined}>
        <GameZone label={t.board} theme={cfg.theme} obstacle={cfg.obstacle} dock={dockContent} motion={motion} overlay={chapter ? undefined : winCard} bloom={bloom}
          background={cfg.theme === 'custom' ? <div className="kit-gamezone-bg ck-circuit-backdrop" aria-hidden="true"><span data-depth={8}/><span data-depth={18}/></div> : backdrop}
          position={{ x: shown.at.x / Math.max(1, board.width - 1), y: shown.at.y / Math.max(1, board.height - 1) }}>
          {scene}
        </GameZone>
        {pilot && !state.won && <Mission goal={goal} guidance={guidance} failed={miss >= 0} title={t.trail}
          meter={'beds' in t ? t.beds(shown.planted.length, board.beds.length) : undefined}
          level={t.level} stage={topSlot ? <MapIcon aria-hidden/> : (index + 1) + '/' + tasks.length}
          story={keepThaiWords(cfg.story[locale], locale)} reset={t.reset} onReset={() => open(index)}
          hints={editHint(locale)} menu={trailMenu} camera={setCameraSlot}>
          {trail}
          <p>{t.fewest(task.fewest)} · {campStage ? knightCopy[locale].hint(index + 1, shown.lit.length > 0) : t.hint(index + 1)}</p>
        </Mission>}
        {chapter && winCard && <div className="ck-camp-result">{winCard}</div>}
        {campStage && !initialCompleted && !stars[task.id] && <CampIntros locale={locale} stageIndex={index} lit={shown.lit.length > 0} hasLantern={board.lanterns.length > 0}
          dragged={program.length > 0 || !!moved} moved={moved} onDragSeen={dragIntro.markSeen}/>}
        {slug === 'ck-l2' && !initialCompleted && !stars[task.id] && <OasisIntros locale={locale} board={board} shown={shown} queued={program.some(item => item.tap === 'plant')}/>}
        {slug === 'ck-l3' && !initialCompleted && !stars[task.id] && <CaveIntros ribbon={caveStage} locale={locale} board={board} shown={shown}/>}
      </div>
      {!pilot && <aside className="ck-card" aria-labelledby="ck-task-title">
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
          face={<img src={state.won || shownLine.mood === 'right' ? pongHappy : mood === 'bump' ? pongOops : pongIdle} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
          name={t.pongName}
          line={shownLine.text}
          lineKey={`${index}-${beat}-${shown.planted.length}-${shown.scared.length}-${shown.lit.length}`}
          mood={state.won ? 'right' : mood === 'bump' ? 'wrong' : shownLine.mood === 'right' ? 'right' : 'idle'}
          hint={oasisScene && shown.planted.length === board.beds.length ? taskText
            : isDesertPilot ? knightCopy[locale].hint(index + 1, shown.lit.length > 0) : t.hint(index + 1)}
          ticks={ticks}
          ticksLabel={t.pongTicks}
        />
        {!state.won && <div className="ck-actions">
          <button type="button" className="ck-btn" onClick={() => open(index)}><RotateCcw aria-hidden strokeWidth={2.25} />{t.reset}</button>
        </div>}
      </aside>}
    </div>
  </section>;
}

function PlanPlayer({ slug, locale, topSlot, initialCode, initialAttempts = 0, initialCompleted, onProgress, onRun, onComplete }: PlayerProps) {
  const cfg = LESSONS[slug] ?? LESSONS['ck-l4']!;
  const t = cfg.copy[locale] as PlanCopy;
  const tasks = cfg.tasks;
  const courtyard = slug === 'ck-l4';
  const trailMenu = useRef<HTMLDetailsElement>(null);
  const [cameraSlot, setCameraSlot] = useState<HTMLDivElement | null>(null);
  const mountain = slug === 'ck-l5';
  const frost = slug === 'ck-l6';
  const castle = slug === 'ck-l7';
  const tower = slug === 'ck-l8';
  const loopStage = frost || castle || tower;
  const planStage = courtyard || mountain || loopStage;
  const planTheme = tower ? DRAGON_THEME : castle ? CASTLE_THEME : frost ? FROST_THEME : mountain ? GUARDIAN_THEME : COURTYARD_THEME;
  const [castleBeat, setCastleBeat] = useState<CastleBeat>();
  const [heading, setHeading] = useState<StageDirection>('right');
  const [beat, setBeat] = useState<GuardianBeat>();
  const [run, setRun] = useState(0);
  const [push, setPush] = useState<{ x: number; start: number }>();
  const [replaying, setReplaying] = useState(false);
  const supportsRepeat = loopStage;
  const [draft, setDraft] = useState(() => readPlanDraft(initialCode, tasks, supportsRepeat));
  // A win can commit the final move and the draft together. Keep the courtyard
  // guide mounted through that render so it can remember Play or Push.
  const [completedOnEntry] = useState(draft.complete);
  const [index, setIndex] = useState(() => Math.min(draft.complete.length, tasks.length - 1));
  const task = tasks[index];
  const board = useMemo(() => readBoard(task), [task]);
  const [state, setState] = useState(() => startState(board));
  const idea = tower ? (towerIdeas[task.id] ?? task.idea)[locale] : task.idea[locale];
  const nextBlockId = useRef(draft.queue.length);
  const [blocks, setBlocks] = useState(() => draft.queue.map((item, id) => ({ item, id })));
  const queue = useMemo(() => blocks.map(block => block.item), [blocks]);
  const [insertion, setInsertion] = useState<number>();
  const [repeatCount, setRepeatCount] = useState(1);
  // Drag and hold to repeat: a held move key counts up every HOLD_TICK_MS and previews the walk before it is queued.
  const [holding, setHolding] = useState<{ key: MoveKey; count: number } | null>(null);
  const [clever, setClever] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setInterval>>(undefined);
  const holdStarted = useRef(0);
  const overCount = useRef(1);
  /** Set only when a hold committed a repeat, so the click that follows pointerup queues nothing extra. */
  const holdCommitted = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(-1);
  const [failed, setFailed] = useState(-1);
  const startLine = loopStage ? t.say.start : supportsRepeat
    ? (locale === 'th' ? 'เลือกจำนวนครั้งและคำสั่ง แล้วกดเล่นเพื่อดูผล' : 'Choose a repeat count and an action, then press Play to see what happens.')
    : t.say.start;
  const [line, setLine] = useState(startLine);
  const [clip, setClip] = useState<SpriteClip>('idle');
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const playTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [saving, setSaving] = useState<'idle' | 'busy' | 'failed' | 'done'>(initialCompleted ? 'done' : 'idle');
  const finishInFlight = useRef(false);
  const runRecorded = useRef(false);
  const [attempts, setAttempts] = useState(initialAttempts);
  const stageRef = useRef<HTMLDivElement>(null);
  const { feel, tier: feelTier } = useGameFeel(stageRef);
  const mainAfter = useRef<HTMLButtonElement>(null);
  const [motion, setMotion] = useState<Awaited<ReturnType<typeof loadMotion>>>(null);
  useEffect(() => { let live = true; void loadMotion().then(gsap => { if (live) setMotion(gsap); }); return () => { live = false; }; }, []);
  useEffect(() => () => clearTimeout(playTimer.current), []);
  const stops: TrailStop[] = tasks.map((item, i) => ({
    id: item.id,
    label: String(i + 1),
    stars: draft.stars?.[item.id],
    state: i < draft.complete.length ? 'done' : i === index ? 'now' : 'ahead',
  }));
  const cells: GridCell[][] = Array.from({ length: board.height }, (_, y) => Array.from({ length: board.width }, (_, x) => {
    const p = { x, y };
    const crateHere = !!state.crates[`${x},${y}`];
    if (crateHere) return { kind: 'crate' };
    if (board.tile(p) === 'crate') return { kind: 'sand' };
    if ((board.tile(p) === 'gap' || (courtyard && board.tile(p) === 'pit')) && state.filledGaps.includes(`${x},${y}`)) return { kind: 'sand', fresh: true };
    const kind = board.tile(p);
    const cellId = `${x},${y}`;
    if (kind === 'crab') {
      const cleared = state.scared.includes(cellId);
      if (tower && task.requiresTorchTargets) return {
        kind: cleared ? 'sand' : 'crab', lit: cleared,
        marker: <img src={cleared ? dragonArt : lanternArt} alt="" draggable={false} />,
      };
      // Torch clears an obstacle; unlike a pushed crate it does not build a bridge.
      if (cleared) return { kind: 'sand' };
    }
    if (kind === 'key') return state.collectedKeys.includes(cellId) ? { kind: 'sand' } : { kind };
    if (kind === 'lock') return state.openedLocks.includes(cellId) ? { kind: 'sand' } : { kind };
    if (slug === 'ck-l6' && kind === 'guardian' && state.clearedGuardians.includes(cellId)) return { kind: 'sand' };
    if (kind === 'pit') return { kind: 'pit' };
    if (kind === 'guardian') return state.clearedGuardians.includes(`${x},${y}`) ? { kind: 'rubble', guardianState: 'rubble' } : { kind: 'guardian', guardianState: 'intact' };
    return { kind: kind === 'hidden' ? 'gap' : kind };
  }));

  const persist = (complete: string[], nextQueue: PlanItem[], count: number) => {
    const code = writePlanDraft({ version: 1, complete, queue: nextQueue, stars: draft.stars });
    onProgress({ code, attempts: count });
  };
  const editBlocks = (next: typeof blocks) => {
    setBlocks(next); setFailed(-1); setActive(-1);
    persist(draft.complete, next.map(block => block.item), attempts);
  };
  /** Queue one action at the drop slot, or at the end for tap/keyboard. Returns the new total, or zero if refused. */
  const enqueue = (tap: MoveKey, at = blocks.length, times = repeatCount): number => {
    if (playing || state.won || !PLAN_TAPS.includes(tap as PlanTap) || !board.keys.includes(tap as PlanTap)) return 0;
    if (trailMenu.current?.open) trailMenu.current.open = false;
    const action = tap as PlanTap;
    const item = supportsRepeat && times > 1 ? { tap: action, times } : action;
    if (loopStage) setRepeatCount(1);
    editBlocks([...blocks.slice(0, at), { id: nextBlockId.current++, item }, ...blocks.slice(at)]);
    return blocks.length + 1;
  };
  const stopHold = useCallback(() => { clearInterval(holdTimer.current); holdTimer.current = undefined; setHolding(null); }, []);
  /** Drag a dock key into the program strip (an extra to the buttons, WCAG 2.5.7): a drop queues once, said politely. */
  const [dragging, setDragging] = useState<DockDragState<MoveKey> | null>(null);
  const [dropSaid, setDropSaid] = useState('');
  const dropSayTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(dropSayTimer.current), []);
  const stripTarget = () => stageRef.current?.querySelector('.kit-program') ?? null;
  const slotAt = (point: import('@algorithmics/ui').DragPoint) => {
    const strip = stripTarget();
    return strip ? programSlot(strip, point) : blocks.length;
  };
  const dropOnStrip = (key: MoveKey, point?: import('@algorithmics/ui').DragPoint) => {
    const times = loopStage ? overCount.current : supportsRepeat ? repeatCount : 1;
    const length = enqueue(key, point ? slotAt(point) : undefined, times);
    if (!length) return;
    // Empty the live text, then say it a moment later: the same words after the same drop are a new change, so they are read again.
    const words = t.dropped(dockKeys[key]?.name ?? key, times, length);
    clearTimeout(dropSayTimer.current); setDropSaid('');
    dropSayTimer.current = setTimeout(() => setDropSaid(words), DROP_SAY_GAP_MS);
  };
  /** Press and hold queues nothing until release; each tick raises the count and sounds a step. A plain tap still queues 1. */
  const holdStart = useCallback((key: MoveKey, onStrip = false) => {
    if (!supportsRepeat || playing || state.won || !PLAN_TAPS.includes(key as PlanTap) || !board.keys.includes(key as PlanTap)) return;
    const base = loopStage ? repeatCount : 1;
    holdCommitted.current = false; clearInterval(holdTimer.current); holdStarted.current = Date.now();
    overCount.current = base;
    setHolding({ key, count: base });
    holdTimer.current = setInterval(() => {
      const max = loopStage ? 12 : 8;
      const count = Math.min(max, base - 1 + holdCount(Date.now() - holdStarted.current, max));
      if (onStrip) overCount.current = count;
      setHolding({ key, count });
      if (count > base) cue('step');
      if (loopStage && count === max) clearInterval(holdTimer.current);
    }, HOLD_TICK_MS);
  }, [supportsRepeat, playing, state.won, board, loopStage, repeatCount]);
  // MoveDock cancels the original key hold once a drag begins. Only time
  // spent over the strip counts. Its final null event precedes onDropAt.
  const loopDrag = (drag: DockDragState<MoveKey> | null) => {
    setDragging(drag);
    if (drag?.over) holdStart(drag.key, true);
    else {
      if (drag) overCount.current = repeatCount;
      stopHold();
    }
  };
  const holdEnd = () => {
    const held = holding; stopHold();
    if (!held || held.count < 2 || playing || state.won) return;
    holdCommitted.current = true;
    if (loopStage) { enqueue(held.key, blocks.length, held.count); return; }
    editBlocks([...blocks, { id: nextBlockId.current++, item: { tap: held.key as PlanTap, times: held.count } }]);
  };
  useEffect(() => stopHold, [stopHold]);
  const shortcut = board.keys.includes('sword') ? 'sword' : board.keys.includes('push') ? 'push' : board.keys.includes('torch') ? 'torch' : undefined;
  useEffect(() => {
    const keys: Record<string, PlanTap> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    const onKey = (event: KeyboardEvent) => {
      if (loopStage && event.key === 'Escape' && holding) {
        stopHold(); holdCommitted.current = true;
        return;
      }
      if (document.querySelector?.('.intro-cutscene[data-feature^="ck."], .ck-lesson-end[open]')) return;
      const what = event.key === ' ' ? shortcut : keys[event.key];
      const target = event.target as HTMLElement | null;
      // Space on a focused dock key queues the stage shortcut (or nothing), never that key again (AppSheet tickets).
      if (event.key === ' ' && target?.closest('.kit-move-dock, .ck-source')) {
        event.preventDefault();
        if (what && !event.altKey && !event.ctrlKey && !event.metaKey) enqueue(what);
        return;
      }
      if (!what || event.altKey || event.ctrlKey || event.metaKey || target?.closest('input,textarea,select,[contenteditable=true],button,a')) return;
      event.preventDefault(); enqueue(what);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [loopStage, enqueue, shortcut, holding, stopHold]);
  const remove = (at: number) => {
    if (playing || state.won) return;
    editBlocks(blocks.filter((_, i) => i !== at));
  };
  const moveBlock = (from: number, to: number) => {
    if (playing || state.won || from === to || !blocks[from] || !blocks[to]) return;
    const next = [...blocks];
    next.splice(to, 0, next.splice(from, 1)[0]!);
    editBlocks(next);
  };
  const clear = () => {
    if (playing) return;
    setBlocks([]); setFailed(-1); setActive(-1); setLine(startLine); persist(draft.complete, [], attempts);
  };
  const resetStage = () => {
    if (trailMenu.current?.open) trailMenu.current.open = false;
    if (loopStage) { stopHold(); setRepeatCount(1); }
    if (castle) { setCastleBeat(undefined); setHeading('right'); }
    if (mountain || frost || tower) { setBeat(undefined); setHeading('right'); }
    if (planStage) { setRun(n => n + 1); setPush(undefined); setFacing('right'); setReplaying(true); }
    clearTimeout(playTimer.current); setPlaying(false); setBlocks([]); setFailed(-1); setActive(-1); setState(startState(board)); setClip('idle'); setLine(startLine); persist(draft.complete, [], attempts);
  };
  const stopPlan = () => {
    clearTimeout(playTimer.current);
    setPlaying(false); setFailed(-1); setActive(-1); setPush(undefined);
    setRun(n => n + 1); setState(startState(board)); setClip('idle'); setFacing('right'); setLine(startLine);
    persist(draft.complete, queue, attempts);
  };
  const play = () => {
    if (!queue.length || playing || (planStage && state.won)) return;
    if (loopStage) { stopHold(); setRepeatCount(1); }
    if (castle) { setCastleBeat(undefined); setHeading('right'); }
    if (mountain || frost || tower) { setBeat(undefined); setHeading('right'); }
    if (planStage) { setRun(n => n + 1); setFacing('right'); setPush(undefined); }
    setPlaying(true); setFailed(-1); setLine(startLine);
    let current = startState(board);
    const program = queue.flatMap((item, block) => typeof item === 'string' ? [{ tap: item, block, iteration: 1, total: 1 }] : Array.from({ length: item.times }, (_, iteration) => ({ tap: item.tap, block, iteration: iteration + 1, total: item.times })));
    const count = attempts + 1;
    setAttempts(count);
    const runStep = (i: number) => {
      if (planStage) setPush(undefined);
      if (mountain || frost || tower) setBeat(undefined);
      if (i >= program.length || (planStage && current.won)) {
        setPlaying(false); setActive(-1); setState(current);
        if (!current.won) {
          setLine(locale === 'th' ? 'ยังไม่ถึงธง ลองเพิ่มหรือแก้คำสั่ง แล้วกดเล่นอีกครั้ง' : 'Not at the flag yet. Add or edit commands, then press Play again.');
          setClip('look-again'); cue('look'); feel('fail');
          persist(draft.complete, queue, count);
          return;
        }
        const completed = [...new Set([...draft.complete, task.id])];
        const stars = { ...draft.stars, [task.id]: Math.max(draft.stars?.[task.id] ?? 0, starsFor(current.taps, task.fewest)) };
        const saved: PlanDraft = { version: 1, complete: completed, queue: [], stars };
        const code = writePlanDraft(saved);
        setDraft(saved);
        if (planStage) setReplaying(false);
        setClip('cheer'); setBlocks([]); setLine(t.say.won(starsFor(current.taps, task.fewest), current.taps, task.fewest));
        setClever(queue.some(item => typeof item !== 'string' && item.times >= 2));
        cue('win'); feel('win');
        onProgress({ code, attempts: count });
        return;
      }
      const { tap: what, block, iteration, total } = program[i];
      const repeatProgress = total > 1 ? ` (${iteration}/${total})` : '';
      setActive(block);
      if (repeatProgress) setLine(`${locale === 'th' ? 'กำลังทำซ้ำ' : 'Repeating'}${repeatProgress}`);
      if (what === 'left' || what === 'right') setFacing(what);
      if ((mountain || loopStage) && (what === 'left' || what === 'right' || what === 'up' || what === 'down')) setHeading(what);
      const result = tap(board, current, what);
      if (tower && result.outcome.kind === 'scared-crab') {
        const { at } = result.outcome;
        const still = isCalm() || document.documentElement.hasAttribute('data-lite');
        const direction = towardGuardian(current.at, at);
        setHeading(direction);
        if (direction === 'left' || direction === 'right') setFacing(direction);
        setClip('torch');
        if (!still) setBeat({ at, start: performance.now() });
        // Only one timeout is live: reset or a lesson change cancels contact,
        // the reaction and any subsequent repeat without a delayed sound.
        playTimer.current = setTimeout(() => {
          current = result.state;
          setState(current);
          setLine(task.requiresTorchTargets
            ? (locale === 'th' ? 'เตาผิงมังกรสว่างแล้ว ไปที่ธงได้เลย!' : 'The Dragon Hearth is lit. Go to the flag!')
            : (locale === 'th' ? 'ปูไฟถอยแล้ว เดินต่อได้เลย' : 'The fire crab moved away. The path is clear!'));
          cue(task.requiresTorchTargets ? 'row' : 'clack');
          if (!still) feel('torch');
          playTimer.current = setTimeout(() => { setClip('idle'); runStep(i + 1); }, still ? 0 : TORCH_MS - FLARE_MS);
        }, still ? 0 : FLARE_MS);
        return;
      }
      if ((mountain || frost) && result.outcome.kind === 'guardian-cleared') {
        // Commit the changed tile on the animation contact beat. Keep the same
        // single timer chain as Play so Restart can cancel before or after it.
        const { at, cleared } = result.outcome;
        const calm = isCalm() || document.documentElement.hasAttribute('data-lite');
        const direction = towardGuardian(current.at, at);
        setHeading(direction);
        if (direction === 'right' || direction === 'left') setFacing(direction);
        if (!calm) setBeat({ at, start: performance.now() });
        playTimer.current = setTimeout(() => {
          current = result.state;
          setState(current);
          setLine(t.say.guardianCleared?.(cleared) ?? t.say.start);
          cue(frost ? 'clack' : 'stamp');
          if (!calm) feel('sword');
          playTimer.current = setTimeout(() => runStep(i + 1), calm ? 0 : CLEAR_MS - CHIME_MS);
        }, calm ? 0 : CHIME_MS);
        return;
      }
      const pickedUpKey = result.state.collectedKeys.length > current.collectedKeys.length;
      const openedGate = result.state.openedLocks.length > current.openedLocks.length;
      if (castle && (pickedUpKey || openedGate)) {
        // The rule engine owns the transaction. Hold the previous tile until
        // Kit has reached for the key or the door has cleared the next tile.
        const calm = isCalm();
        const animate = !calm && !document.documentElement.hasAttribute('data-lite');
        const contact = openedGate ? OPEN_AT : KEY_AT;
        const from = current.at;
        setState(current);
        if (animate) setCastleBeat({ action: openedGate ? 'unlock' : 'take', at: result.state.at, start: performance.now() });
        // A single timer chain lets Restart cancel any phase of a repeated move.
        playTimer.current = setTimeout(() => {
          current = result.state;
          setState({ ...current, at: from });
          setLine(openedGate
            ? (locale === 'th' ? 'ใช้กุญแจเปิดประตูแล้ว!' : 'The key opened the gate!')
            : (locale === 'th' ? 'ได้กุญแจแล้ว!' : 'Key collected!'));
          cue(openedGate ? 'clack' : 'pick');
          if (animate) feel(openedGate ? 'action' : 'pick');
          playTimer.current = setTimeout(() => {
            setCastleBeat(undefined);
            setState(current); setClip('walk');
            playTimer.current = setTimeout(() => { setClip('idle'); runStep(i + 1); }, calm ? 0 : 360);
          }, animate ? CASTLE_BEAT_MS - contact : 0);
        }, animate ? contact : 0);
        return;
      }
      current = result.state;
      setState(current);
      if (openedGate) setLine(locale === 'th' ? 'ใช้กุญแจเปิดประตูแล้ว!' : 'The key opened the gate!');
      else if (pickedUpKey) setLine(locale === 'th' ? 'เก็บกุญแจแล้ว ใช้เปิดประตูได้เลย!' : 'Key collected! Use it to open the gate.');
      if (result.outcome.kind === 'blocked' || result.outcome.kind === 'pit-trap' || result.outcome.kind === 'no-crate' || result.outcome.kind === 'no-guardian' || result.outcome.kind === 'no-crab' || result.outcome.kind === 'gate-closed') {
        setPlaying(false); setFailed(block); setActive(-1); setClip('look-again');
        cue('look'); feel('bump');
        persist(draft.complete, queue, count);
        const failureLine = frost && result.outcome.kind === 'blocked' && result.outcome.by === 'guardian'
          ? (locale === 'th' ? 'น้ำแข็งขวางอยู่ หยุดก่อนอีกหนึ่งก้าวแล้วใส่ดาบ' : 'Ice ahead! Stop one step earlier and add Sword.')
          : mountain && result.outcome.kind === 'blocked' && result.outcome.by === 'guardian'
          ? (locale === 'th' ? 'ผู้พิทักษ์ขวางอยู่ เพิ่มดาบก่อนเดินต่อนะ' : 'Guardian ahead! Add Sword before the next step.')
          : planStage && result.outcome.kind === 'blocked' && result.outcome.by === 'crate'
          ? t.say.blockedCrate
          : planStage && result.outcome.kind === 'blocked' && result.outcome.by === 'edge' ? t.say.edge
          : task.requiresTorchTargets && result.outcome.kind === 'blocked' && result.outcome.by === 'crab'
          ? (locale === 'th' ? 'จุดเตาผิงมังกรด้วยคบเพลิงก่อน แล้วค่อยไปที่ธงนะ' : 'Light the Dragon Hearth with the torch before heading to the flag.')
          : tower && result.outcome.kind === 'blocked' && result.outcome.by === 'crab'
          ? (locale === 'th' ? 'ปูไฟขวางทางอยู่ เพิ่มคบเพลิงก่อนเดินต่อ' : 'Fire crab ahead! Add Torch before the next step.')
          : tower && result.outcome.kind === 'no-crab' && !board.crabs.length
          ? (locale === 'th' ? 'ด่านนี้ใช้แค่ลูกศรเดินไปที่ธงได้เลย' : 'Use arrows to reach the flag on this path.')
          : result.outcome.kind === 'blocked' && result.outcome.by === 'lock'
          ? (locale === 'th' ? 'ประตูล็อกอยู่ เก็บกุญแจก่อนนะ' : 'The gate is locked. Pick up a key first.')
          : result.outcome.kind === 'no-crab'
            ? (locale === 'th' ? 'ต้องยืนข้างจุดที่จะใช้คบเพลิงนะ' : 'Move beside the obstacle before using the torch.')
            : result.outcome.kind === 'blocked' && result.outcome.by === 'rock' ? t.say.rock
          : result.outcome.kind === 'no-crate' ? t.say.noCrate
            : result.outcome.kind === 'no-guardian' ? (t.say.noGuardian ?? t.say.start)
              : result.outcome.kind === 'gate-closed' ? (t.say.gateClosed?.(result.outcome.guardiansLeft) ?? t.say.start) : t.say.gap;
        setLine(`${failureLine}${repeatProgress}`);
        return;
      }
      if (planStage && result.outcome.kind === 'pushed-crate') {
        if (mountain) setHeading('right');
        // One cancellable timer chain. Reset cannot leave a delayed impact on the next run.
        const { to, filled } = result.outcome;
        const calm = isCalm() || document.documentElement.hasAttribute('data-lite');
        setFacing('right'); setClip('idle'); setLine(t.say.pushed);
        if (!calm) setPush({ x: to.x, start: performance.now() });
        playTimer.current = setTimeout(() => {
          if (filled) setLine(t.say.bridge);
          cue('clack');
          if (!calm) feel('push');
          playTimer.current = setTimeout(() => runStep(i + 1), calm ? 0 : PUSH_MS - IMPACT_MS);
        }, calm ? 0 : IMPACT_MS);
        return;
      }
      if (planStage && result.outcome.kind === 'moved') cue('step');
      setClip(what === 'torch' ? 'torch' : what === 'push' || what === 'sword' ? 'cheer' : 'walk');
      if (what === 'sword' || what === 'push' || what === 'torch') feel(what);
      if (result.outcome.kind === 'scared-crab') setLine(task.id === 'ck8-t12'
        ? (locale === 'th' ? 'เตาผิงมังกรสว่างแล้ว ไปที่ธงได้เลย!' : 'The Dragon Hearth is lit. Now head to the flag!')
        : (locale === 'th' ? 'แสงคบเพลิงเปิดทางแล้ว!' : 'The torch cleared the way!'));
      if (result.outcome.kind === 'pushed-crate') setLine(result.outcome.filled ? t.say.bridge : t.say.pushed);
      if (result.outcome.kind === 'guardian-cleared') setLine(t.say.guardianCleared?.(result.outcome.cleared) ?? t.say.start);
      playTimer.current = setTimeout(() => { setClip('idle'); runStep(i + 1); }, isCalm() ? 0 : 360);
    };
    runStep(0);
  };
  const finish = async () => {
    if (finishInFlight.current || playing || saving === 'done' || !tasks.every(item => draft.complete.includes(item.id))) return;
    finishInFlight.current = true;
    setSaving('busy');
    const stars = Object.fromEntries(draft.complete.map(id => [id, draft.stars?.[id] ?? 1]));
    try { const evidence = { ...levelEvidence(stars, Math.max(1, attempts), null, cfg.version, tasks, slug), code: writePlanDraft({ ...draft, queue: [] }) }; if (!runRecorded.current) { await onRun(evidence); runRecorded.current = true; } await onComplete(evidence); setSaving('done'); }
    catch { setSaving('failed'); }
    finally { finishInFlight.current = false; }
  };
  const last = index === tasks.length - 1;
  const readyToFinish = last && !replaying && saving !== 'done' && !playing && tasks.every(item => draft.complete.includes(item.id));
  const showResult = !playing && (state.won || readyToFinish);
  useEffect(() => {
    if (showResult) mainAfter.current?.focus({ preventScroll: true });
  }, [showResult]);
  const winCard = showResult ? <div className="ck-after" role="group" aria-label={readyToFinish ? t.finish : t.nextTask}>
    {courtyard && state.won && <p className="ck-after-title">{line}</p>}
    {state.won && <WinCelebration stars={starsFor(state.taps, task.fewest)} locale={locale} />}
    {clever && <p className="ck-clever" role="status">{locale === 'th' ? 'ลูปกระชับเยี่ยม!' : 'Clever loop!'}</p>}
    {!last && <button type="button" className="ck-btn ck-btn-big" data-main="" ref={mainAfter} disabled={playing} onClick={() => { if (playing) return; const nextIndex = index + 1; const next = tasks[nextIndex]; setIndex(nextIndex); if (mountain || loopStage) setHeading('right'); if (planStage) { setFacing('right'); setRun(n => n + 1); } setState(startState(readBoard(next))); setBlocks([]); setFailed(-1); setActive(-1); setLine(startLine); setClip('idle'); }}>{t.nextTask}</button>}
    {last && saving !== 'done' && <button type="button" className="ck-btn ck-btn-big" data-main="" ref={mainAfter} disabled={saving === 'busy' || !readyToFinish} onClick={() => void finish()}>{saving === 'busy' ? t.say.saving : t.finish}</button>}
    {last && saving === 'failed' && <p role="status">{t.say.saveFailed}</p>}
    <button type="button" className="ck-btn" disabled={saving === 'busy' || (planStage && playing)} onClick={resetStage}>{t.replay}</button>
  </div> : undefined;
  const dockKeys: Partial<Record<MoveKey, { name: string; icon: ReactNode }>> = { left: { name: t.keys.left, icon: icon(ArrowLeft) }, right: { name: t.keys.right, icon: icon(ArrowRight) }, up: { name: t.keys.up, icon: icon(ArrowUp) }, down: { name: t.keys.down, icon: icon(ArrowDown) }, push: { name: t.keys.push, icon: icon(Hand) }, torch: { name: locale === 'th' ? 'คบเพลิง' : 'Torch', icon: icon(Flame) }, ...(t.keys.sword ? { sword: { name: t.keys.sword, icon: icon(Sword) } } : {}) };
  const ghost = !holding || holding.count < 2 ? [] : tower
    ? dragonPreview(board, queue.slice(0, insertion ?? queue.length), holding.key, holding.count)
    : castle
    ? castlePreview(board, queue.slice(0, insertion ?? queue.length), holding.key, holding.count)
    : frost
    ? frostPreview(board, queue.slice(0, insertion ?? queue.length), holding.key, holding.count)
    : ghostPath(state.at, holding.key, holding.count, board.width, board.height);
  const keysHeld = state.collectedKeys.length - state.openedLocks.length;
  const keyStatus = castle ? castleReading(locale, keysHeld, state.openedLocks.length, task.rows.join('').split('L').length - 1) : '';
  const towerStatus = tower && board.crabs.length ? (locale === 'th'
    ? ` เปิดทางแล้ว ${state.scared.length} จาก ${board.crabs.length} จุด`
    : ` Torch targets lit: ${state.scared.length} of ${board.crabs.length}.`) : '';
  const reading = t.reading(state.at.y + 1, state.at.x + 1) + (tower ? towerStatus : castle ? ' ' + keyStatus : mountain
    ? (locale === 'th' ? ` เปิดทางแล้ว ${state.clearedGuardians.length} จาก ${board.guardians.length} จุด`
      : ` Guardians cleared: ${state.clearedGuardians.length} of ${board.guardians.length}.`)
    : '');
  const flatPlan = <GridBoard cells={cells} at={state.at} art={cfg.art} label={t.board} reading={reading} knight={<Pong sprite={kitSprite} clip={clip} face={facing} />}
          marks={ghost.map((cell, i) => <span key={`${cell.x},${cell.y}`} className="ck-ghost" data-ghost={i === ghost.length - 1 ? 'end' : 'step'} style={{ '--gx': cell.x + 1, '--gy': cell.y + 1 } as CSSProperties}>{i === ghost.length - 1 ? `×${holding?.count}` : ''}</span>)} />;
  const tray = courtyard ? <CommandTray key={task.id + ':' + run} locale={locale} keys={board.keys}
    icons={dockKeys} commands={blocks.map(({ id, item }) => ({ id, tap: typeof item === 'string' ? item : item.tap }))}
    active={playing ? Math.max(0, active) : -1} failed={failed} won={state.won || showResult}
    onAdd={(key, slot) => enqueue(key, slot)}
    onEdit={next => editBlocks(next.map(({ id, tap }) => ({ id, item: tap as PlanTap })))}
    onPlay={play} onStop={stopPlan} /> : null;
  return <section className="ck" lang={locale} data-pilot={courtyard || undefined}>
    {courtyard && topSlot && createPortal(<span data-lesson-current={index + 1} data-lesson-total={tasks.length}
      aria-label={t.taskOf(index + 1, tasks.length)}>{index + 1}/{tasks.length}</span>, topSlot)}
    {!initialCompleted && !(courtyard ? completedOnEntry : draft.complete).includes(task.id) && <>
      {/* FeatureIntro lives under body. Keep its landscape outside the clipped board. */}
      {(courtyard || frost || tower) && typeof document !== 'undefined' && document.body && createPortal(
        <div className="ck-opening" aria-hidden="true">{stageBackdrop(planTheme)}</div>, document.body)}
      {tower && <DragonIntro locale={locale}
        kind={task.requiresTorchTargets ? 'hearth' : board.crabs.length ? 'crab' : 'repeat'}
        done={board.crabs.length ? state.scared.length > 0 : queue.some(item => typeof item !== 'string' && item.times > 1 && item.tap !== 'torch')}
        queued={queue.some(item => (typeof item === 'string' ? item : item.tap) === 'torch')} retry={failed >= 0} />}
      {castle && <CastleIntro locale={locale} queued={queue.length > 0} picked={keysHeld > 0}
        opened={state.openedLocks.length > 0} retry={failed >= 0} />}
      {frost && <FrostIntro locale={locale} wall={board.guardians.length > 0}
        repeated={queue.some(item => typeof item !== 'string' && item.times >= 2 && item.tap !== 'sword')}
        queued={queue.some(item => (typeof item === 'string' ? item : item.tap) === 'sword')}
        cleared={state.clearedGuardians.length > 0} retry={failed >= 0} />}
      {mountain && <GuardianIntro locale={locale} retry={failed >= 0} queued={queue.includes('sword')} done={state.clearedGuardians.length > 0} />}
      {courtyard && <CourtyardIntro locale={locale} bridge={board.crates.length > 0}
        queued={queue.length >= task.fewest && (!board.crates.length || queue.includes('push'))}
        done={board.crates.length ? state.filledGaps.length > 0 : state.won} />}
    </>}
    {!courtyard && <header className="ck-head" data-module={cfg.theme}><p className="ck-level">{supportsRepeat ? cfg.title[locale].split(' · ').slice(1).join(' · ') : t.level}</p><p className="ck-story">{cfg.story[locale]}</p><TaskTrail stops={stops} label={t.trail} stateName={s => t.stopState(s.state, s.stars)} overflowHint={t.overflowHint} previousLabel={t.trailPrevious} nextLabel={t.trailNext} onPick={() => undefined} /><p className="ck-task-line" aria-hidden="true">{idea}</p></header>}
    <div className="ck-main"><div ref={stageRef} className="ck-stage-wrap" data-feel={tower && !state.taps ? undefined : feelTier} data-frost={frost ? '' : undefined} data-castle={castle ? '' : undefined} data-tower={tower ? (state.taps ? 'active' : 'rest') : undefined}>
      <GameZone label={t.board} theme={cfg.theme} obstacle={cfg.obstacle} background={planStage ? stageBackdrop(planTheme) : undefined} header={courtyard ? undefined : <>
        {castle && <span className="ck-key-count" role="status" aria-live="polite">
          <img src={keyArt} alt="" draggable={false} /><span aria-hidden="true">{keysHeld}</span>
          <span className="stage-kit-reading">{keyStatus}</span>
        </span>}
        {loopStage && <span className="ck-frost-count" data-counting={holding ? '' : undefined} aria-hidden="true">×{holding?.count ?? repeatCount}</span>}
        <ProgramStrip label={t.program} steps={blocks.map(({ id, item }, index) => {
        const actionKey = typeof item === 'string' ? item : item.tap;
        const actionName = dockKeys[actionKey]?.name ?? actionKey;
        const context = locale === 'th' ? `คำสั่ง ${index + 1} ${actionName}` : `Block ${index + 1}: ${actionName}`;
        const editor = supportsRepeat && <div className="ck-repeat-block"><RepeatCountControl decreaseIcon={fewerIcon} increaseIcon={moreIcon} value={typeof item === 'string' ? 1 : item.times} disabled={playing || state.won} label={context} decreaseLabel={locale === 'th' ? `ลดจำนวนครั้ง ${context}` : `Fewer repeats, ${context}`} increaseLabel={locale === 'th' ? `เพิ่มจำนวนครั้ง ${context}` : `More repeats, ${context}`} onChange={times => {
          if (playing || state.won) return;
          editBlocks(blocks.map(block => block.id === id ? { ...block, item: times === 1 ? actionKey : { tap: actionKey, times } } : block));
        }}/></div>;
        return { id: String(id), key: actionKey, icon: dockKeys[actionKey]?.icon, label: actionName, editor };
      })} active={active} failed={failed} playing={playing} locked={state.won} playLabel={t.play} clearLabel={t.clear} onPlay={play} onClear={clear} onRemove={remove} controls={false}
        reorder={{ move: moveBlock, earlier: position => locale === 'th' ? `เลื่อนคำสั่ง ${position} ไปก่อนหน้า` : `Move block ${position} earlier`, later: position => locale === 'th' ? `เลื่อนคำสั่ง ${position} ไปถัดไป` : `Move block ${position} later` }}
        insertion={insertion} drop={dragging ? (dragging.over ? 'over' : 'ready') : undefined} announce={dropSaid} /></>}
        dock={tray ?? <div className="ck-dock-wrap">{supportsRepeat && <div className="ck-repeat-count"><span aria-hidden="true">{icon(Repeat)}</span><RepeatCountControl decreaseIcon={fewerIcon} increaseIcon={moreIcon} value={loopStage && holding ? holding.count : repeatCount} disabled={playing || state.won} onChange={setRepeatCount} label={locale === 'th' ? 'จำนวนครั้งของคำสั่งถัดไป' : 'Repeat count for the next action'} decreaseLabel={locale === 'th' ? 'ลดจำนวนครั้งของคำสั่งถัดไป' : 'Fewer repeats for the next action'} increaseLabel={locale === 'th' ? 'เพิ่มจำนวนครั้งของคำสั่งถัดไป' : 'More repeats for the next action'}/></div>}<div className="ck-dock-row"><MoveDock keys={dockKeys} show={board.keys as MoveKey[]} onTap={enqueue} disabled={playing || state.won}
          onHoldStart={supportsRepeat ? holdStart : undefined} onHoldEnd={supportsRepeat ? holdEnd : undefined} onHoldCancel={supportsRepeat ? stopHold : undefined}
          drop={{ target: stripTarget, onDrop: dropOnStrip, onDropAt: dropOnStrip, onDragChange: loopStage ? loopDrag : setDragging, onDragPoint: point => setInsertion(point ? slotAt(point) : undefined) }} holdCommitted={() => { const committed = holdCommitted.current; holdCommitted.current = false; return committed; }} /><ProgramControls count={queue.length} playing={playing} playLabel={t.play} clearLabel={t.clear} onPlay={play} onClear={clear} /></div><p className="ck-keys">{t.keysHint(shortcut ? dockKeys[shortcut]?.name : undefined)}</p></div>} motion={motion} overlay={planStage ? undefined : winCard} position={{ x: state.at.x / Math.max(1, board.width - 1), y: state.at.y / Math.max(1, board.height - 1) }}>
        {planStage && (!tower || usesTowerScene(board)) ? <StageView key={task.id} boardKey={task.id} cols={board.width} rows={board.height}
          theme={planTheme} cameraSlot={courtyard ? cameraSlot : null} locale={locale}
          picture={tower ? dragonPicture(board, state, heading, run, ghost, beat)
            : castle ? castlePicture(board, state, heading, run, ghost, castleBeat)
            : frost ? frostPicture(board, state, heading, run, ghost, beat)
            : mountain ? guardianPicture(board, state, heading, run, push, beat) : courtyardPicture(board, state, facing, run, push)}
          label={reading} fallback={flatPlan} /> : flatPlan}
      </GameZone>
      {courtyard && !showResult && <Mission goal={idea} playing={playing}
        guidance={line === startLine && !queue.length ? (locale === 'th' ? 'ลากหรือแตะ · กดค้างเพื่อเพิ่มหลายก้าว' : 'Drag or tap · Hold to add more') : line}
        failed={failed >= 0} title={t.trail} level={t.level} stage={topSlot ? <MapIcon aria-hidden/> : (index + 1) + '/' + tasks.length}
        story={cfg.story[locale]} reset={t.reset} onReset={resetStage} hints={editHint(locale)} menu={trailMenu} camera={setCameraSlot}>
        <TaskTrail stops={stops} label={t.trail} stateName={s => t.stopState(s.state, s.stars)}
          overflowHint={t.overflowHint} previousLabel={t.trailPrevious} nextLabel={t.trailNext} onPick={() => undefined} />
        <p>{t.queued(queue.length)} · {t.fewest(task.fewest)} · {t.hint(index + 1)}</p>
      </Mission>}
      {planStage && winCard && <div className="ck-camp-result">{winCard}</div>}
    </div>{!courtyard && <aside className="ck-card"><div className="ck-card-head"><figure className="ck-kit"><img className="ck-kit-face" src={kitFaces[kitMood({ won: state.won, taps: state.taps, bump: failed >= 0, cheered: clip === 'cheer' })]} alt="" width={64} height={64}/><figcaption className="ck-kit-name">{t.kitName}</figcaption></figure><p className="ck-chip">{t.taskOf(index + 1, tasks.length)}</p></div>
      <h2 className="ck-idea">{idea}</h2><ul className="ck-meters"><li>{t.queued(queue.length)}</li><li>{t.fewest(task.fewest)}</li></ul>
      <FaceCard face={<img src={failed >= 0 ? pongOops : state.won ? pongHappy : playing ? pongLook : pongIdle} alt="" style={{ width:'100%',height:'100%',objectFit:'cover' }}/>} name={t.pongName} line={line} lineKey={`${index}-${state.taps}-${active}-${failed}`} mood={failed >= 0 ? 'wrong' : state.won ? 'right' : 'idle'} hint={supportsRepeat ? idea : t.hint(index + 1)} ticks={[]} ticksLabel={t.pongTicks}/>
      {!state.won && <div className="ck-actions"><button type="button" className="ck-btn" onClick={resetStage}>{t.reset}</button></div>}
    </aside>}</div>
  </section>;
}

function CodingKnightPlayer(props: PlayerProps) {
  if (['ck-l9', 'ck-l10', 'ck-l11', 'ck-l12'].includes(props.slug)) {
    return <WorksheetPlayer key={props.slug} {...props} />;
  }
  if (!/^ck-l[1-8]$/.test(props.slug)) return <GridPlayer key={props.slug} {...props} />;
  return <KnightChapter key={props.slug} {...props} />;
}

function KnightChapter(props: PlayerProps) {
  const [ending, setEnding] = useState(false);
  const isPlan = ['ck-l4', 'ck-l5', 'ck-l6', 'ck-l7', 'ck-l8'].includes(props.slug);
  const Player = isPlan ? PlanPlayer : GridPlayer;
  // Leave record_lesson_run and complete_lesson in the existing finish handlers. Failed saves never open the island.
  const complete: PlayerProps['onComplete'] = async evidence => {
    const result = await props.onComplete(evidence);
    if (!props.initialCompleted) setEnding(true);
    return result;
  };
  return <>
    <Player {...props} onComplete={complete} />
    {ending && <KnightLessonEnd slug={props.slug} locale={props.locale} onDone={() => setEnding(false)} />}
  </>;
}
/** Each grid lesson's content version as the player sends it (record_lesson_run must match lessons.content_version). */
export const gridLessonVersions: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(LESSONS).map(([slug, config]) => [slug, config.version]));
export const player: PlayerModule = {
  find: (slug) => {
    const ws = worksheetLessons[slug as keyof typeof worksheetLessons];
    if (ws) return { title: { ...ws.title }, starter: '' };
    const cfg = LESSONS[slug];
    return cfg ? { title: { ...cfg.title }, starter: '' } : undefined;
  },
  Player: CodingKnightPlayer,
};
