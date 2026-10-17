// The line runner (fastx phase 1): step through a program line by line, its variable boxes as CPython held them before
// each line (text keeps its quotes, so '5' and 5 look different), the input tape and what it has printed so far. A lesson's
// states are recorded by scripts/py-run-steps.py; a code step's Run (D1) records the child's own program in the worker.
// Nothing here evaluates Python.
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { fill } from '../trace-core.ts';
import { PyRunLog, runLog } from './PyRunLog.tsx';
import type { PyCopy } from '../pysteps/copy.ts';
import type { PyRunnerStep } from '../pysteps/types.ts';

export function CodeBlock({ code, current, errorLine, label }: { code: string; current?: number; errorLine?: number; label: string }) {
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
  return (
    <figure ref={box} className="py-code" aria-label={label}>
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
const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function LineRunner({ code, steps, input = [], t, onStep, autoPlay = false, error, startAtEnd = false, startAt = 0, cut = false, logSlot }: {
  code: string; steps: readonly PyRunnerStep[]; input?: readonly string[]; t: PyCopy; onStep?: (at: number) => void;
  /** Play the steps by themselves (700 ms each) with a Play/Pause button; never with prefers-reduced-motion. */
  autoPlay?: boolean; error?: RunnerError;
  /** Open on the last step without auto-play (a replay cut at the step cap: 1000 steps are too many to play). */
  startAtEnd?: boolean;
  /** Open on this step (E2: the current step comes back with its runner where the child left it). */
  startAt?: number;
  /** The trace stopped early (traceCut): the run log ends with that note. */
  cut?: boolean;
  /** G1: render the run log here instead (a code step from 1600 puts it in the left column under Run/Check). A portal, so
   * its rows still move the replay and the arrow keys still reach the runner; it sits after Run/Check in the tab order. */
  logSlot?: Element | null;
}) {
  const detailId = useId();
  const rows = useMemo(() => runLog(steps, code, error, t, cut), [steps, code, error, t, cut]);
  const last = steps.length - 1;
  const [at, setAt] = useState(startAtEnd ? last : Math.min(startAt, last));
  const [playing, setPlaying] = useState(() => autoPlay && !startAtEnd && last > 0 && !reducedMotion());
  const [ended, setEnded] = useState(startAtEnd || last === 0 || startAt >= last);
  const state = steps[Math.min(at, last)]!;
  // the latest onStep, so go and manual stay the same functions (the run log's memoised rows get a stable onJump)
  const stepRef = useRef(onStep);
  useEffect(() => { stepRef.current = onStep; });
  const go = useCallback((next: number) => {
    const to = Math.max(0, Math.min(last, next));
    setAt(to); stepRef.current?.(to);
    if (to === last) { setEnded(true); setPlaying(false); }
  }, [last]);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => go(at + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, at, go]);
  const manual = useCallback((next: number) => { setPlaying(false); go(next); }, [go]);
  const crashed = at === last ? error : undefined;
  const names = Object.entries(state.vars);
  const stoppedLine = crashed ? (crashed.line ?? state.line) : 0;
  const finalOut = error?.out ?? steps[last]!.out;
  return (
    <section className="py-runner" aria-label={t.code} onKeyDown={event => {
      if ((event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault(); manual(at + (event.key === 'ArrowRight' ? 1 : -1));
    }}>
      <CodeBlock code={code} current={state.line || undefined} errorLine={crashed ? (crashed.line ?? state.line) || undefined : undefined} label={t.code}/>
      <div className="py-runner-side">
        {input.length > 0 && <div className="py-tape"><h4>{t.input}</h4><ol translate="no" lang="en">{input.map((value, i) => <li key={i}><kbd>{value}</kbd></li>)}</ol></div>}
        <div className="py-boxes"><h4>{t.boxes}</h4>
          {names.length ? <ul translate="no" lang="en" dir="ltr">{names.map(([name, value]) => <li key={name}><span className="py-box-name">{name}</span><span className="py-box-value">{value}</span></li>)}</ul>
            : <p className="trace-help">{t.boxesEmpty}</p>}
        </div>
        {logSlot ? createPortal(<PyRunLog rows={rows} at={at} t={t} onJump={manual}/>, logSlot) : <PyRunLog rows={rows} at={at} t={t} onJump={manual}/>}
        <div className="py-output"><h4>{t.output}</h4><pre translate="no" lang="en" dir="ltr">{(crashed ? finalOut : state.out) || t.noOutput}</pre>
          {crashed && (
            <div className="py-run-error">
              <strong>{crashed.text}</strong>
              {crashed.detail && <>
                <h5 id={detailId}>{t.pyDetail}</h5>
                <pre className="py-error-detail" tabIndex={0} aria-labelledby={detailId} translate="no" lang="en" dir="ltr">{crashed.detail}</pre>
              </>}
            </div>
          )}
        </div>
        <p className="py-runner-now" role="status" aria-live={playing ? 'off' : 'polite'}>{stoppedLine ? fill(t.stoppedAt, { n: stoppedLine }) : state.line ? fill(t.line, { n: state.line }) : t.end}</p>
        {autoPlay && <p className="py-sr" aria-live="polite">{ended ? `${t.output}: ${finalOut || t.noOutput} ${error?.text ?? ''}`.trim() : ''}</p>}
        <div className="py-runner-controls">
          <button type="button" className="trace-btn" disabled={at === 0} onClick={() => manual(at - 1)}>{t.back}</button>
          {autoPlay && last > 0 && <button type="button" className="trace-btn" onClick={() => { if (playing) setPlaying(false); else { if (at >= last) go(0); setPlaying(true); } }}>{playing ? t.pause : t.play}</button>}
          <button type="button" className="trace-btn primary" disabled={at >= last} onClick={() => manual(at + 1)}>{t.forward}</button>
        </div>
      </div>
    </section>
  );
}
