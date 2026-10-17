// A code step of the Python step player (CP-B; the body of the B2 coding player): fix the bug or write the program in the
// CodeMirror editor, run in the browser by the Pyodide runtime (runtime/client.ts). It never knows a right answer: Run shows
// what the program does with the first example's input, and Check runs it on every case the server hands over for this step
// (onCaseInputs) and sends the outputs to the server (onCheckCases), which judges them. D2: after every Run the evidence
// panel puts the first example's expected lines next to the program's screen (pycode/evidence.ts); the two hints (the
// step's hint 1 and the skeleton) are free from the start; a nudge after 2 wrong checks, Show me how ('<step>:how') after
// 3 at half points. PyStepsPlayer loads this file lazily (React.lazy), so
// the editor and Pyodide never reach the step player's chunk or a written-test lesson's.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cue } from '@algorithmics/course-sdk';
import { fill } from '../trace-core.ts';
import { CodeBlock, LineRunner } from '../components/LineRunner.tsx';
import { Prose } from '../components/Prose.tsx';
import { WunHelper } from '../components/WunHelper.tsx';
import { useMedia } from '../components/useMedia.ts';
import { HintBody } from '../components/HintBody.tsx';
import type { PyCopy } from '../pysteps/copy.ts';
import type { PyAsk } from '../pysteps/types.ts';
import type { Copy, Hint, Locale } from '../types.ts';
import { explain } from './explain.ts';
import { evidence, type Evidence, type RunEnd } from './evidence.ts';
import { PythonEditor, type PythonEditorHandle } from './PythonEditor.tsx';
import { runPython, runPythonCases, type RunResult } from './runtime/client.ts';
import { TRACE_MAX_STEPS } from './runtime/execute.ts';
import type { PyCaseInput, PyCheckResult } from './types.ts';
import type { DraftLast } from '../pysteps/draft.ts';
import './pycode.css';

/** What Check sends the server for each case: the screen output and whether Python stopped with an error or ran too long. */
export interface PyCaseOutput { id: string; out: string; error: string | null; timedOut: boolean }
export type CodeAsk = Extract<PyAsk, { kind: 'code' }>;
/** G1: from this width the run log sits in the left column under Run/Check (pycode.css, min-width:1600px). */
export const LOG_LEFT = '(min-width: 1600px)';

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
  /** F1: the player's side rail on a wide screen (null: phone, tablet or a server render): the hints, Show me how and the
   * model go there, so they come before the editor in the page as on screen; otherwise they stay last, under the verdict. */
  rail?: HTMLElement | null;
}

const stdin = (input: readonly string[]) => input.join('\n');

/** The two columns and the sentence; the first different line is marked in words and points at the sentence. */
function EvidencePanel({ ev, id, t }: { ev: Evidence; id: string; t: PyCopy }) {
  const column = (heading: string, lines: readonly string[], key: string) => (
    <div className="pc-ev-col" role="group" aria-labelledby={`${id}-${key}`}>
      <h5 id={`${id}-${key}`}>{heading}</h5>
      {lines.length ? <ol>{lines.map((line, i) => {
        const marked = ev.first === i + 1;
        return <li key={i} data-diff={marked || undefined} aria-describedby={marked ? `${id}-ev-line` : undefined}>
          <span className="pc-ev-n" aria-hidden="true">{i + 1}</span><code translate="no" lang="en" dir="ltr">{line || ' '}</code>{marked && <span className="pc-ev-mark">{t.differs}</span>}
        </li>;
      })}</ol> : <p className="pc-ev-none">{t.noOutput}</p>}
    </div>
  );
  return (
    <div className="pc-evidence" data-match={ev.first === null || undefined}>
      <h4>{t.ev.title}</h4>
      <div className="pc-ev-cols">{column(t.ev.want, ev.want, 'ev-want')}{column(t.ev.got, ev.got, 'ev-got')}</div>
      <p id={`${id}-ev-line`} className="pc-ev-line">{ev.sentence}</p>
    </div>
  );
}

export function CodeTask(props: CodeTaskProps) {
  const { id, stepId, ask, locale, t, learner, code, wrong, passed } = props;
  const [running, setRunning] = useState(false); const [loadedOnce, setLoadedOnce] = useState(false);
  // run.code: the program as it was at Run (the replay is a snapshot); id remounts the replay for each Run
  const [run, setRun] = useState<(RunResult & { starter: boolean; code: string; id: number }) | null>(() => props.last
    ? { ...props.last, timedOut: props.last.kind === 'timeout', truncated: false, starter: !!props.last.starter, code, id: 0 } : null);
  const runId = useRef(0);
  const [checking, setChecking] = useState(false); const [verdict, setVerdict] = useState<PyCheckResult | null>(null);
  const [localRuns, setLocalRuns] = useState<Record<string, PyCaseOutput>>({});
  const [problem, setProblem] = useState('');
  const logLeft = useMedia(LOG_LEFT); const [logSlot, setLogSlot] = useState<HTMLDivElement | null>(null);
  const [model, setModel] = useState<{ lines: readonly string[]; awarded: number } | null>(null);
  // Show me how disappears once the model is shown, so focus moves to the model's heading instead of the page
  const modelHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (model) modelHeading.current?.focus(); }, [model]);
  const editorRef = useRef<PythonEditorHandle>(null); const verdictRef = useRef<HTMLDivElement>(null);
  // F1 review: crossing 1024 moves the hints between the rail and the task (a remount), so each hint's open state lives
  // here and the summary that had focus (or held it inside its hint) gets it back after the move.
  const [hintOpen, setHintOpen] = useState<Record<string, boolean>>({});
  const summaries = useRef<Record<string, HTMLElement | null>>({});
  const refocus = useRef<string | null>(null); const shownRail = useRef(props.rail);
  if (shownRail.current !== props.rail) {
    shownRail.current = props.rail;
    const active = typeof document === 'undefined' ? null : document.activeElement;
    refocus.current = active ? Object.keys(summaries.current).find(key => {
      const summary = summaries.current[key];
      return !!summary && (summary === active || !!summary.parentElement?.contains(active));
    }) ?? null : null;
  }
  useLayoutEffect(() => {
    const key = refocus.current; refocus.current = null;
    if (key) summaries.current[key]?.focus();
  }, [props.rail]);
  const hintBox = (key: string) => ({ open: !!hintOpen[key], onToggle: (event: { currentTarget: HTMLDetailsElement }) => {
    const open = event.currentTarget.open; setHintOpen(was => (!!was[key] === open ? was : { ...was, [key]: open }));
  } });
  const summaryRef = (key: string) => (node: HTMLElement | null) => { summaries.current[key] = node; };
  const busy = running || checking;
  const firstInput = ask.visibleCases[0]?.input ?? [];
  const expectedOf = new Map(ask.visibleCases.map(each => [each.id, each.expected]));

  const doRun = async (program = code) => {
    if (busy) return;
    setRunning(true); setProblem('');
    try {
      const result = await runPython(program, stdin(firstInput), { trace: true }); setLoadedOnce(true);
      const starter = program === ask.starter && ask.mode === 'fix';
      setRun({ ...result, starter, code: program, id: ++runId.current });
      cue(result.kind === 'ok' ? 'fits' : 'look');
      if (result.kind !== 'unavailable' && result.kind !== 'notRun') props.onRun?.({ kind: result.kind, out: result.out, error: result.error, line: result.line, ...(starter ? { starter } : {}) });
      if ((result.kind === 'error' || result.kind === 'stepCap') && result.line) editorRef.current?.focusLine(result.line);
    } finally { setRunning(false); }
  };
  // Fix mode shows the wrong output first: the starter runs once when the step opens on it.
  const autoRan = useRef(false);
  useEffect(() => {
    if (autoRan.current || ask.mode !== 'fix' || passed || code !== ask.starter) return;
    autoRan.current = true; void doRun(ask.starter);
    // Once, on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (verdict) verdictRef.current?.focus(); }, [verdict]);

  const check = async () => {
    if (busy || passed) return;
    if (!props.onCaseInputs || !props.onCheckCases) { setProblem(t.checkUnavailable); return; }
    setChecking(true); setProblem('');
    try {
      const cases = await props.onCaseInputs(stepId);
      // One fresh worker for the whole Check: Pyodide loads once, each case runs in its own fresh namespace.
      const results = await runPythonCases(code, cases.map(each => stdin(each.input))); setLoadedOnce(true);
      // Python did not start: not a try, nothing goes to the server.
      if (results.some(result => result.kind === 'unavailable')) { setProblem(t.pyUnavailable); return; }
      const outputs: PyCaseOutput[] = cases.map((each, i) => ({ id: each.id, out: results[i]!.out, timedOut: results[i]!.timedOut,
        error: results[i]!.kind === 'notRun' ? 'Not run: an earlier test ran too long.' : results[i]!.error }));
      const result = await props.onCheckCases(stepId, code, outputs);
      setLocalRuns(Object.fromEntries(outputs.map(each => [each.id, each]))); setVerdict(result);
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
  const visibleIndex = new Map(ask.visibleCases.map((each, i) => [each.id, i + 1]));
  let hiddenCount = 0;
  const modelTitle = ask.showHow === 'partial' ? t.modelPlanTitle : t.modelTitle;
  const failed = run?.kind === 'error' || run?.kind === 'stepCap';
  const errorTitle = run?.line ? fill(t.errorAt, { n: run.line }) : t.errorPlain;
  const why = failed ? explain(run.error, run.line, t) : '';
  const errorText = why && why !== errorTitle ? `${errorTitle}: ${why}` : errorTitle;
  const firstExpected = ask.visibleCases[0]?.expected;
  const runEnd: RunEnd = failed ? { crash: true, line: run.line } : run?.kind === 'timeout' ? { timeout: true } : null;
  const runEv = run && firstExpected && run.kind !== 'unavailable' ? evidence(firstExpected, run.out, runEnd, t) : null;
  const plan = locale === 'th' && ask.skeletonTh ? ask.skeletonTh : ask.skeleton;
  // The summary's own state (collapsed/expanded) is spoken; the tap cue is for the eye only and hides once open.
  const tap = <span className="pc-tap" aria-hidden="true">{t.tapOpen}</span>;
  const offerShow = !passed && props.canShow && wrong >= 3 && !!props.onRevealStep && !model;
  // F1: hints, Show me how (in the hints box) and the model; in the rail when there is one, else last in the task.
  const help = <>
    {(props.hint || plan || offerShow) && (
      <section className="pc-hints" aria-labelledby={`${id}-hints`}>
        <h4 id={`${id}-hints`}>{t.codeHints}</h4>
        {props.hint && <details className="py-hints" {...hintBox('hint1')}><summary ref={summaryRef('hint1')}><span className="pc-sum">{t.hint1}</span>{tap}</summary><HintBody hint={props.hint} locale={locale}/></details>}
        {plan && <details className="py-hints" {...hintBox('plan')}><summary ref={summaryRef('plan')}><span className="pc-sum">{t.hintSkeleton}</span>{tap}</summary><p className="trace-help">{t.skeletonHow}</p><CodeBlock code={plan} label={t.hintSkeleton}/></details>}
        {offerShow && <button type="button" className="trace-btn pc-show" aria-disabled={busy || undefined} onClick={() => { if (!busy) void showMe(); }}>{t.showMe}</button>}
      </section>
    )}
    {model && (
      <div className="pc-model">
        <h4 ref={modelHeading} tabIndex={-1}>{modelTitle}</h4>
        <CodeBlock code={model.lines.join('\n')} label={modelTitle}/>
        <p className="py-shown">{t.modelPoints}{model.awarded > 0 && <> · {fill(t.shownPoints, { n: model.awarded })}</>}</p>
      </div>
    )}
  </>;

  // F1 review: the verdict, case list and nudge sit in the game column under the placeholder while no run is shown; with a
  // run they follow the game column (from 1280 under Run/Check, where the left column has room and they stay in view).
  const verdictBox = (
    <div ref={verdictRef} tabIndex={-1} className="py-verdict" data-verdict={verdict ? (verdict.correct ? 'right' : 'look') : undefined} role="status" aria-live="polite">
      {problem && <p role="alert">{problem}</p>}
      {verdict && <span className="py-verdict-friend" aria-hidden="true"><WunHelper step={wrong} mood={verdict.correct ? 'glow' : 'lean'}/></span>}
      {verdict && <p className="py-verdict-line">{verdict.correct ? (learner ? fill(t.allRight, { learner }) : t.allRightPlain) : fill(t.someWrong, { x: verdict.cases.filter(each => each.passed).length, y: verdict.cases.length })}
        {verdict.correct && verdict.awarded > 0 && <span> · {fill(t.points, { n: verdict.awarded })}</span>}</p>}
      {verdict && (
        <div className="pc-cases"><h4>{t.casesTitle}</h4><ul>{verdict.cases.map(each => {
          const name = each.visible && visibleIndex.has(each.id) ? fill(t.caseVisible, { n: visibleIndex.get(each.id)! }) : fill(t.caseHidden, { n: ++hiddenCount });
          const local = localRuns[each.id];
          // A visible case with its expected lines says what differs in the evidence sentence (D2).
          const want = each.visible ? expectedOf.get(each.id) : undefined;
          const said = !each.passed && want && local ? evidence(want, local.out, local.timedOut ? { timeout: true } : local.error ? { crash: true, line: null } : null, t).sentence : '';
          return (
            <li key={each.id} data-passed={each.passed || undefined}>
              <span className="pc-case-name">{name}</span>: <strong>{each.passed ? t.casePass : t.caseFail}</strong>
              {said ? <span> · {said}</span> : null}
              {!said && !each.passed && each.visible && each.rescue?.line ? <span> · {fill(t.caseLine, { n: each.rescue.line })}</span> : null}
              {!said && !each.passed && each.visible && each.rescue?.lines ? <span> · {each.rescue.lines === 1 ? t.caseLinesOne : fill(t.caseLines, { k: each.rescue.lines })}</span> : null}
              {!said && !each.passed && local && (local.error || local.timedOut) ? <span> · {local.timedOut ? t.timeout : t.caseError}</span> : null}
            </li>
          );
        })}</ul></div>
      )}
      {stuck && <div className="py-nudge"><h4>{t.nudgeTitle}</h4><p><Prose text={props.nudge?.[locale] ?? t.nudgeCode}/></p></div>}
    </div>
  );

  return (
    <div className="pc-task-body" data-mode={ask.mode}>
      <p className="pc-task">{ask.mode === 'fix' ? t.fixTask : t.writeTask}</p>
      <div className="pc-editor">
        <p id={`${id}-help`} className="trace-help">{t.editorHelp}</p>
        <PythonEditor ref={editorRef} value={code} locale={locale} describedBy={`${id}-help`} disabled={passed || busy}
          errorLine={failed ? run.line : null}
          // Any edit clears the last Run: its screen and evidence belong to the program as it was (D2 review).
          onChange={value => { props.onCode(value); setRun(null); }}
          onRun={() => void doRun()}/>
        <p className="py-tape-line">{firstInput.length ? <>{t.exampleInput}: {firstInput.map((value, i) => <kbd key={i} translate="no" lang="en">{value}</kbd>)}</> : t.noInput}</p>
      </div>
      <div className="py-actions">
        <button type="button" className="trace-btn" aria-disabled={busy || undefined} onClick={() => { if (!busy) void doRun(); }}>{running ? (loadedOnce ? t.running : t.loading) : t.runCode}</button>
        {!passed && <button type="button" className="trace-btn primary" aria-disabled={busy || undefined} onClick={() => { if (!busy) void check(); }}>{checking ? (loadedOnce ? t.checking : t.loading) : t.check}</button>}
      </div>
      {/* G1 (Owner 08:43): from 1600 the run log fills the left column under Run/Check (LineRunner portals it here) */}
      {logLeft && <div className="pc-log-slot" ref={setLogSlot}/>}
      {/* F1: the game column (from 1280 beside the editor; below, in the same place under Run/Check): the run, and the
          verdict while no run is shown. Inline grid: the CSS before F1 stays byte for byte (coderail.test.ts). */}
      <div className="pc-game" style={{ display: 'grid', gap: 12, minWidth: 0, alignContent: 'start' }}>
      {/* Not a live region: only the running line, alerts and the evidence sentence speak, not both columns after every Run. */}
      <div className="pc-run">
        {running && <p role="status">{loadedOnce ? t.running : t.loading}</p>}
        {/* F1 review: the game column keeps its place before a Run and after an edit clears one (no width jump) */}
        {!run && !running && <p className="pc-run-wait trace-help">{t.runWait}</p>}
        {run && !running && (
          <div className="py-run">
            {/* the replay shows the child's own program; a run without one shows only the screen */}
            <h4>{run.starter ? t.wrongFirst : run.steps?.length ? t.replayTitle : t.screen}</h4>
            {run.kind === 'unavailable' ? <p role="alert">{t.pyUnavailable}</p>
              : run.steps?.length ? <LineRunner key={run.id} autoPlay logSlot={logLeft ? logSlot : null} code={run.code} steps={run.steps} input={firstInput} t={t}
                startAtEnd={run.kind === 'stepCap' || run.steps.length >= TRACE_MAX_STEPS} cut={run.traceCut}
                // Python's own message only for the program's own error (the step cap's RuntimeError is ours, not the child's)
                error={failed ? { line: run.line, text: errorText, detail: run.kind === 'error' ? run.error ?? undefined : undefined, out: run.out } : undefined}/>
              : <pre translate="no" lang="en" dir="ltr">{run.out || t.noOutput}</pre>}
            {run.truncated && <p className="trace-help">{t.cut}</p>}
            {/* a cut replay says so once, as the run log's last row */}
            {run.traceCut && !run.steps?.length && <p className="trace-help">{t.traceCut}</p>}
            {run.kind === 'timeout' && !runEv && <p className="py-run-error" role="alert">{t.timeout}</p>}
            {failed && !run.steps?.length && (
              <div className="py-run-error">
                <strong>{errorTitle}</strong>
                {why !== errorTitle && <p>{why}</p>}
                {run.kind === 'error' && run.error && <>
                  <h5 id={`${id}-pydetail`}>{t.pyDetail}</h5>
                  <pre className="py-error-detail" tabIndex={0} aria-labelledby={`${id}-pydetail`} translate="no" lang="en" dir="ltr">{run.error}</pre>
                </>}
              </div>
            )}
            {runEv && <EvidencePanel ev={runEv} id={id} t={t}/>}
          </div>
        )}
      </div>
      {/* The sentence is spoken from a status that stays on the page; one inserted already holding its text is often not read. */}
      <p className="py-sr" role="status" aria-live="polite" id={`${id}-ev-say`}>{runEv && !running ? runEv.sentence : ''}</p>
      {/* G1 review: from 1600 the verdict stays in the game column after a Run too (under the comparison), so the left column
          keeps the run log; tab order: editor, Run/Check, log, replay, comparison, verdict. Below 1600 it goes under Run/Check. */}
      {(!run || logLeft) && verdictBox}
      </div>
      {run && !logLeft && verdictBox}
      {/* D2: both hints are free and there from the start: hint 1 the idea and maths, hint 2 the plan with ___ blanks. */}
      {props.rail ? createPortal(help, props.rail) : help}
    </div>
  );
}
