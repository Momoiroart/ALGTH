// The Python step player (fastx phase 1, the Owner 16 Oct): Predict → Learn → Practise → Challenge → Done, with the
// line runner, the choice card and the output console instead of the C table. It never knows a right answer: each step
// goes to the server (check_lesson_step), which says right or look again, gives the practice points once, and hands back
// the recorded run of the child's own pick. The lesson passes when the challenge is right on the server.
// The clarity pass (Relief's list 16 Oct): a monotonic bar and a step counter, intro cards for new ways of answering and
// new ideas, a console reminder, and a rescue from the 2nd wrong try that never gives the answer.
// CP-B: six phases (Predict, Learn, Practise, Fix, Write, Challenge); a code step (fix the bug / write the program) is the
// lazily loaded CodeTask, so CodeMirror and Pyodide stay out of this chunk.
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, Component, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cue, type LearningEvidence } from '@algorithmics/course-sdk';
import { POSN_CONTENT_VERSION, hkicoPaperSlugs } from './catalog.ts';
import { fill } from './trace-core.ts';
import { ChoiceCard, choiceAnswer, paperCards } from './components/ChoiceCard.tsx';
import { QuestionMedia } from './components/QuestionMedia.tsx';
import { IntroCard } from './components/IntroCard.tsx';
import { CodeBlock, LineRunner, type LineRunnerHandle } from './components/LineRunner.tsx';
import { OrderLines } from './components/OrderLines.tsx';
import { actorBeat, actorKey, SceneBeat, sceneBeat, signLabel } from './components/SceneBeat.tsx';
import { OutputConsole } from './components/OutputConsole.tsx';
import { Prose, ProseContext } from './components/Prose.tsx';
import type { ExamRoomConfig } from './examRoom/ExamRoom.tsx';
import { LessonMap } from './components/LessonMap.tsx';
import { Check as CheckMark, ChevronLeft, ChevronRight, CircleDashed, CircleSlash, ClipboardList, CodeXml, ImageOff, Lightbulb, Lock, Minus, Play, RotateCcw, Star, X } from 'lucide-react';
import { TRAY_ANCHOR, VerdictTray } from './components/VerdictTray.tsx';
import { PartyPaper } from './components/PartyPaper.tsx';
import { PyReview } from './components/PyReview.tsx';
import { WunHelper } from './components/WunHelper.tsx';
import { newLook, pyFriendState } from './components/friendStates.ts';
import { MOOD_STATE } from '@algorithmics/lantern-art/friendState';
import { FlatCast } from './components/FlatCast.tsx';
import { HintBody, keepMai } from './components/HintBody.tsx';
import { Line, TaskCard } from './components/TaskCard.tsx';
import { BandHint, LessonBand } from './components/LessonBand.tsx';
import { Meadow3DView } from './components/scenes/SlimeScene.tsx';
import { island3d } from './components/scenes/islandGate.ts';
import { useMedia } from './components/useMedia.ts';
import { useScrollStop } from './components/scrollStop.ts';
import type { MeadowLayout } from './components/scenes/meadow3d.ts';
import { pyCopy } from './pysteps/copy.ts';
import { hkicoIsland, islandCopy } from './pysteps/islands-hkico.ts';
import { TrailStage, trailLabel } from './pysteps/TrailStage.tsx';
import { heldSteps, nextGust, trekLine, trekState, type GustTrack } from './pysteps/trek.ts';
import { trekBeat, trekLayout, type TrekAnchor } from './pysteps/trekBeat.ts';
import { pyAnswerIntros } from './pysteps/intros.ts';
import { pyCodeIntros } from './pycode/intros.ts';
import { pyPrograms, pyRunners, type PyProgram } from './pysteps/lessons.ts';
import type { PyLook, PyPhase, PyRunnerStep, PyStep, PyStepsLesson, TestMarking, TestState } from './pysteps/types.ts';
import type { SpriteRun } from './blocks/sprite.ts';
import { worldOf } from './blocks/world.ts';
import type { BlockProgram } from './blocks/run.ts';
import type { BlockRunResult } from './blocks/program.ts';
import { emptyDraft, readDraft, resumeAt, serializeDraft, type DraftLast, type Saved } from './pysteps/draft.ts';
import type { PyCaseOutput } from './pycode/CodeTask.tsx';
import type { PyCaseInput, PyCheckResult } from './pycode/types.ts';
import type { Locale, TraceResult } from './types.ts';
import { still } from './components/scenes/beat.ts';
import './trace.css';
import './components/liteMotion.css';
import './pysteps.css';
import './pysteps-paper.css';
// The Owner 30 Oct 20:42: the two layouts, each scoped to html[data-lesson-layout] (lessonLayout.ts); after the base sheets.
import './lesson-revise.css';
import './lesson-rework.css';
// REWORK's motion (Relief 31 Oct 07:02): its own sheet, so lesson-rework.css keeps no @keyframes.
import './lesson-rework-motion.css';
// C2: the island's heading rules for a code step's story line (HkicoStage itself stays lazy).
import './pysteps/hkico-stage.css';
import { ActionDock, DockButton, FaceCard, FocusToggle, LessonStepper, LessonWorkspace, LookupGame, Phrases, PlayGame, SideTray, Skeleton, StageFrame, StepHeading, TaskBrief, VariableWatch, ZonePanel } from '@algorithmics/ui';
import { Eye, EyeOff } from 'lucide-react';
import { PONG_PORTRAIT } from './expedition.ts';
import { logbookCopy, logbookRounds, pongSprite } from './pysteps/games/logbookFirst.ts';
import { campCopy, campPicture, campRounds, isCampGame } from './pysteps/games/camp.ts';
import { isTentGame, tentCopy, tentPicture, tentRounds } from './pysteps/games/tent.ts';
import { isOasisGame, oasisCopy, oasisPicture, oasisRounds } from './pysteps/games/oasis.ts';
import { isWorkshopGame, workshopCopy, workshopPicture, workshopRounds } from './pysteps/games/workshop.ts';
import { isShipyardGame, shipyardCopy, shipyardPicture, shipyardRounds } from './pysteps/games/shipyard.ts';
import { isYardGame, yardCopy, yardPicture, yardRounds } from './pysteps/games/yard.ts';
import { heardCheck, nextCheck, noCheck, stageReact } from './pysteps/stageReact';
import type { LastCheck } from './pysteps/stageReact';
import '@algorithmics/ui/lesson-flow.css';
import './pysteps/lessonFlow.css';
import { useLessonFlowMark, useLessonLayout } from './lessonLayout.ts';
import { reworkCopy } from './lessonReworkCopy.ts';
import { ToolPanels, ToolsBar, type Tool, type ToolKey } from './components/ToolsTray.tsx';
export { mathPieces, HintBody } from './components/HintBody.tsx';

/** The server's rescue on a 2nd or later wrong try (check_lesson_step): a tick-many step counts the child's own ticks,
 * a console step names the first line that differs. Never a right option id. */
export type StepRescue = { right: number; wrongIds: string[]; missing: number } | { line: number | null; lines: number };
export type StepVerdict = { correct: boolean; awarded: number; tries: number; run?: { out: string; error: string | null } | null; rescue?: StepRescue };
const PHASES: readonly PyPhase[] = ['predict', 'learn', 'practise', 'fix', 'write', 'challenge'];
/** "Practise again: only the coding steps" plays these phases; the others are carried from the finished round. */
const CODING: readonly PyPhase[] = ['fix', 'write', 'challenge'];
const MEADOW_MIN_PX = 480;
/** The longest a code step's first run waits for the 3D scene before it runs on the flat cast (Relief 14:56 #2). */
const HOLD_RUN_MS = 1500;
/** F1: from here a code step puts the editor and the run in the centre and the task, hints and Wun in a side rail
 * (pysteps.css, the same width). */
export const CODE_RAIL = '(min-width: 1024px)';
/** Relief 19 Nov 18:07 M1: under 1024 the app's top bar sticks to the top (D5), so a header the player places at the top
 * of the screen goes 8 px under the bar, not under the bar's cover ("Your score" was cut at 768). 0 when the bar scrolls. */
export const barCover = () => {
  const bar = typeof document === 'undefined' || typeof document.querySelector !== 'function' ? null : document.querySelector<HTMLElement>('.app-topbar');
  if (!bar || typeof getComputedStyle !== 'function' || !/sticky|fixed/.test(getComputedStyle(bar).position)) return 0;
  return Math.max(0, bar.getBoundingClientRect().bottom);
};
/** I1: from here a code step's game panel holds the 3D meadow (pysteps.css gives it the height; shorter keeps flat Wun). */
export const CODE_SCENE = '(min-width: 1024px) and (min-height: 761px)';
/** The lesson flow's three zones side by side (lesson-shell.css): from here a guess or answer step's cards sit in the
 *  task zone's foot, right over the main button, as in mock/t1-lesson.png, and the step and its card scroll above them
 *  (Relief 14 Nov P1 re-gate #2: a looked-back Guess hid every card under "More below" at 1440 and the second row at
 *  1920). Shorter screens keep the cards in the scrolling body, so the step never shrinks to a sliver. */
export const PIN_ANSWER = '(min-width: 1280px) and (min-height: 700px)';
/** The full test's Try it playground opens in the page from here (narrower zones keep the "Try it freely" button). */
export const TRY_INLINE = '(min-width: 1600px) and (min-height: 1000px)';
const NO_NOTES: ReadonlySet<string> = new Set();
// The editor and Pyodide: their own lazy chunk (scripts/check-lesson-chunks.mjs proves the trace chunk never reaches them).
const CodeTask = lazy(() => import('./pycode/CodeTask.tsx').then(module => ({ default: module.CodeTask })));
// A block lesson's code step: the same step with a live block workspace (PLAN item 1, 25 Oct), in Blockly's chunk.
const BlockCodeTask = {
  blockly: lazy(() => import('./blocks/engine.tsx').then(module => ({ default: module.BlocklyCodeTask }))),
  scratch: lazy(() => import('./blocks/engine.tsx').then(module => ({ default: module.ScratchCodeTask }))),
};
/** A saved block program (a draft's text), or null when it is not one. */
const savedBlocks = (code: string) => { try { return JSON.parse(code) as BlockProgram; } catch { return null; } };
// A Blockly lesson's blocks as a picture: Blockly is its own lazy chunk, so Python lessons never load it.
const BlockView = lazy(() => import('./blocks/BlockView.tsx').then(module => ({ default: module.BlockView })));
// A Scratch lesson's stage once its run is seen: where the sprite stopped and what its pen drew.
// Scored tests (Owner 18 Nov): the lesson's own free workspace under the question's picture, to try the topic; it marks and saves nothing.
const BlockSandbox = lazy(() => import('./blocks/engine.tsx').then(module => ({ default: module.BlockSandbox })));
const TrialHall = lazy(() => import('./examRoom/TrialHall.tsx'));
const ExamRoom = lazy(() => import('./examRoom/ExamRoom.tsx'));
const SpriteStage = lazy(() => import('./blocks/SpriteStage.tsx').then(module => ({ default: module.SpriteStage })));
const HkicoStage = lazy(() => import('./pysteps/HkicoStage.tsx').then(module => ({ default: module.HkicoStage })));
/** A chunk that fails to load (offline) says so instead of blanking the lesson. */
class TaskBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** A step as the draft left it: its pick or typed lines, its verdict (not a right challenge, which offers its save again,
 * nor a code step not yet right: CodeTask shows its own), its wrong tries and whether its answer was shown (E1).
 * past (E2, looking back or the last round): every answered step keeps its verdict and run, with no wrong tries or rescue. */
const stepView = (step: PyStep | undefined, saved: Saved, past = false) => {
  const was = step ? saved.answers[step.id] : undefined; const wrong = step && !past ? saved.wrong[step.id] ?? 0 : 0;
  const picked = new Set(was && step?.ask.kind === 'choice' ? was.answer.split(',').filter(Boolean) : []);
  const typed = was && step?.ask.kind === 'console' ? was.answer : '';
  // O14: an answer shown and not yet picked (answer '') has no verdict: the step waits for the child's Check.
  const keep = !!was && !was.unchecked && !!step && step.assessment !== 'withheld' && !(was.marked !== undefined && !was.correct && !was.answer) && (past || (!(was.correct && step.phase === 'challenge') && (step.ask.kind !== 'code' || was.correct)));
  const verdict: StepVerdict | null = keep ? { correct: was.correct, awarded: was.correct ? was.awarded : 0, tries: wrong, run: was.run ?? null, rescue: past ? undefined : was.rescue } : null;
  // Withheld questions retain the learner's pick, never a stale saved answer-reveal flag.
  return { picked, typed, verdict, wrong, shown: step?.assessment !== 'withheld' && !!was?.shown, runnerAt: 0 };
};
/** A scored test's locked choices by question number (step index + 1), from the server's state. */
/** `correct` null: the question is locked but not marked (OWNER APPROVAL 06:41, Set 7 Q8 and Q9): no right or wrong, no count. */
type Locks = ReadonlyMap<number, { choice: string; correct: boolean | null }>;
export const lockedOf = (state: TestState | undefined): Locks => new Map((state?.answers ?? []).map(each => [each.step, { choice: each.choice, correct: each.correct }]));
/** Step `index` as a scored test shows it: a locked question comes back with its locked choice picked and marked (an
 * unmarked one picked, with no verdict); in a marked round, a question never locked comes back blank (a pick left unchecked
 * was not counted). */
export const lockView = (index: number, view: ReturnType<typeof stepView>, locks: Locks, marked = false): ReturnType<typeof stepView> => {
  const lock = locks.get(index + 1);
  if (lock) return { ...view, picked: new Set([lock.choice]), verdict: lock.correct === null ? null : { correct: lock.correct, awarded: 0, tries: 1 } };
  return marked ? { ...view, picked: new Set(), verdict: null } : view;
};
/** The phases this lesson has, in order: the bar shows these, then Done (a lesson without a Fix step shows no Fix). */
export const lessonPhases = (lesson: PyStepsLesson) => PHASES.filter(phase => lesson.steps.some(step => step.phase === phase));
/** The furthest phase reached over steps 0..at, as an index into lessonPhases (the bar never goes back on a second Learn step, clarity list §1 #5). */
export const reachedPhase = (lesson: PyStepsLesson, at: number) => { const phases = lessonPhases(lesson); return Math.max(0, ...lesson.steps.slice(0, at + 1).map(step => phases.indexOf(step.phase))); };
/** Show me how: the steps that teach (never Predict, which gives no points, nor the Challenge, which gates the lesson). */
/** The intro a step opens with: its own, or AT-8 (fix the bug) / AT-7 (write and run) for a code step. */
// HKICO R1 (N1): a block code step has no editor to meet, so no AT-7/AT-8 card.
const introIdOf = (step: PyStep | undefined, blocks?: string) => step?.intro ?? (step?.ask.kind === 'code' && !blocks ? (step.ask.mode === 'fix' ? 'AT-8' : 'AT-7') : undefined);
/** The Owner 18 Oct: an exam-style step (a Challenge, or any pick-the-program step) holds its Order lines back until it is
 * answered, right or wrong, so the exam stays a test; Predict, Learn and Practise steps show them before answering. An HKICO
 * paper-style step (5 cards, A-E) is exam-style too: its Order line would give away the precedence it asks about. */
export const orderWaits = (step: PyStep) => step.phase === 'challenge' || (step.ask.kind === 'choice' && (step.ask.mode === 'program' || paperCards(step.ask)));
/** See it run's program: a value question's recorded print form, else the step's own. A tile step runs the recorded program
 * with the picked tile in its ____ (left blank it is a syntax error: Relief 17:31 GATE FAIL); none recorded, no See it run. */
export const seeProgram = (programs: Readonly<Record<string, PyProgram>>, step: PyStep, picked: ReadonlySet<string>): PyProgram | undefined => {
  const run = programs[`${step.program}-print`] ?? (step.program ? programs[step.program] : undefined);
  if (!run?.code.includes('____')) return run;
  const tile = step.ask.kind === 'choice' && picked.size === 1 ? step.ask.options.find(option => picked.has(option.id)) : undefined;
  if (!tile) return undefined;
  const filled = run.code.replaceAll('____', tile.text?.en ?? '');
  return programs[`${step.program}-${tile.id}`] ?? Object.values(programs).find(each => each.code === filled);
};
/** A run that stopped gets one more step on the stopping line, so the line before it plays on its own first (Relief 08:37
 * P2 3); a run that stopped before its first line has no step to repeat. */
export const seenSteps = <S,>(steps: readonly S[] | undefined, stopped: boolean): readonly S[] | undefined => (steps?.length && stopped ? [...steps, steps.at(-1)!] : steps);
/** Its children in the slot once it is on the page (the action bar), in place before that and in a server render. */
const InSlot = ({ to, children }: { to: HTMLElement | null; children: ReactNode }) => (to ? createPortal(children, to) : <>{children}</>);
const canShow = (phase: PyPhase) => phase !== 'predict' && phase !== 'challenge';
/** Lines of a typed answer as the server compares them (CRLF -> LF, trailing newlines dropped). */
const lineCount = (text: string) => text.replace(/\r\n/g, '\n').replace(/\n+$/, '').split('\n').length;

export interface PyStepsPlayerProps {
  lesson: PyStepsLesson; locale: Locale; initialCode?: string; initialHints?: number; initialAnswerRevealed?: boolean; initialAttempts?: number;
  initialCompleted?: boolean; learnerName?: string | null; note?: string; onNoteChange?: (value: string) => void;
  onProgress?: (value: { code: string; attempts: number }) => void; onHint?: (value: { count: number; answerRevealed: boolean }) => void;
  onRun?: (evidence: LearningEvidence<TraceResult>) => Promise<void>; onComplete?: (evidence: LearningEvidence<TraceResult>) => Promise<{ cleanRetry: boolean }>;
  onRetry?: () => Promise<boolean>; finishSlot?: React.ReactNode;
  /** The link to the next lesson (apps/web LessonPage), for the open verdict tray once this lesson is finished. */
  nextLesson?: React.ReactNode;
  /** A4 (Relief 30 Oct 18:45 #2): the lesson header's place for the stepper (LessonPage, from 1024 px), the story line
   * for screen readers, so the app bar, the title and the stepper are one row. Absent: they stay at the top of the player. */
  topSlot?: HTMLElement | null;
  /** The server's step check (LessonPage: check_lesson_step). Absent: the step cannot be checked, and says so. */
  onCheckStep?: (step: string, answer: string) => Promise<StepVerdict>;
  /** "Show me how" after 3 wrong tries on a Learn/Practise step (LessonPage: reveal_lesson_step): the right answer, half points. */
  onRevealStep?: (step: string) => Promise<{ awarded: number; answer: readonly string[] }>;
  /** A code step's cases (LessonPage: code_case_inputs with the step): ids and inputs, hidden cases too, never an expected output. */
  onCaseInputs?: (step: string) => Promise<readonly PyCaseInput[]>;
  /** A code step's server check (LessonPage: check_code_cases with the step): every case's output, judged on the server. */
  onCheckCases?: (step: string, code: string, outputs: readonly PyCaseOutput[]) => Promise<PyCheckResult>;
  /** Scored full tests (OWNER APPROVAL 18 Nov 23:12): the server's marking. A choice is locked and marked once checked
   * (or on Next), and the last page marks the whole test and shows the score. Absent: the test stays unscored. */
  marking?: TestMarking;
  /** Opt-in only at the authorized paper boundary. The existing player owns every answer and lock. */
  examRoom?: ExamRoomConfig;
  /** Finished-round presentation. No question, key, choice or marking API crosses the slot. */
  renderTestResult?: (result: {
    headingRef: React.Ref<HTMLHeadingElement>;
    score: number | null; total: number; best: number | null;
    marks: readonly ('right' | 'wrong' | 'blank' | 'unmarked')[];
    review: (index: number) => void; restart: () => void; busy: boolean; problem: string;
  }) => React.ReactNode;
}

/** HKICO R2.1: a block step's height (px): the window under the player's top on the page, less the page's room below it. */
export const pyFit = (innerHeight: number, top: number, below: number) => Math.round(innerHeight - top - below);
/** Stage FIX round 2 (Relief 28 Oct 01:00, scrollY 17): the page's room under the player (px): each box's bottom margin, its
 *  parents' bottom padding and border, and what flows below it (the lesson page's foot), so the step ends at the window's foot. */
export const pyBelow = (player: Element) => {
  let below = 0;
  if (typeof getComputedStyle !== 'function') return below; // a test page without styles
  // Up to the page's root (the one box with no parent), not past it.
  for (let node: Element | null = player; node?.parentElement; node = node.parentElement) {
    const own = getComputedStyle(node);
    below += parseFloat(own.marginBottom) || 0;
    if (node !== player) below += (parseFloat(own.paddingBottom) || 0) + (parseFloat(own.borderBottomWidth) || 0);
    const bottom = node.getBoundingClientRect().bottom;
    for (let next = node.nextElementSibling; next; next = next.nextElementSibling) {
      const style = getComputedStyle(next);
      if (style.position === 'absolute' || style.position === 'fixed' || style.display === 'none') continue;
      const rect = next.getBoundingClientRect();
      if (rect.top >= bottom - 1) below += rect.height;
    }
  }
  return below;
};

export function PyStepsPlayer(props: PyStepsPlayerProps) {
  const { lesson, locale } = props; const t = pyCopy[locale];
  const fullTest = lesson.navigation === 'full-test';
  // Scored full tests (OWNER APPROVAL 18 Nov 23:12): the server's marking, only when it covers every question. Question n
  // is step n; a locked choice comes back picked and marked, and can never be changed in this round.
  // Relief 19 Nov item 1: a key may leave questions unmarked, so the question count (not the marked total) must match.
  const marking = fullTest && props.marking && props.marking.state.questions === lesson.steps.length ? props.marking : undefined;
  const scored = !!marking;
  // HKICO paused papers (Director 13:56): every question keyed but none marked. Picks lock and save; nothing is scored.
  const practiceOnly = !!marking && marking.state.total === 0 && marking.state.questions > 0;
  // A scored answer is locked, so Pong never invites another try at it.
  const sayWrong = scored ? t.test.sayLocked : t.sayWrong;
  const notYet = scored ? t.test.notRight : t.notYet;
  const programs = pyPrograms[lesson.id] ?? {}; const runners = pyRunners[lesson.id] ?? {};
  // E1: a visit opens where the child was (resumeAt), with that step as the draft left it.
  const [first] = useState(() => {
    // Relief 12:31 P2: a Practise again round still open (the draft keeps the last round, and this round's challenge is not
    // right yet) carries on at its step; only a finished lesson with no open round opens on Done. The draft, not the
    // server, tells: retry_started_at stays set after a retry round is passed.
    const draft = readDraft(props.initialCode ?? '');
    const roundOpen = !!draft.prev && lesson.steps.some(each => each.phase === 'challenge' && !draft.answers[each.id]?.correct);
    const wanted = lesson.steps.findIndex(each => each.id === draft.at);
    const index = fullTest ? (draft.at === `${lesson.id}:summary` || marking?.state.finished ? lesson.steps.length : Math.max(0, wanted)) : props.initialCompleted && !roundOpen ? lesson.steps.length : resumeAt(lesson.steps, draft);
    return { draft, index, view: lockView(index, stepView(lesson.steps[index], draft), lockedOf(marking?.state), !!marking?.state.finished) };
  });
  const [saved, setSaved] = useState<Saved>(first.draft);
  // The latest draft and step, for saves that land after an await (a slow Run, a server check): they change what is there
  // now, never a draft from before the await (E1 review P3: a late Run undid "Got it").
  const savedRef = useRef<Saved>(first.draft);
  const [attempts, setAttempts] = useState(props.initialAttempts ?? 0);
  const [completed, setCompleted] = useState(!!props.initialCompleted);
  const [at, setAt] = useState(first.index);
  // This round's pass is saved (a retry starts a new round): Next after the challenge waits for it (#8).
  const [roundPassed, setRoundPassed] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(first.view.picked); const [typed, setTyped] = useState(first.view.typed);
  const [verdict, setVerdict] = useState<StepVerdict | null>(first.view.verdict); const [busy, setBusy] = useState(false); const [problem, setProblem] = useState('');
  // The verdict the child's own last Check gave, numbered: Pong in the stage game plays only a Check, never a verdict brought
  // back by opening a step again (Relief 14 Nov P2 round 2 #8).
  const [lastCheck, setLastCheck] = useState<LastCheck<StepVerdict>>(noCheck);
  const judge = (next: StepVerdict) => { setVerdict(next); setLastCheck(was => nextCheck(was, next)); };
  const [hints, setHints] = useState(props.initialHints ?? 0); const [revealed, setRevealed] = useState(!!props.initialAnswerRevealed);
  const [saving, setSaving] = useState(false); const [saveError, setSaveError] = useState(false);
  const [cheer, setCheer] = useState(0);
  // Local to this player visit. Reopening a paper or starting a new round needs a fresh click.
  const [enteredRound, setEnteredRound] = useState<number>();
  // A scored test: the server's round (its score once marked) and this round's locked choices (lockedRef: after an await).
  const [testState, setTestState] = useState<TestState | undefined>(marking?.state);
  const [locked, setLocked] = useState<Locks>(() => lockedOf(marking?.state)); const lockedRef = useRef(locked);
  const setLocks = (next: Locks) => { lockedRef.current = next; setLocked(next); };
  // The server said the test is not open any more (42501): nothing more can be locked or marked, and the screen says so.
  const [closed, setClosedState] = useState(false); const closedRef = useRef(false);
  const setClosed = (next: boolean) => { closedRef.current = next; setClosedState(next); };
  const unmarked = new Set(testState?.unmarked ?? []);
  // Wrong tries on the step on screen (reset on a new step): from the 2nd, the nudge and the rescue (the Owner 10:48; §4).
  const [wrong, setWrong] = useState(first.view.wrong);
  // The answer was shown on this step ("Show me how").
  const [shown, setShown] = useState(first.view.shown);
  // Q7 G1b (Relief 02:03 item 1): the steps whose right verdict the pupil has seen (or that were right when the lesson
  // opened). Pong's trail holds back any other right step, by id (trek.ts heldSteps).
  const [seenRight, setSeenRight] = useState<ReadonlySet<string>>(() => new Set(lesson.steps.filter(each => first.draft.answers[each.id]?.correct).map(each => each.id)));
  // The trail's gust count (trek.ts nextGust).
  const gustTrack = useRef<GustTrack | undefined>(undefined);
  // A hint or a code step's model opened on this step, and a code step's Run going: the new look's Wun encourages / watches.
  const [hinted, setHinted] = useState(false); const [codeRunning, setCodeRunning] = useState(false);
  // How far the line runner is on this step: Check waits until it reaches the end (§4).
  const [runnerAt, setRunnerAt] = useState(0);
  // The step's intro opened again ('Show the intro again', or the rescue's pointer).
  const [reopen, setReopen] = useState(false);
  // P1 (the Owner 17 Oct 08:43): a visit that carries on past step 1 says so, until the child moves to another step or
  // presses Check or Run (G1 review; the fix step's own first run of the starter, made when it opens, does not count).
  const [welcome, setWelcome] = useState(first.index > 0 && first.index < lesson.steps.length);
  const atRef = useRef(at); atRef.current = at;
  // E2: `view` is the step on screen, `at` the furthest step reached (the current one; the draft saves only `at`, so a visit
  // resumes there). view < at: looking back (review). prevView: the last round, read-only. again: "Answer again" pressed on
  // a step looked back at (practice only: nothing is saved and the points stay the first award; the server pays once).
  const [view, setView] = useState(first.index); const [prevView, setPrevView] = useState(false);
  const [again, setAgain] = useState(false); const [againCode, setAgainCode] = useState<string | null>(null);
  // Relief 11:18: the step on screen is before `at` but not right in this round (the child went straight to a later step
  // passed in the last round): it opens to practise and its Check counts for this round. It stays live after a right
  // Check, so the screen does not turn into a look-back under the verdict.
  const [live, setLive] = useState(false);
  // A right challenge while a code step is not yet right in this round: the server would not pass the lesson, so it is not
  // sent; the child is pointed at those steps (it is checked again afterwards).
  const [blocked, setBlocked] = useState(false);
  // The current step as it was on leaving it (an unchecked pick or typed lines), restored on "Back to where I was".
  // Set exactly while the current step is off screen (looking back or the last round).
  const stash = useRef<ReturnType<typeof stepView> | null>(null);
  const left = useRef<{ id: string; view: ReturnType<typeof stepView> } | null>(null);
  // Changes whenever the screen changes (a step opened, Answer again): a code Check that ends after it is late (E2 review P2).
  const viewToken = useRef(0);
  // Where "See my last round" was turned on, so turning it off from the Done card comes back to Done.
  const roundFrom = useRef(0);
  const step = lesson.steps[view]; const done = view >= lesson.steps.length; const finished = at >= lesson.steps.length;
  // A marked round is read-only: every question stays as it was (a blank one stays blank) until "Start a new round".
  const roundDone = scored && !!testState?.finished;
  const lockedNow = scored && !done ? locked.get(view + 1) : undefined; const frozen = !!lockedNow || roundDone;
  const past = !fullTest && (prevView || (view < at && !live)); const review = past && !prevView; const token = viewToken.current;
  // What a past step shows: this round's answers, or the last round's.
  const shownDraft: Saved = prevView && saved.prev ? { ...emptyDraft(), answers: saved.prev.answers, code: saved.prev.code } : saved;
  const learner = (props.learnerName ?? '').trim();
  const prose = useMemo(() => ({ locale, words: null, learner, exam: fullTest }), [locale, learner, fullTest]);
  const id = `py-${lesson.id}`;
  const verdictRef = useRef<HTMLDivElement>(null); const headingRef = useRef<HTMLHeadingElement>(null); const moved = useRef(false);
  // The lazy paper may mount after the gate is gone, without a change of question.
  const examHeading = useCallback((node: HTMLHeadingElement | null) => {
    headingRef.current = node;
    node?.focus({ preventScroll: true });
  }, []);
  // A verdict restored on opening is not news: focus stays put.
  useEffect(() => { if (verdict && verdict !== first.view.verdict) verdictRef.current?.focus({ preventScroll: true }); }, [verdict, first]);
  // A new step on screen (Next, Back, the bar, Back to where I was, Practise again) takes focus to its heading, so the
  // keyboard never falls back to the page (#9).
  // The last-round toggle also moves focus there, even on the same step (after the verdict effect, so it wins).
  // Self-score 19 Nov (round 6): in a full test the heading sits under the picture on a phone, and focusing it scrolled the
  // page 38 px at 360, so the picture's zone head ran under the sticky bar. A new question starts at its top instead.
  useEffect(() => {
    if (!moved.current) { moved.current = true; return; }
    const heading = headingRef.current; if (!heading) return;
    if (!fullTest) { heading.focus(); return; }
    heading.focus({ preventScroll: true });
    if (typeof window.scrollTo === 'function') window.scrollTo({ top: 0, behavior: 'auto' });
  }, [view, prevView, fullTest]);
  const taskRef = useRef<HTMLDivElement>(null);
  // "Answer again" leaves the page, so focus goes to the task it opened.
  useEffect(() => { if (again) taskRef.current?.focus(); }, [again]);

  const isHkico = lesson.id.startsWith('hkico-') || lesson.id.startsWith('f160') || lesson.id.startsWith('f150');

  // The bar: the lesson's phases then Done; the furthest phase reached so far is current, the ones before it done, Done once passed.
  const phases = lessonPhases(lesson);
  const phaseAt = finished ? phases.length : reachedPhase(lesson, at);
  const firstOf = (i: number) => lesson.steps.findIndex(each => each.phase === phases[i]);
  const rightNow = (each?: PyStep) => !!each && !!saved.answers[each.id]?.correct;
  const rightPrev = (each?: PyStep) => !!each && !!saved.prev?.answers[each.id]?.correct;
  // A phase before the furthest one is done when its steps before `at` are right in this round (one gone past by going
  // straight to a later step is not), and every phase once the round is finished.
  const doneBar = [...phases.map((phase, i) => i < phaseAt && (finished || lesson.steps.every((each, k) => each.phase !== phase || k >= at || rightNow(each)))), finished && completed];
  // Relief 11:18: a phase whose first step was right in this or the last round opens straight away from any round.
  const reachBar = phases.map((_, i) => firstOf(i) <= at || rightNow(lesson.steps[firstOf(i)]) || rightPrev(lesson.steps[firstOf(i)]));
  // The code steps (the server's gates with the challenge) not yet right in this round.
  const openGates = (answers: Saved['answers']) => lesson.steps.filter(each => each.ask.kind === 'code' && each.phase !== 'challenge' && !answers[each.id]?.correct);
  const goTo = (index: number) => <button key={index} type="button" className="trace-btn" onClick={() => show(index, false)}>{fill(t.goTo, { step: t.phase[lesson.steps[index]!.phase] })}</button>;
  const layout = useLessonLayout();
  // REWORK (the Owner 30 Oct 20:42, design brief 4): the task lives in the mission band (.lesson-band) over both columns, so a
  // block lesson's code step has no Task tab and no rail; REVISE and the default are as before.
  const rework = layout === 'rework';
  // The lesson map (round 2): each phase with its question count, the one on screen outlined with "q/n", ★ on the Challenge.
  const viewedPhase = done ? -1 : phases.indexOf(step!.phase);
  const final = fullTest || lesson.id.endsWith('-final');
  const mapItems = final
    ? lesson.steps.map((each, i) => ({ name: fill(t.mapQ, { n: i + 1 }), count: 1, done: !fullTest && (finished || (i < at && rightNow(each))), reach: fullTest || i <= at || rightNow(each) || rightPrev(each), star: !fullTest && each.phase === 'challenge' }))
    : phases.map((phase, i) => ({ name: rework ? reworkCopy[locale].pill[phase] : t.phase[phase], count: lesson.steps.filter(each => each.phase === phase).length, done: doneBar[i]!, reach: reachBar[i]!, star: phase === 'challenge' }));
  // A phase's steps need not sit together (Learn, Practise, Learn): count this phase's steps up to the one on screen.
  const mapQ = done ? 0 : final ? 1 : lesson.steps.slice(0, view + 1).filter(each => each.phase === step!.phase).length;
  const mapLine = done ? (fullTest ? t.test.summaryTitle : t.doneStep) : final ? fill(t.mapLineFinal, { n: view + 1, total: lesson.steps.length })
    : fill(t.mapLine, { n: viewedPhase + 1, total: phases.length, name: t.phase[step!.phase], q: mapQ, k: mapItems[viewedPhase]!.count });
  const isCode = step?.ask.kind === 'code';
  const StepTask = lesson.language === 'python' ? CodeTask : BlockCodeTask[lesson.language];
  // F1: the rail slot in .py-top; CodeTask portals its tabs (Task, the hints, Compare) there while the screen is wide.
  const wide = useMedia(CODE_RAIL); const [rail, setRail] = useState<HTMLDivElement | null>(null);
  // H1: the game slot beside Wun (the boxes of CodeTask's replay); with the rail, the task text moves into its Task tab.
  const [gameSlot, setGameSlot] = useState<HTMLDivElement | null>(null);
  const [beatSlot, setBeatSlot] = useState<HTMLDivElement | null>(null);
  // The action bar over the game (the Owner 22 Oct 07:03): a code step's Run / Check / replay and verdict, then the step's
  // own actions (Back, Check, Next), in one row above the scene so no action needs a scroll.
  const [taskBar, setTaskBar] = useState<HTMLDivElement | null>(null); const [stepBar, setStepBar] = useState<HTMLDivElement | null>(null);
  // P1 lesson flow: the dock runs the line runner and holds the main button; a code step puts its result in the side column.
  const runnerRef = useRef<LineRunnerHandle>(null); const mainRef = useRef<HTMLButtonElement>(null); const [resultSlot, setResultSlot] = useState<HTMLDivElement | null>(null);
  const railTask = isCode && wide && !prevView && !!rail && !(rework && lesson.language !== 'python');
  // A fix/write step opened on a wide screen brings the lesson header to the window top once, so the console fits
  // under it (the site header scrolls away). The editor loads lazily, so the page may first be too short: the header is
  // placed again while the player grows (up to 3 s), until the learner scrolls, types or clicks.
  const playerRef = useRef<HTMLDivElement>(null); const lessonTopRef = useRef<HTMLElement>(null);
  // HKICO M5: a block code step (the challenge too) is one screen at every width (pysteps.css [data-blocks]), so the
  // header is placed on narrow screens as well.
  const blocks = lesson.language !== 'python' ? lesson.language : undefined;
  // HKICO R1: block lessons move by question. The first question not yet right in round 1 (-1: none, or another round),
  // and whether the question on screen is solved (a challenge once its pass is saved).
  const frontier = !fullTest && blocks && !saved.prev ? lesson.steps.findIndex(each => !rightNow(each)) : -1;
  const solved = step?.phase === 'challenge' ? roundPassed && !!saved.answers[step.id]?.correct : !!verdict?.correct;
  // REVISE (design brief 3): every step lesson's Check sits in the question nav, directly left of Next, so the pair never
  // moves (a Python lesson's too, Relief 21:35 #4: Next on screen at rest); CodeTask puts a code step's Check in the slot.
  // REWORK keeps the same pair (brief 4: states as REVISE): a block lesson's in the band, a Python lesson's under the band's
  // task (Relief 31 Oct 00:38 b: Next on screen at rest there too).
  const reviseBar = layout === 'revise' || rework;
  // The question nav (Back, the reason, Check, Next): a block lesson's always, any lesson's in REVISE.
  const qnav = !!blocks || reviseBar;
  const [checkSlot, setCheckSlot] = useState<HTMLSpanElement | null>(null);
  const [goalSlot, setGoalSlot] = useState<HTMLDivElement | null>(null);
  // Relief r3 H6 (axe scrollable-region-focusable): the task card is capped (lesson-rework.css) and scrolls when its task is
  // longer; only then is it a tab stop, named by its label.
  const [cardBox, setCardBox] = useState<HTMLElement | null>(null);
  const cardScrolls = useScrollStop(cardBox, step?.id);
  const codePhase = !done && (step?.phase === 'fix' || step?.phase === 'write' || (!!blocks && step?.phase === 'challenge')) && isCode;
  useEffect(() => {
    const top = lessonTopRef.current, player = playerRef.current;
    if (!codePhase || !top || !player || typeof window.scrollTo !== 'function' || typeof window.matchMedia !== 'function' || (!blocks && !window.matchMedia(CODE_RAIL).matches)) return;
    // The first-visit page tour (apps/web PageTour, portalled into <body>) scrolls to its targets and takes clicks and keys;
    // none of that is the learner's, so it is ignored and the header is placed once the tour closes (Relief 18 Oct P3).
    const touring = () => Array.prototype.some.call(document.body.childNodes, (node: Element) => node.nodeType === 1 && node.getAttribute('class') === 'page-tour');
    let user = false; const mark = () => { if (!touring()) user = true; };
    const events = ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const;
    events.forEach(name => window.addEventListener(name, mark, { passive: true }));
    const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    // 8 px of air above the step bar. A scroll that leaves the way from where the page was to the last target is the
    // learner's (a scrollbar drag fires none of the events above); a smooth scroll on its way there is ours.
    let from = window.scrollY, to = from;
    const place = () => { const gap = top.getBoundingClientRect().top - 8 - barCover(); if (user || Math.abs(gap) <= 1) return; from = window.scrollY; to = from + gap; window.scrollTo({ top: to, behavior }); };
    const moved = () => { const y = window.scrollY; if (touring()) return; if (y < Math.min(from, to) - 1 || y > Math.max(from, to) + 1) user = true; };
    window.addEventListener('scroll', moved, { passive: true });
    place();
    const grow = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place); grow?.observe(player);
    const stop = setTimeout(() => grow?.disconnect(), 3000);
    let wasTouring = touring();
    const tour = typeof MutationObserver === 'undefined' ? null : new MutationObserver(() => { const now = touring(); if (wasTouring && !now) { from = to = window.scrollY; place(); } wasTouring = now; });
    tour?.observe(document.body, { childList: true });
    return () => { events.forEach(name => window.removeEventListener(name, mark)); window.removeEventListener('scroll', moved); grow?.disconnect(); tour?.disconnect(); clearTimeout(stop); };
  }, [view, prevView, codePhase]);
  // REWORK: a block lesson's player is one screen that hides what runs past its foot (lesson-rework.css), and a focus there
  // ("Answer again" focuses the task) scrolled that box by 160 px at 1366, taking the band and Next off the top (Relief 31 Oct
  // 02:37). A box that hides its overflow is never scrolled, so it goes back to its top at once and the band stays put.
  useEffect(() => {
    const player = playerRef.current;
    if (!rework || !blocks || !player) return;
    const back = () => { if (player.scrollTop && getComputedStyle(player).overflowY === 'hidden') player.scrollTop = 0; };
    player.addEventListener('scroll', back, { passive: true });
    return () => player.removeEventListener('scroll', back);
  }, [rework, blocks]);
  // The sticky bar's foot (its sticky top plus its height), so the sticky columns and a focused control sit clear under it
  // (pysteps.css --py-bar-foot; Relief 24 Oct row 8 F1).
  const [bar, setBar] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    const player = playerRef.current;
    if (!bar || !player || typeof ResizeObserver === 'undefined') return;
    const place = () => player.style.setProperty('--py-bar-foot', `${Math.round(bar.offsetHeight + (typeof window.getComputedStyle === 'function' ? parseFloat(window.getComputedStyle(bar).top) || 0 : 0))}px`);
    place();
    const watch = new ResizeObserver(place); watch.observe(bar);
    return () => { watch.disconnect(); player.style.removeProperty('--py-bar-foot'); };
  }, [bar]);
  // HKICO R2.1 (R3's --py-fit, Relief 03:59 P2 1): a block lesson is the window's height under its own top, so Run and Check
  // are on screen at load with no scroll (pysteps.css, 28rem at least). Placed again on a resize and when the lesson header
  // changes (the save note comes and goes); with no lesson page around it, on the player and the window only. REVISE (the
  // Owner 30 Oct 20:42, "fit in ... not much movement") fits a pick or typed step of every lesson the same way (lesson-revise.css).
  useEffect(() => {
    const player = playerRef.current;
    // REWORK fits every lesson's page to the window (brief 6 check 5), not only a block lesson's.
    if (!(blocks || rework || (layout === 'revise' && !isCode)) || !player) return;
    const place = () => player.style.setProperty('--py-fit', `${pyFit(window.innerHeight, player.getBoundingClientRect().top + window.scrollY, Math.max(12, pyBelow(player)))}px`);
    place();
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    // The lesson header is in the app bar when it holds the stepper (topSlot), so the bar is watched then.
    const header = props.topSlot?.closest('header') ?? player.closest?.('.lesson-page')?.querySelector('.lesson-header');
    if (header) watch?.observe(header);
    watch?.observe(player);
    window.addEventListener('resize', place);
    return () => { watch?.disconnect(); window.removeEventListener('resize', place); player.style.removeProperty('--py-fit'); };
  }, [blocks, rework, layout, isCode, props.topSlot]);

  // Every save names the step on screen (`index`, the next one on Next), so a visit resumes there. A change given as a
  // function is applied to the latest draft (savedRef).
  const persist = (next: Saved | ((latest: Saved) => Saved), nextAttempts = attempts, index = atRef.current) => {
    const value = { ...(typeof next === 'function' ? next(savedRef.current) : next), at: fullTest && index === lesson.steps.length ? `${lesson.id}:summary` : lesson.steps[index]?.id };
    savedRef.current = value; setSaved(value); props.onProgress?.({ code: serializeDraft(value), attempts: nextAttempts });
  };
  const answerOf = () => (step?.ask.kind === 'console' ? typed : choiceAnswer(picked));
  const pickAnswer = (next: Set<string>) => {
    // A locked choice stays (the Owner 18 Nov 23:12: no change after Check or Next); the server refuses a second one too.
    if (frozen || busy) return;
    setPicked(next); setVerdict(null);
    if (fullTest && step) persist(latest => ({ ...latest, answers: { ...latest.answers, [step.id]: { answer: choiceAnswer(next), correct: false, awarded: 0, unchecked: true } } }), attempts, view);
  };
  const ready = step && (step.ask.kind === 'console' ? typed.trim().length > 0 : picked.size > 0);

  const program = step?.program ? programs[step.program] : undefined;
  const runnerSteps = step?.runner ? runners[step.runner] : undefined;
  const runnerProgram = step?.runner ? programs[step.runner] : undefined;
  // A step looked back at opens its runner on the last line, so it never blocks Answer again.
  const runnerDone = past || !runnerSteps || !runnerProgram || runnerAt >= runnerSteps.length - 1;

  // Intro cards (§3): an answer-type demo until this learner has met it, a concept card each time (one line once seen),
  // and the console reminder the first time a console step opens in the lesson.
  const seen = new Set(saved.seen);
  // A code step meets the editor through AT-8 (fix the bug) or AT-7 (write and run) unless it names its own intro.
  const introId = introIdOf(step, blocks);
  const intro = introId ? [...pyAnswerIntros, ...pyCodeIntros, ...(lesson.intros ?? [])].find(each => each.id === introId) : undefined;
  const introFull = !!intro && (reopen || (!past && !seen.has(intro.id)));
  const introLine = !!intro && !introFull && intro.kind === 'concept';
  // HKICO M5: under 1024 px a block code step shows one view (the task, the blocks or the stage); a step opens on the
  // blocks (on the task while its intro card is new), and the child's Run turns to the stage.
  // REWORK: no panes; the stage is a strip over the work at every width (brief 4).
  const panes = !!blocks && isCode && !done && !prevView && !wide && !rework;
  const [paneAt, setPaneAt] = useState<{ view: number; pane: 'task' | 'code' | 'stage' } | null>(null);
  const pane = paneAt?.view === view ? paneAt.pane : introFull ? 'task' : 'code';
  const toStage = () => { if (panes) setPaneAt({ view, pane: 'stage' }); };
  // Relief 18:46 S-2: Look here on a phone shows the pane that holds what it rings first.
  const revealLook = (look: PyLook) => { if (panes && look !== 'cards' && look !== 'next') setPaneAt({ view, pane: look === 'blocks' ? 'code' : 'stage' }); };
  // S-3: the steps a Run was made on this visit (the card folds after the first Run, as after a Check).
  const [ranIds, setRanIds] = useState<ReadonlySet<string>>(() => new Set());
  const onCodeRunning = (running: boolean, onOpen: boolean) => { setCodeRunning(running); if (running && !onOpen) toStage(); };
  // R2.1 (Relief 03:59 P2 3): Run or Check hides itself as it turns to the stage; focus goes to the pressed Screen tab, so
  // the next Tab reaches the replay. Focus on the tray (a Check's verdict) or elsewhere stays.
  useLayoutEffect(() => {
    const active = typeof document === 'undefined' ? null : document.activeElement as HTMLElement | null;
    if (pane !== 'stage' || !panes || !active || !taskRef.current?.contains(active) || active.closest?.('.py-tray')) return;
    playerRef.current?.querySelector<HTMLElement>('.py-panes [aria-pressed=true]')?.focus();
  }, [pane, panes]);
  // A pane swap can move the page a little (a phone's Run scrolled 19 px up, Relief 25 Oct 11:56), so the header goes
  // back to the top of the screen after it and the step stays one screen.
  useEffect(() => {
    const top = lessonTopRef.current;
    if (!panes || !paneAt || !top || typeof window.scrollTo !== 'function' || typeof requestAnimationFrame !== 'function') return;
    const frame = requestAnimationFrame(() => { const gap = top.getBoundingClientRect().top - 8 - barCover(); if (Math.abs(gap) > 1) window.scrollTo({ top: window.scrollY + gap, behavior: 'auto' }); });
    return () => cancelAnimationFrame(frame);
  }, [pane]);
  // H8c m1 (Relief 10 Nov 05:08): on a short phone the folded verdict chip floats over the page's foot, where the "Looking
  // back" note of a step looked back at can open (bl1-l1 step 1 at 360x740: its words ran under "Right!"). The page goes up
  // just enough for the note to sit 8 px over the chip, never so far that its top leaves the screen.
  const pastRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const note = pastRef.current, player = playerRef.current;
    if (!review || !note || !player || typeof window.scrollBy !== 'function' || typeof requestAnimationFrame !== 'function') return;
    const frame = requestAnimationFrame(() => {
      const chip = player.querySelector<HTMLElement>('.py-tray[data-folded]');
      if (!chip || getComputedStyle(chip).position !== 'fixed') return;
      const box = note.getBoundingClientRect(), over = chip.getBoundingClientRect();
      if (over.left >= box.right || over.right <= box.left) return;
      const lift = Math.min(box.bottom + 8 - over.top, box.top - 8);
      if (lift > 1) window.scrollBy({ top: lift, behavior: 'auto' });
    });
    return () => cancelAnimationFrame(frame);
  }, [review, view]);
  // Card 6 M2: a new step slides in from the side it comes from (on, from the right; back, from the left); still devices
  // (Lite, calm, reduced motion) show it at once. From 1024 a code step has no box of its own (display:contents, its
  // columns sit in the player's grid), so its columns slide instead (Relief 27 Oct 11:41).
  const stepRef = useRef<HTMLElement>(null); const lastView = useRef(view);
  useEffect(() => {
    const from = lastView.current; lastView.current = view;
    const step = stepRef.current;
    if (from === view || still() || !step || typeof step.animate !== 'function') return;
    const boxless = typeof getComputedStyle === 'function' && getComputedStyle(step).display === 'contents';
    const movers = boxless ? [...step.children].filter((each): each is HTMLElement => typeof (each as HTMLElement).animate === 'function') : [step];
    for (const mover of movers) mover.animate([{ opacity: 0, transform: `translateX(${view > from ? 16 : -16}px)` }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.16,1,.3,1)' });
  }, [view]);
  const remind = step?.ask.kind === 'console' && !seen.has('R') && !introFull && !past;
  const markSeen = (...ids: (string | false | undefined)[]) => {
    const fresh = ids.filter((each): each is string => !!each && !seen.has(each));
    if (fresh.length) persist(latest => ({ ...latest, seen: [...new Set([...latest.seen, ...fresh])] }));
  };
  const withSeen = (...ids: (string | false | undefined)[]) => ({ ...saved, seen: [...seen, ...ids.filter((each): each is string => !!each && !seen.has(each))] });

  const pass = async (next: Saved, nextAttempts: number) => {
    if (fullTest || lesson.steps.some(each => each.assessment === 'withheld')) { setProblem(t.assessmentWithheld); return; }
    const evidence: LearningEvidence<TraceResult> = {
      result: { error: null }, checks: [{ id: `${lesson.id}:challenge`, label: lesson.title, passed: true }], passed: true,
      contentVersion: POSN_CONTENT_VERSION, lessonId: lesson.id, code: serializeDraft({ ...next, at: step?.id }), attempts: nextAttempts, hintsUsed: hints, answerRevealed: revealed, prediction: null,
    };
    setSaving(true); setSaveError(false);
    try { await props.onRun?.(evidence); await props.onComplete?.(evidence); setCompleted(true); setRoundPassed(true); cue('win'); }
    catch { setSaveError(true); } finally { setSaving(false); }
  };

  // A scored test: lock the pick on screen with the server, which marks it right or wrong (never naming the right choice).
  // True once this question is locked. A late reply after the screen moved on is kept as a lock, never shown on another step.
  // The lock on screen: a marked one says right or wrong; an unmarked one (OWNER APPROVAL 06:41) keeps the pick, no verdict.
  const showLock = (lock: { choice: string; correct: boolean | null }) => {
    setPicked(new Set([lock.choice]));
    if (lock.correct === null) { cue('lock'); return; }
    judge({ correct: lock.correct, awarded: 0, tries: 1 }); cue(lock.correct ? 'fits' : 'look');
    if (lock.correct) setCheer(count => count + 1); else setWrong(count => count + 1);
  };
  // Relief 19 Nov items 3 and 5: after any marking error the screen reads the server's state again, so a lock saved before its
  // reply was lost shows as locked, a round marked in another window shows as marked, and a closed test says so plainly. The
  // state read again, or undefined when it could not be read (the test then says to wait and press once more).
  const recover = async (error: unknown): Promise<TestState | undefined> => {
    if (!marking) return undefined;
    let isClosed = error instanceof Error && error.message === 'restricted_closed';
    if (!isClosed) {
      try { const state = await marking.reload(); setTestState(state); setLocks(lockedOf(state)); return state; }
      catch (again) { isClosed = again instanceof Error && again.message === 'restricted_closed'; }
    }
    if (isClosed) setClosed(true);
    return undefined;
  };
  const lockStep = async (): Promise<boolean> => {
    if (!marking || !step || step.ask.kind !== 'choice' || roundDone || closed) return false;
    const n = view + 1; if (lockedRef.current.has(n)) return true;
    const choice = choiceAnswer(picked); if (!/^[a-e]$/.test(choice)) return false;
    const mine = viewToken.current; setBusy(true); setProblem(''); setWelcome(false);
    try {
      const answer = await marking.check(n, choice);
      const lock = { choice: answer.choice, correct: answer.correct };
      setLocks(new Map(lockedRef.current).set(n, lock));
      if (mine === viewToken.current) showLock(lock);
      return true;
    } catch (error) {
      const state = await recover(error); const lock = state ? lockedOf(state).get(n) : undefined;
      if (lock) { if (mine === viewToken.current) showLock(lock); return true; }
      if (mine === viewToken.current) {
        if (state?.finished) { openStep(lockView(view, stepView(step, savedRef.current), lockedRef.current, true)); setProblem(t.test.roundOver); }
        else if (!closedRef.current) setProblem(t.test.markError);
      }
      return false;
    } finally { setBusy(false); }
  };
  // The last page of a scored test: a pick not yet checked is locked first, then the server marks the whole round (a question
  // with no pick counts as not right).
  const markAll = async () => {
    if (!marking || busy || testState?.finished || closed) return;
    setBusy(true); setProblem('');
    try {
      for (const [i, each] of lesson.steps.entries()) {
        const choice = savedRef.current.answers[each.id]?.answer;
        if (lockedRef.current.has(i + 1) || !choice || !/^[a-e]$/.test(choice)) continue;
        const answer = await marking.check(i + 1, choice);
        setLocks(new Map(lockedRef.current).set(i + 1, { choice: answer.choice, correct: answer.correct }));
      }
      // A paused set (practiceOnly) is never scored: its picks are saved by Check, so it only reads them back (QA 15:04).
      const state = practiceOnly ? await marking.reload() : await marking.finish(); setTestState(state); setLocks(lockedOf(state)); cue(practiceOnly ? 'pass' : 'win');
    } catch (error) {
      // Marked in another window: the reloaded state shows the score, so nothing more to say.
      const state = await recover(error); if (!state?.finished && !closedRef.current) setProblem(t.test.markError);
    } finally { setBusy(false); }
  };
  // "Start a new round": the server opens a new round (the best score stays); every choice is open again.
  const startOver = (state: TestState) => {
    setTestState(state); setLocks(lockedOf(state));
    persist(latest => ({ ...latest, answers: {} }), attempts, 0);
    atRef.current = 0; setAt(0); setView(0); openStep(lockView(0, stepView(lesson.steps[0], savedRef.current), lockedRef.current));
  };
  const newRound = async () => {
    if (!marking || busy || closed) return;
    setBusy(true); setProblem('');
    try { startOver(await marking.restart()); } catch (error) {
      // A new round opened before its reply was lost: the reloaded state is that open round, so start it.
      const state = await recover(error);
      if (state && !state.finished) startOver(state); else if (!closedRef.current) setProblem(t.test.markError);
    } finally { setBusy(false); }
  };

  const check = async () => {
    // A step looked back at is checked only after "Answer again" (Relief's condition 3, 02:11).
    if (scored) { if (!busy && !frozen) await lockStep(); return; }
    if (!step || !ready || busy || (past && !again)) return;
    if (step.assessment === 'withheld') { setProblem(t.assessmentWithheld); return; }
    setWelcome(false);
    // Checking before the runner reaches the end is not a try: it says what to do first.
    if (!runnerDone) { setProblem(t.runFirst); return; }
    if (!props.onCheckStep) { setProblem(t.unavailable); return; }
    setBusy(true); setProblem('');
    try {
      const answer = answerOf(); const result = await props.onCheckStep(step.id, answer);
      if (fullTest && (!result || typeof result.correct !== 'boolean' || !Number.isSafeInteger(result.tries) || result.tries < 1 || result.awarded !== 0 || result.run || result.rescue)) throw new Error('Unexpected test verdict');
      // A shown answer picked and checked is neutral: no right-answer sound (Relief O14 review).
      if (!(result.correct && shown)) cue(result.correct ? 'fits' : 'look');
      // Answering again is practice: nothing is saved, no points are shown (the first award stands), no pass is sent again.
      if (past) { judge({ ...result, awarded: 0 }); if (result.correct) setCheer(count => count + 1); else setWrong(count => count + 1); return; }
      judge(result);
      const nextAttempts = step.phase === 'challenge' ? attempts + 1 : attempts; setAttempts(nextAttempts);
      if (result.correct && step.phase === 'challenge' && openGates(savedRef.current.answers).length) { setBlocked(true); setCheer(count => count + 1); return; }
      // The draft keeps the run of the child's own pick, the rescue and the wrong tries, so a reload shows the step as it was.
      const latest = savedRef.current; const was = latest.answers[step.id];
      const next: Saved = { ...latest, wrong: result.correct ? latest.wrong : { ...latest.wrong, [step.id]: (latest.wrong[step.id] ?? 0) + 1 },
        answers: { ...latest.answers, [step.id]: { answer, correct: !!was?.correct || result.correct, awarded: (was?.awarded ?? 0) + result.awarded, run: result.run ?? undefined, rescue: result.rescue, ...(was?.shown ? { shown: true, marked: was.marked } : {}) } } };
      persist(next, nextAttempts);
      if (!result.correct) setWrong(count => count + 1);
      // A shown answer picked and checked is neutral, not a win (no party paper).
      if (result.correct) { if (!shown) setCheer(count => count + 1); if (step.phase === 'challenge') await pass(next, nextAttempts); }
    } catch { setProblem(t.unavailable); } finally { setBusy(false); }
  };

  // "Show me how": the server gives the right answer and half points (paid now; the Check after it pays 0). O14 (the Owner
  // 26 Oct 16:52): the answer is marked, not filled in; the step waits for the child to pick it (or type it) and Check.
  // shortcut: Next waits on the client only (the server already counts the step right), fine for practice steps.
  const showMe = async () => {
    if (fullTest || !step || step.assessment === 'withheld' || !props.onRevealStep || busy || past) return;
    setBusy(true); setProblem('');
    try {
      const result = await props.onRevealStep(step.id); const answer = [...result.answer];
      const marked = step.ask.kind === 'console' ? answer.join('\n') : answer.join(',');
      setTyped(''); setPicked(new Set()); setShown(true); setVerdict(null);
      persist(latest => ({ ...latest, answers: { ...latest.answers, [step.id]: { answer: '', correct: false, awarded: (latest.answers[step.id]?.awarded ?? 0) + result.awarded, shown: true, marked } } }));
      taskRef.current?.focus();
    } catch { setProblem(t.unavailable); } finally { setBusy(false); }
  };
  // A code step: CodeTask runs the cases and the server judges; the draft keeps the program and the wrong Checks by step.
  // E2 review P2: `step`, `fromPast` and `token` are the screen the Check started on (CodeTask calls the onChecked of the
  // render it was pressed in). A late practice re-check is dropped; a late check of the current step is saved to that step
  // only, and shows when the child comes back to it (stash), never as a verdict on another step.
  const codeChecked = async (result: PyCheckResult, step: PyStep, fromPast: boolean, token: number) => {
    if (step.assessment === 'withheld') return;
    setWelcome(false);
    if (fromPast) {
      if (token !== viewToken.current) return;
      // HKICO R2: a narrow Check's verdict turns to the stage, as Run does (the run row is in the blocks pane).
      toStage(); judge({ correct: result.correct, awarded: 0, tries: 0 }); cue(result.correct ? 'fits' : 'look'); if (result.correct) setCheer(count => count + 1); return;
    }
    const current = step === lesson.steps[atRef.current];
    if (result.correct && step.phase === 'challenge' && openGates(savedRef.current.answers).length) {
      if (current && !stash.current) { toStage(); setBlocked(true); judge({ correct: true, awarded: result.awarded, tries: 0 }); cue('fits'); setCheer(count => count + 1); }
      return;
    }
    const latest = savedRef.current;
    const nextAttempts = step.phase === 'challenge' ? attempts + 1 : attempts; setAttempts(nextAttempts);
    const was = latest.answers[step.id];
    const wrongNow = { ...latest.wrong, ...(result.correct ? {} : { [step.id]: (latest.wrong[step.id] ?? 0) + 1 }) };
    // Only the pass counts: a case list names hidden cases. The program itself is in code[step], kept once (answer '').
    const cases = { passed: result.cases.filter(each => each.passed).length, total: result.cases.length };
    // F1 review: a Check means the code intro was met, so it folds to 'Show the intro again' and leaves the rail to the hints.
    const met = introIdOf(step, blocks); const seenNow = met && !latest.seen.includes(met) ? [...latest.seen, met] : latest.seen;
    const next: Saved = { ...latest, seen: seenNow, wrong: wrongNow, answers: { ...latest.answers, [step.id]: { answer: '', correct: !!was?.correct || result.correct, awarded: (was?.awarded ?? 0) + result.awarded, cases } } };
    persist(next, nextAttempts);
    // The current step is off screen: it comes back passed from the draft (a right challenge offers its save, pendingPass).
    if (current && stash.current) { stash.current = { ...stash.current, verdict: stepView(step, next).verdict }; return; }
    // A step practised before `at` (Relief 11:18): its late Check after the screen moved on is saved only.
    if (!current && token !== viewToken.current) return;
    toStage(); setReopen(false); judge({ correct: result.correct, awarded: result.awarded, tries: (latest.wrong[step.id] ?? 0) + 1 }); cue(result.correct ? 'fits' : 'look');
    if (result.correct) { setCheer(count => count + 1); if (step.phase === 'challenge') await pass(next, nextAttempts); }
  };
  const codeShown = (awarded: number) => {
    setHinted(true);
    if (!step || awarded <= 0) return;
    persist(latest => { const was = latest.answers[step.id]; return { ...latest, answers: { ...latest.answers, [step.id]: { ...was, answer: '', correct: !!was?.correct, awarded: (was?.awarded ?? 0) + awarded, shown: true } } }; });
  };
  const openStep = (view: ReturnType<typeof stepView>) => { setVerdict(view.verdict); setLastCheck(heardCheck); setPicked(view.picked); setTyped(view.typed); setWrong(view.wrong); setShown(view.shown); setRunnerAt(view.runnerAt); setHinted(false); setReopen(false); setProblem(''); setBlocked(false); viewToken.current += 1; };
  // Leaving a step counts its intro and reminder as met, even if 'Got it' was never pressed; the save names the next step.
  const nextStep = () => {
    if (scored) {
      if (busy) return;
      // Next locks a picked choice first (the Owner: no change after Next); if the server cannot mark it, the step stays.
      // The last Next ("Mark my whole test") goes to the last page, which marks the round.
      void (async () => {
        // A closed test (42501) still lets the child move through the questions; nothing is locked or marked any more.
        if (step && !roundDone && !closedRef.current && picked.size > 0 && !lockedRef.current.has(view + 1) && !(await lockStep())) return;
        show(view + 1, false);
        if (view + 1 >= lesson.steps.length && !testState?.finished && !closedRef.current) await markAll();
      })();
      return;
    }
    if (fullTest) { show(view + 1, false); return; }
    if (past || view < at) { show(view + 1); return; }
    // HKICO R1: a block lesson's Next opens only once this question is solved (the nav's lock rows).
    if (blocks && !solved) return;
    setWelcome(false); const next = withSeen(introFull && intro?.id, remind && 'R'); persist(next, attempts, at + 1); openStep(stepView(lesson.steps[at + 1], next)); setAt(at + 1); setView(at + 1);
  };
  // E2: open step `index` (steps.length = the Done card) of this round or, with prev, of the last round. The current step
  // comes back as it was left; any other comes back as the draft has it, read-only until Answer again.
  const show = (index: number, prev = prevView) => {
    // HKICO R1: in a block lesson's first round no way (map, Go to, Back to now) passes the first question not yet right
    // in this round; the last round and the Done card are exempt.
    if (frontier !== -1 && !prev && index < lesson.steps.length && index > frontier) index = frontier;
    if (busy || (index === view && prev === prevView)) return;
    setWelcome(false);
    if (fullTest) {
      index = Math.max(0, Math.min(index, lesson.steps.length));
      persist(latest => latest, attempts, index);
      atRef.current = index; setAt(index); setView(index);
      setPrevView(false); setAgain(false); setLive(false);
      openStep(lockView(index, stepView(lesson.steps[index], savedRef.current), scored ? lockedRef.current : new Map(), roundDone));
      return;
    }
    // A blocked right challenge comes back unchecked, so it can be checked again once the code steps are right.
    if (view === at && !prevView) stash.current = { picked, typed, verdict: blocked ? null : verdict, wrong, shown, runnerAt };
    // Relief 11:18: going straight to a later step (right in the last round) makes it the furthest step reached; the step
    // left behind comes back from the draft.
    const ahead = !prev && index > at && index < lesson.steps.length;
    // P3-3: the step left behind keeps its unchecked pick or typed lines for when it is opened again.
    if (ahead) { left.current = stash.current && lesson.steps[at] ? { id: lesson.steps[at].id, view: stash.current } : null; stash.current = null; atRef.current = index; persist(latest => latest, attempts, index); setAt(index); }
    const now = ahead ? index : at; const target = lesson.steps[index];
    // P3-1: a write step reached before the steps ahead of it are right in this round (straight from the bar or Go to) opens
    // on the child's program from the last round, copied into this round's draft; a fix step always on its bug (the starter).
    const lastCode = !prev && target?.ask.kind === 'code' && target.ask.mode === 'write' && !savedRef.current.code[target.id] ? saved.prev?.code?.[target.id] : undefined;
    if (target && lastCode && lesson.steps.slice(0, index).some(each => !savedRef.current.answers[each.id]?.correct)) persist(latest => ({ ...latest, code: { ...latest.code, [target.id]: lastCode } }));
    const back = index === now && !prev;
    // A step before `at` not right in this round opens to practise, as the draft has it (its Check counts).
    const fresh = !prev && !back && !!target && !savedRef.current.answers[target.id]?.correct;
    const kept = fresh && left.current?.id === target.id ? left.current.view : null;
    openStep(back ? stash.current ?? stepView(lesson.steps[now], savedRef.current)
      : fresh ? kept ?? stepView(target, savedRef.current)
      : stepView(target, prev && saved.prev ? { ...emptyDraft(), answers: saved.prev.answers } : savedRef.current, true));
    if (back) stash.current = null;
    if (kept) left.current = null;
    setLive(fresh); setAgain(false); setAgainCode(null); setPrevView(prev); setView(index);
  };
  // The bar is this round's: its current item opens the current step; any other phase it offers opens its first step.
  const pickBar = (i: number) => show(i === phaseAt ? at : firstOf(i), false);
  const toggleRound = () => {
    if (prevView) { show(roundFrom.current >= lesson.steps.length ? lesson.steps.length : Math.min(view, at), false); return; }
    roundFrom.current = view; show(Math.min(view, lesson.steps.length - 1), true);
  };
  const answerAgain = () => { viewToken.current += 1; setAgain(true); setAgainCode(null); setVerdict(null); setWrong(0); setProblem(''); if (blocks) setShown(false); };
  const openHint = (count: number) => {
    const reveal = count >= 2; if (count <= hints && reveal === revealed) return;
    setHints(Math.max(hints, count)); setHinted(true); if (reveal) setRevealed(true);
    props.onHint?.({ count: Math.max(hints, count), answerRevealed: revealed || reveal });
  };
  const practiseAgain = async (codeOnly = false) => {
    const opened = (await props.onRetry?.()) ?? false;
    if (!opened) return;
    // One previous round is kept (the Owner, E1: "keep one"); the new round starts empty. Only the coding steps (Relief
    // 11:18): it starts at the first of them, and the steps before (Predict, Learn, Practise) are carried from the finished
    // round, shown done and reviewable, paying nothing again (the server pays once whatever the draft says).
    // P3-2: a code step in any phase is a coding step: never carried, and the round starts at it.
    const coding = (each: PyStep) => CODING.includes(each.phase) || each.ask.kind === 'code';
    const carried = codeOnly ? lesson.steps.filter(each => !coding(each) && saved.answers[each.id]?.correct) : [];
    const answers = Object.fromEntries(carried.map(each => [each.id, { ...saved.answers[each.id]!, awarded: 0 }]));
    setSeenRight(new Set(carried.map(each => each.id)));
    const start = codeOnly ? Math.max(0, lesson.steps.findIndex(coding)) : 0;
    persist({ ...emptyDraft(), answers, seen: saved.seen, prev: { finishedAt: Date.now(), answers: saved.answers, code: saved.code } }, attempts, start); setAt(start); setView(start); setLive(false); setPrevView(false); setAgain(false); stash.current = null; left.current = null; openStep(stepView(undefined, emptyDraft())); setHints(0); setRevealed(false); setRoundPassed(false); setSaveError(false);
  };
  const hasCode = lesson.steps.some(each => each.ask.kind === 'code');
  // Go to Fix / Go to Write (Relief 11:18): the first step of each, when right in this or the last round and not on screen.
  const goToSteps = (['fix', 'write'] as const).map(phase => lesson.steps.findIndex(each => each.phase === phase))
    .filter(index => index >= 0 && index !== view && (rightNow(lesson.steps[index]) || rightPrev(lesson.steps[index])));

  // The cast: the 3D meadow where it can run (full mode, room for the ring), Wun alone otherwise; both answer every step.
  const [want3d] = useState(() => island3d('meadow'));
  const sceneRef = useRef<HTMLDivElement>(null); const [roomy, setRoomy] = useState(false); const [failed, setFailed] = useState(false); const [ready3d, setReady3d] = useState(false);
  // I1 review P3: measured again on each move off a code step (the rail's scene is narrow), so a visit that opens on a code
  // step still gives the later choice steps their 3D when the column is wide enough.
  useEffect(() => { if (want3d && !isCode) setRoomy((sceneRef.current?.clientWidth ?? 0) >= MEADOW_MIN_PX); }, [want3d, isCode]);
  // HKICO R1: a shown answer is neutral, not a win: no Right, no cheer pose. O14: every pick or typed step, once the child
  // has picked (or typed) the marked answer and Checked; until then the marks wait (`marked`).
  const revealAllowed = !!step && step.assessment !== 'withheld';
  const shownTone = revealAllowed && shown && !!verdict?.correct && (step.ask.kind === 'choice' || step.ask.kind === 'console');
  const markedText = revealAllowed && !past && shown && !verdict?.correct ? saved.answers[step.id]?.marked : undefined;
  const marked = markedText !== undefined && step?.ask.kind === 'choice' ? new Set(markedText.split(',').filter(Boolean)) : undefined;
  // Both render paths ignore persisted reveal markers and their awards on withheld questions.
  // Relief O14 review: the points of the round on screen (the last round's in See my last round); none on Answer again.
  const shownAward = !revealAllowed || again ? 0 : shownDraft.answers[step.id]?.awarded ?? 0;
  const markedLine = step?.ask.kind === 'console' ? (markedText?.includes('\n') ? t.typeMarked : t.typeMarkedOne) : step?.ask.kind === 'choice' && step.ask.many ? t.tickMarked : t.pickMarked;
  const mood = shownTone ? 'idle' : verdict ? (verdict.correct ? 'fits' : 'look') : 'idle';
  // Owner 19 Oct: the scene acts out each stepped line (SceneBeat over the scene); in a loop the focus moves to the next
  // slime each round, which pops (the scene's focus beat), and the flat scene's Wun hops.
  const showBeat = !isCode && !!runnerSteps && !!runnerProgram;
  // The Owner 20 Oct P1: the characters act every stepped line, from the guess runner or the editor's replay alike.
  const [codeReplay, setCodeReplay] = useState<{ code: string; steps: readonly PyRunnerStep[]; at: number; error: boolean } | null>(null);
  // The challenge and the final's paper steps have a program but no recorded runner (it would show the answer): once the
  // step is answered right (or its answer shown, or looked back at), See it run traces it in Python and the cast acts it
  // out line by line like any runner (Relief 06:28 P1 2: "at the challenge one too").
  const [seenRun, setSeenRun] = useState<{ id: string; view: string; code: string; steps: readonly PyRunnerStep[]; input: readonly string[]; error: boolean; stopped?: { line: number | null; text: string }; stage?: SpriteRun; blocks?: BlockProgram; result?: BlockRunResult } | null>(null);
  const [seenAt, setSeenAt] = useState(0); const [seeingView, setSeeingView] = useState<string | null>(null); const [layout3d, setLayout3d] = useState<MeadowLayout>(); const [trailAnchor, setTrailAnchor] = useState<TrekAnchor | null>(null);
  const replayView = `${lesson.id}:${token}`;
  const pendingReplay = useRef<string | null>(null);
  const mounted = useRef(false); const lessonRef = useRef(lesson.id); lessonRef.current = lesson.id;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const [replayError, setReplayError] = useState<string | null>(null);
  // Focus mode (C2 T4, Owner 20 Nov): hides the game zone so content and choices fill the page.
  const [focused, setFocused] = useState(false);
  const seeing = seeingView === replayView;
  // A look-back runner starts at its end without emitting onStep. After the first manual
  // move, its own index is authoritative, including a rewind to zero. The frame belongs to the
  // runner's own identity (its key), not the view token: Answer again and See my last round keep
  // the mounted runner on its line, so the stage must stay on that line too (Relief 18:57 C1 #1).
  // A new runner (another step, or past changing, or leaving and coming back) starts from no frame:
  // the frame is dropped during render when the key changes, before anything commits.
  const runnerKey = `${lesson.id}:${step?.id}:${past}`;
  const [runnerFrame, setRunnerFrame] = useState<{ runner: string; at: number }>();
  const [frameOwner, setFrameOwner] = useState(runnerKey);
  if (frameOwner !== runnerKey) { setFrameOwner(runnerKey); setRunnerFrame(undefined); }
  const island = lesson.language === 'scratch' && !isCode ? hkicoIsland(lesson.id) : undefined;
  // C2: a code step of the same lesson keeps the island's name and story above its task; its stage and boxes already
  // show Pong walking the child's run. Presentation only: nothing reaches the code task, the checker or the draft.
  // C4: a registered Blockly lesson has no stage (its runner and boxes are the keeper's board), so the same card names
  // the island on every step: Learn runner = how to read the board; other steps = locked until answered, then the mission.
  // C5: a registered HKICO Python lesson gets the same card; its line runner and boxes are the board. Card only: the
  // runner, the checker and the Python runtime are unchanged, and an unregistered Python lesson gets nothing.
  const cardIsland = (lesson.language === 'scratch' && step?.ask.kind === 'code') || lesson.language === 'blockly' || lesson.language === 'python'
    ? hkicoIsland(lesson.id) : undefined;
  const islandAt = runnerFrame?.runner === runnerKey ? runnerFrame.at : past ? Math.max(0, (runnerSteps?.length ?? 1) - 1) : runnerAt;
  // The code step's first run waits for the 3D scene at most HOLD_RUN_MS, then runs on the flat cast (Relief 14:56 #2).
  const [holdOver, setHoldOver] = useState(false);
  useEffect(() => { setHoldOver(false); if (!isCode) return; const timer = setTimeout(() => setHoldOver(true), HOLD_RUN_MS); return () => clearTimeout(timer); }, [isCode, step?.id]);
  const canSee = !!step && step.ask.kind === 'choice' && !!program && !runnerSteps && (!!verdict?.correct || shown || (past && !again)) && !!seeProgram(programs, step, picked);
  const seenNow = canSee && seenRun?.view === replayView && seenRun.id === step?.id ? seenRun : null;
  // The card's one line; a look back (past or the last round) keeps the island's name only, not the call to act.
  // C4 fix (Relief 20:06 C4-2): a code line belongs to its own Fix or Write step. A code step in another phase (a
  // Challenge that writes a program) is a different task, so it keeps the island's name only.
  // A block lesson's choice step also shows the card in the trace zone (read there from 1280; lessonFlow.css).
  const sideIsland = !!cardIsland && !!blocks && !!step && step.ask.kind !== 'code' && !fullTest;
  const cardLine = !cardIsland || !step || prevView || (past && !again) ? undefined
    : step.ask.kind === 'code' ? step.phase === step.ask.mode ? cardIsland.code?.[step.ask.mode] : undefined
    : runnerSteps ? cardIsland.learn
    : canSee || !!verdict?.correct || shown ? cardIsland.mission : cardIsland.locked;
  // The blocks drawn for a Blockly step: the runner's, the changed program once a change step's run is seen, else the step's.
  const shownBlocks = runnerSteps && runnerProgram ? runnerProgram.blocks : seenNow?.blocks || program?.blocks;
  const seeItRun = async () => {
    const run = step && seeProgram(programs, step, picked);
    const current = () => mounted.current && lessonRef.current === lesson.id && viewToken.current === token;
    if (!canSee || !run || !step || !program || !current() || pendingReplay.current === replayView) return;
    pendingReplay.current = replayView; setSeeingView(replayView); setReplayError(null);
    try {
      if (program.blocks) {
        // A change step runs its public program after the change, only after replay authorization.
        const run = programs[`${step.program}-changed`] ?? program;
        if (lesson.language === 'scratch') {
          if (island) {
            const { runProgram } = await import('./blocks/program.ts');
            if (!current()) return;
            const result = runProgram(JSON.stringify(run.blocks), '', 'scratch', true);
            if (result.kind !== 'ok' || result.traceCut || !result.steps?.length) throw new Error('Replay unavailable');
            setSeenAt(0); setSeenRun({ id: step.id, view: replayView, code: run.code, steps: result.steps, input: [], error: false, blocks: run.blocks, result });
          } else {
            const { runSprite, traceSprite } = await import('./blocks/sprite.ts');
            if (!current()) return;
            setSeenAt(0); setSeenRun({ id: step.id, view: replayView, code: run.code, steps: traceSprite(run.blocks!), input: [], error: false, stage: runSprite(run.blocks!), blocks: run.blocks });
          }
          return;
        }
        const { traceBlocks } = await import('./blocks/run.ts');
        if (!current()) return;
        setSeenAt(0); setSeenRun({ id: step.id, view: replayView, code: run.code, steps: traceBlocks(run.blocks!), input: [], error: false, blocks: run.blocks });
        return;
      }
      const { runPython } = await import('./pycode/runtime/client.ts');
      if (!current()) return;
      // A paper question about an expression's value runs its recorded print form, so the result shows (Relief 07:48 P1 2).
      const result = await runPython(run.code, (run.input ?? []).join('\n'), { trace: true });
      if (!current()) return;
      const stopped = result.kind === 'error' ? { line: result.line ?? null, text: result.line ? fill(t.errorAt, { n: result.line }) : t.errorPlain } : undefined;
      const steps = seenSteps(result.steps, !!stopped);
      if (steps?.length) { setSeenAt(0); setSeenRun({ id: step.id, view: replayView, code: run.code, steps, input: run.input ?? [], error: !!stopped, stopped }); }
      else setReplayError(replayView);
    } catch {
      if (current()) setReplayError(replayView);
    } finally {
      if (pendingReplay.current === replayView) pendingReplay.current = null;
      if (current()) setSeeingView(null);
    }
  };
  const islandReplay = runnerProgram?.blocks && runnerSteps
    ? { program: runnerProgram.blocks, steps: runnerSteps, input: runnerProgram.input, at: islandAt }
    : seenNow?.blocks ? { program: seenNow.blocks, steps: seenNow.steps, input: seenNow.input, result: seenNow.result, at: seenAt } : undefined;
  const replay = showBeat ? { code: runnerProgram!.code, steps: runnerSteps!, at: runnerAt, error: false } : isCode ? codeReplay : seenNow ? { code: seenNow.code, steps: seenNow.steps, at: seenAt, error: seenNow.error } : null;
  const actor = replay ? actorBeat(replay.code, replay.steps, replay.at, replay.error) : { kind: 'idle' as const };
  const line = replay ? { key: `${replay.at}:${actorKey(actor)}`, kind: actor.kind, actor: 'slime' in actor ? actor.slime ?? -1 : -1, ok: actor.kind === 'test' ? actor.ok : undefined, round: actor.round, value: (actor.kind === 'var' || actor.kind === 'error') && actor.name !== undefined && actor.value !== undefined ? signLabel(actor.name, actor.value) : undefined, alt: replay.at % 2 === 1 } : undefined;
  // Flat / Lite: a still pose per beat (watching, cheering, puzzled, speaking); the verdict's mood once the line is quiet.
  // A replay acts over the verdict and the lesson's glow to its last line (a final print speaks, an error stays puzzled:
  // Relief 08:37 P2 2); a quiet beat shows the verdict, and a finished step looked back at glows. The new look feeds the same
  // pose to the header and verdict Wun and the 3D meadow too (Student v2 P2); the old look keeps their own.
  const look = newLook();
  // Card 6 M3b, Guess to Practise: the step after Predict opens with Wun's answer to the guess, until the child picks.
  const guessStep = view > 0 && step && step.phase !== 'predict' && lesson.steps[view - 1].phase === 'predict' ? lesson.steps[view - 1] : undefined;
  // The first guess (Relief 27 Oct 12:42): Next on Predict waits for a right Check, so a saved answer is always right by now.
  const guess = guessStep && !past && !verdict && !ready && saved.answers[guessStep.id] ? !(saved.wrong[guessStep.id] ?? 0) : undefined;
  const flatMood = pyFriendState({ actor, replay: !!replay, replayEnd: !!replay && replay.at >= replay.steps.length - 1, verdict, wrong: isCode && step ? saved.wrong[step.id] ?? 0 : wrong, completed, past, shown, hinted, running: codeRunning, look, guess });
  // The verdict's slime stays the middle one: the round's pop comes from the line alone, one slime a round (Relief 06:28 P2 4).
  const meadowView = { count: 3, actor: 1, moods: [mood, mood, mood] as const, phase: verdict ? 'react' as const : 'idle' as const, ended: completed, cheer, won: completed, longCheer: true, line, friend: look ? MOOD_STATE[flatMood] : undefined };
  // I1 (the Owner 17 Oct 19:13): a code step runs the same meadow in the rail's game
  // panel when the rail is there and the screen is tall enough for it (CODE_SCENE, as pysteps.css); a short screen or a
  // phone keeps the small flat Wun badge so the editor keeps the height. A Blockly code step (Fix, Write) gets the same
  // meadow from CODE_SCENE too, at the top of its stage column (Owner 31 Oct 19:27); a Scratch code step keeps the badge,
  // its own stage takes the room (HKICO M5).
  const codeScene = useMedia(CODE_SCENE);
  // Q7 G1 (Owner 10 Nov 00:14): a registered HKICO Blockly or Python lesson whose island plays the trail shows Pong's desert
  // trail in this scene in place of Wun's meadow (TrailStage, presentation only). The meadow then never mounts, so a code
  // step's first run never waits for it.
  const trailIsland = (lesson.language === 'blockly' || lesson.language === 'python') && cardIsland?.game === 'trail' ? cardIsland : undefined;
  const trailPlace = trailIsland?.place ?? 'oasis';
  // P1: every HKICO lesson in the lesson flow has Pong's trail as its stage (a lesson's own island still names the place).
  const realPaper = hkicoPaperSlugs.has(lesson.id);
  const trail = !realPaper && (!!trailIsland || (isHkico && layout !== 'revise'));
  // A leg moves only after a verdict the pupil sees (Relief 01:09 N2; G1b, Relief 02:03 item 1: held by step id, so a late
  // code Check that ends while the pupil looks back waits too). The right verdict on screen counts as seen at once, so
  // Pong walks in the same frame. Arrival is the lesson complete: a passed round, or a finished lesson opened again.
  const rightSeen = trail && step && !prevView && verdict?.correct && !seenRight.has(step.id) ? new Set([...seenRight, step.id]) : seenRight;
  const trek = trail ? (fullTest ? trekState([], {}, false) : trekState(lesson.steps, saved.answers, roundPassed || (completed && finished), heldSteps(lesson.steps, saved.answers, rightSeen))) : undefined;
  // G1b (Relief 02:03 item 2): one gust per NEW wrong try on the step on screen (trek.ts nextGust); a reload or a return to
  // a step that was already wrong blows none. nextGust is idempotent for the same step and tries, so a repeated render
  // never blows twice.
  const tries = trail && step && verdict && !verdict.correct && !shown ? (isCode ? saved.wrong[step.id] ?? 0 : wrong) || 1 : 0;
  gustTrack.current = nextGust(gustTrack.current, step?.id, tries);
  const gust = gustTrack.current.n;
  // The right verdict seen stays seen when the pupil moves on (the verdict leaves the screen, the leg stays walked).
  useEffect(() => { if (rightSeen !== seenRight) setSeenRight(rightSeen); }, [rightSeen, seenRight]);
  const on3d = !trail && want3d && !failed && (isCode ? codeScene && blocks !== 'scratch' : roomy);
  // F1 review: the meadow unmounts on a short-screen code step; ready3d goes with it so going back shows flat Wun until it reloads.
  useEffect(() => { if (!on3d) setReady3d(false); }, [on3d]);
  // Q7 G2: on the trail the beats hang on Pong (his head for the print bubble, his paws for the box sign), once the trail has
  // told where he stands; the meadow keeps its own heads.
  const placedBeat = trek ? (trailAnchor ? trekLayout(trailAnchor) : undefined) : on3d && ready3d ? layout3d : undefined;
  // G2 item 5: on the lesson-flow stage (the same test as flowOn below) the sign has room, so it names the box whole.
  const beatLayout = placedBeat && !done && !!step && layout !== 'revise' ? { ...placedBeat, whole: true } : placedBeat;

  // A code step looked back at: how many tests its right Check passed.
  const cases = step ? shownDraft.answers[step.id]?.cases : undefined;
  const practice = Object.values(saved.answers).reduce((sum, each) => sum + (each.awarded ?? 0), 0);
  // A right challenge whose save did not finish (a reload after a failed save): it offers the save again (#2).
  const pendingPass = !past && !done && !completed && step?.phase === 'challenge' && !!saved.answers[step.id]?.correct && !verdict;
  // HKICO R1, the question nav: on the furthest question Next waits for it to be solved and says why; looking back it goes
  // as far as the furthest question reached (any in the last round), never past the first one not yet right in round 1.
  const nextLimit = prevView ? lesson.steps.length : at + 1;
  const front = !past && view >= at; const lastStep = view + 1 >= lesson.steps.length;
  // The Owner 30 Oct 20:23: on the last step of a finished lesson, the open tray also goes on to the next lesson.
  const lessonLink = !fullTest && completed && lastStep ? props.nextLesson : undefined;
  const navNext = front || view + 1 < nextLimit;
  const navOpen = fullTest ? !busy : front ? solved && !saving && !saveError : navNext && (frontier === -1 || view + 1 <= frontier);
  // REVISE (brief 3): the bar shows a reason of a few words beside a locked Next; Next is still described by the full one.
  const navReason = fullTest || !reviseBar ? undefined : !front ? (navNext && !navOpen ? t.nextLockedShort : undefined)
    : saving ? t.saving : saveError ? t.saveErrorShort : pendingPass ? t.saveErrorShort : blocked ? t.gatesFirstShort
    : solved ? undefined : markedText !== undefined ? t.pickMarkedShort : t.nextLockedShort;
  const navWhy = fullTest ? undefined : !front ? (navNext && !navOpen ? t.nextLocked : undefined)
    : saving ? t.saving : saveError ? t.saveError : pendingPass ? t.savePending : blocked ? (blocks ? t.gatesFirstBlocks : t.gatesFirst)
    : solved ? (lastStep ? t.finishOpen : shown ? t.nextShown : t.nextOpen) : markedText !== undefined ? markedLine : t.nextLocked;

  // The rescue (§4), from the 2nd wrong try on this step. Notes: the judged pick; on a tick-many step only the wrongly
  // ticked sentences the server names in its rescue (before that a wrong tick-many check shows no notes).
  const many = step?.ask.kind === 'choice' && !!step.ask.many;
  const stuck = !!verdict && !verdict.correct && wrong >= 2;
  const hintInPanel = !!verdict && !verdict.correct && !stuck && !past && !!step?.hint && step.ask.kind !== 'code';
  // The challenge's paid Hint 1 / Hint 2 ladder follows the same rule (Relief 23 Oct 12:51), also once stuck: it has no rescue copy.
  const ladderInPanel = !!verdict && !verdict.correct && !past && !isCode && step?.phase === 'challenge';
  // Card 6 M2: a challenge pass gets the large reaction, a step done before the small one.
  const reactSize = past ? 'small' : step?.phase === 'challenge' ? 'large' : undefined;
  // Looking back shows the hints already opened, never opens one (hint 2 would halve the round's points). A code challenge (M4)
  // has CodeTask's own hint and plan instead.
  const ladder = step?.phase === 'challenge' && !isCode && (!past || (review && hints > 0)) && (
    <details className="py-hints py-step-hint">
      <summary><Lightbulb size={18} strokeWidth={2.25} aria-hidden="true"/>{t.needHint}</summary>
      {!past && <button type="button" className="trace-btn" onClick={() => openHint(1)}>{t.hint1}</button>}
      {hints >= 1 && <HintBody hint={lesson.hints[0]} locale={locale}/>}
      {!past && <p className="trace-help">{t.hint2Warn}</p>}
      {!past && <button type="button" className="trace-btn" onClick={() => openHint(2)}>{t.hint2}</button>}
      {hints >= 2 && <HintBody hint={lesson.hints[1]} locale={locale}/>}
    </details>
  );
  const rescue = stuck ? verdict.rescue : undefined;
  const ticks = rescue && 'wrongIds' in rescue ? rescue : undefined;
  const lines = rescue && 'lines' in rescue ? rescue : undefined;
  // pick one / tile / program: a pointer back to the step's intro card.
  const pointer = !!intro && step?.ask.kind === 'choice' && !many;
  // Answered: a verdict on screen, an answer saved for this step (a wrong pick changed since), or a step looked back at.
  const order = !step || !orderWaits(step) || past || !!verdict || !!saved.answers[step.id];
  const notes = !verdict ? NO_NOTES : verdict.correct || !many ? picked : new Set(ticks?.wrongIds ?? []);
  // Round 2: on a one-pick step the judged card's note is the verdict's reason, in the strip, not under the card.
  const why = verdict && step?.ask.kind === 'choice' && !many ? step.ask.options.find(option => picked.has(option.id))?.note : undefined;
  // A Python lesson's right or not yet is the plain panel (the card 5 mock); its points go on the line under the reason.
  const plain = !blocks && !!verdict && !shownTone;
  const plainPoints = plain && verdict.correct && verdict.awarded > 0;
  // HKICO stage (the Owner 28 Oct 22:00 #4): step progression parity with CodeTask.
  // On non-code steps (choice/predict/learn/practise), provide a clear reason to VerdictTray so it renders
  // the data-plain retractable sidebar view (white card, friend avatar in speech bubble, next at foot).
  const stepReason = blocks && verdict
    ? (why ? (why[locale] ?? why.en) : (verdict.correct ? t.sayRight : ticks ? fill(t.rescueTicks, { x: ticks.right, y: ticks.wrongIds.length + ticks.missing }) : sayWrong))
    : undefined;
  // Wun's line in the scene column: what to do now, or how the check went.
  // A locked question that is not marked has no verdict, so Pong says it is locked instead of asking for Check.
  // Relief re-gate 19 Nov 22:15 D9: once the test is closed, the stage note and the How to check / Done when rows say so
  // too, so the child never reads "marked when you press Check" beside "no more answers can be marked".
  const stageNote = scored && closed ? t.test.closedStageNote : scored ? t.test.scoredStageNote : t.test.stageNote;
  // A closed test (42501) has no Check any more, so Pong says it is closed instead of asking for Check.
  const say = !step || isCode || done ? '' : shownTone ? t.sayShown : lockedNow?.correct === null ? t.test.sayLocked : scored && closed && !lockedNow ? t.test.closed :markedText !== undefined && !verdict ? markedLine : verdict ?(verdict.correct ? t.sayRight : sayWrong) : ready ? t.sayPicked : step.phase === 'challenge' ? t.sayHard
    : `${guess === undefined ? '' : `${guess ? t.sayGuessRight : t.sayGuessWrong} `}${step.ask.kind === 'console' ? t.sayType : t.sayPick}`;
  // The mark on the card (round 2): a one-pick card is right or wrong with the verdict; ticked cards are all right on a right
  // Check, and on a wrong one only those the server names in its rescue are marked (it never says which tick is wrong before).
  const judged = !verdict || !step || step.ask.kind !== 'choice' ? undefined
    : new Map([...(verdict.correct || !many ? picked : new Set(ticks?.wrongIds ?? []))].map(each => [each, verdict.correct ? 'right' as const : 'wrong' as const]));

  // The task text: in .py-top, or in the code step's Task tab when the rail is there (H1).
  // B1 (the 30 Oct lesson plan): a step with a task card shows it in place of the prompt; with the rail, a code step's card is
  // CodeTask's (over the blocks, its Done when the goal strip) and the Task tab keeps the whole prompt.
  const findLook = (look: PyLook): HTMLElement | null => (look === 'cards' ? taskRef.current
    : look === 'stage' || look === 'say' ? gameSlot ?? stepRef.current?.querySelector<HTMLElement>('.sprite-stage') ?? null
      : look === 'next' ? stepRef.current?.querySelector<HTMLElement>('.py-runner-controls') ?? null
        : ['.py-program', '.pc-editor', '.block-editor'].reduce<HTMLElement | null>((found, each) => found ?? stepRef.current?.querySelector<HTMLElement>(each) ?? null, null));
  const card = step?.task && !railTask && !rework ? step.task : undefined;
  // REWORK: the band says the task. A step with no task card has its prompt's first line there when it is short (the rest
  // stays a prompt in the work), else the band names the step's kind and the whole prompt stays in the work.
  const promptLines = step ? step.prompt[locale].split('\n') : [];
  const bandLine = rework && step && !step.task && promptLines[0]!.trim().length <= 72 ? promptLines[0]!.trim() : undefined;
  const workPrompt = !rework ? step?.prompt[locale] : step?.task ? undefined : bandLine !== undefined ? promptLines.slice(1).join('\n').trim() || undefined : step?.prompt[locale];
  // REWORK + master mix (Relief 31 Oct 07:02 must 2-3): a block lesson's card is its own section over the work, always open,
  // the lesson's topic first and each step ticked once done; a fix step's goal line joins its Done when (goalSlot).
  const cardOwn = rework && !!blocks;
  // REWORK REVISE must 4 (Relief 31 Oct 09:04): a Python pick or typed step reads as a block lesson's does, the task card over
  // the work and the action row (Check, Next) under it, not in the card row top right. A Python code step keeps its bar.
  const cardSplit = cardOwn || (rework && !isCode);
  const lessonBand = rework && step && <LessonBand key={`${step.id}-${review}`} locale={locale} t={t} task={step.task} chip={step.task?.chip[locale] ?? t.phase[step.phase]}
    goal={bandLine ?? t.phase[step.phase]} goalId={workPrompt === undefined || bandLine !== undefined ? `${id}-prompt` : undefined} find={findLook}
    topic={cardOwn ? lesson.title : undefined} onGoalSlot={cardOwn && isCode ? setGoalSlot : undefined}
    progress={{ code: isCode, ran: ranIds.has(step.id), ready: !!ready, passed: solved || pendingPass || (past && !again) }}/>;

  // The five-part task card (P5 inside P1): do, have, done when, check, learn. Every word comes from the lesson or from copy.ts.
  // Relief 14 Nov P1 #1: a code step that has passed has no Check button left, so its How to check says it is done.
  const codeDone = !!step && step.ask.kind === 'code' && (solved || pendingPass || (past && !again));
  const contract = useMemo(() => {
    if (!step) return { do: '', have: '', doneWhen: '', check: '', learn: '' };
    const f = t.flow; const name = learner || f.learner;
    const kind = step.ask.kind;
    // Relief 14 Nov P1 re-gate #4: a [Button] in these lines reads as the button really reads on this screen, in plain words
    // like How to check ("pressed Check my answer", not "pressed [Check]"); the numbered steps show it as a chip instead.
    const buttons: Record<string, string> = { [t.check]: kind === 'code' ? f.checkCode2 : f.checkAnswer, [t.runCode]: f.runCode, [t.forward]: f.nextLine };
    const own = (text?: string) => text?.replace(/\{learner\}/g, name).replace(/\[([^\]]+)\]/g, (_, key: string) => buttons[key] ?? key);
    const have = fullTest ? t.test.have : kind === 'code' ? f.haveCode : kind === 'console' ? f.haveType : step.runner ? f.haveRunner : f.haveChoice;
    const check = scored && closed ? t.test.closedCheck : scored ? t.test.scoredCheck : step.assessment === 'withheld' ? t.test.heldCheck : kind === 'code' ? (codeDone ? f.checkDone : f.checkCode) : kind === 'console' ? f.checkType : f.checkChoice;
    const task = step.task;
    if (task) return { do: own(task.goal[locale]) ?? f.doFallback, have, doneWhen: scored && closed ? t.test.closedDoneWhen : scored ? t.test.scoredDoneWhen : fullTest ? t.test.doneWhen : own(task.done?.[locale]) ?? f.doneFallback, check, learn: task.why[locale] ?? f.learnFallback };
    const lines = (step.prompt[locale] || step.prompt.en || '').split('\n').filter(Boolean);
    if (lines.length >= 5) return { do: own(lines[0])!, have: own(lines[1])!, doneWhen: own(lines[2])!, check: own(lines[3])!, learn: own(lines[4])! };
    return { do: own(lines[0]) ?? f.doFallback, have, doneWhen: f.doneFallback, check, learn: f.learnFallback };
  }, [step, locale, learner, t, codeDone, fullTest, scored, closed]);

  const taskText = step && <>
    {/* A scored test marks a withheld question on the server, so it never says "answers are not marked". */}
    {step.assessment === 'withheld' && !scored && <p role="note">{t.assessmentWithheld}</p>}
    {layout === 'revise' && <>{step.media && <QuestionMedia media={step.media} locale={locale}/>} {step.additionalMedia?.map(media => <QuestionMedia key={media.src} media={media} locale={locale}/>)}</>}
    {card ? <TaskCard key={`${step.id}-${review}`} task={card} locale={locale} t={t} folded={layout !== 'revise' && (past || !!verdict || (saved.wrong[step.id] ?? 0) > 0 || ranIds.has(step.id))} find={findLook} reveal={revealLook} goalId={`${id}-prompt`}/>
      : workPrompt !== undefined && <p className="py-prompt" id={rework && bandLine !== undefined ? `${id}-prompt-more` : `${id}-prompt`}><Prose text={keepMai(workPrompt)}/></p>}
    {step.source && !fullTest && <p className="py-source trace-help"><span>{step.source[locale]}</span>{step.phase === 'challenge' && <span className="py-hard"><Star size={16} strokeWidth={2.25} aria-hidden="true"/>{t.hardest}</span>}</p>}
  </>;
  // H1 P3 (Relief 16:50): on a wide code step the Welcome back line, the intro card and its reopen link open the Task tab,
  // so the rail reads Wun and the boxes, the step heading, the tab strip, then the open tab, all in view on a first visit.
  const welcomeBox = welcome && view === at && !prevView && step && <p className="py-past" data-welcome role="note"><span>{fill(t.welcomeBack, { step: t.phase[step.phase] })}</span><button type="button" className="trace-btn" onClick={() => show(0, false)}>{t.startOver}</button>{goToSteps.map(goTo)}</p>;
  const introCard = introFull && step && <IntroCard key={`${step.id}-${intro.id}`} intro={intro} locale={locale} t={t} focus={reopen} onDone={() => { markSeen(intro.id); setReopen(false); }}/>;
  const introAgain = intro && !introFull && !introLine && <button type="button" className="trace-btn py-intro-again" onClick={() => setReopen(true)}><span>{t.introAgain}</span></button>;
  // A choice or typed step's Try again / Check: in the actions row, or (REVISE) directly left of Next in the question nav.
  const checkControls = step && step.assessment !== 'withheld' && <>
    {verdict && !verdict.correct && !pendingPass && !isCode && (!past || again) && <button type="button" className="trace-btn primary" disabled={busy} onClick={() => { setVerdict(null); setProblem(''); taskRef.current?.focus(); }}>{t.tryAgain}</button>}
    {!verdict && !pendingPass && !isCode && (!past || again) && <>
      <button type="button" className="trace-btn primary" disabled={!ready || busy} aria-describedby={!ready ? `${id}-why` : undefined} onClick={() => void check()}>{busy ? t.checking : t.check}</button>
      {!ready && <span id={`${id}-why`} className={reviseBar && !rework ? 'py-check-why trace-sr' : 'py-check-why'}>{step.ask.kind === 'console' ? t.checkWhyType : t.checkWhyPick}</span>}
    </>}
  </>;
  // REVISE: once the step is right (or looked back at) the Check's place reads a quiet Checked, so Next never moves.
  const checked = reviseBar && (solved || pendingPass || !!verdict?.correct || (past && !again));
  // The action bar (a block lesson's, in REWORK, without the task: that is the card's).
  const actionBar = !done && step && <div ref={setBar} className={rework ? 'py-bar lesson-band' : 'py-bar'}><h2 className="trace-sr">{t.barTitle}</h2>{!cardSplit && lessonBand}<div className="py-bar-task" ref={setTaskBar}/><div className="py-bar-step" ref={setStepBar}/></div>;
  const introLineBox = intro && <p className="py-intro-line"><span>{intro.title[locale]}</span><button type="button" className="trace-btn" onClick={() => setReopen(true)}><span>{t.introOpen}</span></button></p>;
  // REWORK must 1 (Relief 31 Oct 08:36): on a block code step the intro's reopen button is the card's, so the blocks start
  // right under the card (no row over the field for it).
  const cardIntro = cardOwn && isCode;

  // P1 lesson flow (the Owner's 13 Nov GO, 20 Nov BASE template): every lesson in the step player
  // (HKICO, POSN Python) uses the 3-zone flow with one main dock button under the default REWORK layout.
  const flowOn = !done && !!step && layout !== 'revise';
  // A finished full test keeps the flow's top stepper and the test look, so its score page is the new design, not the old map page.
  const testDone = done && fullTest && layout !== 'revise';
  const f = t.flow;
  useLessonFlowMark(flowOn, layout);
  const isPromptBoilerplate = (line: string) =>
    /^(you['’]ll learn:|สิ่งที่จะได้เรียนรู้:|you['’]re done when|เสร็จเมื่อ|press ['’]check['’]|กด ['’]ตรวจคำตอบ['’]|you have |you’ve |บนจอมี|ในหน้านี้มี|สิ่งที่มีให้)/i.test(line.trim());
  const flowLines = step && !step.task
    ? (step.prompt[locale] || step.prompt.en || '').split('\n').filter(Boolean).filter(l => !isPromptBoilerplate(l))
    : [];
  const promptRest = flowLines.length > 1 ? flowLines.slice(1).join('\n') : undefined;
  const codePassed = review ? !again : !!verdict?.correct || pendingPass;
  const statusId = `${id}-dock-status`;
  // Nothing left to do on this step: go on, or back to where the learner was, or back a step.
  const onward = navNext ? 'next' : review ? 'now' : view > 0 ? 'back' : 'none';
  const mainKind = !flowOn ? 'none'
    : fullTest ? 'next'
    : step.assessment === 'withheld' ? 'none'
    : isCode ? (saveError || pendingPass ? 'save' : codePassed ? onward : 'none')
    : past && !again ? onward
    : saveError || pendingPass ? 'save'
    : solved || verdict?.correct ? 'next'
    : verdict ? 'change'
    : !runnerDone ? 'line'
    : 'check';
  // Check is never greyed out: with no answer yet it leads to the answer, and the line beside it says what to do first.
  const mainButton = mainKind === 'next' ? <DockButton main buttonRef={mainRef} data-testid="hkico-next-task" aria-disabled={!navOpen || undefined} aria-describedby={!navOpen && navWhy ? statusId : undefined} onClick={navOpen ? nextStep : undefined} icon={navOpen ? undefined : <Lock size={20} strokeWidth={2.25}/>} iconEnd={navOpen ? <ChevronRight size={20} strokeWidth={2.25}/> : undefined}>{fullTest ? (lastStep ? (scored && !roundDone ? (practiceOnly ? t.test.saveAll : t.test.markAll) : t.test.summary) : t.test.next) : lastStep ? f.finish : f.nextStep}</DockButton>
    : mainKind === 'save' ? <DockButton main aria-disabled={saving || undefined} aria-describedby={statusId} onClick={() => { if (!saving) void pass(saved, attempts); }} icon={<RotateCcw size={20} strokeWidth={2.25}/>}>{f.saveAgain}</DockButton>
    : mainKind === 'now' ? <DockButton main onClick={() => show(at, false)}>{t.backToNow}</DockButton>
    : mainKind === 'back' ? <DockButton main onClick={() => show(view - 1)} icon={<ChevronLeft size={20} strokeWidth={2.25}/>}>{f.backStep}</DockButton>
    : mainKind === 'change' ? <DockButton main onClick={() => { setVerdict(null); setProblem(''); taskRef.current?.focus(); }}>{f.changeAnswer}</DockButton>
    : mainKind === 'line' ? <DockButton main onClick={() => runnerRef.current?.next()}>{f.nextLine}</DockButton>
    : mainKind === 'check' ? <DockButton main data-testid="question-check" aria-disabled={busy || undefined} aria-describedby={!ready ? statusId : undefined} onClick={() => { if (busy) return; if (!ready) { taskRef.current?.focus(); return; } void check(); }}>{busy ? t.checking : f.checkAnswer}</DockButton>
    : null;
  const dockSide = flowOn && step ? <>
    {scored && !frozen && !closed && <DockButton data-testid="question-check" aria-disabled={!ready || busy || undefined} aria-describedby={!ready ? statusId : undefined} onClick={() => { if (ready && !busy) void check(); }}>{busy ? t.checking : t.test.checkShort}</DockButton>}
    {fullTest && !scored && step.assessment !== 'withheld' && !verdict?.correct && <DockButton data-testid="question-check" aria-disabled={!ready || busy || undefined} onClick={() => { if (ready && !busy) void check(); }}>{busy ? t.checking : f.checkAnswer}</DockButton>}
    {view > 0 && mainKind !== 'back' && <DockButton aria-disabled={busy || undefined} onClick={() => { if (!busy) show(view - 1); }} icon={<ChevronLeft size={20} strokeWidth={2.25}/>}>{f.backStep}</DockButton>}
    {/* Focus toggle (C2 T4, Owner 20 Nov): hides the game zone, content fills the page, clear way back. */}
    <FocusToggle focused={focused} onToggle={() => setFocused(f => !f)} focusLabel={f.focus} showGameLabel={f.showGame}
      focusIcon={<EyeOff size={18} strokeWidth={2.25}/>} showGameIcon={<Eye size={18} strokeWidth={2.25}/>}/>
    {review && !again && shownDraft.answers[step.id] && <DockButton onClick={answerAgain}>{t.answerAgain}</DockButton>}
    {!fullTest && step.assessment !== 'withheld' && !verdict?.correct && !shown && !isCode && !past && wrong >= 3 && canShow(step.phase) && props.onRevealStep && <DockButton aria-disabled={busy || undefined} onClick={() => { if (!busy) void showMe(); }}>{t.showMe}</DockButton>}
  </> : undefined;
  // Scored tests: a checked question says right or wrong and that it is locked; an unchecked one says pick, then check.
  // One span per line: inside the inline-flex mark, loose Thai phrase runs would each become a flex item and never wrap.
  const scoredLine = (text: string) => <span className="py-test-line">{locale === 'th' ? <Phrases text={text}/> : text}</span>;
  // One chip per question: the score page's marks, and (Owner 19 Nov ~12:45 "Test overview in Pong's panel") the overview
  // under Pong on a wide screen while the test is open. A chip only says what is already locked; nothing before its lock.
  const lockedMark = (i: number) => {
    const lock = locked.get(i + 1);
    if (unmarked.has(i + 1) || lock?.correct === null) return 'unmarked';
    if (lock) return lock.correct ? 'right' : 'wrong';
    return undefined;
  };
  const markChips = (state: TestState, overview = false) => <ol className="py-test-marks" data-overview={overview || undefined} aria-label={overview ? t.test.overviewLabel : t.test.marksLabel}>{lesson.steps.map((each, i) => {
    const mark = lockedMark(i) ?? (state.finished ? 'blank' : 'open');
    const said = mark === 'right' ? t.test.right : mark === 'wrong' ? t.test.wrong : mark === 'blank' ? t.test.blank : mark === 'unmarked' ? t.test.unmarkedMark : t.test.notChecked;
    const here = overview && i === view;
    return <li key={each.id} data-mark={mark} data-here={here || undefined}><button type="button" className="trace-btn" aria-current={here ? 'step' : undefined} aria-label={fill(t.test.markSay, { n: i + 1, mark: said })} onClick={() => show(i, false)}>
      {mark === 'right' ? <CheckMark size={18} strokeWidth={2.25} aria-hidden="true"/> : mark === 'wrong' ? <X size={18} strokeWidth={2.25} aria-hidden="true"/> : mark === 'blank' ? <Minus size={18} strokeWidth={2.25} aria-hidden="true"/> : mark === 'unmarked' ? <CircleSlash size={18} strokeWidth={2.25} aria-hidden="true"/> : <CircleDashed size={18} strokeWidth={2.25} aria-hidden="true"/>}
      <span>{fill(overview ? t.test.short : t.test.question, { n: i + 1 })}</span>{mark === 'unmarked' && <span className="py-test-chip-note">{t.test.unmarkedShort}</span>}
    </button></li>;
  })}</ol>;
  const dockStatus = !flowOn || !step ? undefined
    : realPaper && practiceOnly && !problem && !closed ? <span className="py-test-mark" data-mark="unmarked"><CircleSlash size={18} strokeWidth={2.25} aria-hidden="true"/>{scoredLine(locale === 'th' ? (lockedNow ? 'บันทึกแล้ว' : 'ไม่คิดคะแนน') : (lockedNow ? 'Saved' : 'Not scored'))}</span>
    : scored ? (lockedNow ? <span className="py-test-mark" data-mark={lockedNow.correct === null ? 'unmarked' : lockedNow.correct ? 'right' : 'wrong'}>{lockedNow.correct === null ? <CircleSlash size={18} strokeWidth={2.25} aria-hidden="true"/> : lockedNow.correct ? <CheckMark size={18} strokeWidth={2.25} aria-hidden="true"/> : <X size={18} strokeWidth={2.25} aria-hidden="true"/>}{scoredLine(lockedNow.correct === null ? t.test.unmarked : lockedNow.correct ? t.test.right : t.test.wrong)}</span>
      : closed ? <span className="py-test-mark" data-mark="closed" role="alert"><Lock size={18} strokeWidth={2.25} aria-hidden="true"/>{scoredLine(t.test.closed)}</span>
      : problem ? scoredLine(problem) : roundDone ? scoredLine(t.test.blank) : scoredLine(t.test.lockHint))
    : step.assessment === 'withheld' ? (locale === 'th' ? <Phrases text={t.assessmentWithheldDock}/> : t.assessmentWithheldDock)
    : !front ? navWhy
    : saving || saveError || pendingPass || blocked || solved ? navWhy
    : isCode || verdict ? undefined
    : markedText !== undefined ? <>{markedLine}{shownAward > 0 && <> · {fill(t.shownPoints, { n: shownAward })}</>}</>
    : !runnerDone ? f.runLines
    : !ready ? (step.ask.kind === 'console' ? t.checkWhyType : t.checkWhyPick)
    : undefined;
  // While the task card is scrolled away (a code step's editor is long) the dock keeps the task in view. The card itself is
  // what a screen reader reads, so this copy is hidden from it.
  const [briefAway, setBriefAway] = useState(false);
  useEffect(() => {
    const root = playerRef.current;
    const brief = flowOn && !done ? root?.querySelector<HTMLElement>('.lf-brief') : null;
    // No layout engine (unit tests): the card counts as in view, as before.
    if (!root || !brief || typeof IntersectionObserver === 'undefined') { setBriefAway(false); return; }
    // The task is in view when its words show whole (up to 96 px of them): inside every box that clips them, inside the
    // screen, above the zone's "More below" button, and under 1280 above the dock, which sits over the page's foot there
    // (P1 self-score 14 Nov: at 375 TH Guess only the card's top edge peeked out behind the dock; at 1440 Guess the card's
    // label showed but the task itself sat under "More below", and the dock showed no task). Showing the task only makes
    // the dock taller and the zone shorter, so it never flickers.
    const task = brief.querySelector<HTMLElement>(`[id="${id}-prompt"]`) ?? brief;
    const scroller = brief.closest<HTMLElement>('.kit-zone-scroll');
    let frame = 0;
    const check = () => {
      frame = 0;
      const box = task.getBoundingClientRect();
      let top = Math.max(box.top, 0), bottom = Math.min(box.bottom, window.innerHeight);
      for (let el = task.parentElement; el && el !== document.body; el = el.parentElement) {
        const { overflowY } = getComputedStyle(el);
        if (overflowY === 'visible') continue;
        const clip = el.getBoundingClientRect(); top = Math.max(top, clip.top); bottom = Math.min(bottom, clip.bottom);
      }
      const more = scroller?.querySelector<HTMLElement>(':scope > .kit-zone-more');
      if (more && !more.hidden) bottom = Math.min(bottom, more.getBoundingClientRect().top);
      const dock = root.querySelector<HTMLElement>('.lf-dock');
      if (dock && window.matchMedia?.('(max-width: 1279px)').matches) bottom = Math.min(bottom, dock.getBoundingClientRect().top);
      setBriefAway(bottom - top < Math.min(box.height, 96) - 2);
    };
    const soon = () => { if (!frame) frame = requestAnimationFrame(check); };
    check();
    window.addEventListener('scroll', soon, { capture: true, passive: true });
    window.addEventListener('resize', soon);
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(soon);
    sizes?.observe(root);
    // "More below" comes and goes without a scroll or a resize (the zone measures itself after this runs).
    const cue = typeof MutationObserver === 'undefined' || !scroller ? null : new MutationObserver(soon);
    cue?.observe(scroller!, { attributes: true, attributeFilter: ['data-more'] });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', soon, { capture: true }); window.removeEventListener('resize', soon); sizes?.disconnect(); cue?.disconnect(); };
  }, [flowOn, done, view, id]);
  const dockTask = flowOn && step && briefAway && !dockStatus ? <span className="lf-dock-task" aria-hidden="true"><strong>{f.do}</strong> <Prose text={keepMai(contract.do)}/></span> : undefined;
  // When Next opens on the step on screen it takes the focus, so Enter goes on (a new step puts the focus on its heading).
  const nextReady = flowOn && front && solved && navOpen && mainKind === 'next';
  const wasReady = useRef({ view, ready: nextReady });
  useEffect(() => {
    const was = wasReady.current; wasReady.current = { view, ready: nextReady };
    if (nextReady && !was.ready && was.view === view) mainRef.current?.focus({ preventScroll: true });
  }, [nextReady, view]);
  // On a phone the result sits under the answer: bring it into view when a check gives one (the dock stays clear of it,
  // lessonFlow.css). A step opened with its old result already there stays at its top.
  const lastResult = useRef({ view, verdict });
  useEffect(() => {
    const was = lastResult.current; lastResult.current = { view, verdict };
    if (flowOn && verdict && verdict !== was.verdict && was.view === view) verdictRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [flowOn, verdict, view]);
  const [traceFoot, setTraceFoot] = useState<HTMLDivElement | null>(null);
  const pinWide = useMedia(PIN_ANSWER);
  // Owner 19 Nov 11:55 ("Open Try it under the picture"): on a wide, tall screen the full test's free block playground
  // sits open under the question picture and fills the reference zone (at 1920x1080 it was over half empty).
  const tryInline = useMedia(TRY_INLINE);
  // D2b (Relief 19 Nov 18:07): the inline Try it's Run row goes in the reference zone's foot, so it is in view at first paint.
  const [tryFoot, setTryFoot] = useState<HTMLDivElement | null>(null);
  const tryHere = fullTest && tryInline && (lesson.language === 'scratch' || lesson.language === 'blockly');
  // P1 rebuild (mock/t1-lesson.png, t1-lesson-phone.png): the step in three zones. Trace = the program and its line-by-line
  // run (a code step: the child's own editor), the controls at the zone's foot; Task = the step, the five-part card, the
  // answer and the dock with the one main button; Stage = Pong's scene with the result and Next lesson under it.
  const traceAtLine = runnerSteps && runnerProgram ? fill(f.traceAt, { n: islandAt + 1, total: runnerSteps.length })
    : seenNow ? fill(f.traceAt, { n: seenAt + 1, total: seenNow.steps.length }) : undefined;
  const traceRuns = !!(runnerSteps && runnerProgram) || !!seenNow;
  const flowProgram = flowOn && step && ((runnerSteps && runnerProgram) || program) ? (
    <div className="py-program lf-program" tabIndex={0} role="region" aria-label={t.code}>
      {shownBlocks && <Suspense fallback={null}><BlockView program={shownBlocks} look={lesson.language === 'scratch' ? 'scratch' : 'blockly'} label={t.code} zoom zoomLabels={{ zoom: f.zoom, close: f.zoomClose }}/>{!island && seenNow?.stage && <SpriteStage run={seenNow.stage} label={t.stage} world={worldOf(lesson.id)} locale={locale}/>}</Suspense>}
      {runnerSteps && runnerProgram ? <><LineRunner key={runnerKey} handle={runnerRef} quiet startAtEnd={past} startAt={runnerAt} code={runnerProgram.code} steps={runnerSteps} input={runnerProgram.input} t={t} onStep={next => { setRunnerAt(next); setRunnerFrame({ runner: runnerKey, at: next }); setProblem(''); }} runAll guess kit={{ controls: traceFoot }}/>{order && !shownBlocks && <OrderLines code={runnerProgram.code} t={t}/>}</>
        : program && <>{seenNow ? <LineRunner key={`seen-${step.id}`} code={seenNow.code} steps={seenNow.steps} input={seenNow.input} t={t} onStep={setSeenAt} autoPlay runAll error={seenNow.stopped} kit={{ controls: traceFoot }}/> : !shownBlocks && <CodeBlock code={program.code} label={t.code} zoom zoomLabels={{ zoom: f.zoom, close: f.zoomClose }}/>}{canSee && !seenNow && <button type="button" className="trace-btn py-see-run" aria-disabled={seeing || undefined} onClick={() => void seeItRun()}>{t.seeItRun}</button>}{canSee && !seenNow && <div className="lf-trace-wait"><p className="lf-trace-wait-say"><Play size={24} strokeWidth={2.25} aria-hidden="true"/><span>{fill(f.traceWait, { button: t.seeItRun })}</span></p><div className="lf-trace-preview"><VariableWatch title={t.boxes} vars={[]} empty={t.boxesEmpty}/><div className="py-output"><h3>{t.output}</h3><pre translate="no" lang="en" dir="ltr">{t.noOutput}</pre></div></div></div>}{order && !shownBlocks && <OrderLines code={program.code} t={t}/>}{program.input?.length ? <p className="py-tape-line">{t.input}: {program.input.map((value, i) => <kbd key={i} translate="no" lang="en">{value}</kbd>)}</p> : null}</>}
    </div>
  ) : null;
  const flowCode = flowOn && step && step.assessment !== 'withheld' && step.ask.kind === 'code' ? (
    <div className="lf-answer lf-code">
      {prevView ? (lesson.language === 'python' ? <CodeBlock code={shownDraft.code[step.id] ?? step.ask.starter} label={t.code}/>
        : <Suspense fallback={null}>{savedBlocks(shownDraft.code[step.id] ?? step.ask.starter) && <BlockView program={savedBlocks(shownDraft.code[step.id] ?? step.ask.starter)!} look={lesson.language} label={t.code}/>}</Suspense>)
        : <TaskBoundary fallback={<p role="alert">{t.taskUnavailable}</p>}>
          <Suspense fallback={<Skeleton shape="code" lines={8} label={t.loadingTask}/>}>
            <StepTask key={`${step.id}-${review}-${again}`} id={`${id}-${step.id}`} stepId={step.id} ask={step.ask} locale={locale} t={t} learner={learner}
              code={again && againCode !== null ? againCode : saved.code[step.id] ?? step.ask.starter} last={saved.last[step.id]}
              onCode={value => (again ? setAgainCode(value) : persist(latest => { const { [step.id]: _ran, ...last } = latest.last; return { ...latest, code: { ...latest.code, [step.id]: value }, last }; }))}
              onRun={(summary: DraftLast) => { if (!summary.starter) { setWelcome(false); if (!ranIds.has(step.id)) setRanIds(ids => new Set(ids).add(step.id)); } if (!again) persist(latest => ({ ...latest, last: { ...latest.last, [step.id]: summary } })); }}
              wrong={review ? 0 : saved.wrong[step.id] ?? 0} passed={review ? !again : !!verdict?.correct || pendingPass} canShow={!past && canShow(step.phase)} nudge={step.nudge} passNote={step.passNote} hint={step.hint}
              rail={!blocks ? rail : null} game={gameSlot} bar={taskBar} beat={beatSlot} beatLayout={beatLayout} holdAutoRun={on3d && !ready3d && !holdOver} onReplayStep={setCodeReplay} onRunning={onCodeRunning} onHintOpen={() => setHinted(true)} react={reactSize} onCaseInputs={props.onCaseInputs} onCheckCases={props.onCheckCases} onRevealStep={props.onRevealStep} onChecked={result => codeChecked(result, step, past, token)} onShown={codeShown} chip={step.task?.chip[locale] ?? t.phase[step.phase]} flow={{ run: f.runCode, check: f.checkCode2, result: resultSlot, replay: traceFoot }}/>
          </Suspense>
        </TaskBoundary>}
    </div>
  ) : null;
  const flowMedia = step && (step.media || step.additionalMedia?.length) ? <>
    {step.media && <QuestionMedia media={step.media} locale={locale}/>}
    {step.additionalMedia?.map(media => <QuestionMedia key={media.src} media={media} locale={locale}/>)}
  </> : null;
  // R4 (Relief 18 Nov 12:48): a Thai brief line wraps only between its phrases, never inside a word.
  const briefText = (text: string) => (locale === 'th' ? <Phrases text={text}/> : text);
  const traceZone = flowOn && step && (flowProgram || flowCode || flowMedia || fullTest) ? (
    <ZonePanel id={`${id}-trace`} title={fullTest ? t.test.reference : flowCode && !flowProgram ? f.codeZone : f.traceZone} icon={<CodeXml size={20} strokeWidth={2.25}/>} meta={traceAtLine} more={f.moreBelow}
      footer={traceRuns || flowCode ? <div ref={setTraceFoot} className="lf-trace-foot"/> : tryHere ? <div ref={setTryFoot} className="py-test-try-foot"/> : undefined}>
      {flowMedia}
      {/* R3 (Relief 18 Nov 12:48): a question with no picture shows a centred empty state that fills the zone, not one line
          over an empty column. */}
      {fullTest && !flowMedia && <div className="py-test-empty"><ImageOff size={32} strokeWidth={2.25} aria-hidden="true"/><p>{locale === 'th' ? <Phrases text={t.test.noImage}/> : t.test.noImage}</p></div>}
      {fullTest && (lesson.language === 'scratch' || lesson.language === 'blockly') && <div className="py-test-try" data-testid="test-try">
        <p>{locale === 'th' ? <Phrases text={t.test.tryIt}/> : t.test.tryIt}</p>
        <Suspense fallback={null}><BlockSandbox code="{}" locale={locale} look={lesson.language} inline={tryInline} headSlot={tryHere ? tryFoot : null}/></Suspense>
      </div>}
      {flowProgram}
      {flowCode}
      {/* T1 sweep 2 (Relief 20 Nov 02:11): a block lesson's program is short, so from 1280 (zones side by side) the lesson's
          story reads under it here, filling the trace zone and leaving the task zone its question (pysteps.css). */}
      {blocks && view === 0 && lesson.story[locale] && !fullTest && <p className="lf-story lf-story-side"><Prose text={keepMai(lesson.story[locale])}/></p>}
      {/* Item 2 (Relief 02:11): the camp board's card says how to read these blocks, so from 1280 it reads here, under them,
          and the task zone keeps its question without an inner scroll (the copy in the answer is hidden then, lessonFlow.css). */}
      {sideIsland && cardIsland && step && <section className="hkico-island hkico-island-card lf-island-side" aria-labelledby={`${id}-island-side-${step.id}`} data-mechanic={cardIsland.mechanic}>
        <h3 id={`${id}-island-side-${step.id}`}>{cardIsland.title[locale]}</h3>
        {cardLine && <p>{cardLine[locale]}</p>}
      </section>}
    </ZonePanel>
  ) : null;
  // D4 (Relief 18 Nov 11:27): a full test's question is long and bilingual, so its choices flow under it instead of
  // pinning to the zone's foot, where at 1366x768 they left the question no room at all (only "More below" showed).
  const pinAnswer = pinWide && !!step && step.ask.kind !== 'code' && !fullTest;
  const flowAnswer = flowOn && step ? (
    <div className="lf-answer" ref={taskRef} tabIndex={-1}>
      {cardIsland && <section className={`hkico-island hkico-island-${step.ask.kind === 'code' ? 'code' : 'card'}`} aria-labelledby={`${id}-island-${step.id}`} data-mechanic={cardIsland.mechanic} data-side={sideIsland ? '' : undefined}>
        <h3 id={`${id}-island-${step.id}`}>{cardIsland.title[locale]}</h3>
        {cardLine && <p>{cardLine[locale]}</p>}
      </section>}
      {remind && <p className="py-remind" role="note"><span>{t.remind}</span><button type="button" className="trace-btn" onClick={() => markSeen('R')}>{t.introDone}</button></p>}
      {isCode && past && cases && <p className="py-review-cases">{fill(t.reviewCases, { x: cases.passed, y: cases.total })}</p>}
      {isCode && prevView && (shownDraft.answers[step.id]?.awarded ?? 0) > 0 && <p className="py-review-cases">{fill(t.pointsPrev, { n: shownDraft.answers[step.id]!.awarded })}</p>}
      {step.ask.kind === 'choice'
        ? <ChoiceCard id={`${id}-${step.id}`} ask={step.ask} picked={picked} onPick={pickAnswer} notes={why ? NO_NOTES : notes} locale={locale} t={t} disabled={busy || frozen || (!fullTest && (!!verdict?.correct || pendingPass || (past && !again)))} order={order} judged={judged} marked={marked} test={fullTest} letterOnce={hkicoPaperSlugs.has(lesson.id)}/>
        : step.ask.kind === 'console' && <>{markedText !== undefined && <div className="py-marked-lines"><h3>{t.shownTab}</h3><pre translate="no" lang="en" dir="ltr">{markedText}</pre></div>}<OutputConsole id={`${id}-${step.id}`} value={typed} onChange={value => { setTyped(value); setVerdict(null); }} t={t} disabled={busy || !!verdict?.correct || (past && !again)}/></>}
      {blocks && !isCode && !past && !stuck && step.hint && !hintInPanel && <details className="py-step-hint"><summary><Lightbulb size={18} strokeWidth={2.25} aria-hidden="true"/>{t.needHint}</summary><HintBody hint={step.hint} locale={locale}/></details>}
      {!isCode && past && !stuck && step.hint && <details className="py-hints"><summary>{t.stepHint}</summary><HintBody hint={step.hint} locale={locale}/></details>}
      {again && <p className="py-again-note">{t.againNote}</p>}
      {blocked && !past && <p className="py-past" role="note" data-gates><span>{blocks ? t.gatesFirstBlocks : t.gatesFirst}</span>{openGates(saved.answers).map(each => goTo(lesson.steps.indexOf(each)))}</p>}
    </div>
  ) : null;
  const heldNote = step?.assessment === 'withheld' && !scored && <p className="py-past" role="note" data-round="held"><span>{briefText(t.assessmentWithheld)}</span></p>;
  const taskZone = flowOn && step ? (
    <ZonePanel id={`${id}-task`} title={f.taskZone} icon={<ClipboardList size={20} strokeWidth={2.25}/>} more={f.moreBelow}
      footer={<>
        {pinAnswer && <div className="lf-answer-pin">{flowAnswer}</div>}
        <ActionDock label={f.dock} statusId={statusId} side={dockSide} status={dockStatus ?? dockTask}>
          {isCode && <div className="py-bar-task" ref={setTaskBar}/>}
          {mainButton}
        </ActionDock>
      </>}>
      <section ref={stepRef} className="lf-step-body" aria-labelledby={`${id}-step`} data-parts-side={sideIsland ? '' : undefined}>
        {/* The heading names the step as its dot in the lesson bar does (P1: "Predict" under a "Guess" dot), and a guess says
            it earns no points on the count line, as the old player did, not as a loose line under the story. */}
        {/* R1 (Relief 18 Nov 12:48): a full test names its question number once, in the heading ("Question 6"); the bar's
            stepper carries "of 20". The line over it is the test's one-line story on the first question, then what to do. */}
        <StepHeading id={`${id}-step`} headingRef={headingRef}
          count={fullTest ? keepMai(view === 0 && lesson.story[locale] ? lesson.story[locale] : t.test.kicker)
            : step.phase === 'predict' ? `${fill(t.task, { n: view + 1, total: lesson.steps.length })} · ${t.noPoints}` : fill(t.task, { n: view + 1, total: lesson.steps.length })}
          name={fullTest ? fill(t.test.question, { n: view + 1 }) : rework ? reworkCopy[locale].pill[step.phase] : t.phase[step.phase]}/>
        {guess !== undefined && <p className="trace-sr">{guess ? t.sayGuessRight : t.sayGuessWrong}</p>}
        {welcomeBox}
        {review && <p ref={pastRef} className="py-past" role="note"><span>{t.lookingBack}</span><button type="button" className="trace-btn" onClick={() => show(at, false)}>{t.backToNow}</button></p>}
        {prevView && <p className="py-past" role="note" data-round="prev"><span>{t.prevNote}</span></p>}
        <TaskBrief id={`${id}-brief`} label={f.do} task={<span id={`${id}-prompt`}><Prose text={keepMai(contract.do)}/></span>}
          parts={[]}>
          {promptRest && <p className="py-prompt lf-brief-more"><Prose text={keepMai(promptRest)}/></p>}
          {step.task && step.task.steps.length > 0 && <details className="lf-brief-steps"><summary><ChevronRight className="lf-brief-steps-mark" size={20} strokeWidth={2.25} aria-hidden="true"/>{t.cardSteps}</summary><ol>{step.task.steps.map((each, i) => <li key={i}><Line text={each[locale]} rename={{ [t.check]: isCode ? f.checkCode2 : f.checkAnswer, [t.runCode]: f.runCode, [t.forward]: f.nextLine }}/></li>)}</ol>{codeDone && <p className="lf-brief-done"><CheckMark size={20} strokeWidth={2.25} aria-hidden="true"/>{f.stepsDone}</p>}</details>}
          {step.source && !fullTest && <p className="py-source trace-help"><span>{step.source[locale]}</span>{step.phase === 'challenge' && <span className="py-hard"><Star size={16} strokeWidth={2.25} aria-hidden="true"/>{t.hardest}</span>}</p>}
        </TaskBrief>
        {/* T1 sweep 1 (Relief 20 Nov 02:11): What to do first, under the heading, at every size; the lesson's story after it. */}
        {view === 0 && lesson.story[locale] && !fullTest && <p className="lf-story" data-side={blocks ? '' : undefined}><Prose text={keepMai(lesson.story[locale])}/></p>}
        {/* D2 (Relief 18 Nov 11:27): the whole "being checked" sentence reads at the card's width; the bar says it short.
            D4: it comes after the question, which reads first under the heading (mock t1-lesson.png). */}
        {!fullTest && heldNote}
        {introCard}
        {introLine ? introLineBox : introAgain}
        {!pinAnswer && flowAnswer}
        {/* R1 (Relief 18 Nov 12:48): in a full test the choices come straight after the question, so they start in the first
            screen at 1440x900 and 1366x768. Round 3 #1 (Relief 14:03): a full test has no "being checked" note on the card:
            the dock says "Not marked yet · no points" and the How to check row says it again, so the note only took a row. */}
        {/* C2 T3 (Owner 20 Nov, rule 18): the task is the lesson content + a hint; the You have / Done when / Check /
            You'll learn rows are gone from every step and from the full test. */}
        {!ladderInPanel && ladder}
      </section>
    </ZonePanel>
  ) : null;
  const flowScene = (
    <div ref={sceneRef} className="py-scene trace-game-scene trace-slimes" data-beat={meadowView.phase} data-ended={completed || undefined} data-cheer={cheer} data-want3d={(want3d && !failed) || undefined} data-roomy={roomy || undefined} data-three={(on3d && ready3d) || undefined} data-actor-beat={actorKey(actor)} data-actor-round={actor.round?.n} aria-hidden="true">
      {on3d && <div className="meadow-field" data-3d={ready3d || undefined}><Meadow3DView view={meadowView} onLayout={(layout: MeadowLayout) => setLayout3d(layout)} onReady={() => setReady3d(true)} onFail={() => setFailed(true)}/></div>}
      {trek && <TrailStage state={trek} place={trailPlace} locale={locale} label={trailLabel(locale, trailPlace)} gust={gust} beat={trekBeat(line)} onAnchor={setTrailAnchor}/>}
      {!trek && !(on3d && ready3d) && <div className="py-scene-flat"><FlatCast pose={flatMood} beat={actor} alt={(replay?.at ?? 0) % 2 === 1} say={replay && actor.kind === 'print' ? sceneBeat(replay.code, replay.steps, replay.at).printed : undefined}/></div>}
      {showBeat && <SceneBeat code={runnerProgram!.code} steps={runnerSteps!} at={runnerAt} t={t} layout={beatLayout}/>}
      {seenNow && !isCode && <SceneBeat code={seenNow.code} steps={seenNow.steps} at={seenAt} t={t} layout={beatLayout} error={seenNow.error}/>}
      {isCode && <div className="scene-beat-slot" ref={setBeatSlot}/>}
    </div>
  );
  // P2 (Owner 14 Nov 07:20 "game need to be real"): an island that plays a game shows it in the stage zone on every
  // non-code step (a code step keeps the scene: its run acts there). The exam round opens only once the Challenge is
  // answered right or its answer shown, in this round or the last one, so the game never gives the exam answer away.
  const examOpen = lesson.steps.some(each => each.phase === 'challenge'
    && [saved.answers[each.id], saved.prev?.answers[each.id]].some(answer => answer?.correct || answer?.shown));
  // The game shows on a plain card step. A code step, a learn step's run and a See-it-run replay give the stage back to
  // the scene, whose beats act there; the game stays mounted (hidden) so its round and coins wait (Relief 14 Nov P2 #6).
  // Pong plays the step's Check in the game: he cheers or looks again and says the verdict line (P2 #2; RULES digest).
  const lookup = cardIsland?.play === 'lookup';
  const camp = isCampGame(cardIsland?.play) ? cardIsland.play : undefined;
  const tent = isTentGame(cardIsland?.play) ? cardIsland.play : undefined;
  const oasis = isOasisGame(cardIsland?.play) ? cardIsland.play : undefined;
  const workshop = isWorkshopGame(cardIsland?.play) ? cardIsland.play : undefined;
  const shipyard = isShipyardGame(cardIsland?.play) ? cardIsland.play : undefined;
  const yard = isYardGame(cardIsland?.play) ? cardIsland.play : undefined;
  const gameOn = (lookup || !!camp || !!tent || !!oasis || !!workshop || !!shipyard || !!yard) && !isCode && !showBeat && !seenNow;
  const stageGame = lookup
    ? <LookupGame key={lesson.id} hidden={!gameOn} rounds={logbookRounds(locale, examOpen)} copy={logbookCopy(locale)} sprite={pongSprite}
      react={stageReact(verdict, lastCheck, say, shownTone)} reactLines={[t.sayRight, sayWrong, t.sayShown]}/>
    : camp ? <PlayGame key={lesson.id} game={camp} hidden={!gameOn} rounds={campRounds(camp, locale, examOpen)} copy={campCopy(camp, locale)} sprite={pongSprite} picture={campPicture(camp)}
      react={stageReact(verdict, lastCheck, say, shownTone)} reactLines={[t.sayRight, sayWrong, t.sayShown]}/>
    : tent ? <PlayGame key={lesson.id} game={tent} hidden={!gameOn} rounds={tentRounds(tent, locale, examOpen)} copy={tentCopy(tent, locale)} sprite={pongSprite} picture={tentPicture(tent)}
      react={stageReact(verdict, lastCheck, say, shownTone)} reactLines={[t.sayRight, sayWrong, t.sayShown]}/>
    : oasis ? <PlayGame key={lesson.id} game={oasis} hidden={!gameOn} rounds={oasisRounds(oasis, locale, examOpen)} copy={oasisCopy(oasis, locale)} sprite={pongSprite} picture={oasisPicture(oasis)}
      react={stageReact(verdict, lastCheck, say, shownTone)} reactLines={[t.sayRight, sayWrong, t.sayShown]}/>
    : workshop ? <PlayGame key={lesson.id} game={workshop} hidden={!gameOn} rounds={workshopRounds(workshop, locale, examOpen)} copy={workshopCopy(workshop, locale)} sprite={pongSprite} picture={workshopPicture(workshop)}
      react={stageReact(verdict, lastCheck, say, shownTone)} reactLines={[t.sayRight, sayWrong, t.sayShown]}/>
    : shipyard ? <PlayGame key={lesson.id} game={shipyard} hidden={!gameOn} rounds={shipyardRounds(shipyard, locale, examOpen)} copy={shipyardCopy(shipyard, locale)} sprite={pongSprite} picture={shipyardPicture(shipyard)}
      react={stageReact(verdict, lastCheck, say, shownTone)} reactLines={[t.sayRight, sayWrong, t.sayShown]}/>
    : yard ? <PlayGame key={lesson.id} game={yard} hidden={!gameOn} rounds={yardRounds(yard, locale, examOpen)} copy={yardCopy(yard, locale)} sprite={pongSprite} picture={yardPicture(yard)}
      react={stageReact(verdict, lastCheck, say, shownTone)} reactLines={[t.sayRight, sayWrong, t.sayShown]}/> : null;
  // C2 T2 (Owner 20 Nov): Pong face card everywhere (small hints, right/wrong face, tick/cross per step).
  const pongFaceMood = verdict?.correct ? 'right' as const : verdict ? 'wrong' as const
    : scored && lockedNow ? (lockedNow.correct === true ? 'right' as const : lockedNow.correct === false ? 'wrong' as const : 'idle' as const)
    : ready ? 'look' as const : 'idle' as const;
  const pongTicks = lesson.steps.map((s, i) => {
    const a = saved.answers[s.id];
    const lock = scored ? locked.get(i + 1) : undefined;
    const state: 'right' | 'wrong' | 'open' = scored
      ? (lock ? (lock.correct === true ? 'right' : lock.correct === false ? 'wrong' : 'open') : 'open')
      : (a?.correct ? 'right' : a ? 'wrong' : 'open');
    const label = fill(state === 'right' ? f.pongStepRight : state === 'wrong' ? f.pongStepWrong : f.pongStepOpen, { n: i + 1 });
    return { state, label };
  });
  const pongLine = (say && (fullTest && locale === 'th' && typeof say === 'string' ? <Phrases text={say}/> : say))
    || (island ? (islandReplay ? island.mission[locale] : island.locked[locale]) : fullTest ? stageNote : f.pongIdle);
  const pongHint = step?.hint ? (typeof step.hint === 'object' && 'content' in step.hint ? fill(f.pongHint, { hint: (step.hint as { content: Record<Locale, string> }).content[locale] }) : undefined) : undefined;
  const pongCard = <FaceCard face={<img src={PONG_PORTRAIT} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}/>}
    name={f.pongName} line={pongLine} lineKey={verdict ? (verdict.correct ? 'r' : 'w') : view}
    mood={pongFaceMood} hint={pongHint} ticks={pongTicks} ticksLabel={f.pongTicks}/>;

  // C2.8 (Owner 21 Nov 15:27, 16:55): Python hint tabs under Pong's card in the stage column.
  const [stepHintOpen, setStepHintOpen] = useState<ToolKey | null>(null);
  useEffect(() => { setStepHintOpen(null); }, [view]);

  const stepHintContent = useMemo(() => {
    if (blocks || isCode || !step || fullTest) return null;
    const body = step.hint;
    if (body) {
      return typeof body === 'object' && 'content' in body ? (
        <HintBody hint={body} locale={locale}/>
      ) : typeof body === 'string' ? (
        <p className="pc-hint-text"><Prose text={body}/></p>
      ) : (
        <HintBody hint={body} locale={locale}/>
      );
    }
    const nudge = step.nudge?.[locale] ?? (step.phase === 'predict' ? t.nudge.output : t.nudge[step.ask.kind === 'choice' ? (step.ask.mode ?? 'output') : 'console']);
    if (nudge) return <p className="pc-hint-text"><Prose text={nudge}/></p>;
    return null;
  }, [blocks, isCode, step, fullTest, locale, t]);

  const nonCodeTools: Tool[] = useMemo(() => {
    if (blocks || isCode || !step || fullTest || !stepHintContent) return [];
    return [
      {
        key: 'hint1' as const,
        label: t.tabHint1,
        content: (
          <div className="pc-hint-tab">
            <h3>{t.tabHint1}</h3>
            <p className="trace-help">{t.hintsFree}</p>
            {stepHintContent}
          </div>
        ),
      },
    ];
  }, [blocks, isCode, step, fullTest, stepHintContent, t]);

  const stageZone = flowOn && step ? (
    <div className="lf-stage">
      <StageFrame label={f.stageZone} title={f.stageZone} more={f.moreBelow} footer={<>
        {isCode && <div className="pc-game-slot" ref={setGameSlot}/>}
        {pongCard}
        {/* C2.8: For Python lessons, place hint tabs under Pong's card in the stage column */}
        {!blocks && isCode && <div className="pc-rail lf-stage-hints" ref={setRail}/>}
        {!blocks && !isCode && nonCodeTools.length > 0 && (
          <section className="pc-tabs trace-tools lf-stage-hints" aria-label={t.railTabs}>
            <ToolsBar id={`${id}-step-hints`} title={t.railTabs} open={stepHintOpen} tools={nonCodeTools}
              onOpen={key => setStepHintOpen(open => open === key ? null : key)}/>
            {stepHintOpen && <ToolPanels id={`${id}-step-hints`} open={stepHintOpen} tools={nonCodeTools}/>}
          </section>
        )}
        {island && replayError === replayView && <p role="status">{islandCopy[locale].replayFailed}</p>}
        <div className="lf-result">
          {!isCode && <VerdictTray id={`${id}-tray`} tone={verdict ? (shownTone ? 'shown' : verdict.correct ? 'right' : 'look') : undefined} verdictKey={verdict} react={reactSize} statusRef={verdictRef} hide={t.trayHide} show={t.trayShow} words={{ bigger: t.trayBigger, smaller: t.traySmaller }} tab={verdict ? (shownTone ? t.shownTab : verdict.correct ? t.rightPlain : notYet) : undefined}
            problem={problem && <p role="alert">{problem}</p>}
            reason={plain ? (why ? <Prose text={why[locale] ?? why.en}/> : verdict.correct ? t.sayRight : sayWrong) : stepReason}
            label={verdict && (shownTone ? <>{t.shownLine}{shownAward > 0 && <span> · {fill(t.shownPoints, { n: shownAward })}</span>}</>
              : plain ? (verdict.correct ? t.rightPlain : notYet)
              : blocks ? <>{verdict.correct ? t.rightPlain : notYet}{verdict.correct && verdict.awarded > 0 && <span> · {fill(prevView ? t.pointsPrev : t.points, { n: verdict.awarded })}</span>}</>
              : <>{verdict.correct ? (learner ? fill(t.right, { learner }) : t.rightPlain) : <><strong>{notYet}</strong> {!why && !scored && t.look}</>}
              {verdict.correct && verdict.awarded > 0 && <span> · {fill(prevView ? t.pointsPrev : t.points, { n: verdict.awarded })}</span>}</>)}
            detail={((!blocks && why) || plainPoints || (verdict?.run && (verdict.correct || revealed || step.phase !== 'predict')) || stuck || hintInPanel || ladderInPanel) && <>
                {plainPoints && <p className="py-tray-more">{fill(prevView ? t.pointsPrev : t.points, { n: verdict.awarded })}</p>}
                {!blocks && why && !plain && <p className="py-verdict-why"><Prose text={why[locale] ?? why.en}/></p>}
                {(verdict?.run && (verdict.correct || revealed || step.phase !== 'predict')) && <div className="py-run"><h3>{t.runTitle}</h3><pre translate="no" lang="en" dir="ltr">{verdict.run.out || t.noOutputDone}</pre>{verdict.run.error === 'timeout' ? <p className="py-run-error"><strong>{t.timeout}</strong></p> : verdict.run.error && <p className="py-run-error"><strong>{t.runError}</strong><code translate="no" lang="en" dir="ltr">{verdict.run.error}</code></p>}</div>}
                {stuck && <div className="py-nudge"><h3>{t.nudgeTitle}</h3><p><Prose text={step.nudge?.[locale] ?? fill(t.nudge[step.ask.kind === 'choice' ? step.ask.mode : 'console'], { n: step.ask.kind === 'choice' ? step.ask.count ?? '' : '' })}/></p></div>}
                {stuck && (ticks || lines || step.hint || pointer) && (
                  <div className="py-rescue">
                    <h3>{t.rescueTitle}</h3>
                    {ticks && <p>{fill(t.rescueTicks, { x: ticks.right, y: ticks.wrongIds.length + ticks.missing })}</p>}
                    {lines?.line && <p>{fill(t.rescueLine, { n: lines.line })}</p>}
                    {lines && lineCount(typed) !== lines.lines && <p>{lines.lines === 1 ? t.rescueLinesOne : fill(t.rescueLines, { k: lines.lines })}</p>}
                    {pointer && <button type="button" className="trace-btn" onClick={() => setReopen(true)}>{t.introCard}</button>}
                    {step.hint && <><h4>{t.stepHint}</h4><HintBody hint={step.hint} locale={locale}/></>}
                  </div>
                )}
                {hintInPanel && step.hint && <details className="py-step-hint"><summary><Lightbulb size={18} strokeWidth={2.25} aria-hidden="true"/>{t.needHint}</summary><HintBody hint={step.hint} locale={locale}/></details>}
                {ladderInPanel && ladder}
              </>}/>}
          {shown && !shownTone && markedText === undefined && <p className="py-shown">{t.shownLine}{verdict && verdict.awarded > 0 && <> · {fill(t.shownPoints, { n: verdict.awarded })}</>}</p>}
          {isCode && <div className="lf-result-code" ref={setResultSlot}/>}
        </div>
        <SideTray open={!!lessonLink} title={f.wellDone} action={lessonLink}>{f.lessonDone}</SideTray>
        {/* G2 review #2: pongCard above is the only Pong card (the trail's own card is gone). A full test keeps its one stage
            note; Thai wraps between phrases only (Relief 19 Nov 11:53 item 2). */}
        {trek && fullTest && <p>{locale === 'th' ? <Phrases text={stageNote}/> : stageNote}</p>}
        {scored && testState && !done && tryInline && <section className="py-test-overview" aria-labelledby={`${id}-overview`}>
          <h3 id={`${id}-overview`}>{scoredLine(t.test.overviewTitle)}</h3>
          {markChips(testState, true)}
        </section>}
      </>}>
        {island ? <TaskBoundary key={`island-${replayView}`} fallback={<p role="status">{islandCopy[locale].unavailable}</p>}>
          <Suspense fallback={<p role="status">{islandCopy[locale].loading}</p>}>
            <HkicoStage lesson={lesson.id} locale={locale} replay={islandReplay} bare/>
          </Suspense>
        </TaskBoundary> : realPaper ? <div className="py-test-paper-status" data-fit="contain" hidden={!practiceOnly}><p>{t.test.saveNote}</p></div> : <>{!gameOn && flowScene}{stageGame}</>}
      </StageFrame>
      {cheer > 0 && <PartyPaper key={cheer}/>}
    </div>
  ) : null;
  // One question count per screen: the flow's step heading says "Question 6 of 8", so its stepper names the step only
  // (the map line's "question 1 of 1" counts inside the step and read as a second, different count on a phone).
  const flowCounter = done || final ? mapLine : fill(t.stepOf, { n: viewedPhase + 1, total: phases.length, name: mapItems[viewedPhase]?.name ?? t.phase[step!.phase] });
  const flowSteps = flowOn || testDone ? <LessonStepper label={f.steps} counter={flowCounter} stateWords={{ done: f.stateDone, now: f.stateNow, next: f.stateNext }}
    steps={mapItems.map((item, i) => ({ id: String(i), label: item.name, state: i === (final ? view : viewedPhase) ? 'now' as const : item.done ? 'done' as const : 'next' as const, open: item.reach, mark: item.star ? t.hardest : undefined }))}
    onSelect={pick => { const i = Number(pick); if (final) show(i, false); else pickBar(i); }}/> : null;



  // Save-only papers have no finished bit. Only a complete server readback offers the review shortcut.
  const savedPaper = practiceOnly && testState?.answers.length === lesson.steps.length;
  if (props.examRoom?.journey && scored && testState && !closed) {
    const hall = { config: props.examRoom, journey: props.examRoom.journey, language: lesson.language,
      locale, paused: practiceOnly, questions: lesson.steps.length, headingRef: examHeading };
    if (enteredRound !== testState.round) {
      const destination = roundDone ? 'result' : done ? 'summary'
        : view > 0 || locked.size || picked.size || lesson.steps.some(each => saved.answers[each.id]?.answer) ? 'resume' : 'start';
      return <Suspense fallback={<p role="status">{t.loadingTask}</p>}>
        <TrialHall {...hall} destination={destination} enter={() => setEnteredRound(testState.round)}/>
      </Suspense>;
    }
    if (done) {
      return <Suspense fallback={<p role="status">{t.loadingTask}</p>}>
        <TrialHall {...hall} report={{
          finished: roundDone, score: testState.score, best: testState.best, total: testState.total,
          savedAll: savedPaper,
          marks: lesson.steps.map((each, i) => locked.has(i + 1)
            ? (practiceOnly ? 'unmarked' : lockedMark(i)!)
            : !roundDone && saved.answers[each.id]?.answer ? 'draft' : 'blank'),
          review: i => show(i, false), submit: markAll, restart: newRound, busy, problem,
        }}/>
      </Suspense>;
    }
  }

  if (props.examRoom && scored && step?.ask.kind === 'choice' && testState) {
    return <ProseContext.Provider value={prose}>
      <Suspense fallback={<p role="status">{t.loadingTask}</p>}>
        <ExamRoom config={props.examRoom} language={lesson.language} locale={locale}
          headingRef={props.examRoom.journey ? examHeading : headingRef} step={step} options={step.ask.options} index={view}
          total={lesson.steps.length} picked={picked} onPick={pickAnswer}
          locked={lockedNow} frozen={frozen} unmarked={unmarked.has(view + 1)}
          busy={busy} problem={problem} closed={closed} paused={practiceOnly}
          finished={roundDone} reviewSaved={savedPaper} onConfirm={lockStep} onNext={nextStep}
          onShow={i => show(i, false)} marks={lesson.steps.map((each, i) => {
            if (locked.has(i + 1)) return practiceOnly ? 'unmarked' : lockedMark(i);
            return !roundDone && saved.answers[each.id]?.answer ? 'draft' : undefined;
          })}/>
      </Suspense>
    </ProseContext.Provider>;
  }

  if (done && scored && testState?.finished && !closed && props.renderTestResult) {
    return props.renderTestResult({
      headingRef, score: testState.score, total: testState.total, best: testState.best,
      marks: lesson.steps.map((_, i) => lockedMark(i) ?? 'blank'),
      review: i => show(i, false), restart: () => void newRound(), busy, problem,
    });
  }

  return (
    <ProseContext.Provider value={prose}>
      <div ref={playerRef} className="py-player trace-player" data-flow={flowOn || undefined} data-test={((flowOn && fullTest) || testDone) || undefined} data-layout={layout} data-kind={done ? undefined : step?.ask.kind} data-done={done || undefined} data-program={(!done && !flowOn && (!!program || !!runnerSteps)) || undefined} data-paper={(!done && !flowOn && step?.ask.kind === 'choice' && paperCards(step.ask)) || undefined} data-blocks={blocks} data-pane={panes && !flowOn ? pane : undefined}>
        <InSlot to={props.topSlot ?? null}>{flowOn || testDone ? <header ref={lessonTopRef} className="py-header lf-steps-head" data-steps={doneBar.length}>
          {flowSteps}
          {!fullTest && saved.prev && <button type="button" className="trace-btn py-round" aria-pressed={prevView} onClick={toggleRound}>{t.seePrev}</button>}
        </header> : <header ref={lessonTopRef} className="py-header" data-steps={doneBar.length} data-done={done || undefined} data-pane={panes ? pane : undefined} style={{ ['--py-steps' as string]: doneBar.length }}>
          <LessonMap items={mapItems} current={final ? at : phaseAt} viewed={done ? -1 : final ? view : viewedPhase} q={mapQ} label={t.mapLabel} hardest={t.hardest} questions={n => fill(t.mapQuestions, { n })} line={mapLine} onPick={final ? (i => show(i, false)) : pickBar}/>
          <p className="py-story"><Prose text={keepMai(lesson.story[locale])}/></p>
          {!fullTest && saved.prev && <button type="button" className="trace-btn py-round" aria-pressed={prevView} onClick={toggleRound}>{t.seePrev}</button>}
        </header>}</InSlot>
        {flowOn && step ? (
          <div className="lesson-flow" data-phase={step.phase}>
            {/* Below 1280 the zones stand in one column and the task zone starts under the screen's fold, behind the fixed
                dock, so the welcome-back note shows here, on top, instead (Relief 14 Nov P1 #8). CSS shows one copy only. */}
            {welcomeBox && <div className="lf-welcome-top">{welcomeBox}</div>}
            <LessonWorkspace label={f.workspace} wideTrace={isCode && !!blocks} trace={traceZone} task={taskZone} stage={stageZone} focused={focused}/>
          </div>
        ) : (
          <>
            {!cardSplit && actionBar}
            {cardSplit && !done && step && <section ref={setCardBox} className="lesson-card" aria-label={t.goalCard} tabIndex={cardScrolls ? 0 : undefined}>{lessonBand}{cardIntro && (introLine ? introLineBox : introAgain)}</section>}
            {panes && <div className="trace-stage-tabs py-panes" role="group" aria-label={t.panes}>{(['task', 'code', 'stage'] as const).map(each => <button key={each} type="button" aria-pressed={pane === each} onClick={() => setPaneAt({ view, pane: each })}>{each === 'task' ? t.tabTask : each === 'code' ? t.paneBlocks : blocks === 'scratch' ? t.paneStage : t.tabScreen}</button>)}</div>}
            <div ref={sceneRef} className="py-scene trace-game-scene trace-slimes" data-beat={meadowView.phase} data-ended={completed || undefined} data-cheer={cheer} data-want3d={(want3d && !failed) || undefined} data-roomy={roomy || undefined} data-three={(on3d && ready3d) || undefined} data-actor-beat={actorKey(actor)} data-actor-round={actor.round?.n} aria-hidden="true">
              {on3d && <div className="meadow-field" data-3d={ready3d || undefined}><Meadow3DView view={meadowView} onLayout={(layout: MeadowLayout) => setLayout3d(layout)} onReady={() => setReady3d(true)} onFail={() => setFailed(true)}/></div>}
              {trek && <TrailStage state={trek} place={trailPlace} locale={locale} label={trailLabel(locale, trailPlace)} gust={gust} beat={trekBeat(line)} onAnchor={setTrailAnchor}/>}
              {!trek && !(on3d && ready3d) && <div className="py-scene-flat"><FlatCast pose={flatMood} beat={actor} alt={(replay?.at ?? 0) % 2 === 1} say={replay && actor.kind === 'print' ? sceneBeat(replay.code, replay.steps, replay.at).printed : undefined}/></div>}
              {showBeat && <SceneBeat code={runnerProgram!.code} steps={runnerSteps!} at={runnerAt} t={t} layout={beatLayout}/>}
              {seenNow && !isCode && <SceneBeat code={seenNow.code} steps={seenNow.steps} at={seenAt} t={t} layout={beatLayout} error={seenNow.error}/>}
              {isCode && <div className="scene-beat-slot" ref={setBeatSlot}/>}
              {say && <p className="py-say" data-mood={verdict && !shownTone ? (verdict.correct ? 'right' : 'look') : undefined}>{say}</p>}
            </div>
            {trek && <p className="trace-sr" aria-live="polite" lang={locale}>{trekLine(locale, trek, trailPlace)}</p>}
            {cheer > 0 && <PartyPaper key={cheer}/>}
            {isCode && !done && <div className="pc-game-slot" ref={setGameSlot}/>}

            {!done && step && (
              <section ref={stepRef} className="py-step" aria-labelledby={`${id}-step`} data-phase={step.phase}>
                <div className="py-top">
                  <div className="py-heading">
                    <h2 id={`${id}-step`} ref={headingRef} tabIndex={-1}>{fullTest ? fill(t.test.question, { n: view + 1 }) : t.phase[step.phase]}</h2>
                    {blocks ? step.phase === 'predict' && <p className="py-count">{t.noPoints}</p>
                      : <p className="py-count">{fill(t.task, { n: view + 1, total: lesson.steps.length })}{step.phase === 'predict' && <> · {t.noPoints}</>}</p>}
                    {guess !== undefined && <p className="trace-sr">{guess ? t.sayGuessRight : t.sayGuessWrong}</p>}
                    {!railTask && !cardIntro && introAgain}
                  </div>
                  {!railTask && welcomeBox}
                  {review && <p ref={pastRef} className="py-past" role="note"><span>{t.lookingBack}</span><button type="button" className="trace-btn" onClick={() => show(at, false)}>{t.backToNow}</button></p>}
                  {prevView && <p className="py-past" role="note" data-round="prev"><span>{t.prevNote}</span></p>}
                  {!railTask && taskText}
                  {!railTask && introCard}
                  {!railTask && !cardIntro && introLine && introLineBox}
                  {isCode && <div className="pc-rail" ref={setRail}/>}
                </div>
                {(runnerSteps && runnerProgram) || program ? (
                  <div className="py-program" {...(layout === 'revise' && !isCode ? { tabIndex: 0, role: 'region', 'aria-label': t.code } : {})}>
                    {shownBlocks && <Suspense fallback={null}><BlockView program={shownBlocks} look={lesson.language === 'scratch' ? 'scratch' : 'blockly'} label={t.code} zoom zoomLabels={{ zoom: f.zoom, close: f.zoomClose }}/>{!island && seenNow?.stage && <SpriteStage run={seenNow.stage} label={t.stage} world={worldOf(lesson.id)} locale={locale}/>}</Suspense>}
                    {island && <TaskBoundary key={`island-${replayView}`} fallback={<p role="status">{islandCopy[locale].unavailable}</p>}>
                      <Suspense fallback={<p role="status">{islandCopy[locale].loading}</p>}>
                        <HkicoStage lesson={lesson.id} locale={locale} replay={islandReplay}/>
                      </Suspense>
                    </TaskBoundary>}
                    {island && replayError === replayView && <p role="status">{islandCopy[locale].replayFailed}</p>}
                    {runnerSteps && runnerProgram ? <><LineRunner key={runnerKey} startAtEnd={past} startAt={runnerAt} code={runnerProgram.code} steps={runnerSteps} input={runnerProgram.input} t={t} onStep={next => { setRunnerAt(next); setRunnerFrame({ runner: runnerKey, at: next }); setProblem(''); }} runAll guess/>{order && !shownBlocks && <OrderLines code={runnerProgram.code} t={t}/>}</>
                      : program && <>{seenNow ? <LineRunner key={`seen-${step.id}`} code={seenNow.code} steps={seenNow.steps} input={seenNow.input} t={t} onStep={setSeenAt} autoPlay runAll error={seenNow.stopped}/> : !shownBlocks && <CodeBlock code={program.code} label={t.code} zoom zoomLabels={{ zoom: f.zoom, close: f.zoomClose }}/>}{canSee && !seenNow && <button type="button" className="trace-btn py-see-run" aria-disabled={seeing || undefined} onClick={() => void seeItRun()}>{t.seeItRun}</button>}{order && !shownBlocks && <OrderLines code={program.code} t={t}/>}{program.input?.length ? <p className="py-tape-line">{t.input}: {program.input.map((value, i) => <kbd key={i} translate="no" lang="en">{value}</kbd>)}</p> : null}</>}
                  </div>
                ) : null}
                <div className="py-task" ref={taskRef} tabIndex={-1}>
                  {cardIsland && <section className={`hkico-island hkico-island-${step.ask.kind === 'code' ? 'code' : 'card'}`} aria-labelledby={`${id}-island-${step.id}`} data-mechanic={cardIsland.mechanic}>
                    <h3 id={`${id}-island-${step.id}`}>{cardIsland.title[locale]}</h3>
                    {cardLine && <p>{cardLine[locale]}</p>}
                  </section>}
                  {remind && <p className="py-remind" role="note"><span>{t.remind}</span><button type="button" className="trace-btn" onClick={() => markSeen('R')}>{t.introDone}</button></p>}
                  {isCode && past && cases && <p className="py-review-cases">{fill(t.reviewCases, { x: cases.passed, y: cases.total })}</p>}
                  {isCode && prevView && (shownDraft.answers[step.id]?.awarded ?? 0) > 0 && <p className="py-review-cases">{fill(t.pointsPrev, { n: shownDraft.answers[step.id]!.awarded })}</p>}
                  {step.assessment === 'withheld' && step.ask.kind === 'code' ? null : step.ask.kind === 'code' && prevView ? (lesson.language === 'python' ? <CodeBlock code={shownDraft.code[step.id] ?? step.ask.starter} label={t.code}/>
                    : <Suspense fallback={null}>{savedBlocks(shownDraft.code[step.id] ?? step.ask.starter) && <BlockView program={savedBlocks(shownDraft.code[step.id] ?? step.ask.starter)!} look={lesson.language} label={t.code}/>}</Suspense>)
                    : step.ask.kind === 'code' ? (
                    <TaskBoundary fallback={<p role="alert">{t.taskUnavailable}</p>}>
                      <Suspense fallback={<Skeleton shape="code" lines={8} label={t.loadingTask}/>}>
                        <StepTask key={`${step.id}-${review}-${again}`} id={`${id}-${step.id}`} stepId={step.id} ask={step.ask} locale={locale} t={t} learner={learner}
                          code={again && againCode !== null ? againCode : saved.code[step.id] ?? step.ask.starter} last={saved.last[step.id]}
                          onCode={value => (again ? setAgainCode(value) : persist(latest => { const { [step.id]: _ran, ...last } = latest.last; return { ...latest, code: { ...latest.code, [step.id]: value }, last }; }))}
                          onRun={(summary: DraftLast) => { if (!summary.starter) { setWelcome(false); if (!ranIds.has(step.id)) setRanIds(ids => new Set(ids).add(step.id)); } if (!again) persist(latest => ({ ...latest, last: { ...latest.last, [step.id]: summary } })); }}
                          wrong={review ? 0 : saved.wrong[step.id] ?? 0} passed={review ? !again : !!verdict?.correct || pendingPass} canShow={!past && canShow(step.phase)} nudge={step.nudge} passNote={step.passNote} hint={step.hint}
                          rail={wide && !(rework && blocks) ? rail : null} game={gameSlot} onStage={panes && blocks === 'scratch' ? toStage : undefined} bar={reviseBar && !blocks ? null : taskBar} beat={beatSlot} beatLayout={beatLayout} holdAutoRun={on3d && !ready3d && !holdOver} onReplayStep={setCodeReplay} onRunning={onCodeRunning}onHintOpen={() => setHinted(true)} friend={look ? flatMood : undefined} react={reactSize}task={railTask ? <>{taskText}{introLine && introLineBox}</> : undefined} taskTop={railTask ? <>{welcomeBox}{introCard}{introAgain}</> : undefined} onCaseInputs={props.onCaseInputs} onCheckCases={props.onCheckCases} onRevealStep={props.onRevealStep} onChecked={result => codeChecked(result, step, past, token)} onShown={codeShown} onNext={navNext && navOpen ? nextStep : undefined} nextLabel={lastStep ? t.finishTask : t.trayNext} nextLesson={lessonLink} chip={step.task?.chip[locale] ?? t.phase[step.phase]} card={rework ? undefined : step.task} checkSlot={reviseBar ? checkSlot : null} fixedCard={layout === 'revise'} band={rework && !!blocks} goalSlot={cardOwn ? goalSlot : null}/>
                      </Suspense>
                    </TaskBoundary>
                  ) : step.ask.kind === 'choice'
                    ? <ChoiceCard id={`${id}-${step.id}`} ask={step.ask} picked={picked} onPick={pickAnswer} notes={why ? NO_NOTES : notes} locale={locale} t={t} disabled={busy || frozen || (!fullTest && (!!verdict?.correct || pendingPass || (past && !again)))} order={order} judged={judged} marked={marked} test={fullTest} letterOnce={hkicoPaperSlugs.has(lesson.id)}/>
                    : <>{markedText !== undefined && <div className="py-marked-lines"><h3>{t.shownTab}</h3><pre translate="no" lang="en" dir="ltr">{markedText}</pre></div>}<OutputConsole id={`${id}-${step.id}`} value={typed} onChange={value => { setTyped(value); setVerdict(null); }} t={t} disabled={busy || !!verdict?.correct || (past && !again)}/></>}
                  {!(rework && blocks) && !isCode && !past && !stuck && step.hint && !hintInPanel && <details className="py-step-hint"><summary><Lightbulb size={18} strokeWidth={2.25} aria-hidden="true"/>{t.needHint}</summary><HintBody hint={step.hint} locale={locale}/></details>}
                  {!isCode && past && !stuck && step.hint && <details className="py-hints"><summary>{t.stepHint}</summary><HintBody hint={step.hint} locale={locale}/></details>}
                  {again && <p className="py-again-note">{t.againNote}</p>}
                  {blocked && !past && <p className="py-past" role="note" data-gates><span>{blocks ? t.gatesFirstBlocks : t.gatesFirst}</span>{openGates(saved.answers).map(each => goTo(lesson.steps.indexOf(each)))}</p>}
                  <InSlot to={stepBar}><div className="py-actions">
                    {!isCode && <VerdictTray id={`${id}-tray`} tone={verdict ? (shownTone ? 'shown' : verdict.correct ? 'right' : 'look') : undefined} verdictKey={verdict} react={reactSize} statusRef={verdictRef} anchor={TRAY_ANCHOR} hide={t.trayHide} show={t.trayShow} words={{ bigger: t.trayBigger, smaller: t.traySmaller }} tab={verdict ? (shownTone ? t.shownTab : verdict.correct ? t.rightPlain : notYet) : undefined}
                      problem={problem && <p role="alert">{problem}</p>}
                      friend={verdict && !shownTone && <WunHelper step={cheer * 2 + verdict.tries} mood={look ? flatMood : verdict.correct ? 'glow' : 'lean'}/>}
                      reason={plain ? (why ? <Prose text={why[locale] ?? why.en}/> :verdict.correct ? t.sayRight : sayWrong) : stepReason}
                      next={plain ? (verdict.correct && !past && (step.phase !== 'challenge' || (roundPassed && !saving)) ? { label: lastStep ? t.finishTask : t.trayNext, onClick: nextStep } : undefined)
                        : blocks && verdict?.correct && navNext && navOpen ? { label: lastStep ? t.finishTask : t.trayNext, onClick: nextStep } : undefined}
                      lesson={lessonLink}
                      label={verdict && (shownTone ? <>{t.shownLine}{shownAward > 0 && <span> · {fill(t.shownPoints, { n: shownAward })}</span>}</>
                        : plain ? (verdict.correct ? t.rightPlain : notYet)
                        : blocks ? <>{verdict.correct ? t.rightPlain : notYet}{verdict.correct && verdict.awarded > 0 && <span> · {fill(prevView ? t.pointsPrev : t.points, { n: verdict.awarded })}</span>}</>
                        : <>{verdict.correct ? (learner ? fill(t.right, { learner }) : t.rightPlain) : <><strong>{notYet}</strong> {!why && !scored && t.look}</>}
                        {verdict.correct && verdict.awarded > 0 && <span> · {fill(prevView ? t.pointsPrev : t.points, { n: verdict.awarded })}</span>}</>)}
                      detail={((!blocks && why) || plainPoints || (verdict?.run && (verdict.correct || revealed || step.phase !== 'predict')) || stuck || hintInPanel || ladderInPanel) && <>
                          {plainPoints && <p className="py-tray-more">{fill(prevView ? t.pointsPrev : t.points, { n: verdict.awarded })}</p>}
                          {!blocks && why && !plain && <p className="py-verdict-why"><Prose text={why[locale] ?? why.en}/></p>}
                          {(verdict?.run && (verdict.correct || revealed || step.phase !== 'predict')) && <div className="py-run"><h3>{t.runTitle}</h3><pre translate="no" lang="en" dir="ltr">{verdict.run.out || t.noOutputDone}</pre>{verdict.run.error === 'timeout' ? <p className="py-run-error"><strong>{t.timeout}</strong></p> : verdict.run.error && <p className="py-run-error"><strong>{t.runError}</strong><code translate="no" lang="en" dir="ltr">{verdict.run.error}</code></p>}</div>}
                          {stuck && <div className="py-nudge"><h3>{t.nudgeTitle}</h3><p><Prose text={step.nudge?.[locale] ?? fill(t.nudge[step.ask.kind === 'choice' ? step.ask.mode : 'console'], { n: step.ask.kind === 'choice' ? step.ask.count ?? '' : '' })}/></p></div>}
                          {stuck && (ticks || lines || step.hint || pointer) && (
                            <div className="py-rescue">
                              <h3>{t.rescueTitle}</h3>
                              {ticks && <p>{fill(t.rescueTicks, { x: ticks.right, y: ticks.wrongIds.length + ticks.missing })}</p>}
                              {lines?.line && <p>{fill(t.rescueLine, { n: lines.line })}</p>}
                              {lines && lineCount(typed) !== lines.lines && <p>{lines.lines === 1 ? t.rescueLinesOne : fill(t.rescueLines, { k: lines.lines })}</p>}
                              {pointer && <button type="button" className="trace-btn" onClick={() => setReopen(true)}>{t.introCard}</button>}
                              {step.hint && <><h4>{t.stepHint}</h4><HintBody hint={step.hint} locale={locale}/></>}
                            </div>
                          )}
                          {hintInPanel && step.hint && <details className="py-step-hint"><summary><Lightbulb size={18} strokeWidth={2.25} aria-hidden="true"/>{t.needHint}</summary><HintBody hint={step.hint} locale={locale}/></details>}
                          {ladderInPanel && ladder}
                        </>}/>}
                    {!qnav && view > 0 && <button type="button" className="trace-btn" disabled={busy} onClick={() => show(view - 1)}>{t.stepBack}</button>}
                    {review && !again && shownDraft.answers[step.id] && <button type="button" className="trace-btn" onClick={answerAgain}>{t.answerAgain}</button>}
                    {!qnav && past && view + 1 < nextLimit && <button type="button" className="trace-btn primary py-next" disabled={busy} onClick={nextStep}>{t.next}</button>}
                    {pendingPass && <>{!qnav && <p>{t.savePending}</p>}<button type="button" className="trace-btn primary" disabled={saving} onClick={() => void pass(saved, attempts)}>{t.retrySave}</button></>}
                    {!reviseBar && checkControls}
                    {!fullTest && !verdict?.correct && !shown && !isCode && !past && wrong >= 3 && canShow(step.phase) && props.onRevealStep &&<button type="button" className="trace-btn" disabled={busy} onClick={() => void showMe()}>{t.showMe}</button>}
                    {!isCode && !past && <p className={markedText !== undefined ? 'py-shown' : 'py-live'} role="status">{markedText !== undefined && <>{markedLine}{shownAward > 0 && <> · {fill(t.shownPoints, { n: shownAward })}</>}</>}</p>}
                    {shown && !shownTone && markedText === undefined && <p className="py-shown">{t.shownLine}{verdict && verdict.awarded > 0 && <> · {fill(t.shownPoints, { n: verdict.awarded })}</>}</p>}
                    {!qnav && !past && verdict?.correct && step.phase !== 'challenge' && <button type="button" className="trace-btn primary py-next" onClick={nextStep}>{t.next}</button>}
                    {!qnav && verdict?.correct && step.phase === 'challenge' && saving && <p role="status">{t.saving}</p>}
                    {saveError && <>{!qnav && <p role="alert">{t.saveError}</p>}<button type="button" className="trace-btn" onClick={() => void pass(saved, attempts)}>{t.retrySave}</button></>}
                    {!qnav && !past && (verdict?.correct || pendingPass) && step.phase === 'challenge' && roundPassed && !saving && <button type="button" className="trace-btn primary py-next" onClick={nextStep}>{t.next}</button>}
                  </div>
                  {qnav && <nav className="py-tasknav" aria-label={t.tasks}>
                    {view > 0 && <button type="button" className="trace-btn py-tasknav-prev" disabled={busy} onClick={() => show(view - 1)}><ChevronLeft size={20} strokeWidth={2.25} aria-hidden="true"/><span>{!blocks ? t.stepBack : reviseBar && !rework ? t.backShort : t.prevTask}</span></button>}
                    <span className="py-tasknav-count">{fill(t.task, { n: view + 1, total: lesson.steps.length })}</span>
                    {navWhy && <p id={`${id}-next-why`} className="py-tasknav-why" role={saveError ? 'alert' : saving ? 'status' : undefined}>{navWhy}</p>}
                    {navReason && <span className="py-tasknav-reason" aria-hidden="true">{navReason}</span>}
                    {rework && blocks && !isCode && !past && !stuck && step.hint && !hintInPanel && <BandHint label={t.stepHint} id={`${id}-band-hint`}><HintBody hint={step.hint} locale={locale}/></BandHint>}
                    {reviseBar && <span className="py-tasknav-check">
                      {checked ? <span className="py-checked"><CheckMark size={18} strokeWidth={2.25} aria-hidden="true"/>{t.checked}</span> : checkControls}
                      <span className="py-check-slot" ref={setCheckSlot}/>
                    </span>}
                    {navNext && <button type="button" className="trace-btn primary py-tasknav-next" data-testid="hkico-next-task" aria-disabled={!navOpen || undefined} aria-describedby={navWhy ? `${id}-next-why` : undefined} onClick={navOpen ? nextStep : undefined}>{!navOpen && <Lock size={18} strokeWidth={2.25} aria-hidden="true"/>}<span>{fullTest ? (lastStep ? t.test.summary : t.test.next) : !blocks ? t.next : lastStep ? t.finishTask : rework ? reworkCopy[locale].next : t.nextTask}</span>{navOpen && <ChevronRight size={20} strokeWidth={2.25} aria-hidden="true"/>}</button>}
                  </nav>}
                  </InSlot>
                  {!ladderInPanel && ladder}
                </div>
              </section>
            )}
            {cardSplit && actionBar}
          </>
        )}

        {/* Scored tests (Owner 18 Nov: "Show the score not just Pong standing the middle"): the last page leads with the score,
            then each question's mark; before marking it says what is still open and offers Mark my test. */}
        {done && scored && testState && <section className="py-done py-test-result" aria-labelledby={`${id}-test-summary`} data-testid="test-result">
          <h2 id={`${id}-test-summary`} ref={headingRef} tabIndex={-1}>{scoredLine(testState.finished ? t.test.resultTitle : t.test.summaryTitle)}</h2>
          {testState.finished && testState.score !== null
            ? <p className="py-test-score" data-testid="test-score"><strong>{fill(t.test.score, { score: testState.score, total: testState.total })}</strong><span>{scoredLine(t.test.scoreNote)}</span></p>
            : practiceOnly ? <p>{scoredLine(locked.size ? t.test.savedNote : t.test.saveNote)}</p>
            : <p>{scoredLine(fill(t.test.markNote, { open: lesson.steps.filter((_, i) => !locked.has(i + 1) && !unmarked.has(i + 1)).length }))}</p>}
          {testState.best !== null && <p className="py-test-best">{scoredLine(fill(t.test.best, { best: testState.best, total: testState.total }))}</p>}
          {markChips(testState)}
          {closed ? <p role="alert" className="py-test-closed"><Lock size={18} strokeWidth={2.25} aria-hidden="true"/>{scoredLine(t.test.closed)}</p> : problem && <p role="alert">{scoredLine(problem)}</p>}
          {!closed && <div className="py-actions">{testState.finished
            ? <button type="button" className="trace-btn primary" aria-disabled={busy || undefined} onClick={() => void newRound()}>{busy ? t.checking : t.test.newRound}</button>
            : <button type="button" className="trace-btn primary" data-testid="test-mark-all" aria-disabled={busy || undefined} onClick={() => void markAll()}>{busy ? t.checking : practiceOnly ? t.test.saveAll : t.test.markAll}</button>}</div>}
        </section>}
        {done && fullTest && !scored && <section className="py-done" aria-labelledby={`${id}-test-summary`}>
          <h2 id={`${id}-test-summary`} ref={headingRef} tabIndex={-1}>{t.test.summaryTitle}</h2>
          <p>{t.test.summaryNote}</p>
          <p>{fill(t.test.counts, { answered: lesson.steps.filter(each => !!saved.answers[each.id]?.answer).length, total: lesson.steps.length, held: lesson.steps.filter(each => each.assessment === 'withheld').length })}</p>
          <div className="py-actions">{lesson.steps.map((each, i) => <button key={each.id} type="button" className="trace-btn" onClick={() => show(i, false)}>{fill(t.test.question, { n: i + 1 })}</button>)}</div>
        </section>}
        {done && !fullTest && (
          <section className="py-done" aria-labelledby={`${id}-done`}>
            {/* The lesson-done card says it (R2); the heading stays as the focus target and for a screen reader. */}
            <h2 id={`${id}-done`} ref={headingRef} tabIndex={-1} className={props.finishSlot ? 'trace-sr' : undefined}>{t.doneTitle}</h2>
            {practice > 0 && <p>{fill(t.points, { n: practice })}</p>}
            {props.finishSlot}
            {/* Look back and Practise again right under the result, so a finished final shows them on the first screen (Relief 24 Oct row 8 F2). */}
            <div className="py-actions">
              <button type="button" className="trace-btn" onClick={() => show(0, false)}>{t.lookBack}</button>
              {props.onRetry && (hasCode
                ? <div className="py-actions" role="group" aria-labelledby={`${id}-again`}><span id={`${id}-again`}>{t.again}:</span>
                  <button type="button" className="trace-btn" onClick={() => void practiseAgain(false)}>{t.againWhole}</button>
                  <button type="button" className="trace-btn" onClick={() => void practiseAgain(true)}>{t.againCode}</button></div>
                : <button type="button" className="trace-btn" onClick={() => void practiseAgain()}>{t.again}</button>)}
            </div>
            {/* M6 (§9), card 8: the same numbered review cards as the trace player's Explain. */}
            <PyReview id={id} lesson={lesson} locale={locale} t={t} programs={programs} runners={runners}/>
            <div className="trace-notebook">
              <label htmlFor={`${id}-note`}>{t.noteTitle}</label>
              <p id={`${id}-note-help`} className="trace-help"><Prose text={lesson.notePrompt[locale]}/></p>
              <textarea id={`${id}-note`} value={props.note ?? ''} rows={3} maxLength={2000} aria-describedby={`${id}-note-help`} onChange={event => props.onNoteChange?.(event.target.value)}/>
            </div>
          </section>
        )}
      </div>
    </ProseContext.Provider>
  );
}
