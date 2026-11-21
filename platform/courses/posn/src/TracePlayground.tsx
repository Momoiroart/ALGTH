// The POSN written-test player: practise the printed question by hand like the real test (answer box +
// optional working space), then compare with "Computer's turn", a replay of the real MSVC run.
// Host contract = the Luau player's (LessonPlaygroundProps without the Luau-only fields) plus `trace`.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ChartColumnIncreasing, Play, Square, Star } from 'lucide-react';
import { cue, type LearningEvidence } from '@algorithmics/course-sdk';
import { runLog, runPlan, type RunStep } from './stage/scene.ts';
import { RunLog } from './components/RunLog.tsx';
import { AnswerBox } from './components/AnswerBox.tsx';
import { EmptyState } from './components/EmptyState.tsx';
import { jumpCue } from './components/feedback.ts';
import { CodeStage, MarkSlot, cellName, defaultFocus, sourceName, unitName, type StageFocus } from './components/CodeStage.tsx';
import { GameStage } from './components/GameStage.tsx';
import { TrainPlaybackContext } from './components/scenes/TrainScene.tsx';
import type { TrainSnapshot } from './components/scenes/train3d.ts';
import { JumpMath, type JumpState } from './components/JumpMath.tsx';
import { CodeView } from './components/CodeView.tsx';
import { ConfirmDialog } from './components/ConfirmDialog.tsx';
import { CrackPattern } from './components/CrackPattern.tsx';
import { Explain } from './components/Explain.tsx';
import { HelpPanel } from './components/HelpPanel.tsx';
import { Notebook } from './components/Notebook.tsx';
import { PredictCard, type Prediction } from './components/PredictCard.tsx';
import { Prose, ProseContext, cleanName, lessonWords } from './components/Prose.tsx';
import { ReplayDialog } from './components/ReplayDialog.tsx';
import { ResultCard } from './components/ResultCard.tsx';
import { canAddCalc, canRemoveCalc, ScratchPaper } from './components/ScratchPaper.tsx';
import { ScratchTable } from './components/ScratchTable.tsx';
import { StepBar } from './components/StepBar.tsx';
import { ToolsTray, type Tool, type ToolKey } from './components/ToolsTray.tsx';
import { WunHelper } from './components/WunHelper.tsx';
import { newLook, traceFriendState } from './components/friendStates.ts';
import { calmNow } from './components/scenes/beat.ts';
import { colourMap } from './components/scenes/colours.ts';
import { PHONE, useMedia, WIDE } from './components/useMedia.ts';
import { columnLine, copyFor, longCode, pointsText, type Ctx } from './components/shared.ts';
import { boxed, boxStop, hidesBoxes, maskBoxes } from './box.ts';
import { POSN_CONTENT_VERSION } from './catalog.ts';
import { gridPartName, hintCopy, misprintNotes, traceCopy } from './copy.ts';
import { answerChecks, answerFacts, partName } from './sets.ts';
import { trapCard } from './trapCard.ts';
import {
  CALC_LINE, MAX_DRAFT, cellMatches, deriveRounds, emptyWorksheet, fill, hintLimit, isCharVar, isDash, lessonLines, norm, paperLimit, paperRows,
  parseWorksheet, reach, replayLimit, sentMarks, serializeWorksheet, states, traceFacts, withCalc, type OutputCheck,
} from './trace-core.ts';
import type { CompiledTrace, Copy, Locale, TraceLesson, TraceResult, Worksheet } from './types.ts';
import { stageFor } from './stage/py.ts';
import { rowViews } from './stage/run.ts';
import './trace.css';
import './components/liteMotion.css';
import { focusPlan, TraceFocus } from './components/TraceFocus.tsx';
import { focusText } from './focus-copy.ts';
import { FaceCard, FocusToggle, LessonWorkspace, StageFrame, ZonePanel } from '@algorithmics/ui';
import { ClipboardList, CodeXml, Eye, EyeOff } from 'lucide-react';
import { createPortal } from 'react-dom';
import { PONG_PORTRAIT } from './expedition.ts';
import { pyCopy } from './pysteps/copy.ts';
import './trace-workspace.css';

export type { Prediction };
/** Two sets of rows hold the same text in every cell. */
const sameRows = (a: readonly (readonly string[])[], b: readonly (readonly string[])[]) =>
  a.length === b.length && a.every((row, r) => row.length === b[r].length && row.every((cell, c) => cell === b[r][c]));
export interface TracePlaygroundProps {
  lesson: TraceLesson; locale: Locale;
  /** The compiled trace; loaded from lesson.trace() (a lazy chunk) when not given. */
  trace?: CompiledTrace;
  initialCode?: string; initialHints?: number; initialAnswerRevealed?: boolean; initialAttempts?: number;
  initialCompleted?: boolean; initialPrediction?: Prediction | null;
  /** The learner's display name, for the few Thai sentences that address the learner; empty = the pronoun-free sentence. */
  learnerName?: string | null;
  note?: string; onNoteChange?: (value: string) => void;
  onProgress?: (value: { code: string; attempts: number }) => void;
  onPredict?: (value: Prediction) => void;
  onHint?: (value: { count: number; answerRevealed: boolean }) => void;
  onRun?: (evidence: LearningEvidence<TraceResult>) => Promise<void> | void;
  /** Resolves with the server's answer to a pass: `cleanRetry` true when it was a clean retry (complete_lesson). */
  onComplete?: (evidence: LearningEvidence<TraceResult>) => Promise<{ cleanRetry?: boolean } | void> | void;
  /**
   * A lesson whose answer was shown before its pass, but whose later retry was passed without it (clean_retry_at): it
   * counts in full again, so nothing more is at stake in a retry.
   */
  initialCleanRetry?: boolean;
  /**
   * A retry the server still has open with nothing shown in it (a reload or a new visit during it): the player starts in
   * it, the worked answer closed, so "Show one answer" asks again instead of spoiling the retry at the next hand-in.
   */
  initialRetry?: boolean;
  /** "Practise again" after a saved pass of a lesson still at half its practice points: the app opens a retry
   * (start_lesson_retry). A pass of that retry without "Show one answer" gives the full points back (the Owner, 5 Oct).
   * It resolves false when the server has no retry to open (a backend without migration 20261005140000): the player then
   * leaves the retry, as a Practise again with nothing at stake. */
  onRetry?: () => Promise<boolean> | void;
  /** The app's next step after the lesson is finished, shown under the passed result, where hand-in brings the learner. */
  finishSlot?: ReactNode;
  /**
   * The learner's own explorer (the app's Avatar, decorative), drawn by the island scene where the brief puts the explorer;
   * omitted, a scene draws no stand-in (Lantern Isles brief 1.0 R8).
   */
  explorer?: ReactNode;
}

/** One step of "Run my answers" on screen: about the brief's beat (≤ 900 ms), so each box can be seen and heard. */
const RUN_STEP_MS = 800;
/** Less of the game than this in view (CSS px: about its round dots alone) counts as scrolled out, so a focused box pins it. */
const GAME_SEEN_PX = 140, GAME_BACK_PX = 220;

export function TracePlayground(props: TracePlaygroundProps) {
  return <Loader key={props.lesson.id} {...props}/>;
}

function Loader(props: TracePlaygroundProps) {
  const [trace, setTrace] = useState<CompiledTrace | null>(props.trace ?? null); const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (trace) return;
    let live = true;
    props.lesson.trace().then(value => { if (live) setTrace(value); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
    // Keyed by lesson id: the lesson does not change while mounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const t = copyFor(props.locale);
  if (failed) return <p role="alert" className="trace-status" lang={props.locale}>{t.loadError}</p>;
  if (!trace) return <p role="status" className="trace-status" lang={props.locale}>{t.loading}</p>;
  return <Sheet {...props} trace={trace}/>;
}

/**
 * Visible label of an answer check, in both languages (the evidence keeps both): a printed line, the line count, (E16)
 * a sets part, (E17) the box's value or the printed sum, (E19) a part about the printed grid, (E20) a row of a product,
 * or (E21) a rule on the boxes.
 */
export const checkLabel = (lesson: Pick<TraceLesson, 'answer'>, check: OutputCheck): Copy => {
  const answer = lesson.answer;
  const part = answer?.kind === 'sets' && check.part !== undefined ? answer.parts[check.part] : undefined;
  const label = (locale: Locale) => {
    const t = traceCopy[locale];
    if (answer?.kind === 'blank') return t.checkBox;
    if (answer?.kind === 'printed-sum') return fill(t.checkSum, { n: answer.line });
    // E19: "2.1 the determinant is right".
    if (answer?.kind === 'grid' && check.part !== undefined) return fill(t.checkGrid, { name: gridPartName(locale, answer.parts[check.part]) });
    // E20: "Row 2 of AB is right".
    if (answer?.kind === 'product' && check.part !== undefined) return fill(t.checkProductRow, { n: check.part + 1, name: answer.name[locale] });
    // E21: "The value for ch prints the first letter" (the check with a part), "The values for j and m make each next letter".
    if (answer?.kind === 'boxes') return check.part !== undefined ? fill(t.checkBoxesFirst, { var: answer.first }) : fill(t.checkBoxesStep, { a: answer.step[0], b: answer.step[1] });
    // A numbered part: in Thai its number gets its word and a colon ("คำตอบข้อ 4.1: A ∩ B"), as the steps and the worked
    // answer write it; "4.1 A ∩ B" put a number right before the set's chip (Relief's 16:54 P3).
    if (part?.label) return fill(t.checkPartNumbered, { label: part.label, expr: part.expr });
    return part ? fill(t.checkPart, { name: partName(part) }) : check.line ? fill(t.checkLine, { n: check.line }) : t.checkCount;
  };
  return { en: label('en'), th: label('th') };
};

function Sheet(props: TracePlaygroundProps & { trace: CompiledTrace }) {
  const { locale } = props;
  // E17: everything below shows the code as printed, with the paper's box (□) in place of the compiled value; the box
  // stop (the first step that would give the value away) is counted on the compiled run, with the same step numbers.
  const { lesson, trace } = useMemo(() => boxed(props.lesson, props.trace), [props.lesson, props.trace]);
  const boxAt = useMemo(() => boxStop(props.lesson, props.trace), [props.lesson, props.trace]);
  const table = lesson.table; const id = lesson.id; const t = copyFor(locale, lesson);
  // By printed line number (E5: a paper may number its code from 7 or 8).
  const code = useMemo(() => lessonLines(lesson), [lesson]);
  const rounds = useMemo(() => deriveRounds(trace, table, code), [trace, table, code]);
  // What the code does: each column's recipe, from the code alone (Relief 11:37, P1 2), and which names hold letters.
  // The lesson's language family: C (compiled) or Python (fastxpson), each with its own syntax and arithmetic.
  const { recipe: recipeOf, family } = stageFor(lesson);
  // The same-frame card (row 9): C lessons on the new look; the classic look keeps the four-column worksheet.
  const focus = lesson.language !== 'python' && newLook();
  const plainRecipe = useMemo(() => recipeOf(lesson, code), [lesson, code, recipeOf]);
  // A short loop (TraceTable.short) has no far round: Jump ahead gets no columns, so it says there is none.
  const jumpRecipe = useMemo(() => (lesson.table.short ? { ...plainRecipe, cells: plainRecipe.cells.map(cell => ({ ...cell, target: '' })) } : plainRecipe), [plainRecipe, lesson.table.short]);
  // Each column in its variable's colour, as the game draws it (the same value, the same colour in both views).
  const columnColours = useMemo(() => { const map = colourMap(plainRecipe); return plainRecipe.cells.map(cell => (cell.target ? map.get(cell.target) : undefined)); }, [plainRecipe]);
  const charNames = useMemo(() => new Set(trace.vars.filter(name => isCharVar(trace, name))), [trace]);
  const charColumns = useMemo(() => table.columns.map(column => isCharVar(trace, column.var)), [trace, table]);
  const checks = useMemo(() => answerChecks(lesson, trace), [lesson, trace]);
  const facts = useMemo(() => ({ ...traceFacts(trace, rounds, table), ...answerFacts(lesson, trace) }), [trace, rounds, table, lesson]);
  const words = useMemo(() => lessonWords(lesson, trace, code), [code, trace, lesson]);
  // Idea 6: the trap card, from the lesson as shipped (trapCard boxes it itself); Explain shows it only after a pass.
  const card = useMemo(() => trapCard(props.lesson, props.trace), [props.lesson, props.trace]);
  const learner = cleanName(props.learnerName);

  const [sheet, setSheet] = useState<Worksheet>(() => parseWorksheet(props.initialCode ?? lesson.starter, table));
  // The shared lesson kit's words (zone names, Focus, Pong) live with the Python step player's copy.
  const py = pyCopy[locale]; const f = py.flow;
  // This player is keyed by lesson; only the main/pinned presentation shares this plain snapshot.
  const [predictionRequest, setPredictionRequest] = useState(0);
  const [focusRequest, setFocusRequest] = useState<{ row: number; col: number } | null>(null);
  const [trainPlayback, setTrainPlayback] = useState<{ current: TrainSnapshot | null }>(() => ({ current: null }));
  const [attempts, setAttempts] = useState(props.initialAttempts ?? 0);
  const [hints, setHints] = useState(Math.min(Math.max(props.initialHints ?? 0, 0), 2));
  // A retry carried on from the server (initialRetry), only for a saved pass still at half its practice points.
  const [startsInRetry] = useState(() => !!props.initialRetry && !!props.initialCompleted && !!props.initialAnswerRevealed && !props.initialCleanRetry);
  const [revealed, setRevealed] = useState((props.initialAnswerRevealed ?? false) && !startsInRetry);
  // The answer shown before the lesson was passed: the one that costs the no-hint bonus and half the practice points
  // (the Owner, 5 Oct). Opened after a pass it costs nothing, so it is never recorded (the idea 5 review).
  const [shownBeforePass, setShownBeforePass] = useState(props.initialAnswerRevealed ?? false);
  const [prediction, setPrediction] = useState<Prediction | null>(props.initialPrediction ?? null);
  const [passedOnce, setPassedOnce] = useState(!!props.initialCompleted);
  // A pass the server has (complete_lesson answered, or before this visit). Only then does "Show one answer" skip its
  // confirm and go unrecorded: a pass whose save failed (offline) is no pass yet to the server, so an answer opened
  // then still costs what the confirm says, as in the Luau player (Relief's 12:23 re-review).
  const [savedPass, setSavedPass] = useState(!!props.initialCompleted);
  // A retry (the Owner, 5 Oct 14:24): Practise again after a saved pass of a lesson whose answer was shown before that
  // pass. In it "Show one answer" is confirmed and recorded again, for the retry only (use_lesson_hint marks the retry,
  // never answer_revealed), and what the retry reports says whether it was shown in the retry (shownInRetry), not before
  // the first pass. A pass with nothing shown in it gives the full practice points back (complete_lesson's cleanRetry).
  const [retrying, setRetrying] = useState(startsInRetry); const [shownInRetry, setShownInRetry] = useState(false);
  // The full points are back (clean_retry_at before this visit, or a clean pass on it): nothing is at stake any more.
  const [cleanBack, setCleanBack] = useState(!!props.initialCleanRetry);
  // "Full practice points are back" under the score of the pass that brought them back; the next Practise again clears it.
  const [cleanLine, setCleanLine] = useState(false);
  // Counts Practise again, so a clean reply that lands after it (a slow save) brings the points back without saying so
  // under a later result.
  const round = useRef(0);
  const answerShown = retrying ? shownInRetry : shownBeforePass;
  // Opening the answer costs something: before the server has the pass, or in a retry while the lesson counts half.
  const costly = !savedPass || (retrying && !cleanBack);
  const [saving, setSaving] = useState(false); const [error, setError] = useState('');
  const [notice, setNotice] = useState<'' | 'empty' | 'predict'>(''); const [nudged, setNudged] = useState(false);
  const [focusColumn, setFocusColumn] = useState<number | null>(null);
  const [stageCell, setStageCell] = useState<StageFocus | null>(null);
  // "Run my answers" (the Owner, 10 Oct 13:39): the child's own boxes played in order; `at` is the step on show.
  const [run, setRun] = useState<{ steps: RunStep[]; stop: 'look' | 'end'; at: number; done: boolean } | null>(null);
  // The far round's check from "Jump to a far round", for the game's leap to the flag.
  const [jump, setJump] = useState<JumpState | null>(null);
  // The cell being typed in: no mark for it until a pause, Enter or leaving the box (Relief 11:37, P2 6).
  const [typing, setTyping] = useState<StageFocus | null>(null);
  useEffect(() => { if (!typing) return; const timer = window.setTimeout(() => setTyping(null), 700); return () => window.clearTimeout(timer); }, [typing, sheet.rows]);
  const [replay, setReplay] = useState<{ at: number } | null>(null);
  // "Draw it" in the replay's Screen (idea 3): kept on between replays of this visit, never saved.
  const [drawn, setDrawn] = useState(false);
  const [confirm, setConfirm] = useState<'answer' | 'practise' | null>(null);
  const [note, setNote] = useState(props.note ?? '');
  // One tool open at a time (audit P1-1); a tool that has to show something opens itself (scratch line, worked answer).
  const [tool, setTool] = useState<ToolKey | null>(null);
  // How to answer is open on a first visit, folded after (audit P2-14), and folded on a wide page to keep one screen;
  // the child can toggle it any time.
  const launcher = useRef<HTMLElement | null>(null);
  const answerRef = useRef<HTMLElement>(null); const resultRef = useRef<HTMLHeadingElement>(null);
  const predictRef = useRef<HTMLButtonElement>(null); const workedRef = useRef<HTMLHeadingElement>(null); const diffRef = useRef<HTMLHeadingElement>(null);
  const explainRef = useRef<HTMLHeadingElement>(null); const wide = useMedia(WIDE); const phone = useMedia(PHONE); const [sheetOpen, setSheetOpen] = useState(false); const crackRef = useRef<HTMLHeadingElement>(null); const [crackOpen, setCrackOpen] = useState(0);
  // Predict moves between the page and the side panel when the width crosses the wide breakpoint (a tablet
  // turning, a window resize). If it had keyboard focus, put focus back on the same choice (or the card).
  const predictBox = useRef<HTMLFieldSetElement>(null); const predictFocus = useRef<string | null>(null); const wasWide = useRef(wide);
  useLayoutEffect(() => {
    if (wasWide.current === wide) return;
    wasWide.current = wide;
    const where = predictFocus.current; const box = predictBox.current; const active = document.activeElement;
    if (where === null || !box || (active && active !== document.body)) return;
    const target = (where ? box.querySelector<HTMLElement>(`button[data-choice="${where}"]:not(:disabled)`) : null) ?? box;
    target.focus();
  }, [wide]);
  // The lesson workspace (kit LessonWorkspace, G2 item 1) sizes the zones and scrolls each on its own, so the sheet no longer
  // fits itself to the screen. Focus (kit FocusToggle) hides the stage zone: the game and Pong's card leave the page.
  const [focused, setFocused] = useState(false);
  // Phone and tablet: is the real game scrolled out of view? Then a box with focus pins a small copy of it (trace.css).
  const arenaRef = useRef<HTMLDivElement>(null); const [gameOut, setGameOut] = useState(false);
  useEffect(() => {
    const game = arenaRef.current?.querySelector(':scope > .trace-game');
    if (wide || focused || !game || typeof IntersectionObserver !== 'function') { setGameOut(false); return; }
    // Out of view once less than GAME_SEEN_PX of the game shows (a tablet keeps its round dots in view while the scene above
    // them is gone; Relief 19:33 P2 1), and back only past GAME_BACK_PX: the pin swaps the main scene's 3D for its flat
    // version, whose height differs, so one cut-off could pin and unpin in a loop (Relief 19:59 P2 1). Not only through the
    // top edge: a phone's focus can scroll the game from below the fold to above it with no frame in between.
    const watch = new IntersectionObserver(([entry]) => {
      const seen = entry.isIntersecting ? entry.intersectionRect.height : 0;
      setGameOut(was => seen < (was ? GAME_BACK_PX : GAME_SEEN_PX));
    }, { threshold: Array.from({ length: 21 }, (_, k) => k / 20) });
    watch.observe(game);
    return () => watch.disconnect();
  }, [wide, focused]);
  const pinned = !wide && !focused && focusColumn !== null && gameOut;
  const trainOwnership = useMemo(() => ({ snapshot: trainPlayback, pinned }), [trainPlayback, pinned]);
  // The pinned game takes the top of the screen after the box was scrolled into view, so bring the typed box back above the
  // keyboard once the pin is up (Relief 11:36: a phone with the keyboard up kept its last pixels under the keyboard).
  useEffect(() => {
    if (!pinned) return;
    const timer = setTimeout(() => {
      const box = document.activeElement as HTMLElement | null;
      if (box?.closest?.('.trace-scratch table')) box.scrollIntoView?.({ block: 'nearest' });
    }, 60);
    return () => clearTimeout(timer);
  }, [pinned]);
  const generation = useRef(0); const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; generation.current++; }; }, []);

  const lastMarks = sheet.last ? checks.map(check => check.test(sheet.last!.answer)) : null;
  const passed = passedOnce || (!!lastMarks && lastMarks.every(Boolean));
  // A saved pass with its right hand-in on the sheet: Lite's scene shows it finished, also on a reload (Relief 21:58 FIX 4).
  const finished = savedPass && !!lastMarks && lastMarks.every(Boolean);
  // A retry of a lesson at half points shows the run round by round, like the first try (the Owner, 9 Oct 19:14 #5): its
  // replay, box values and the computer's whole run open with the retry's own right hand-in, not the earlier pass. The
  // steps, Explain and the app's finish keep the saved pass.
  const opened = retrying ? !!lastMarks && lastMarks.every(Boolean) : passed;
  // E21: until the answer is right or shown, the replay, its memory boxes and the computer's table show a box for every
  // value a boxed variable holds (the Owner, 3 Oct: "Hide the box values"). The rounds, marks, facts and replay gates
  // above come from the real run; the printed letters stay, since the question shows them.
  const hide = hidesBoxes(lesson, { passed: opened, revealed });
  const shown = useMemo(() => (hide ? maskBoxes(lesson, trace) : trace), [hide, lesson, trace]);
  const memory = useMemo(() => states(shown), [shown]);
  // With hint 2's math open (the full solution), the box texts say what the replay waits for (hintCopy).
  const ctx: Ctx = { id, locale, t: hintCopy(t, lesson, hints), lesson, trace: shown, rounds, memory, code };
  // E16/E17: a sets or number answer is not printed text, so printed text never pauses the paper replay (its 'out'
  // columns do); E17: nor does it play the step that gives the box's value away.
  const gateInput = { last: sheet.last, spacing: lesson.spacing, answerIsPrinted: !lesson.answer, boxAt };
  const gate = replayLimit(trace, rounds, table, { passed: opened, revealed, hints, ...gateInput });
  const paper = sheet.last && !opened ? paperLimit(trace, rounds, table, paperRows(rounds, table, sheet.last.rows), sheet.last.answer, lesson.spacing, !lesson.answer, boxAt) : null;
  // Compared cell by cell (no JSON of every row on each key: audit P2-8, a slow school PC).
  const changedSince = !!sheet.last && (sheet.answer !== sheet.last.answer || !sameRows(sheet.rows, sheet.last.rows));
  // Where the paper first differs is help: shown only once hint 1 is used (Owner, 28 Sep).
  const unlocked = hints >= 1 || revealed;
  const pause = unlocked ? paper?.pause : null;
  const flag = pause && (pause.kind === 'wrong' || pause.kind === 'empty') && !changedSince ? { round: pause.round, col: pause.col, invalid: pause.kind === 'wrong' } : null;
  const mine = useMemo(() => paperRows(rounds, table, sheet.rows), [rounds, table, sheet.rows]);
  /**
   * Each hint's replay: the round it reaches (1-based), and whether it stops just before that round ends (a printed
   * value written at its end, reach); it opens at that round's start.
   */
  const hintReach = [1, 2].map(level => reach(rounds, hintLimit(trace, rounds, table, { hints: level, ...gateInput })));
  const handedRows = useMemo(() => (sheet.last ? paperRows(rounds, table, sheet.last.rows) : mine), [rounds, table, sheet.last, mine]);
  // Every box can be checked (the Owner 14 Oct 07:13: "make you can check all so we can run celebrating too"): a box the
  // code alone cannot check (no recipe) is compared with the real run when it is committed, the comparison Explain uses.
  // So a round finished right is always known and every lesson can cheer. This ends "saved = neutral" for table boxes
  // (10 Oct); the final answer is still marked only when sent.
  const recipe = useMemo(() => ({ ...plainRecipe, sent: sentMarks(rounds, table, mine) }), [plainRecipe, rounds, table, mine]);
  // A cell whose line did not run in that round (an if branch) matches a blank or a dash (E2). Only the rounds the sheet
  // can hold are compared (a loop may run longer than table.maxRows: Explain says so).
  const same = rounds.rows.slice(0, table.maxRows).filter((round, r) => table.columns.every((column, c) => cellMatches(handedRows[r]?.[c], round.cells[column.id]))).length;
  const done = [
    !!prediction || attempts > 0, attempts > 0, passed,
    passed && (sheet.watched || !!note.trim()),
  ];
  done.push(done[2] && done[3]);

  /** Focuses a heading (announced once) and brings its whole card into view when it fits, so nothing needs a manual scroll. */
  const reveal = (heading: HTMLElement | null, card: string) => {
    if (!heading) return;
    heading.focus({ preventScroll: true });
    const box = heading.closest(card) ?? heading;
    box.scrollIntoView({ block: box.getBoundingClientRect().height <= window.innerHeight - 24 ? 'nearest' : 'start' });
  };
  const update = (next: Worksheet) => {
    setSheet(next);
    const draft = serializeWorksheet(next);
    if (draft.length <= MAX_DRAFT) props.onProgress?.({ code: draft, attempts });
  };
  async function handIn(skipNudge = false) {
    if (saving) return;
    if (!sheet.answer.trim()) { setNotice('empty'); answerRef.current?.focus(); return; } // no run is recorded
    if (!prediction && attempts === 0 && !nudged && !skipNudge) { setNudged(true); setNotice('predict'); return; }
    setNotice(''); const ticket = ++generation.current; const lap = round.current; const next = attempts + 1;
    const handed: Worksheet = { ...sheet, last: { answer: sheet.answer, rows: sheet.rows } };
    const marks = checks.map(check => check.test(sheet.answer));
    // Not yet sounds at once; a pass only once its save resolves (Relief 23:23 P2 2).
    if (!marks.every(Boolean)) { setHandInFeedback({ attempt: next, cue: 'fail' }); setAfterFail(true); }
    const evidence: LearningEvidence<TraceResult> = {
      result: { error: null }, checks: checks.map((check, i) => ({ id: check.id, label: checkLabel(lesson, check), passed: marks[i] })),
      passed: marks.every(Boolean), contentVersion: POSN_CONTENT_VERSION, lessonId: lesson.id, code: serializeWorksheet(handed),
      attempts: next, hintsUsed: hints, answerRevealed: answerShown, prediction,
    };
    setSheet(handed); setAttempts(next); props.onProgress?.({ code: evidence.code, attempts: next });
    if (evidence.passed) setPassedOnce(true);
    setSaving(true); setError(''); setTool('result'); setSheetOpen(true);
    requestAnimationFrame(() => reveal(resultRef.current, '.trace-result'));
    try {
      await props.onRun?.(evidence);
      if (evidence.passed) {
        const reply = await props.onComplete?.(evidence);
        // Said once, for the pass that brought the points back (the server calls every later pass of that retry clean too).
        if (mounted.current) { setSavedPass(true); setHandInFeedback({ attempt: next, cue: 'pass' }); if (reply && reply.cleanRetry === true && !cleanBack) { setCleanBack(true); if (lap === round.current) setCleanLine(true); } }
      }
    }
    catch { if (mounted.current && ticket === generation.current) setError(t.saveError); }
    finally { if (mounted.current) setSaving(false); }
  }
  const predict = (value: Prediction) => {
    if (attempts > 0) return;
    setPrediction(value); props.onPredict?.(value);
    if (notice === 'predict') setNotice('');
  };
  const revealHint = () => { if (hints >= 2) return; cue('hint'); const count = hints + 1; setHints(count); props.onHint?.({ count, answerRevealed: answerShown }); };
  /** "Show where my paper first differs" is exactly Reveal hint 1, then the difference gets focus. */
  const unlockDifference = () => { if (hints === 0) revealHint(); requestAnimationFrame(() => reveal(diffRef.current, '.trace-diff')); };
  // After a saved pass the worked answer opens at once (no confirm: there is no bonus or practice point left to lose) and
  // is not recorded, so a lesson passed on one's own stays passed on one's own. In a retry of a lesson at half points it
  // is confirmed and recorded again, as the retry's (costly).
  const showAnswer = () => {
    setRevealed(true); setTool('hints'); setSheetOpen(true);
    if (costly) { if (retrying) setShownInRetry(true); else setShownBeforePass(true); props.onHint?.({ count: hints, answerRevealed: true }); }
    requestAnimationFrame(() => workedRef.current?.focus());
  };
  const openReplay = (at: number) => { launcher.current = document.activeElement as HTMLElement | null; setReplay({ at }); };
  const closeReplay = () => { setReplay(null); launcher.current?.focus(); };
  const askConfirm = (kind: 'answer' | 'practise') => { launcher.current = document.activeElement as HTMLElement | null; setConfirm(kind); };
  const closeConfirm = () => { setConfirm(null); launcher.current?.focus(); };
  const editCell = (row: number, col: number, value: string) => {
    setTyping({ row: row + table.example, col }); cue('type'); setRun(null); setAfterFail(false);
    update({ ...sheet, rows: sheet.rows.map((cells, r) => (r === row ? cells.map((cell, c) => (c === col ? value.slice(0, 12) : cell)) : cells)) });
  };
  const canAdd = sheet.rows.length + table.example < table.maxRows;
  const canRemove = sheet.rows.length > 1 && sheet.rows[sheet.rows.length - 1].every(cell => !cell.trim());
  const addRound = () => { if (canAdd) update({ ...sheet, rows: [...sheet.rows, table.columns.map(() => '')] }); };
  const removeRound = () => { if (canRemove) update({ ...sheet, rows: sheet.rows.slice(0, -1) }); };
  // The scratch paper (the Owner, 3 Oct): saved with the draft like the table, never marked, not part of a hand-in's
  // `last` (so editing it never says "Changed since you handed in"); Practise again clears it (emptyWorksheet has none).
  const calc = sheet.calc?.length ? sheet.calc : [''];
  const editCalc = (line: number, value: string) => update(withCalc(sheet, calc.map((text, i) => (i === line ? value.slice(0, CALC_LINE) : text))));
  const addCalc = () => { if (canAddCalc(calc)) update(withCalc(sheet, [...calc, ''])); };
  const removeCalc = () => { if (canRemoveCalc(calc)) update(withCalc(sheet, calc.slice(0, -1))); };
  // A paste of several lines saves them all at once (ScratchPaper's pasteLines keeps them to the paper's size).
  const pasteCalc = (lines: string[]) => update(withCalc(sheet, lines));
  // Crack the pattern's "?": the first blank scratch-paper line, or a new one, ready to work the next row out.
  const blankCalc = calc.findIndex(text => !text.trim());
  const paperFull = blankCalc < 0 && !canAddCalc(calc);
  // The line is focused after the render that draws it (a new line does not exist until then).
  const workLine = useRef<number | null>(null);
  useEffect(() => {
    if (workLine.current === null) return;
    const box = document.getElementById(`${id}-calc-${workLine.current}`);
    if (box) { workLine.current = null; box.focus(); }
  });
  // Crack the pattern's "?" (Relief 9 Oct 06:38): a row the table can hold is filled in the table, in the column the card
  // shows; a row past the table's end starts a scratch-paper line with its name ("Round 25: fib = "). A box that does not
  // exist yet (a new row, a new line) is focused after the render that draws it; nothing is left armed otherwise.
  const workCell = useRef<string | null>(null);
  useEffect(() => {
    if (workCell.current === null) return;
    const box = document.getElementById(workCell.current);
    if (box) { workCell.current = null; box.focus(); }
  });
  const workOut = (row: number, column: number, start: string) => {
    const cell = `${id}-r${row - 1}-c${column}`;
    if (focus && row > table.example && row <= rounds.rows.length) setFocusRequest({ row: row - 1, col: column });
    if (row - 1 < table.example + sheet.rows.length) { document.getElementById(cell)?.focus(); return; }
    if (row <= table.maxRows) {
      if (!canAdd) return;
      if (!focus) workCell.current = cell;
      update({ ...sheet, rows: [...sheet.rows, ...Array.from({ length: row - 1 - table.example - sheet.rows.length + 1 }, () => table.columns.map(() => ''))].slice(0, table.maxRows - table.example) });
      return;
    }
    scratchLine(start);
  };
  /** A line on the scratch paper, focused: the one already started with this text, else the first blank one, else a new one. */
  const scratchLine = (start: string) => {
    const started = calc.findIndex(text => text.startsWith(start.trim()));
    // The scratch paper is a tool: opened first, its line focused after the render that shows it.
    if (tool !== 'scratch') setTool('scratch');
    setSheetOpen(true);
    if (started >= 0) { if (tool === 'scratch') document.getElementById(`${id}-calc-${started}`)?.focus(); else workLine.current = started; return; }
    if (blankCalc >= 0) { workLine.current = blankCalc; editCalc(blankCalc, start); return; }
    if (!canAddCalc(calc)) return;
    workLine.current = calc.length;
    update(withCalc(sheet, [...calc, start]));
  };
  // A retry opens only for a saved pass of a lesson at half points; the worked answer closes, so showing it is a choice
  // again. A lesson passed on its own (or already back to full points) practises as before: nothing is at stake.
  // Practise again waits while a hand-in is saving (the 16:10 review's P3 3; Explain's button, as Hand in waits): a pass
  // still in flight is no saved pass yet, so it could open no retry, and a retry opened between a pass's run and its
  // complete_lesson would make that pass not clean (no run since the opening). A pass whose save failed opens none: the
  // server has no pass to retry, its next pass is the lesson's first (at half points, the answer was shown before it),
  // and the save error stays on screen.
  // A server with no retry to open (onRetry false: a backend without it) leaves the retry, as a Practise again with
  // nothing at stake: no retry line, and the answer opens at once again, open if it was (the 16:10 fix 1 review's P3).
  const practiseAgain = () => {
    setTrainPlayback({ current: null });
    update({ ...emptyWorksheet(table), trap: sheet.trap, watched: sheet.watched }); setNotice(''); setCleanLine(false); const lap = ++round.current;
    if (savedPass && shownBeforePass && !cleanBack && props.onRetry) {
      const wasRevealed = revealed;
      setRetrying(true); setShownInRetry(false); setRevealed(false);
      void Promise.resolve(props.onRetry()).then(opened => {
        if (opened === false && mounted.current && lap === round.current) { setRetrying(false); setRevealed(open => open || wasRevealed); }
      });
    }
  };
  // The way in at the top (Owner, 9 Oct 05:17) opens Crack the pattern in the tools tray, its card open, and brings it into view.
  const openCrack = () => { setTool('crack'); setSheetOpen(true); setCrackOpen(n => n + 1); requestAnimationFrame(() => reveal(crackRef.current, '.trace-crack')); };
  const changeNote = (value: string) => { setNote(value); props.onNoteChange?.(value); };
  const goToDifference = () => {
    const kind = pause?.kind;
    const round = pause && 'round' in pause ? pause.round : table.example;
    const col = pause && 'col' in pause ? pause.col : 0;
    if (focus && kind !== 'output' && kind !== 'box') { workOut((kind === 'blank' ? table.example : round) + 1, col, ''); return; }
    const target = kind === 'output' || kind === 'box' ? `${id}-answer` : `${id}-r${kind === 'blank' ? table.example : round}-c${col}`;
    (document.getElementById(target) ?? document.getElementById(`${id}-add`) ?? answerRef.current)?.focus();
  };
  // The chosen cell as the stage names it (Relief 12:39 P2 3): a line that writes it is lit and named; a row-start, row-end
  // or exit cell no single line writes is named in words, and no line is lit for it.
  const stripCell = focusColumn === null ? null : recipe.cells[focusColumn];
  // While the child's answers run, the code lights the line of the box on show (the static column map, brief R3).
  const runStep = run ? run.steps[run.at] ?? null : null;
  // The round a 3D island re-plays: the latest one the run has finished (its last box, or the box the run stops at), so
  // its react never reads a box the run has not reached yet (Relief 14:37 P3); null before the first round ends and after.
  let runRound: number | null = null;
  if (run && !run.done) for (let k = run.at; k >= 0; k--) if (run.steps[k + 1]?.row !== run.steps[k]!.row) { runRound = run.steps[k]!.row; break; }
  const lineColumn = runStep ? runStep.col : focusColumn;
  const lineCell = lineColumn === null ? null : recipe.cells[lineColumn];
  const active = !lineCell ? null
    : lineCell.kind === 'line' || lineCell.kind === 'out' ? columnLine(lesson, code, table.columns[lineColumn!])
    : lineCell.text && lineCell.unit.kind === 'line' ? { line: lineCell.unit.line, hl: null } : null;
  // What the code does: the cell chosen last (kept while focus moves to the stage's own buttons), else the next blank one.
  const stageFocus = stageCell && stageCell.row < mine.length ? stageCell : defaultFocus(mine, table.example);
  const stripLabel = stripCell ? { label: stripCell.text ? unitName(ctx.t, stripCell.unit) : cellName(ctx.t, stripCell, fill(ctx.t.round, { n: stageFocus.row + 1 })), code: stripCell.text } : null;
  // A round chosen by the arrow keys on the game's stones: the stage follows, focus stays on the stone (Relief 12:06).
  const chooseCell = (row: number, col: number) => setStageCell({ row, col });
  // "Run my answers": each written box in order shows in the game, its line and its row, with its sound; the run stops at
  // the first look again (saying where, never the value) or where the writing ends. A calm device jumps to the stop.
  const runCue = (mark: RunStep['mark']) => cue(mark === 'fits' ? 'fits' : mark === 'look' ? 'look' : 'saved');
  const startRun = () => {
    setTool('run'); setSheetOpen(true);
    const plan = runPlan({ recipe, family, rows: mine, example: table.example, chars: charNames, charTargets: charColumns });
    const last = plan.steps.at(-1);
    if (!last || calmNow()) {
      if (last) { setStageCell({ row: last.row, col: last.col }); runCue(last.mark); }
      setRun({ ...plan, at: Math.max(0, plan.steps.length - 1), done: true });
      return;
    }
    setRun({ ...plan, at: 0, done: false });
  };
  // The run log follows the run: the steps shown so far, all of them once it is done (the Owner 14:22).
  const runLines = run ? runLog({ recipe, rows: mine }, run.done ? run.steps : run.steps.slice(0, run.at + 1)) : [];
  const lineOf = (col: number) => { const cell = recipe.cells[col]; return cell && (cell.kind === 'line' || cell.kind === 'out') ? columnLine(lesson, code, table.columns[col]).line : 0; };
  useEffect(() => {
    if (!run || run.done) return;
    const step = run.steps[run.at];
    setStageCell({ row: step.row, col: step.col }); runCue(step.mark);
    const last = run.at >= run.steps.length - 1;
    // The last step keeps its full time too, so a 3D island can re-plant and react to the round it ends in (Relief 14:37 P2 2).
    const timer = window.setTimeout(() => setRun(now => now && (last ? { ...now, done: true } : { ...now, at: now.at + 1 })), RUN_STEP_MS);
    return () => window.clearTimeout(timer);
  }, [run?.at, run?.done, run?.steps]);
  const runWhere = (step: RunStep) => {
    const cell = recipe.cells[step.col]; const round = fill(t.round, { n: step.row + 1 });
    return cell && (cell.kind === 'line' || cell.kind === 'out') ? fill(t.runWhereLine, { round, n: columnLine(lesson, code, table.columns[step.col]).line }) : round;
  };
  // A finished run is clean only when every box it played was checked and fits: a saved box is no "fits" (the Owner 14
  // Oct: the line said every value fits while a box was only saved), and only a clean run cheers.
  const runClean = !!run && run.done && run.stop === 'end' && run.steps.length > 0 && run.steps.every(step => step.mark === 'fits' || isDash(norm(mine[step.row]?.[step.col])));
  const [runCheer, setRunCheer] = useState(0);
  useEffect(() => { if (runClean) setRunCheer(count => count + 1); }, [runClean, run?.steps]);
  const runSay = !run ? '' : !runStep ? t.runNothing : !run.done ? fill(t.runGoing, { where: runWhere(runStep) })
    : run.stop === 'look' ? fill(t.runLook, { where: runWhere(runStep) }) : runClean ? t.runAllFit : t.runSaved;
  const runButton = (
    <button type="button" className="trace-btn trace-run" onClick={() => (run && !run.done ? setRun(null) : startRun())}>
      {run && !run.done ? <Square size={16} aria-hidden="true"/> : <Play size={16} aria-hidden="true"/>}
      {/* Both labels share one cell, the other one hidden: the button keeps the wider label's width (stage contract). */}
      <span className="trace-run-label"><span data-on={!(run && !run.done) || undefined}>{t.runMine}</span><span data-on={(run && !run.done) || undefined}>{t.runStop}</span></span>
    </button>
  );
  // The scene's next stone past the table's last row picks the add-a-round button (the answer when the table is full).
  const pickCell = (row: number, col: number) => (document.getElementById(`${id}-r${row}-c${col}`) ?? (row >= table.example + sheet.rows.length ? document.getElementById(`${id}-add`) ?? answerRef.current : null))?.focus();
  // The first empty box of the child's table, else the add-a-round button (the Jump card's action, brief 3.7).
  const focusTable = () => {
    if (focus) { const { checked } = focusPlan(table); const r = sheet.rows.findIndex(values => checked.some(c => !values[c]!.trim())); const row = r < 0 ? table.example : r + table.example; workOut(row + 1, checked.find(c => !sheet.rows[row - table.example]?.[c]?.trim()) ?? checked[0]!, ''); return; }
    const boxes = [...document.querySelectorAll<HTMLInputElement>(`input[id^="${id}-r"]`)].filter(box => /-r\d+-c\d+$/.test(box.id) && !box.disabled && !box.readOnly);
    (boxes.find(box => !box.value.trim()) ?? document.getElementById(`${id}-add`) ?? boxes[0])?.focus();
  };
  const settled = useCallback((column: number) => !(typing && typing.row === stageFocus.row && typing.col === column), [typing, stageFocus.row]);
  // The strip that sticks above the table (at every width while a box has focus: P2 5) carries the chosen line's numbers
  // and its settled mark, as a chip with a word like the stage's (P3).
  const stripView = focusColumn === null ? null : rowViews(recipe, family, mine, stageFocus.row, charNames, charColumns, settled)[focusColumn];
  // Always there while a box has focus, the mark in a slot of its own width, so nothing moves as a value settles (P2 4).
  const stripNote = stripView && focusColumn !== null ? (
    <>
      {stripView.filled && <><code translate="no" lang="en" dir="ltr">{stripView.filled}</code> →{' '}</>}
      {stripView.from && <>{fill(ctx.t.stageFrom, { where: sourceName(ctx.t, recipe.cells[stripView.from.column], fill(ctx.t.round, { n: stageFocus.row + stripView.from.row + 1 })) })} →{' '}</>}
      <code translate="no" lang="en" dir="ltr">{norm(mine[stageFocus.row]?.[focusColumn]) || '?'}</code>
      {(recipe.cells[focusColumn]?.recipe || stripView.mark !== 'none') && <MarkSlot t={ctx.t} mark={stripView.mark}/>}
    </>
  ) : null;
  // The chosen box's mark sound plays with its beat in the arena's game (GameStage, brief R3): one sound per beat.
  // Hand-in, pass/fail and Jump sound after their visual state is on the page (S2 hooks for GPT's sound map).
  const [handInFeedback, setHandInFeedback] = useState<{ attempt: number; cue: 'pass' | 'fail' } | null>(null);
  // A failed hand-in encourages until the child edits again (P2 checker: it stayed on for the whole lesson).
  const [afterFail, setAfterFail] = useState(false);
  const soundedAttempt = useRef(attempts);
  // The worksheet tucks in with the hand-in sound (motion plan §3, shell kit): a 320 ms CSS beat, the same for any answer.
  const [tucking, setTucking] = useState(false);
  useEffect(() => {
    const before = soundedAttempt.current; soundedAttempt.current = attempts;
    if (attempts <= before) return;
    cue('handin'); setTucking(true);
    const timer = setTimeout(() => setTucking(false), 320);
    return () => clearTimeout(timer);
  }, [attempts]);
  useEffect(() => { if (handInFeedback) cue(handInFeedback.cue); }, [handInFeedback]);
  // The island's finale after a saved pass (motion plan §3, results 2): 'pass' feedback comes only once the pass is saved.
  const finale = handInFeedback?.cue === 'pass' ? handInFeedback.attempt : 0;
  // Wun's lantern glows once after a saved pass (the 'pass' feedback comes only once the pass is saved).
  const [wunGlow, setWunGlow] = useState(false);
  useEffect(() => { if (handInFeedback?.cue !== 'pass') return; setWunGlow(true); const timer = setTimeout(() => setWunGlow(false), 1400); return () => clearTimeout(timer); }, [handInFeedback]);
  useEffect(() => { const name = jumpCue(jump?.result ?? null); if (name) cue(name); }, [jump]);
  // A phone's keyboard (check 4): the focused table box stays inside the visual viewport as the keyboard opens.
  useEffect(() => {
    const view = typeof window === 'undefined' ? null : window.visualViewport;
    if (!phone || focusColumn === null || !view) return;
    const keep = () => {
      const box = document.activeElement instanceof HTMLElement ? document.activeElement : null; const at = box?.getBoundingClientRect();
      if (box && at && (at.bottom > view.offsetTop + view.height || at.top < view.offsetTop)) box.scrollIntoView({ block: 'center' });
    };
    view.addEventListener('resize', keep);
    return () => view.removeEventListener('resize', keep);
  }, [phone, focusColumn]);
  const points = pointsText(t, lesson.points);
  // In a retry, a status line under the score: there from the retry's first hand-in (the result's heading takes focus
  // then), filled when the server says the pass was clean, so it is read out once, as it arrives. No XP: that stays as it was.
  const retryLine = retrying || cleanLine
    ? <p className="trace-clean-retry" role="status">{cleanLine && <><Star size={18} fill="currentColor" aria-hidden="true"/>{t.cleanRetry}</>}</p>
    : null;

  // Practise again clears the hand-in, so the result goes; the app's finish (its next step) stays in its place.
  const resultCard = attempts > 0 && sheet.last && lastMarks ? (
      <ResultCard ctx={ctx} attempts={attempts} answer={sheet.last.answer} headingRef={resultRef} paper={paper} unlocked={unlocked} diffRef={diffRef} onUnlock={unlockDifference}
        checks={checks.map((check, i) => ({ label: checkLabel(lesson, check)[locale], passed: lastMarks[i] }))} lessonPassed={passed} finish={retryLine ? <>{retryLine}{props.finishSlot}</> : props.finishSlot}
        onWatch={() => paper && openReplay(paper.limit)} onGoTo={goToDifference} onWatchAll={() => openReplay(0)} onRecap={() => explainRef.current?.focus()}/>
    ) : passed && props.finishSlot && <div className="trace-finish">{props.finishSlot}</div>;
  // The deck keeps one tab open (the Owner 06:43): a click on the open tab leaves it open.
  // On a phone the deck is a bottom sheet (brief 3.1): a tab opens it, the open tab (or Close, or Esc) closes it.
  const openTool = (next: ToolKey | null) => {
    if (!next) return;
    if (phone && sheetOpen && next === deckOpen) { setSheetOpen(false); return; }
    setTool(next); setSheetOpen(true); if (next === 'crack') setCrackOpen(n => n + 1);
  };
  const tools: Tool[] = [
    // Before the first hand-in the Result tab says what fills it, with a way to the answer (brief 3.7).
    { key: 'result', label: t.resultTab, content: resultCard || <EmptyState vignette="scroll" text={t.resultEmptyState} action={t.resultGoAnswer} onAction={() => answerRef.current?.focus()}/> },
    { key: 'run', label: t.runLogTab, content: <RunLog id={id} t={ctx.t} recipe={recipe} lines={runLines} lineOf={lineOf} onRun={startRun}/> },
    { key: 'jump', label: t.toolJump, content: (
      // The math for a far round (the Owner 12:40): the rule from the child's rows, its sum, and the far check.
      <JumpMath id={id} t={ctx.t} example={table.example} recipe={jumpRecipe} family={family} rows={mine} chars={charNames} charTargets={charColumns}
        answerInCode={!!lesson.blank || !!lesson.boxes?.length || lesson.answer?.kind === 'blank' || lesson.answer?.kind === 'boxes'}
        onScratch={scratchLine} onTable={focusTable} onResult={setJump}/>
    ) },
    { key: 'crack', label: t.crackTitle, content: (
      // The computer's whole run only after a pass; once the answer was shown the worked answer has it.
      <CrackPattern ctx={ctx} mine={mine} focusColumn={focusColumn} whole={opened && !revealed} headingRef={crackRef} paperFull={paperFull} onWorkOut={workOut} onTable={focusTable} openSignal={crackOpen}/>
    ) },
    { key: 'scratch', label: t.calcTitle, content: <ScratchPaper ctx={ctx} lines={calc} onEdit={editCalc} onAdd={addCalc} onRemove={removeCalc} onPaste={pasteCalc}/> },
    { key: 'hints', label: t.hintsTitle, content: (
      // "Show one answer" waits while a hand-in saves (Relief's 15:15 P3 1): a pass in flight is no saved pass yet, so
      // it would ask with the before-a-pass cost and record the answer, which the server ignores once the pass is in.
      <HelpPanel ctx={ctx} hints={hints} revealed={revealed} facts={facts} hintReach={hintReach} mine={mine} workedRef={workedRef} answerWaits={saving}
        onReveal={revealHint} onAskAnswer={() => { if (!saving) { if (costly) askConfirm('answer'); else showAnswer(); } }}
        onWatchHint={i => openReplay(rounds.rows[Math.max(hintReach[i].round - 1, 0)]?.start ?? 0)} onWatchAll={() => openReplay(0)}/>
    ) },
  ];
  // The open tab: the one chosen, else the result once there is one, else the hints.
  const deckOpen: ToolKey = tool && tools.some(each => each.key === tool) ? tool : resultCard ? 'result' : 'hints';
  // Wun leans in while the child has Hints open (never on her own: the deck's default tab does not count). She stays the
  // step bar's decorative helper (the Owner's 11 Oct yes); Pong's face card under the game is the lesson's one guide card.
  const wun = <WunHelper step={done.filter(Boolean).length} won={finished} mood={traceFriendState({ glow: wunGlow, hintsOpen: tool === 'hints' && (!phone || sheetOpen), failedSend: afterFail && handInFeedback?.cue === 'fail', revealed, look: newLook() })}/>;
  const steps = <StepBar t={t} done={done} fixNotNeeded={passed && attempts <= 1} helper={wun}/>;
  const predictCard = <PredictCard t={t} question={lesson.predict[locale]} prediction={prediction} locked={attempts > 0} compact={wide} firstRef={predictRef}
    boxRef={predictBox} onFocusChange={where => { predictFocus.current = where; }} onPredict={predict}/>;

  // Pong's face card (kit FaceCard, G2 item 1): the one guide under the game. It reacts to what is really marked: a saved
  // pass or a clean run is right, a failed hand-in or a run that stops at a look again is a calm "hmm", a box in focus or
  // the open hints make him look. Its ticks are the hand-in's own checks, from the last hand-in only (a prediction is a
  // guess, never marked, so it ticks nothing).
  const failedNow = afterFail && handInFeedback?.cue === 'fail';
  const pongMood = run?.stop === 'look' || failedNow ? 'wrong' as const
    : finished || runClean ? 'right' as const
    : focusColumn !== null || (tool === 'hints' && (!phone || sheetOpen)) ? 'look' as const : 'idle' as const;
  const pongLine = run ? runSay : finished ? f.wellDone : failedNow ? py.sayWrong : t.hintsEmptyState;
  const pongTicks = checks.map((check, i) => {
    const state = lastMarks ? (lastMarks[i] ? 'right' as const : 'wrong' as const) : 'open' as const;
    return { state, label: `${checkLabel(lesson, check)[locale]} · ${state === 'right' ? py.judgedRight : state === 'wrong' ? py.judgedWrong : py.test.notChecked}` };
  });
  const pongCard = <FaceCard face={<img src={PONG_PORTRAIT} alt="" width={64} height={64}/>} name={f.pongName} line={pongLine}
    lineKey={run ? `run-${run.at}-${run.done}` : `${attempts}-${finished}-${failedNow}`} mood={pongMood} ticks={pongTicks} ticksLabel={f.pongTicks}/>;
  const focusToggle = <FocusToggle focused={focused} onToggle={() => setFocused(on => !on)} focusLabel={f.focus} showGameLabel={f.showGame}
    focusIcon={<EyeOff size={18} strokeWidth={2.25}/>} showGameIcon={<Eye size={18} strokeWidth={2.25}/>}/>;
  // The new look's card hands its game to the stage frame through this slot (a portal), so its own aside never draws one.
  const [stageSlot, setStageSlot] = useState<HTMLDivElement | null>(null);
  const crackLink = <a className="trace-link trace-crack-link" href={`#${id}-crack`} onClick={event => { event.preventDefault(); openCrack(); }}><ChartColumnIncreasing size={18} aria-hidden="true"/>{t.crackLink}<ArrowDown size={16} aria-hidden="true"/></a>;
  const misprints = misprintNotes(locale, trace.misprints).map(note => <p key={note} className="trace-help trace-misprint" role="note"><Prose text={note}/></p>);
  // After the work: Explain (after a pass), the notebook and the source, at the foot of the task zone.
  const after = <>
    {passed && <Explain ctx={ctx} facts={facts} same={same} card={card} headingRef={explainRef} onWatch={() => openReplay(0)} onPractise={() => { if (!saving) askConfirm('practise'); }} practiseWaits={saving}/>}
    <Notebook ctx={ctx} note={note} onNote={changeNote}/>
    <p className="trace-source"><strong>{t.source}:</strong> <Prose text={lesson.source[locale]}/></p>
  </>;
  const answerBox = (choose: () => void) => <AnswerBox ctx={ctx} answer={sheet.answer} answerRef={answerRef} notice={notice} error={error} saving={saving} changed={changedSince}
    onAnswer={value => { update({ ...sheet, answer: value.slice(0, 2000) }); if (notice === 'empty' && value.trim()) setNotice(''); }} onHandIn={skip => void handIn(skip)} onChoosePrediction={choose}/>;

  // Zone 1 · Trace (default look): the code as printed, its misprint notes and What the code does, scrolling on their own.
  const traceZone = focus ? null : (
    <ZonePanel id={`${id}-trace`} title={f.traceZone} icon={<CodeXml size={20} strokeWidth={2.25}/>} more={f.moreBelow}>
      <div className="trace-code" data-tour="code">
        <CodeView lines={code} firstLine={lesson.firstLine} active={active?.line ?? 0} hl={active?.hl} label={t.codeLabel} currentLabel={t.currentLine} labelLang={locale}
          zoom zoomLabels={{ zoom: t.zoom, close: t.zoomClose }}/>
        {/* E18: the code stays as printed; a misprint the program reads differently is said under it. */}
        {misprints}
        <CodeStage id={id} locale={locale} t={ctx.t} example={table.example} recipe={recipe} family={family} rows={mine} focus={stageFocus}
          chars={charNames} charTargets={charColumns} settled={settled} onPick={pickCell}/>
      </div>
    </ZonePanel>
  );
  // Zone 2 · Task: the question, the steps, Predict, the working table, the tools, the answer and Hand in. One DOM order at
  // every width (= tab order). The new look's same-frame card holds its own code, round boxes and answer, so it is the task.
  const taskZone = (
    <ZonePanel id={`${id}-task`} title={f.taskZone} icon={<ClipboardList size={20} strokeWidth={2.25}/>} meta={focusToggle} more={f.moreBelow}>
      {focus ? <>
        <TraceFocus ctx={ctx} rows={sheet.rows} focusRequest={focusRequest} onEdit={editCell} onAdd={addRound} predicted={!!prediction} submitted={!!sheet.last} prediction={predictCard}
          answer={answerBox(() => { setPredictionRequest(n => n + 1); requestAnimationFrame(() => predictRef.current?.focus()); })}
          onFocusColumn={column => { setFocusColumn(column); setTyping(null); }} toolsOpen={!!tool} predictionRequest={predictionRequest}
          looks={(row, view) => rowViews({ ...recipe, sent: view.sent }, family, view.rows, row, charNames, charColumns).flatMap((cell, c) => (cell?.mark === 'look' ? [c] : []))}
          topLink={crackLink}
          result={resultCard} tools={<ToolsTray id={id} title={t.toolsTitle} open={tool} onOpen={openTool} tools={tools.filter(item => item.key !== 'result')}/>} toolsLabel={tools.filter(item => item.key !== 'result').map(item => item.label).join(' · ')}
          stage={(row, _checked, explanation, view) => (stageSlot ? createPortal(<><GameStage id={id} finished={finished} locale={locale} t={ctx.t} example={table.example}
            recipe={{ ...recipe, sent: view.sent }} family={family}
            rows={view.rows} row={row} col={view.col} chars={charNames} charTargets={charColumns} settled={column => !(typing && typing.row === row && typing.col === column)} onPick={(r, c) => { if (r >= table.example && r < rounds.rows.length) workOut(r + 1, c, ''); }} onChoose={(r, c) => { if (r >= table.example && r < rounds.rows.length) workOut(r + 1, c, ''); }}
            module={lesson.module} code={code} explorer={props.explorer} run={runButton} say={run ? runSay : explanation || focusText(locale, table).watch}/>
            {explanation && <p className="trace-focus-stage-change" role="status">{explanation}</p>}</>, stageSlot) : null)}/>
        {misprints.length > 0 && <div className="trace-code">{misprints}</div>}
      </> : <>
        <section className="trace-sheet" aria-labelledby={`${id}-question`} data-long-code={longCode(code) || undefined}>
          <header>
            <div className="trace-sheet-label">
              <p>{fill(t.sheet, { paper: lesson.paper.name[locale], number: lesson.number, questions: lesson.paper.questions })}</p>
              <span className="trace-chip">{points}</span>
              {/* The way in to Crack the pattern, at the top of every lesson (Owner, 9 Oct 05:17: "i cant even find where it is"). */}
              {crackLink}
            </div>
            {/* Prose: a prompt may name code or sets (2566m Q4's "set A"), which Thai shows as code. The points show once, in the chip. */}
            <h2 id={`${id}-question`}>{lesson.number}. <Prose text={lesson.prompt[locale]}/></h2>
            {/* E21: the output the question gives, as the compiled program prints it. */}
            {lesson.answer?.kind === 'boxes' && (
              <figure className="trace-goal">
                <figcaption>{t.goalTitle}</figcaption>
                <pre className="trace-output" translate="no" lang="en" dir="ltr">{trace.stdout.replace(/\n$/, '')}</pre>
              </figure>
            )}
            <p className="trace-instruction">{t.instruction}</p>
          </header>
          {steps}
          {predictCard}
        </section>
        <div className="trace-work" data-pinned={pinned || undefined} data-tuck={tucking || undefined}>
          {/* Phone and tablet: the pinned copy of the game (visual only and inert; the stage's live region says the marks). */}
          {/* Always there on a narrow page (an empty 0-height pin), so the column's gaps never change; its game only while pinned. */}
          {!wide && <div className="trace-game-pin" aria-hidden="true" inert>
            {pinned && <GameStage id={`${id}-pin`} replay={runRound} finale={finale} finished={finished} runCheer={runCheer} failedSend={handInFeedback?.cue === 'fail' ? handInFeedback.attempt : 0} failedFriend={afterFail} locale={locale} t={ctx.t} example={table.example} recipe={recipe} family={family} rows={mine} row={Math.min(stageFocus.row, mine.length - 1)}
              col={stageFocus.col} chars={charNames} charTargets={charColumns} settled={settled} jump={jump} onPick={pickCell} onChoose={chooseCell} module={lesson.module} code={code} quiet/>}
          </div>}
          <ScratchTable ctx={ctx} rows={sheet.rows} flag={flag} focusColumn={focusColumn} runRow={runStep?.row ?? null} canAdd={canAdd} canRemove={canRemove}
            onEdit={editCell} onFocusColumn={column => { setFocusColumn(column); if (column === null) setTyping(null); }} onLeaveCell={() => setTyping(null)} onFocusCell={(row, col) => setStageCell({ row, col })} stripNote={stripNote} stripLabel={stripLabel}
            onWatchExample={() => openReplay(0)} onAdd={addRound} onRemove={removeRound} colours={columnColours}/>
        </div>
        <div className="trace-panel">
          {/* The deck: the result, the hints and the tools as tabs, one open at a time (the Owner 06:43); the answer and Hand in under it. */}
          <ToolsTray id={id} title={t.toolsTitle} open={phone && !sheetOpen ? null : deckOpen} onOpen={openTool} tools={tools}
            sheet={phone ? { closeLabel: t.sheetClose, onClose: () => setSheetOpen(false) } : undefined}/>
          {answerBox(() => predictRef.current?.focus())}
        </div>
      </>}
      {after}
    </ZonePanel>
  );
  // Zone 3 · Stage: the module's own game (slimes, garden or letter train) in the kit's frame, Pong's card under it.
  const stageZone = (
    <StageFrame label={t.gameTitle} title={t.gameTitle} more={f.moreBelow} footer={pongCard}>
      {focus ? <div ref={setStageSlot} className="trace-arena" data-fit="" data-tour="game"/> : (
        <div ref={arenaRef} className="trace-arena" data-fit="" data-tour="game">
          <GameStage id={id} replay={runRound} finale={finale} finished={finished} runCheer={runCheer} failedSend={handInFeedback?.cue === 'fail' ? handInFeedback.attempt : 0} failedFriend={afterFail} locale={locale} t={ctx.t} example={table.example} recipe={recipe} family={family} rows={mine} row={Math.min(stageFocus.row, mine.length - 1)}
            col={stageFocus.col} chars={charNames} charTargets={charColumns} settled={settled} jump={jump} onPick={pickCell} onChoose={chooseCell} module={lesson.module} code={code}
            run={runButton} say={run ? runSay : undefined} explorer={props.explorer}/>
          {/* The run's end, said once (where it stopped, never a value); its steps are visual. */}
          <p className="trace-sr trace-run-say" aria-live="polite">{run?.done ? runSay : ''}</p>
        </div>
      )}
    </StageFrame>
  );

  return (
    <ProseContext.Provider value={{ locale, words, learner }}>
      {/* data-entry: a table box has focus, so a phone hides its bottom bar and sheet (brief 3.1, check 4). */}
      {/* data-tour*: the guided tour's anchors (GPT S7): five parts, the module for per-learner, per-module memory. */}
      <div className="trace-player" lang={locale} data-workspace="" data-wide={wide || undefined} data-phone={phone || undefined} data-entry={focusColumn !== null || undefined} data-game-out={(!wide && gameOut) || undefined} data-tour-module={lesson.module || undefined}>
        {!focus && <a className="trace-skip" href={`#${id}-answer`} onClick={event => { event.preventDefault(); answerRef.current?.focus(); }}>{t.skipToAnswer}</a>}
        <TrainPlaybackContext.Provider value={trainOwnership}>
          <LessonWorkspace label={f.workspace} trace={traceZone} task={taskZone} stage={stageZone} focused={focused}/>
        </TrainPlaybackContext.Provider>
        {replay && (
          <ReplayDialog ctx={ctx} gate={gate} start={replay.at} open={!opened && !revealed} trap={sheet.trap} mine={mine}
            flag={pause && (pause.kind === 'wrong' || pause.kind === 'empty') ? { round: pause.round, col: pause.col } : null}
            drawn={drawn} onDraw={() => setDrawn(value => !value)}
            onTrap={value => update({ ...sheet, trap: value })} onWatched={() => { if (!sheet.watched) update({ ...sheet, watched: true }); }} onClose={closeReplay}/>
        )}
        {confirm && (
          <ConfirmDialog message={confirm === 'answer' ? (retrying ? t.confirmAnswerRetry : t.confirmAnswer) : t.confirmPractise} yes={confirm === 'answer' ? t.confirmYes : t.confirmPractiseYes} no={t.confirmNo}
            onYes={() => { const kind = confirm; setConfirm(null); if (kind === 'answer') showAnswer(); else { practiseAgain(); launcher.current?.focus(); } }} onNo={closeConfirm}/>
        )}
      </div>
    </ProseContext.Provider>
  );
}
