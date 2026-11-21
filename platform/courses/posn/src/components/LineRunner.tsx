// The line runner (fastx phase 1): step through a program line by line, its variable boxes as CPython held them before
// each line (text keeps its quotes, so '5' and 5 look different), the input tape and what it has printed so far. A lesson's
// states are recorded by scripts/py-run-steps.py; a code step's Run (D1) records the child's own program in the worker.
// Nothing here evaluates Python.
import { useCallback, useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type KeyboardEvent, type Ref } from 'react';
import { createPortal } from 'react-dom';
import { CodeLines, VariableWatch, ZoomViewer, useKeepInView } from '@algorithmics/ui';
import { fill, shownValue } from '../trace-core.ts';
import { PyRunLog, runLog, type LogRow } from './PyRunLog.tsx';
import { useScrollStop } from './scrollStop.ts';
import { Check, Maximize2, X } from 'lucide-react';
import { guessFirstSaved, lineGuess, saveGuessFirst } from './guessFirst.ts';
import type { PyCopy } from '../pysteps/copy.ts';
import type { PyRunnerStep } from '../pysteps/types.ts';

/**
 * Play / Pause as one button that keeps one width: both words sit in the same cell and the one not in use is hidden
 * (screen readers skip it too). On a phone the trace controls wrapped to two rows while it said the longer word and went
 * back to one when it changed, moving the page under the learner (P1·B layout shift at 375, TH "หยุดชั่วคราว" / "เล่น").
 */
export function PlayPauseLabel({ playing, t }: { playing: boolean; t: Pick<PyCopy, 'play' | 'pause'> }) {
  return <span className="trace-swap"><span data-on={playing || undefined} aria-hidden={!playing || undefined}>{t.pause}</span><span data-on={!playing || undefined} aria-hidden={playing || undefined}>{t.play}</span></span>;
}
type CodeFigureProps = { code: string; current?: number; errorLine?: number; label: string };
/** C2 T5: zoom adds a separate Zoom button under the code (ZoomViewer trigger="button"), so the code box keeps its own
 * keyboard scroll stop and is never nested inside a button. Both words come from the lesson copy. */
export function CodeBlock(props: CodeFigureProps & ({ zoom?: false; zoomLabels?: undefined } | { zoom: true; zoomLabels: { zoom: string; close: string } })) {
  const { zoom, zoomLabels, ...figure } = props;
  if (!zoom) return <CodeFigure {...figure}/>;
  return <ZoomViewer trigger="button" zoomLabel={zoomLabels.zoom} closeLabel={zoomLabels.close} title={figure.label}
    zoomIcon={<Maximize2 size={20} strokeWidth={2.25} aria-hidden="true"/>}
    closeIcon={<X size={20} strokeWidth={2.25} aria-hidden="true"/>}
    zoomed={<CodeFigure {...figure}/>}>
    <CodeFigure {...figure}/>
  </ZoomViewer>;
}
function CodeFigure({ code, current, errorLine, label }: CodeFigureProps) {
  const lines = code.replace(/\n$/, '').split('\n');
  const box = useRef<HTMLElement>(null);
  // F1: a code step caps the replay's height; the current line stays in view inside the box only (scrollIntoView would
  // also scroll the page during auto-play). Setting scrollTop never animates, so reduced motion needs nothing more.
  useEffect(() => {
    const el = box.current;
    if (!el || !current || !(el.scrollHeight > el.clientHeight)) return;
    const row = el.querySelector?.('ol')?.children[current - 1] as HTMLElement | undefined;
    if (!row) return;
    const top = row.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop;
    if (top < el.scrollTop) el.scrollTop = top;
    else if (top + row.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = top + row.offsetHeight - el.clientHeight;
  }, [current]);
  const scrolls = useScrollStop(box, code);
  return (
    <figure ref={box} className="py-code" aria-label={label} tabIndex={scrolls ? 0 : undefined}>
      <ol translate="no" lang="en" dir="ltr">
        {lines.map((text, i) => <li key={i} aria-current={current === i + 1 ? 'step' : undefined} data-error={errorLine === i + 1 || undefined}><code>{text || ' '}</code></li>)}
      </ol>
    </figure>
  );
}

/** A Run that stopped with an error: shown on the last step, text in a child's words, detail = Python's own message,
 * out = the run's whole screen (the stopping line may print before it stops, e.g. input('Name: ') before EOFError). */
export interface RunnerError { line: number | null; text: string; detail?: string; out?: string }
export const STEP_MS = 700;
// The device's reduced-motion setting keeps a replay still (it starts at step 1). The app's calm mode (Lite, Motion off:
// data-motion=calm) still steps by itself, slower, so a Run acts out its lines on phones too (Relief 06:28 P2 5).
const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const calmApp = () => typeof document !== 'undefined' && document.documentElement?.dataset?.motion === 'calm';
export const CALM_STEP_MS = 850;
const stepMs = () => (calmApp() ? CALM_STEP_MS : STEP_MS);
/** "Run to the end" plays the rest in about this long in all (Owner 19 Oct: too many clicks before a child can answer). */
const RUN_ALL_MS = 2500;

/**
 * Where a replay is: the step on screen, auto-play (700 ms a step, never with prefers-reduced-motion), Back/Next and the
 * arrow keys. H1: a code step spreads it over the editor, the action row, the console and the game, so it is a hook; a new
 * `key` (a new Run) starts it again from the options as they are then.
 */
export function useLineRunner(count: number, { autoPlay = false, startAtEnd = false, startAt = 0, onStep, key }: {
  autoPlay?: boolean; startAtEnd?: boolean; startAt?: number; onStep?: (at: number) => void; key?: unknown;
} = {}) {
  const last = Math.max(0, count - 1);
  const fresh = () => {
    const playing = autoPlay && !startAtEnd && last > 0 && !reducedMotion();
    // auto: this replay started playing by itself (a later Pause or Play does not change it)
    return { key, at: startAtEnd ? last : Math.min(startAt, last), playing, auto: playing, ended: startAtEnd || last === 0 || startAt >= last, ms: stepMs() };
  };
  const [kept, setState] = useState(fresh);
  let state = kept;
  if (state.key !== key) { state = fresh(); setState(state); }
  // the latest onStep, so go and manual stay the same functions (the run log's memoised rows get a stable onJump)
  const stepRef = useRef(onStep);
  useEffect(() => { stepRef.current = onStep; });
  const go = useCallback((next: number) => {
    const to = Math.max(0, Math.min(last, next));
    setState(was => ({ ...was, at: to, ...(to === last ? { ended: true, playing: false } : {}) }));
    stepRef.current?.(to);
  }, [last]);
  const { at, playing } = state;
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => go(at + 1), state.ms);
    return () => clearTimeout(timer);
  }, [playing, at, go, state.ms]);
  const manual = useCallback((next: number) => { setState(was => ({ ...was, playing: false })); go(next); }, [go]);
  const toggle = () => { if (playing) setState(was => ({ ...was, playing: false })); else { if (at >= last) go(0); setState(was => ({ ...was, playing: true, ms: stepMs() })); } };
  const runAll = () => {
    if (at >= last) return;
    if (reducedMotion()) { manual(last); return; }
    // Calm steps at a pace a child can follow (each held pose readable), not the quick sweep.
    setState(was => ({ ...was, playing: true, ms: calmApp() ? Math.max(450, Math.min(CALM_STEP_MS, Math.round(4 * RUN_ALL_MS / (last - at)))) : Math.max(60, Math.min(250, Math.round(RUN_ALL_MS / (last - at)))) }));
  };
  // ArrowLeft/Right step; a key a tab list or a run-log row already used (defaultPrevented) is theirs
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault(); manual(at + (event.key === 'ArrowRight' ? 1 : -1));
  };
  return { at, last, playing, ended: state.ended, auto: state.auto, go, manual, toggle, runAll, onKeyDown };
}

/** The status line: the line that runs next, the line a crash stopped on, or the end. */
export const runnerSays = (t: PyCopy, line: number, stoppedLine: number) => (stoppedLine ? fill(t.stoppedAt, { n: stoppedLine }) : line ? fill(t.line, { n: line }) : t.end);

const NOTE_MAX = 48;
/**
 * H1: the editor's notes at the end of each line at replay step `at`: what the line did the last time it ran before `at`
 * (its run-log row: boxes changed, what it printed, a call), and on the last step the error's type on the line that stopped
 * ("TypeError"; the step cap's plain sentence, shortened). A line whose last run changed nothing has no note.
 */
export function debugNotes(rows: readonly LogRow[], at: number, last: number): Map<number, string> {
  const notes = new Map<number, string>();
  for (const row of rows) {
    if (row.kind === 'note' || (row.kind === 'error' ? at < last : row.step >= at)) continue;
    const parts = row.parts.map(part => (row.kind === 'error' && part.code ? part.text.split(':')[0]!.trim() : part.text));
    const text = parts.join(', ');
    if (text) notes.set(row.line, text.length > NOTE_MAX ? `${text.slice(0, NOTE_MAX - 1)}…` : text);
    else notes.delete(row.line);
  }
  return notes;
}

/** What a lesson screen's own button can ask of the runner (P1: the dock's main button runs the next line). */
export interface LineRunnerHandle { next(): void }

/** P1 rebuild: which variables changed on this step (their value differs from the step before, or they are new). */
export function changedNames(steps: readonly PyRunnerStep[], at: number): Set<string> {
  const now = steps[at]?.vars ?? {}, before = at > 0 ? steps[at - 1]?.vars ?? {} : undefined;
  if (!before) return new Set();
  return new Set(Object.keys(now).filter(name => before[name] !== now[name]));
}

export function LineRunner({ code, steps, input = [], t, onStep, autoPlay = false, error, startAtEnd = false, startAt = 0, cut = false, runAll: offerRunAll = false, handle, quiet = false, guess: offerGuess = false, kit }: {
  code: string; steps: readonly PyRunnerStep[]; input?: readonly string[]; t: PyCopy; onStep?: (at: number) => void;
  /** A "Run to the end" button beside Back/Next (guess and question steps; Owner 19 Oct). */
  runAll?: boolean;
  /** Play the steps by themselves (700 ms each) with a Play/Pause button; never with prefers-reduced-motion. */
  autoPlay?: boolean; error?: RunnerError;
  /** Open on the last step without auto-play (a replay cut at the step cap: 1000 steps are too many to play). */
  startAtEnd?: boolean;
  /** Open on this step (E2: the current step comes back with its runner where the child left it). */
  startAt?: number;
  /** The trace stopped early (traceCut): the run log ends with that note. */
  cut?: boolean;
  /** P1: the lesson flow's dock drives the runner through this, so the screen has one main button. */
  handle?: Ref<LineRunnerHandle>;
  /** P1: the dock holds the main button, so the runner's own Next line is a plain button. */
  quiet?: boolean;
  /** P9: offer the "Guess first" switch (practice only: never graded, scored or sent anywhere). */
  guess?: boolean;
  /** P1 rebuild (the 3-zone lesson): the kit's code lines and variable watch, and the controls go to the trace zone's
   *  foot (`controls`, the foot's element) so they stay in reach while the code scrolls. Without a foot they stay here. */
  kit?: { controls: HTMLElement | null };
}) {
  const detailId = useId();
  const rows = useMemo(() => runLog(steps, code, error, t, cut), [steps, code, error, t, cut]);
  const { at, last, playing, ended, manual, toggle, runAll, onKeyDown } = useLineRunner(steps.length, { autoPlay, startAtEnd, startAt, onStep });
  useImperativeHandle(handle, () => ({ next: () => { if (at < last) manual(at + 1); } }), [at, last, manual]);
  const state = steps[Math.min(at, last)]!;
  const crashed = at === last ? error : undefined;
  const names = Object.entries(state.vars);
  const stoppedLine = crashed ? (crashed.line ?? state.line) : 0;
  const finalOut = error?.out ?? steps[last]!.out;
  // P9: read the device's saved switch after the first paint, so the server markup and the first render agree.
  const [guessOn, setGuessOn] = useState(false);
  useEffect(() => { if (offerGuess) setGuessOn(guessFirstSaved()); }, [offerGuess]);
  const [picked, setPicked] = useState<{ at: number; option: string } | null>(null);
  const question = useMemo(() => (offerGuess && guessOn ? lineGuess(steps, at) : undefined), [offerGuess, guessOn, steps, at]);
  const pick = picked?.at === at ? picked.option : undefined;
  const askId = `${detailId}-guess`;
  const errorLine = crashed ? (crashed.line ?? state.line) || undefined : undefined;
  const keep = useKeepInView<HTMLDivElement>('[data-now], [data-error]', `${state.line}:${errorLine ?? ''}`);
  const changed = useMemo(() => changedNames(steps, Math.min(at, last)), [steps, at, last]);
  const controls = (
    <div className="py-runner-controls" role={kit ? 'group' : undefined} aria-label={kit ? t.flow.traceControls : undefined}>
      {/* aria-disabled, not disabled: focus stays on Back or Next at either end of the replay */}
      <button type="button" className="trace-btn" aria-disabled={at === 0 || undefined} onClick={() => { if (at > 0) manual(at - 1); }}>{t.back}</button>
      {autoPlay && last > 0 && <button type="button" className="trace-btn" onClick={toggle}><PlayPauseLabel playing={playing} t={t}/></button>}
      <button type="button" className={quiet ? 'trace-btn' : 'trace-btn primary'} aria-disabled={at >= last || undefined} onClick={() => { if (at < last) manual(at + 1); }}>{t.forward}</button>
      {offerRunAll && last > 1 && <button type="button" className="trace-btn" aria-disabled={at >= last || playing || undefined} onClick={runAll}>{t.runAll}</button>}
      {kit && last > 0 && <button type="button" className="trace-btn" aria-disabled={at === 0 || undefined} onClick={() => { if (at > 0) manual(0); }}>{t.flow.reset}</button>}
      {offerGuess && last > 0 && (
        <button type="button" role="switch" aria-checked={guessOn} className="trace-btn py-guess-switch"
          onClick={() => { const on = !guessOn; setGuessOn(on); saveGuessFirst(on); }}>
          {t.guessFirst}<span className="py-guess-state" aria-hidden="true">{guessOn ? t.guessOn : t.guessOff}</span>
        </button>
      )}
    </div>
  );
  return (
    <section className={kit ? 'py-runner kit-runner' : 'py-runner'} aria-label={t.code} onKeyDown={onKeyDown}>
      {kit
        ? <div ref={keep} className="kit-runner-code" translate="no" dir="ltr"><CodeLines label={t.code} lines={code.replace(/\n$/, '').split('\n')} current={state.line || undefined} currentWord={t.flow.runsNow} errorLine={errorLine} errorWord={t.flow.errorHere}/></div>
        : <CodeBlock code={code} current={state.line || undefined} errorLine={errorLine} label={t.code}/>}
      <div className="py-runner-side">
        {input.length > 0 && <div className="py-tape"><h3>{t.input}</h3><ol translate="no" lang="en">{input.map((value, i) => <li key={i}><kbd>{value}</kbd></li>)}</ol></div>}
        {kit
          ? <VariableWatch title={t.boxes} vars={names.map(([name, value]) => ({ name, value: <span translate="no" lang="en" dir="ltr">{shownValue(value)}</span>, changed: changed.has(name) }))} empty={t.boxesEmpty} changedWord={t.flow.changed}/>
          : <div className="py-boxes"><h3>{t.boxes}</h3>
          {names.length ? <ul translate="no" lang="en" dir="ltr">{names.map(([name, value]) => <li key={name}><span className="py-box-name">{name}</span><span className="py-box-value">{shownValue(value)}</span></li>)}</ul>
            : <p className="trace-help">{t.boxesEmpty}</p>}
        </div>}
        <PyRunLog rows={rows} at={at} t={t} onJump={manual} veil={!!question && !playing && pick === undefined}/>
        <div className="py-output"><h3>{t.output}</h3><pre translate="no" lang="en" dir="ltr">{(crashed ? finalOut : state.out) || t.noOutput}</pre>
          {crashed && (
            <div className="py-run-error">
              <strong>{crashed.text}</strong>
              {crashed.detail && <>
                <h4 id={detailId}>{t.pyDetail}</h4>
                <pre className="py-error-detail" tabIndex={0} aria-labelledby={detailId} translate="no" lang="en" dir="ltr">{crashed.detail}</pre>
              </>}
            </div>
          )}
        </div>
        <p className="py-runner-now" role="status" aria-live={playing ? 'off' : 'polite'}>{runnerSays(t, state.line, stoppedLine)}</p>
        {question && !playing && (
          <div className="py-guess" role="group" aria-labelledby={askId}>
            <p className="py-guess-ask" id={askId}>{fill(t.guessAsk, { n: question.line, name: question.name })}</p>
            <div className="py-guess-options">
              {question.options.map(option => {
                const mark = pick === option ? (option === question.right ? 'right' : 'wrong') : undefined;
                return (
                  <button key={option} type="button" className="trace-btn py-guess-option" aria-pressed={pick === option}
                    aria-disabled={(pick !== undefined && pick !== option) || undefined} data-mark={mark}
                    onClick={() => { if (pick === undefined) setPicked({ at, option }); }}>
                    {mark === 'right' ? <Check size={18} strokeWidth={3} aria-hidden="true"/> : mark === 'wrong' ? <X size={18} strokeWidth={3} aria-hidden="true"/> : null}
                    <code translate="no" lang="en" dir="ltr">{option}</code>
                  </button>
                );
              })}
            </div>
            <p className="py-guess-say" role="status">{pick === undefined ? t.guessPractice : pick === question.right ? t.guessRight : fill(t.guessWrong, { name: question.name })}</p>
          </div>
        )}
        {autoPlay && <p className="py-sr" aria-live="polite">{ended ? `${t.output}: ${finalOut || t.noOutput} ${error?.text ?? ''}`.trim() : ''}</p>}
        {kit?.controls ? createPortal(controls, kit.controls) : controls}
      </div>
    </section>
  );
}
