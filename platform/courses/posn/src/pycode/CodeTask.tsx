// A code step of the Python step player (CP-B; the body of the B2 coding player): fix the bug or write the program in the
// CodeMirror editor, run in the browser by the Pyodide runtime (runtime/client.ts). It never knows a right answer: Run shows
// what the program does with the first example's input, and Check runs it on every case the server hands over for this step
// (onCaseInputs) and sends the outputs to the server (onCheckCases), which judges them. D2: after every Run the evidence
// puts the first example's expected lines next to the program's screen (pycode/evidence.ts); the two hints (the step's
// hint 1 and the skeleton) are free from the start; a nudge after 2 wrong checks, Show me how ('<step>:how') after 3 at
// half points. PyStepsPlayer loads this file lazily (React.lazy), so the editor and Pyodide never reach the step player's
// chunk or a written-test lesson's.
// H1 (the Owner 17 Oct 14:54, "the editor is the hero, with the game"): one home per purpose. The editor is the debugger of
// a Run (the line that runs next, each line's values at its end); under it Run / Check / Back / Play / Next and the console
// tabs Screen, Error, Steps, then the comparison sentence and the verdict. The game (the boxes) goes into the player's slot
// beside Wun; Task, Hint 1, Hint 2 and Compare are switchable tabs like the C lessons' deck, in the side rail when wide.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type ReactNode, type RefAttributes } from 'react';
import { createPortal } from 'react-dom';
import { Eye } from 'lucide-react';
import { cue } from '@algorithmics/course-sdk';
import { RevisedFriendArt } from '@algorithmics/lantern-art/revised';
import { fill, shownValue } from '../trace-core.ts';
import { CodeBlock, debugNotes, PlayPauseLabel, runnerSays, useLineRunner } from '../components/LineRunner.tsx';
import { useScrollStop } from '../components/scrollStop.ts';
import { PyRunLog, runLog } from '../components/PyRunLog.tsx';
import { SceneBeat } from '../components/SceneBeat.tsx';
import { Prose } from '../components/Prose.tsx';
import { ToolPanels, ToolsBar, type Tool, type ToolKey } from '../components/ToolsTray.tsx';
import { WunHelper, type WunMood } from '../components/WunHelper.tsx';
import { HintBody } from '../components/HintBody.tsx';
import { TRAY_ANCHOR, VerdictTray } from '../components/VerdictTray.tsx';
import type { PyCopy } from '../pysteps/copy.ts';
import type { PyAsk, PyRunnerStep, PyTask } from '../pysteps/types.ts';
import { TaskCard } from '../components/TaskCard.tsx';
import { LessonLoading } from '../components/LessonLoading.tsx';
import { BandHint } from '../components/LessonBand.tsx';
import type { Copy, Hint, Locale } from '../types.ts';
import { explain } from './explain.ts';
import { evidence, type Evidence, type RunEnd } from './evidence.ts';
import { PythonEditor, type PythonEditorHandle, type PythonEditorProps } from './PythonEditor.tsx';
import { runPython, runPythonCases, type RunResult } from './runtime/client.ts';
import { TRACE_MAX_STEPS } from './runtime/execute.ts';
import type { PyCaseInput, PyCheckResult } from './types.ts';
import type { DraftLast } from '../pysteps/draft.ts';
import './pycode.css';

/** What Check sends the server for each case: the screen output and whether Python stopped with an error or ran too long. */
export interface PyCaseOutput { id: string; out: string; error: string | null; timedOut: boolean }
export type CodeAsk = Extract<PyAsk, { kind: 'code' }>;
/** The stage sprite's moment (blocks/SpriteStage.tsx Mood). */
type StageMood = 'ready' | 'watching' | 'cheering' | 'puzzled' | 'proud';
/** The stage ribbon's mark, so its state is a shape as well as a colour: a tick, a dash, a star. */
const RIBBON_ICON: Record<'run' | 'notyet' | 'pass', ReactNode> = {
  run: <><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.6 2.6L16 9.6"/></>,
  notyet: <><circle cx="12" cy="12" r="9"/><path d="M8 12h8"/></>,
  pass: <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>,
};

/** What edits and runs a code step's program (PLAN item 1, 25 Oct): Python by default; the HKICO block lessons pass the
 * block workspace (blocks/engine.tsx). run is a traced Run; lines is the program as text lines for the replay's log and
 * the cast; Program shows a model or a plan; Stage is drawn in the game above the boxes, as the replay step left it,
 * with goal (the first visible case's expected lines) and cheer (a passed Check). */
export interface CodeEngine {
  Editor: ComponentType<PythonEditorProps & RefAttributes<PythonEditorHandle>>;
  run: (code: string, input: string) => Promise<RunResult>;
  runCases: (code: string, inputs: readonly string[]) => Promise<RunResult[]>;
  lines?: (code: string) => string;
  Program?: ComponentType<{ code: string; label: string }>;
  Stage?: ComponentType<{ run: RunResult | null; at: number; label: string; goal?: readonly string[]; cheer?: boolean; done?: boolean; code?: string; locale?: Locale; lesson?: string; step?: string;
    mood?: StageMood; notYet?: boolean; compact?: boolean; quiet?: boolean }>;
  /** Stage mock v2 (Scratch look): the ribbon under the stage after a Run that matches the example and after a Check. */
  stageSays?: (verdict: 'run' | 'notyet' | 'pass', lesson: string, step: string, locale: Locale, miss?: { got: string; want: readonly string[] }) => string;
  /** Desert R2: this lesson's Stage shows a replay that does not play by itself (the device's reduced motion) at its end
   * until the child steps it; the replay then goes there too (FIX-V, Relief 1 Nov 02:44 item 4). */
  endFirst?: (lesson: string) => boolean;
  /** Relief 20:31 #8 (block lessons): the answer panel's plain reason (the friend's bubble) and the quiet line under it. */
  stageWhy?: (right: boolean, lesson: string, step: string, locale: Locale, miss?: { got: string; want: readonly string[] }) => { why: string; more: string };
  /** M4: after a Not yet, the block that showed the screen's first wrong line (or the if that stayed false), named. */
  notYet?: (code: string, steps: readonly PyRunnerStep[], first: number, locale: Locale) => { line: number; sentence: string } | null;
  /** A free workspace beside Run and Check (the block lessons' Try it freely): nothing in it is marked. */
  Sandbox?: ComponentType<{ code: string; locale: Locale }>;
  copy?: Record<Locale, Partial<PyCopy>>;
}
const python: CodeEngine = {
  Editor: PythonEditor,
  run: (code, input) => runPython(code, input, { trace: true }),
  runCases: (code, inputs) => runPythonCases(code, inputs),
};

export interface CodeTaskProps {
  /** The DOM id prefix (the player's id and the step id). */
  id: string; stepId: string; ask: CodeAsk; locale: Locale; t: PyCopy; learner: string;
  /** The child's program (the draft keeps one per step; the starter on a first visit and after Practise again). */
  code: string; onCode: (value: string) => void;
  /** Wrong Checks on this step so far (kept in the draft, so a reload does not hide the rescue or Show me how). */
  wrong: number;
  /** The step is right: the editor is read-only and Check is gone. */
  passed: boolean;
  /** Show me how is offered here (fix and write steps; never in the challenge). */
  canShow: boolean;
  nudge?: Copy; hint?: Hint;
  /** Shown under a pass (the step's passNote). */
  passNote?: Copy;
  onCaseInputs?: (step: string) => Promise<readonly PyCaseInput[]>;
  onCheckCases?: (step: string, code: string, outputs: readonly PyCaseOutput[]) => Promise<PyCheckResult>;
  onRevealStep?: (step: string) => Promise<{ awarded: number; answer: readonly string[] }>;
  /** Each judged Check (the player keeps the draft, the points, Wun and the meadow, and the pass). */
  onChecked: (result: PyCheckResult) => void | Promise<void>;
  /** Show me how answered: its half points (paid once, the server decides). */
  onShown?: (awarded: number) => void;
  /** E1: the last Run of this program as the draft kept it (screen, error and line; no replay), shown again on a visit. */
  last?: DraftLast;
  /** E1: each finished Run, for the draft (the first example's input only, never a hidden case). */
  onRun?: (summary: DraftLast) => void;
  /** F1: the player's side rail on a wide screen (null: phone, tablet or a server render): the tabs (Task, the hints,
   * Compare) go there; otherwise they stay last, under the verdict. */
  rail?: HTMLElement | null;
  /** H1: the player's game slot beside Wun: the boxes go there (absent: they stay first in the task). */
  game?: HTMLElement | null;
  /** Stage mock v2 (Q-ST-3): a narrow block lesson's Code view keeps a small live stage in the corner; a tap opens the Stage view. */
  onStage?: () => void;
  /** The player's action bar over the scene (the Owner 22 Oct): Run, Check, the replay and the verdict go there (absent:
   * they stay under the console). Block lessons keep them in the step (HKICO R2). */
  bar?: HTMLElement | null;
  /** The player's slot over the scene: the replay's beats (what each stepped line did) are acted out there. */
  beat?: HTMLElement | null;
  /** The 3D scene's projected heads, for the print bubble and the box sign (SceneBeat). */
  beatLayout?: { wun?: { x: number; y: number }; slimes: readonly { x: number; y: number }[]; whole?: boolean };
  /** Wait with the fix step's first run until the 3D scene is ready, so its replay acts on screen (Relief 12:58 P2 2). */
  holdAutoRun?: boolean;
  /** The replay step on screen (Run, Back/Next, its auto replay; null when there is none), so the player's cast acts it out. */
  onReplayStep?: (replay: { code: string; steps: readonly PyRunnerStep[]; at: number; error: boolean } | null) => void;
  /** Whether a Run is going (the player's new-look Wun watches it start); onOpen: the fix step's own run when it opens. */
  onRunning?: (running: boolean, onOpen: boolean) => void;
  /** A Hint tab opened (the player's friend encourages). */
  onHintOpen?: () => void;
  /** The player's Wun pose for the verdict under the new look (the old look keeps glow / lean). */
  friend?: WunMood;
  /** Card 6 M2: the size of a right verdict's reaction (VerdictTray). */
  react?: 'small' | 'medium' | 'large';
  /** H1: the step's task text (prompt, source, intro line) for the Task tab, given by the player only with a rail. */
  task?: ReactNode;
  /** H1 P3: what opens the Task tab above its task line (the Welcome back line, the intro card or its reopen link), so
   * the tab strip stays in view under Wun on a first or resumed visit. */
  taskTop?: ReactNode;
  /** The block lessons' engine (absent: Python). */
  engine?: CodeEngine;
  /** Relief 20:31 #8: Next (or Finish) at the foot of a right answer's panel, when the player's own Next would go on. */
  onNext?: () => void; nextLabel?: string;
  /** The link to the next lesson, for the open tray once the lesson is finished. */
  nextLesson?: ReactNode;
  /** A5 (the 30 Oct lesson plan): the goal card's topic chip (the step's kind) and its goal line (absent: the fix / write line). */
  chip?: string; goal?: string;
  /** B1: the step's task card, in place of the goal card's goal line (its Done when stays the goal strip). */
  card?: PyTask;
  /** REVISE (design brief 3): a block lesson's Check goes here, beside the bar's Next (Run stays under the blocks). */
  checkSlot?: HTMLElement | null;
  /** REVISE: the task card stays full on every step and state (it never folds). */
  fixedCard?: boolean;
  /** REWORK (design brief 4): the player's mission band says the task, so no goal card or tab strip here; Run and the one
   *  Hint go up into the band (`bar`), Check into `checkSlot`, the replay stays with the stage. */
  band?: boolean;
  /** The lesson flow screen (P1): Run and Check carry a verb and its object, and the one primary button is marked
   * data-main-action, so the dock holds the screen's one main button. Absent: the labels and the markup stay as they were. */
  /** P1 lesson flow: the main buttons' words, the result's place, and the replay's place (the trace zone's foot: Back /
   *  Play / Next sit under the code they step through, not under the stage; Relief 14 Nov P1 #10). */
  flow?: { run: string; check: string; result?: HTMLElement | null; replay?: HTMLElement | null };
  /** REWORK + master mix (Relief 31 Oct 07:02 must 2): the task card's place beside Done when for the goal line. */
  goalSlot?: HTMLElement | null;
}

const stdin = (input: readonly string[]) => input.join('\n');
type ConsoleKey = Extract<ToolKey, 'screen' | 'error' | 'steps'>;
type RailKey = Extract<ToolKey, 'task' | 'hint1' | 'hint2' | 'compare'>;

const NUMBER = /^-?\d+(\.\d+)?$/;
/** M4: a block lesson's jar counts from its old number up (or down) to the new one in 0.4 s; with reduced or calm motion,
 * or without a browser, it shows the new number at once. */
const counts = (from: number, to: string) => from !== Number(to) && typeof requestAnimationFrame === 'function'
  && document.documentElement.dataset.motion !== 'calm' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
function CountUp({ from, to }: { from: number; to: string }) {
  const [shown, setShown] = useState(() => (counts(from, to) ? String(from) : to));
  useEffect(() => {
    if (!counts(from, to)) { setShown(to); return; }
    const end = Number(to); const whole = Number.isInteger(from) && Number.isInteger(end); const start = performance.now(); let frame = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / 400); const at = from + (end - from) * k;
      setShown(k < 1 ? (whole ? String(Math.round(at)) : at.toFixed(1)) : to);
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from, to]);
  return <>{shown}</>;
}

/** The two columns, the first different line marked in words and pointing at the sentence under the console. */
function EvColumn({ ev, id, t, heading, lines, part }: { ev: Evidence; id: string; t: PyCopy; heading: string; lines: readonly string[]; part: string }) {
  // The column's list scrolls past 12rem: then it is a tab stop named by its heading.
  const list = useRef<HTMLOListElement>(null); const scrolls = useScrollStop(list, lines);
  return (
    <div className="pc-ev-col" role="group" aria-labelledby={`${id}-${part}`}>
      <h4 id={`${id}-${part}`}>{heading}</h4>
      {lines.length ? <ol ref={list} tabIndex={scrolls ? 0 : undefined} aria-labelledby={scrolls ? `${id}-${part}` : undefined}>{lines.map((line, i) => {
        const marked = ev.first === i + 1;
        return <li key={i} data-diff={marked || undefined} aria-describedby={marked ? `${id}-ev-why` : undefined}>
          <span className="pc-ev-n" aria-hidden="true">{i + 1}</span><code translate="no" lang="en" dir="ltr">{line || ' '}</code>{marked && <span className="pc-ev-mark">{t.differs}</span>}
        </li>;
      })}</ol> : <p className="pc-ev-none">{t.noOutput}</p>}
    </div>
  );
}

function EvidencePanel({ ev, id, t }: { ev: Evidence; id: string; t: PyCopy }) {
  const column = (heading: string, lines: readonly string[], key: string) => <EvColumn ev={ev} id={id} t={t} heading={heading} lines={lines} part={key}/>;
  return (
    <div className="pc-evidence" data-match={ev.first === null || undefined}>
      <h3>{t.ev.title}</h3>
      {/* The marked line's own sentence: a block lesson's line under the stage may say the Check's ribbon instead. */}
      <span id={`${id}-ev-why`} hidden>{ev.sentence}</span>
      <div className="pc-ev-cols">{column(t.ev.want, ev.want, 'ev-want')}{column(t.ev.got, ev.got, 'ev-got')}</div>
    </div>
  );
}

export function CodeTask(props: CodeTaskProps) {
  const { id, stepId, ask, locale, learner, code, wrong, passed, engine = python } = props;
  const t = useMemo(() => (engine.copy ? { ...props.t, ...engine.copy[locale] } : props.t), [engine, props.t, locale]);
  const { Editor, Program = CodeBlock } = engine;
  const blocks = engine !== python;
  const textOf = engine.lines ?? ((program: string) => program);
  const [running, setRunning] = useState(false); const [loadedOnce, setLoadedOnce] = useState(false);
  // run.code: the program as it was at Run (the replay is a snapshot); id starts the replay again for each Run. id 0 is the
  // saved last Run's summary from an earlier visit (no replay): the stage never played it. atEnd: open on the last frame.
  const [run, setRun] = useState<(RunResult & { starter: boolean; code: string; id: number; atEnd?: boolean }) | null>(() => props.last
    ? { ...props.last, timedOut: props.last.kind === 'timeout', truncated: false, starter: !!props.last.starter, code, id: 0 } : null);
  const runId = useRef(0);
  // Relief 20:31 #3-4: the child's own Run (not the fix step's run on open): the sprite waves until then, and no ribbon shows.
  const [ran, setRan] = useState(() => !!props.last && !props.last.starter);
  const [checking, setChecking] = useState(false); const [verdict, setVerdict] = useState<PyCheckResult | null>(null);
  // Stage mock v2 and Relief 27 Oct 12:42: after a Check, until the child edits or Runs again, the ribbon says Not yet and
  // Not yet's Try again holds, so one button is ever the filled one.
  const [lastCheck, setLastCheck] = useState(false);
  const [localRuns, setLocalRuns] = useState<Record<string, PyCaseOutput>>({});
  const [problem, setProblem] = useState('');
  const [model, setModel] = useState<{ lines: readonly string[]; awarded: number } | null>(null);
  // Show me how disappears once the model is shown, so focus moves to the model's heading instead of the page
  const modelHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (model) modelHeading.current?.focus(); }, [model]);
  const editorRef = useRef<PythonEditorHandle>(null); const verdictRef = useRef<HTMLDivElement>(null);
  // The case list scrolls past 120px: then it is a tab stop named by its heading.
  const casesBox = useRef<HTMLUListElement>(null); const casesScroll = useScrollStop(casesBox, verdict);
  const [conTab, setConTab] = useState<ConsoleKey>('screen');
  // null: the first tab (Task when there is one) until the child or a wrong Check picks one
  const [railTab, setRailTab] = useState<RailKey | null>(null);
  // Stage mock v2 (Q-ST-2): on a wide Scratch-look step the tabs sit under the stage and their card opens over the blocks,
  // so it can be closed (Close, Esc or its tab again) to give the blocks back.
  // A5: the Task sheet over the blocks starts closed; the goal card above the blocks says the task in short.
  const [railShut, setRailShut] = useState(true);
  // A Hint tab opened is a hint for the player's friend (Student v2 P2: encouraging).
  const onHintOpen = useRef(props.onHintOpen); onHintOpen.current = props.onHintOpen;
  // The hints seen this step, so Not yet's hint button offers one the child has not read (Relief 27 Oct 12:42).
  const [hintsSeen, setHintsSeen] = useState<readonly RailKey[]>([]);
  useEffect(() => {
    if (railTab !== 'hint1' && railTab !== 'hint2') return;
    onHintOpen.current?.();
    setHintsSeen(seen => seen.includes(railTab) ? seen : [...seen, railTab]);
  }, [railTab]);
  const railId = `${id}-rail`;
  // F1 review: crossing 1024 moves the tabs between the rail and the task (a remount); the open tab lives here, and a
  // focus inside the tabs comes back on the open tab after the move.
  const refocus = useRef<string | null>(null); const shownRail = useRef(props.rail);
  const busy = running || checking;
  const firstInput = ask.visibleCases[0]?.input ?? [];
  const expectedOf = new Map(ask.visibleCases.map(each => [each.id, each.expected]));

  const showRun = (result: RunResult, program: string) => {
    const starter = program === ask.starter && ask.mode === 'fix';
    setRun({ ...result, starter, code: program, id: ++runId.current }); setLastCheck(false);
    cue(result.kind === 'ok' ? 'fits' : 'look');
    if (result.kind !== 'unavailable' && result.kind !== 'notRun') props.onRun?.({ kind: result.kind, out: result.out, error: result.error, line: result.line, ...(starter ? { starter } : {}) });
    if ((result.kind === 'error' || result.kind === 'stepCap') && result.line) editorRef.current?.focusLine(result.line);
  };
  // The open-time run's result while the 3D scene is still being waited for: its replay starts once the wait is over.
  const pendingRun = useRef<{ result: RunResult; program: string } | null>(null);
  const holding = useRef(props.holdAutoRun); holding.current = props.holdAutoRun;
  const opening = useRef(false);
  const doRun = async (program = code, onOpen = false) => {
    if (busy) return;
    pendingRun.current = null; opening.current = onOpen;
    setRunning(true); setProblem(''); if (!onOpen) setRan(true);
    try {
      const result = await engine.run(program, stdin(firstInput)); setLoadedOnce(true);
      if (onOpen && holding.current) pendingRun.current = { result, program };
      else showRun(result, program);
    } finally { setRunning(false); }
  };
  // Fix mode shows the wrong output first: the starter runs once when the step opens on it. Python starts at once (its
  // first load is the slow part); only the replay waits for the 3D scene, at most HOLD_RUN_MS (Relief 18:14 P2: the wait
  // and the load in a row put the first act about 5 s after the editor showed).
  const autoRan = useRef(false);
  useEffect(() => {
    if (autoRan.current || ask.mode !== 'fix' || passed || code !== ask.starter) return;
    autoRan.current = true; void doRun(ask.starter, true);
    // Once, on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Relief C0 re-gate 00:29: a passed step on a Scratch-look stage opens with its program played to the end, so the sprite
  // (Pong) stands on the goal and the oasis is found; it is not the child's Run (nothing is recorded).
  useEffect(() => {
    if (!passed || !engine.stageSays || (run && run.id !== 0)) return;
    void engine.run(code, stdin(firstInput)).then(result => {
      if (result.kind !== 'unavailable') setRun(was => (was && was.id !== 0 ? was : { ...result, starter: false, code, id: ++runId.current, atEnd: true }));
    }, () => undefined);
    // Once, on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (props.holdAutoRun || !pendingRun.current) return;
    const { result, program } = pendingRun.current; pendingRun.current = null; showRun(result, program);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.holdAutoRun, running]);
  const inFlow = !!props.flow;
  useEffect(() => { if (!verdict) return; verdictRef.current?.focus({ preventScroll: true }); if (inFlow) verdictRef.current?.scrollIntoView?.({ block: 'nearest' }); }, [verdict, inFlow]);

  const failed = run?.kind === 'error' || run?.kind === 'stepCap';
  const errorTitle = run?.line ? fill(t.errorAt, { n: run.line }) : t.errorPlain;
  const why = failed ? explain(run.error, run.line, t) : '';
  const errorText = why && why !== errorTitle ? `${errorTitle}: ${why}` : errorTitle;
  const firstExpected = ask.visibleCases[0]?.expected;
  const lessonId = id.slice('py-'.length, -stepId.length - 1);
  const runEnd: RunEnd = failed ? { crash: true, line: run.line } : run?.kind === 'timeout' ? { timeout: true } : null;
  // Relief 14 Nov P1 #1: the match sentence names the Check button as it reads on this screen, and once the step has
  // passed (no Check button any more) it says the hidden tests passed instead of asking for a Check.
  const runEv = run && firstExpected && run.kind !== 'unavailable'
    ? evidence(firstExpected, run.out, runEnd, t, { button: props.flow?.check ?? t.check, done: passed }) : null;
  const plan = locale === 'th' && ask.skeletonTh ? ask.skeletonTh : ask.skeleton;
  const offerShow = !passed && props.canShow && wrong >= 3 && !!props.onRevealStep && !model;

  // The replay of a Run (D1), spread over the editor (debugger), the action row, the console and the game.
  const steps = run?.kind !== 'unavailable' && run?.steps?.length ? run.steps : null;
  const runner = useLineRunner(steps?.length ?? 0, { autoPlay: true, startAtEnd: !!steps && (run!.kind === 'stepCap' || steps.length >= TRACE_MAX_STEPS || !!run!.atEnd), key: run?.id ?? -1 });
  const shownCode = useMemo(() => (run ? textOf(run.code) : ''), [run, textOf]);
  // The stage reads the Run's program, or the one on screen before a Run, while it runs and after an edit (the gate keeps its place).
  const stageCode = useMemo(() => (run && !running ? shownCode : engine.Stage ? textOf(code) : ''), [run, running, shownCode, engine.Stage, textOf, code]);
  const rows = useMemo(() => (steps && run ? runLog(steps, shownCode, failed ? {
    // Python's own message only for the program's own error (the step cap's RuntimeError is ours, not the child's)
    line: run.line, text: errorText, detail: run.kind === 'error' ? run.error ?? undefined : undefined, out: run.out,
  } : undefined, t, !!run.traceCut) : []), [steps, run, shownCode, failed, errorText, t]);
  const now = steps ? steps[Math.min(runner.at, runner.last)]! : null;
  const atEnd = !steps || runner.at >= runner.last;
  const crashShown = failed && atEnd;
  const debug = useMemo(() => (steps && now ? { line: now.line || null, notes: debugNotes(rows, runner.at, runner.last) } : null), [steps, now, rows, runner.at, runner.last]);
  // The Error tab opens by itself once per Run that stopped with an error: when the replay reaches that line, or at once
  // when the replay does not play by itself (prefers-reduced-motion; startAtEnd is at the end already) or there is none
  // (a SyntaxError). A Pause by the child within the first step does not open it early (H1 review).
  const autoError = useRef(-1);
  const waiting = !!steps && !runner.auto;
  // The player's cast follows the same step as the chips (the Owner 20 Oct P1); null while running or with no replay.
  const onReplayStep = useRef(props.onReplayStep); onReplayStep.current = props.onReplayStep;
  // A run that stopped before its first traced line (a SyntaxError, IndentationError) still acts: one step on its error line,
  // so the cast plays the error beat (Relief 06:28 P2 3).
  const errorOnly = useMemo(() => (run && failed && !steps ? [{ line: run.line ?? 1, vars: {}, out: run.out ?? '' }] : null), [run, failed, steps]);
  useEffect(() => { onReplayStep.current?.(running || !run ? null : steps ? { code: shownCode, steps, at: runner.at, error: failed } : errorOnly ? { code: shownCode, steps: errorOnly, at: 0, error: true } : null); }, [steps, run, shownCode, running, runner.at, failed, errorOnly]);
  useEffect(() => () => onReplayStep.current?.(null), []);
  const onRunning = useRef(props.onRunning); onRunning.current = props.onRunning;
  useEffect(() => { onRunning.current?.(running, opening.current); return () => onRunning.current?.(false, false); }, [running]);
  useEffect(() => { if (run && failed && (crashShown || waiting) && autoError.current !== run.id) { autoError.current = run.id; setConTab('error'); } }, [run, failed, crashShown, waiting]);

  const check = async () => {
    if (busy || passed) return;
    if (!props.onCaseInputs || !props.onCheckCases) { setProblem(t.checkUnavailable); return; }
    setChecking(true); setProblem('');
    try {
      const cases = await props.onCaseInputs(stepId);
      // One fresh worker for the whole Check: Pyodide loads once, each case runs in its own fresh namespace.
      const results = await engine.runCases(code, cases.map(each => stdin(each.input))); setLoadedOnce(true);
      // Python did not start: not a try, nothing goes to the server.
      if (results.some(result => result.kind === 'unavailable')) { setProblem(t.pyUnavailable); return; }
      const outputs: PyCaseOutput[] = cases.map((each, i) => ({ id: each.id, out: results[i]!.out, timedOut: results[i]!.timedOut,
        error: results[i]!.kind === 'notRun' ? 'Not run: an earlier test ran too long.' : results[i]!.error }));
      const result = await props.onCheckCases(stepId, code, outputs);
      // Relief C0 gate 23:32: a right Check on a Scratch-look stage with no Run of this program on screen plays it, so the
      // sprite (Pong) walks to the goal and the oasis is found; it is not the child's Run (no Run is recorded). A Run saved on
    // an earlier visit (id 0, re-gate 00:29) was never played on this stage, so it counts as no Run.
      const walk = result.correct && engine.stageSays && (run?.code !== code || run.id === 0) ?await engine.run(code, stdin(firstInput)).catch(() => null) : null;
      if (walk && walk.kind !== 'unavailable') setRun({ ...walk, starter: false, code, id: ++runId.current });
      setLocalRuns(Object.fromEntries(outputs.map(each => [each.id, each]))); setVerdict(result); setLastCheck(true);
      // H1: a wrong Check opens the tab that helps next: Show me how once offered, else Compare when a visible example is
      // wrong and a Run is on screen to compare (focus stays on the verdict).
      if (!result.correct) {
        // A card the child closed over the blocks opens again with it (Relief 27 Oct 18:44 #1).
        if (props.canShow && wrong + 1 >= 3 && props.onRevealStep && !model) { setRailTab(plan ? 'hint2' : 'hint1'); setRailShut(false); }
        else if (runEv && result.cases.some(each => each.visible && !each.passed)) { setRailTab('compare'); setRailShut(false); }
      }
      await props.onChecked(result);
    } catch { setProblem(t.unavailable); } finally { setChecking(false); }
  };

  const showMe = async () => {
    if (busy || !props.onRevealStep) return;
    setChecking(true); setProblem('');
    try {
      const result = await props.onRevealStep(`${stepId}:how`);
      setModel({ lines: result.answer, awarded: result.awarded }); props.onShown?.(result.awarded);
    } catch { setProblem(t.unavailable); } finally { setChecking(false); }
  };

  const stuck = !!verdict && !verdict.correct && wrong >= 2;
  // Not yet names what differs on the first visible test that failed (Relief 27 Oct 18:44 #5).
  const missed = verdict && !verdict.correct ? verdict.cases.find(each => each.visible && !each.passed) : undefined;
  const missFor = (each: typeof missed) => (each && localRuns[each.id] && expectedOf.get(each.id) ? { got: localRuns[each.id]!.out, want: expectedOf.get(each.id)! } : undefined);
  // M4: a Not yet with this Run on screen names the block to look at (an edit clears the Run, and so the name).
  const blame = verdict && !verdict.correct && steps && !failed && !running && runEv?.first && engine.notYet ? engine.notYet(shownCode, steps, runEv.first, locale) : null;
  // Relief 20:31 #8 (the card 5 mock): a block lesson's panel says the result in one word and the reason in plain words in
  // the friend's bubble (the named block when there is one); the per-test detail goes under it.
  // The Owner 27 Oct 21:15: a Python lesson's panel is the same, its reason the first failing visible test's sentence.
  const missRun = missed && localRuns[missed.id]; const missWant = missed && expectedOf.get(missed.id);
  const plainWhy = !verdict ? undefined : blocks ? engine.stageWhy?.(verdict.correct, lessonId, stepId, locale, missFor(missed)) : {
    why: verdict.correct ? t.pyRight : missRun && missWant ? evidence(missWant, missRun.out, missRun.timedOut ? { timeout: true } : missRun.error ? { crash: true, line: null } : null, t).sentence : t.pyNotYet,
    more: verdict.correct ? t.pyMore : t.pyFix,
  };
  const reason = plainWhy && (blame?.sentence ?? plainWhy.why);
  const visibleIndex = new Map(ask.visibleCases.map((each, i) => [each.id, i + 1]));
  let hiddenCount = 0;
  const modelTitle = ask.showHow === 'partial' ? t.modelPlanTitle : t.modelTitle;

  // The verdict, case list and nudge: wrapped in the retractable VerdictTray (Owner 21 Oct).
  // The details fold to a compact chip; focus stays on the verdict so screen readers hear it first.
  const casesList = verdict && (
    <div className="pc-cases"><h3 id={`${id}-cases`}>{t.casesTitle}</h3><ul ref={casesBox} tabIndex={casesScroll ? 0 : undefined} aria-labelledby={casesScroll ? `${id}-cases` : undefined}>{verdict.cases.map(each => {
      const name = each.visible && visibleIndex.has(each.id) ? fill(t.caseVisible, { n: visibleIndex.get(each.id)! }) : fill(t.caseHidden, { n: ++hiddenCount });
      const local = localRuns[each.id];
      // A visible case with its expected lines says what differs in the evidence sentence (D2).
      const want = each.visible ? expectedOf.get(each.id) : undefined;
      // Relief 20:31 #8: a Scratch look says it in the sprite's plain words (where it ends), never as printed lines.
      const said = !each.passed && want && local ? (engine.stageSays && engine.stageWhy && !local.error && !local.timedOut
        ? engine.stageWhy(false, lessonId, stepId, locale, { got: local.out, want }).why
        : evidence(want, local.out, local.timedOut ? { timeout: true } : local.error ? { crash: true, line: null } : null, t).sentence) : '';
      return (
        <li key={each.id} data-passed={each.passed || undefined}>
          <span className="pc-case-name">{name}</span>: <strong>{each.passed ? t.casePass : t.caseFail}</strong>
          {said && said !== reason ? <span> · {said}</span> : null}
          {!said && !each.passed && each.visible && each.rescue?.line ? <span> · {fill(t.caseLine, { n: each.rescue.line })}</span> : null}
          {!said && !each.passed && each.visible && each.rescue?.lines ? <span> · {each.rescue.lines === 1 ? t.caseLinesOne : fill(t.caseLines, { k: each.rescue.lines })}</span> : null}
          {!said && !each.passed && local && (local.error || local.timedOut) ? <span> · {local.timedOut ? t.timeout : t.caseError}</span> : null}
        </li>
      );
    })}</ul></div>
  );

  const verdictBox = (
    <VerdictTray
      id={`${id}-tray`}
      tone={verdict ? (verdict.correct ? 'right' : 'look') : undefined}
      verdictKey={verdict}
      react={props.react}
      statusRef={verdictRef}
      anchor={props.flow ? undefined : TRAY_ANCHOR}
      hide={t.trayHide}
      show={t.trayShow}
      words={{ bigger: t.trayBigger, smaller: t.traySmaller }}
      tab={verdict ? (verdict.correct ? t.rightPlain : t.notYet) : undefined}
      problem={problem && <p role="alert">{problem}</p>}
      friend={props.flow ? undefined : verdict && <WunHelper step={wrong} mood={props.friend ?? (verdict.correct ? 'glow' : 'lean')}/>}
      label={verdict && (plainWhy ? (verdict.correct ? t.rightPlain : t.notYet) : <>{verdict.correct ? (learner ? fill(t.allRight, { learner }) : t.allRightPlain) : fill(t.someWrong, { x: verdict.cases.filter(each => each.passed).length, y: verdict.cases.length })}
        {verdict.correct && verdict.awarded > 0 && <span> · {fill(t.points, { n: verdict.awarded })}</span>}</>)}
      reason={reason}
      next={props.onNext && verdict?.correct ? { label: props.nextLabel ?? t.trayNext, onClick: props.onNext } : undefined}
      lesson={props.nextLesson}
      detail={(verdict || stuck) && (
        <>
          {plainWhy && !verdict?.correct && props.hint && <div className="py-tray-hint"><strong>{t.tabHint1} <span aria-hidden="true">▸</span></strong><HintBody hint={props.hint} locale={locale}/></div>}
          {plainWhy && <p className="py-tray-more">{plainWhy.more}{verdict?.correct && verdict.awarded > 0 && <> · {fill(t.points, { n: verdict.awarded })}</>}</p>}
          {verdict?.correct && props.passNote && <p className="py-pass-note"><Prose text={props.passNote[locale]}/></p>}
          {blame && !plainWhy && <p className="pc-blame">{blame.sentence}</p>}
          {casesList}
          {stuck && <div className="py-nudge"><h3>{t.nudgeTitle}</h3><p><Prose text={props.nudge?.[locale] ?? t.nudgeCode}/></p></div>}
        </>
      )}
    />
  );

  // The console: what the program showed (with what Run enters), its error, and what each line did.
  const screenOut = steps && now && !crashShown ? now.out : run?.out ?? '';
  const consoleTools: Tool[] = [
    { key: 'screen', label: t.tabScreen, content: <>
      <p className="pc-enter">{firstInput.length ? <>{t.input}: {firstInput.map((value, i) => <kbd key={i} translate="no" lang="en">{value}</kbd>)}</> : t.noInput}</p>
      {running ? (loadedOnce ? <p role="status">{t.running}</p> : <LessonLoading locale={locale} phase="runtime"/>)
        // F1 review: the console keeps its place before a Run and after an edit clears one (no jump)
        : !run ? <p className="pc-run-wait trace-help">{t.runWait}</p>
        : run.kind === 'unavailable' ? <p role="alert">{t.pyUnavailable}</p>
        : <>
          {/* the tab says Screen; the fix step's first run says it is the buggy program's */}
          {run.starter && <h3>{t.wrongFirst}</h3>}
          <pre translate="no" lang="en" dir="ltr">{screenOut || t.noOutput}</pre>
          {run.truncated && <p className="trace-help">{t.cut}</p>}
          {/* a cut replay says so once, as the Steps tab's last row */}
          {run.traceCut && !steps && <p className="trace-help">{t.traceCut}</p>}
          {run.kind === 'timeout' && !runEv && <p className="py-run-error" role="alert">{t.timeout}</p>}
        </>}
    </> },
    { key: 'error', label: t.tabError, disabled: !failed || running, content: failed && (
      <div className="py-run-error">
        <strong>{errorTitle}</strong>
        {why && why !== errorTitle && <p>{why}</p>}
        {run.kind === 'error' && run.error && <>
          <h3 id={`${id}-pydetail`}>{t.pyDetail}</h3>
          {/* no tab stop of its own: the console panel (a tab panel, focusable) is the one scroll box at every width */}
          <pre className="py-error-detail" aria-labelledby={`${id}-pydetail`} translate="no" lang="en" dir="ltr">{run.error}</pre>
        </>}
      </div>
    ) },
    { key: 'steps', label: t.tabSteps, disabled: !steps || running, content: steps && <PyRunLog rows={rows} at={runner.at} t={t} onJump={runner.manual}/> },
  ];
  const conOpen = consoleTools.some(tool => tool.key === conTab && !tool.disabled) ? conTab : 'screen';

  // The game: the boxes as the replay step on screen holds them; a box whose value just changed is marked (and pops,
  // without prefers-reduced-motion), its value remounted so the pop plays again. Card 6 M3b: in a Python lesson Wun
  // carries the new value into its box (she drops in, remounted each step) and stays by it, a mark that is not colour.
  // FIX-V (Relief 1 Nov 00:07): until the child's own Run a block lesson's boxes show where every run starts (x 0, y 0,
  // direction 90: the first step's state, before its first block), never the starter's end; nothing is marked as changed.
  // A sprite's boxes only: a variable lesson's first step holds no box yet, so its boxes stay as they were.
  const first = blocks && !ran && !passed && !verdict?.correct && steps ? steps[0]!.vars : null;
  const start = first && Object.keys(first).length ? first : null;
  const before = !start && steps && runner.at > 0 ? steps[runner.at - 1]!.vars : null;
  const names = start ? Object.entries(start) : now ? Object.entries(now.vars) : [];
  // One Wun: a line that fills two boxes (a, b = b, a) has her drop into the first; both still mark as changed (Relief 12:42).
  const carried = before ? names.find(([name, value]) => before[name] !== value)?.[0] : undefined;
  // The comparison in one sentence stays in view (the full table is the Compare tab). Not a live region itself: the sentence
  // is spoken from a status that stays on the page; one inserted already holding its text is often not read. H1 review: it is
  // about the whole Run, so mid-replay it keeps its place hidden (data-wait) and shows at the end. R2.1 (Relief 03:59 P2 4):
  // a block replay that does not play by itself (reduced motion) shows and says it at once, as Python's Error tab opens.
  const evNow = atEnd || (!!blocks && waiting);
  // Stage mock v2: the sprite's moment, and (Scratch look) the sentence as a ribbon that says the Check's result once there is one.
  const won = passed || !!verdict?.correct; const checkedWrong = lastCheck && !!verdict && !verdict.correct;
  // FIX-V (Relief 1 Nov 02:44 item 4): a stage that shows a replay that does not play by itself (reduced motion) at its end
  // until the child steps it (engine.endFirst, Desert R2) has the replay go there too, before it is painted, once the stage
  // is not quiet (the child's Run, a pass): the boxes, the run log and Back / Next then hold the step the stage shows.
  const endShown = useRef(-1);
  useLayoutEffect(() => {
    if (!run || !steps || runner.auto || runner.at !== 0 || !runner.last || (!ran && !won) || endShown.current === run.id || !engine.endFirst?.(lessonId)
      || !(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)) return;
    endShown.current = run.id; runner.manual(runner.last);
  }, [run, steps, runner, ran, won, engine, lessonId]);
  // Relief 20:31 #4: the sprite waves (ready) until the child's own first Run, watches it play, and cheers at its end when
  // the screen matches the example (a replay that waits, reduced motion, is at its end for this).
  const mood: StageMood = won ? 'proud' : checkedWrong ? 'puzzled' : running || !run || !ran ? 'ready'
    : runner.playing ? 'watching' : evNow && runEv?.first === null ? 'cheering' : 'ready';
  const ribbon = engine.stageSays && !running ? (won ? 'pass' : checkedWrong ? 'notyet' : ran && runEv?.first === null ? 'run' : undefined) : undefined;
  // Relief 20:31 #3: a Scratch look's line under the stage is only the ribbon, in the mock's plain words (no comparison line).
  const ribbonText = ribbon ? fill(engine.stageSays!(ribbon, lessonId, stepId, locale, missFor(missed)), { b: props.flow?.check ?? t.check }) : runEv?.sentence;
  const evLine = (engine.stageSays ? !!ribbon : !!runEv && !running) && <p id={`${id}-ev-line`} className="pc-ev-line" data-m={ribbon}
    data-match={runEv?.first === null || undefined} data-wait={(!evNow && ribbon !== 'pass' && ribbon !== 'notyet') || undefined}>
    {ribbon && <svg viewBox="0 0 24 24" aria-hidden="true">{RIBBON_ICON[ribbon]}</svg>}{ribbonText}</p>;
  // HKICO R3: a block lesson's sentence is Wun's line, a strip over the foot of the stage (last in the game, a tray anchor).
  const stageProps = { run: running ? null : run, at: runner.at, label: t.stage, goal: firstExpected, cheer: !!verdict?.correct, code: stageCode, locale,
    lesson: lessonId, step: stepId, done: won, mood, notYet: checkedWrong, quiet: !ran && !won };
  const game = (
    <section className="pc-game py-boxes" aria-labelledby={`${id}-boxes`}>
      {engine.Stage && <engine.Stage {...stageProps}/>}
      <h3 id={`${id}-boxes`}>{t.boxes}</h3>
      {names.length ? <ul translate="no" lang="en" dir="ltr">{names.map(([name, value]) => (
        <li key={name} data-changed={(!!before && before[name] !== value) || undefined}><span className="py-box-name">{name}
          {!blocks && name === carried && <span key={runner.at} className="py-box-carry" aria-hidden="true"><RevisedFriendArt friend="wun"/></span>}</span><span key={value} className="py-box-value">
          {blocks && before && NUMBER.test(before[name] ?? '') && NUMBER.test(value) ? <CountUp from={Number(before[name])} to={value}/> : shownValue(value)}</span></li>
      ))}</ul> : <p className="trace-help">{run && steps ? t.boxesEmpty : t.boxesWait}</p>}
      {blocks && evLine}
    </section>
  );

  // The side tabs: Task (wide only; the player gives it), the free hints with Show me how and the model in the last one,
  // and Compare (the first example's lines next to the screen).
  const helpExtra = (offerShow || model) && <>
    {offerShow && <button type="button" className="trace-btn pc-show" aria-disabled={busy || undefined} onClick={() => { if (!busy) void showMe(); }}>{t.showMe}</button>}
    {model && (
      <div className="pc-model">
        <h3 ref={modelHeading} tabIndex={-1}>{modelTitle}</h3>
        <Program code={model.lines.join('\n')} label={modelTitle}/>
        <p className="py-shown">{t.modelPoints}{model.awarded > 0 && <> · {fill(t.shownPoints, { n: model.awarded })}</>}</p>
      </div>
    )}
  </>;
  const railTask = props.rail && props.task ? props.task : null;
  const railTools: Tool[] = [
    ...(railTask ? [{ key: 'task' as const, label: t.tabTask, content: <div className="pc-tab-task">{props.taskTop}<p className="pc-task">{ask.mode === 'fix' ? t.fixTask : t.writeTask}</p>{railTask}</div> }] : []),
    ...(props.hint || (!plan && helpExtra) ? [{ key: 'hint1' as const, label: t.tabHint1, content: <div className="pc-hint-tab">
      <h3>{t.hint1}</h3><p className="trace-help">{t.hintsFree}</p>
      {props.hint && <HintBody hint={props.hint} locale={locale}/>}
      {!plan && helpExtra}
    </div> }] : []),
    ...(plan ? [{ key: 'hint2' as const, label: t.tabHint2, content: <div className="pc-hint-tab">
      <h3>{t.hintSkeleton}</h3><p className="trace-help">{t.hintsFree} {t.skeletonHow}</p>
      {/* Show me how (and the model) above the skeleton, so it is in view at 1280x720 when the 3rd wrong Check opens this tab */}
      {helpExtra}
      <Program code={plan} label={t.hintSkeleton}/>
    </div> }] : []),
    ...(firstExpected ? [{ key: 'compare' as const, label: t.tabCompare, content: runEv && !running ? <EvidencePanel ev={runEv} id={id} t={t}/> : <p className="trace-help">{t.compareWait}</p> }] : []),
  ];
  const overBlocks = !!props.rail && !!engine.stageSays;
  const railPick = railTab && railTools.some(tool => tool.key === railTab) ? railTab : (props.flow ? null : railTools[0]?.key ?? null);
  const railOpen = overBlocks && railShut ? null : railPick;
  // A hint open by default was read too (Relief 27 Oct 13:16), so Not yet's hint button skips it; onHintOpen stays for a chosen tab.
  useEffect(() => { if (railOpen === 'hint1' || railOpen === 'hint2') setHintsSeen(seen => seen.includes(railOpen) ? seen : [...seen, railOpen]); }, [railOpen]);
  if (shownRail.current !== props.rail) {
    shownRail.current = props.rail;
    const active = typeof document === 'undefined' ? null : document.activeElement as HTMLElement | null;
    const inTabs = !!active && (!!active.getAttribute?.('id')?.startsWith(`${railId}-`) || !!active.closest?.(`[id^="${railId}-tool-"]`));
    refocus.current = inTabs && railOpen ? `${railId}-tab-${railOpen}` : null;
  }
  useLayoutEffect(() => {
    const target = refocus.current; refocus.current = null;
    if (target) document.getElementById(target)?.focus();
  }, [props.rail]);
  const panels = <ToolPanels id={railId} open={railOpen} tools={railTools} sheet={overBlocks ? { closeLabel: t.tabClose, onClose: () => setRailShut(true) } : undefined}/>;
  // Q-ST-2 (a): on a PC the Scratch tabs stay under the stage and their panel opens over the blocks (in the editor's box, so
  // it covers the workspace exactly and never Run or Check; next in the tab order after its tab). Esc on its tab shuts it
  // and keeps focus there (Relief 27 Oct 18:44 #2); Esc inside the card is ToolPanels' own.
  const tabs = railTools.length > 0 && (
    <section className="pc-tabs trace-tools" aria-label={t.railTabs} data-over={overBlocks || undefined} data-shut={(overBlocks && !railOpen) || undefined}
      onKeyDown={overBlocks ? event => { if (event.key === 'Escape' && railOpen) { event.preventDefault(); setRailShut(true); } } : undefined}>
      <ToolsBar id={railId} title={t.railTabs} open={railOpen} tools={railTools}
        onOpen={key => {
          if (!key || (props.flow && key === railTab)) { setRailShut(true); setRailTab(null); return; }
          if (overBlocks && key === railOpen) { setRailShut(true); return; }
          setRailShut(false); setRailTab(key as RailKey);
        }}/>
      {!overBlocks && panels}
    </section>
  );

  // The replay's Back / Play / Next and the line that runs next; the arrow keys step it here and in the console (HKICO R2:
  // no longer from Run, Check or Try it freely).
  const replay = steps && now && !running && <>
    <span className="pc-replay" role="group" aria-label={t.replayTitle} onKeyDown={runner.onKeyDown}>
      {/* aria-disabled with a guard like Run and Check: focus stays on Back or Next at either end */}
      <button type="button" className="trace-btn" aria-disabled={runner.at === 0 || undefined} onClick={() => { if (runner.at > 0) runner.manual(runner.at - 1); }}>{t.back}</button>
      {runner.last > 0 && <button type="button" className="trace-btn" onClick={runner.toggle}><PlayPauseLabel playing={runner.playing} t={t}/></button>}
      <button type="button" className="trace-btn" aria-disabled={atEnd || undefined} onClick={() => { if (!atEnd) runner.manual(runner.at + 1); }}>{t.forward}</button>
    </span>
    <p className="py-runner-now" role="status" aria-live={runner.playing ? 'off' : 'polite'}>{runnerSays(t, now.line, crashShown ? (run!.line ?? now.line) : 0)}</p>
  </>;
  // Card 6 M3b: a Python Not yet ends like every other step, Try again (back into the editor, the caret where it was; the
  // verdict keeps focus first so it is heard) and the next free hint. Block lessons keep their fixed one-screen row.
  const hintKeys = railTools.map(tool => tool.key).filter((key): key is 'hint1' | 'hint2' => key === 'hint1' || key === 'hint2');
  const nextHint = hintKeys.find(key => key !== railOpen && !hintsSeen.includes(key));
  // P1: the lesson flow screen marks the one primary button here, as the dock's main action.
  const mainMark = props.flow ? { 'data-main-action': '' } : null; const hintNext = nextHint && <button type="button" className="trace-btn" onClick={() => { setRailTab(nextHint); document.getElementById(`${railId}-tab-${nextHint}`)?.focus(); }}>{nextHint === 'hint1' ? t.tabHint1 : t.tabHint2}</button>;
  const notYet = !blocks && !passed && lastCheck && !!verdict && !verdict.correct && <>
    {props.flow && hintNext}<button type="button" className="trace-btn primary" {...mainMark} onClick={() => { const editor = editorRef.current; if (editor?.focus) editor.focus(); else editor?.focusLine(blame?.line ?? 1); }}>{t.tryAgain}</button>
    {!props.flow && hintNext}
  </>;
  // Run, Check (and the replay, Python) in one row. HKICO R2: a block lesson's row sits under its blocks (.pc-run-row) and
  // its replay under the stage.
  const checkButton = !passed && <button type="button" className={run && !notYet ? 'trace-btn primary' : 'trace-btn'} {...(run && !notYet ? mainMark : null)} aria-disabled={busy || undefined} onClick={() => { if (!busy) void check(); }}>{checking ? (loadedOnce ? t.checking : t.loading) : props.flow?.check ?? t.check}</button>;
  const checkUp = !!props.checkSlot; const runFirst = !(run || passed || notYet); const runButton = <button type="button" className={run || passed || notYet ? 'trace-btn' : 'trace-btn primary'} {...(run || passed || notYet ? null : mainMark)} aria-disabled={busy || undefined} onClick={() => { if (!busy) void doRun(); }}>{running ? (loadedOnce ? t.running : t.loading) : props.flow?.run ?? t.runCode}</button>;
  // REWORK: the band's one Hint holds both free hints (and Show me how), in place of the tab strip.
  const band = !!props.band;
  const bandHint = band && (!!props.hint || !!plan || !!helpExtra) && <BandHint label={t.stepHint} id={`${railId}-band-hint`} onOpen={() => onHintOpen.current?.()}>
    {props.hint && <div className="pc-hint-tab"><h3>{t.hint1}</h3><HintBody hint={props.hint} locale={locale}/></div>}
    {helpExtra}
    {plan && <div className="pc-hint-tab"><h3>{t.hintSkeleton}</h3><p className="trace-help">{t.skeletonHow}</p><Program code={plan} label={t.hintSkeleton}/></div>}
  </BandHint>;
  const replayOut = props.flow?.replay ?? null;
  const actions = (
    <div className={blocks ? 'py-actions pc-actions pc-run-row' : 'py-actions pc-actions'}>
      {bandHint}
      {!props.flow && runButton}
      {!props.flow && <>{!checkUp && checkButton}{notYet}{engine.Sandbox && <engine.Sandbox code={code} locale={locale}/>}{!blocks && replay}</>}
      {/* P1: in the lesson flow the main button is always the last one, so the next thing to do is always in the same place. */}
      {props.flow && <>{engine.Sandbox && <engine.Sandbox code={code} locale={locale}/>}{!blocks && !replayOut && replay}{!runFirst && runButton}{!checkUp && checkButton}{runFirst && runButton}{notYet}</>}
    </div>
  );
  const stage = <>{game}{blocks && !replayOut && replay}</>;
  // P1: in the lesson flow the result sits beside the work, in the same place as every other step's result.
  const resultBox = props.flow?.result ? createPortal(verdictBox, props.flow.result) : verdictBox;

  const goalLine = firstExpected && <p className="pc-goal" aria-label={t.goalLabel} data-match={runEv ? runEv.first === null : undefined}>
    {firstInput.length > 0 && <span>{t.goalEnter} {firstInput.map((value, i) => <kbd key={i} translate="no" lang="en">{value}</kbd>)}</span>}
    <span>{t.goalWant} <code translate="no" lang="en" dir="ltr">{firstExpected.join('\n')}</code></span>
    <span className="pc-goal-got">{t.goalGot} {run && !running ? <code translate="no" lang="en" dir="ltr">{run.out.replace(/\n$/, '') || t.noOutput}</code> : t.goalNotRun}</span>
  </p>;
  // A5 (the 30 Oct lesson plan): with the Task sheet over the blocks closed, a short card above them says the task: its chip,
  // Look here (a ring round the stage while it has the pointer or focus; a press scrolls it into view), the goal and when it
  // is done. Read the whole task opens the sheet.
  // B1: with a task card, the card takes the goal card's place; its Look here rings the stage or the blocks.
  const lookAt = (on: boolean) => { const target = props.game; if (!target) return; if (on) target.setAttribute('data-look-ring', ''); else target.removeAttribute('data-look-ring'); };
  useEffect(() => () => props.game?.removeAttribute('data-look-ring'), [props.game]);
  const editorBox = useRef<HTMLDivElement>(null);
  const more = <button type="button" className="trace-btn pc-task-more" onClick={() => { setRailShut(false); setRailTab('task'); document.getElementById(`${railId}-tab-task`)?.focus(); }}>{t.taskMore}</button>;
  // Relief 30 Oct 20:20 #3: under 1024 (no rail, so no Task sheet) the card is there too, without Read the whole task; on a
  // phone its Look here at the stage opens the Stage pane first.
  const cardHere = !!props.card && (overBlocks ? !!railTask : !props.rail);
  const goalCard = cardHere ? <TaskCard task={props.card!} locale={locale} t={t} folded={!props.fixedCard && (ran || lastCheck || wrong > 0 || passed)} done={goalLine}
    find={look => (look === 'stage' || look === 'say' ? props.game ?? null : editorBox.current)} reveal={look => { if ((look === 'stage' || look === 'say') && props.onStage) props.onStage(); }}
    more={overBlocks ? more : undefined}/> : overBlocks && railTask && (
    <section className="pc-goal-card" aria-label={t.goalCard}>
      <div className="pc-goal-card-top">
        {props.chip && <span className="pc-chip">{props.chip}</span>}
        {props.game && <button type="button" className="pc-look" onPointerEnter={() => lookAt(true)} onPointerLeave={() => lookAt(false)} onFocus={() => lookAt(true)} onBlur={() => lookAt(false)}
          onClick={() => props.game?.scrollIntoView?.({ block: 'nearest', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>
          <Eye size={18} strokeWidth={2.4} aria-hidden="true"/><span>{t.lookHere}: {t.lookStage}</span></button>}
        {more}
      </div>
      <p className="pc-goal-card-goal">{props.goal ?? (ask.mode === 'fix' ? t.fixTask : t.writeTask)}</p>
      {goalLine && <div className="pc-goal-card-done"><span>{t.doneWhen}</span>{goalLine}</div>}
    </section>
  );

  const bar = props.bar ?? null;

  return (
    <div className="pc-task-body" data-mode={ask.mode}>
      {!props.game && stage}
      {!railTask && !cardHere && !band && <p className="pc-task">{ask.mode === 'fix' ? t.fixTask : t.writeTask}</p>}
      {!band && (goalCard || goalLine)}
      <div className="pc-editor" ref={editorBox}>
        {overBlocks && railTools.length > 0 && <div className="pc-sheet" data-shut={!railOpen || undefined}>{panels}</div>}
        <Editor ref={editorRef} value={code} locale={locale} describedBy={`${id}-help`} disabled={passed || busy}
          errorLine={crashShown ? run.line : null} debug={debug} notYetLine={blame?.line} inert={overBlocks && railTools.length > 0 && !!railOpen}
          // Any edit clears the last Run: its screen, replay and evidence belong to the program as it was (D2 review).
          onChange={value => { props.onCode(value); setRun(null); setLastCheck(false); }}
          onRun={() => void doRun()}/>
        <p id={`${id}-help`} className="trace-help pc-editor-help">{t.editorHelp}</p>
        {/* The same stage again, small and silent: the Stage view is where it is read (Q-ST-3). */}
        {props.onStage && engine.Stage && <div className="pc-mini">
          <div aria-hidden="true"><engine.Stage {...stageProps} compact/></div>
          <button type="button" onClick={props.onStage}><span>{t.paneStageMini}</span></button>
        </div>}
      </div>
      {((blocks && running) || checking) && !loadedOnce && <LessonLoading locale={locale} phase="runtime"/>}
      {blocks && <>{!((band || props.flow) && bar) && actions}{props.flow ? resultBox : verdictBox}</>}
      {blocks && (band || props.flow) && bar && createPortal(actions, bar)}
      {steps && <p className="py-sr" aria-live="polite">{runner.ended && !running ? `${t.output}: ${run!.out || t.noOutput} ${failed ? errorText : ''}`.trim() : ''}</p>}
      {/* HKICO R2: a block lesson has no console (the stage shows the run, the sentence below and the editor's mark the error). */}
      {!blocks && <section className="pc-console trace-tools" aria-label={t.console} onKeyDown={steps ? runner.onKeyDown : undefined}>
        <ToolsBar id={`${id}-con`} title={t.console} open={conOpen} onOpen={key => { if (key) setConTab(key as ConsoleKey); }} tools={consoleTools}/>
        <ToolPanels id={`${id}-con`} open={conOpen} tools={consoleTools}/>
      </section>}
      {!blocks && evLine}
      <p className="py-sr" role="status" aria-live="polite" id={`${id}-ev-say`}>{runEv && !running && evNow ? (engine.stageSays ? (ribbon === 'run' ? ribbonText : '') : runEv.sentence) : ''}</p>
      {!blocks && (bar ? (props.flow ? <>{createPortal(actions, bar)}{resultBox}</> : createPortal(<>{actions}{verdictBox}</>, bar)) : <>{actions}{verdictBox}</>)}
      {props.game && createPortal(stage, props.game)}
      {replayOut && replay && createPortal(<div className="pc-replay-row">{replay}</div>, replayOut)}
      {checkUp && checkButton && createPortal(checkButton, props.checkSlot!)}
      {band && props.goalSlot && goalLine && createPortal(goalLine, props.goalSlot)}
      {props.beat && steps && run && !running && createPortal(<SceneBeat code={shownCode} steps={steps} at={runner.at} t={t} layout={props.beatLayout} error={failed}/>, props.beat)}
      {!band && (props.rail && tabs ? createPortal(tabs, props.rail) : tabs)}
    </div>
  );
}
