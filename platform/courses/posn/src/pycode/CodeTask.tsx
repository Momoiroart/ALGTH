// A code step of the Python step player (CP-B; the body of the B2 coding player): fix the bug or write the program in the
// CodeMirror editor, run in the browser by the Pyodide runtime (runtime/client.ts). It never knows a right answer: Run shows
// what the program does with the first example's input, and Check runs it on every case the server hands over for this step
// (onCaseInputs) and sends the outputs to the server (onCheckCases), which judges them. A nudge and the step's hint 1 after
// 2 wrong checks, Show me how ('<step>:how') after 3 at half points. PyStepsPlayer loads this file lazily (React.lazy), so
// the editor and Pyodide never reach the step player's chunk or a written-test lesson's.
import { useEffect, useRef, useState } from 'react';
import { cue } from '@algorithmics/course-sdk';
import { fill } from '../trace-core.ts';
import { CodeBlock, LineRunner } from '../components/LineRunner.tsx';
import { Prose } from '../components/Prose.tsx';
import { WunHelper } from '../components/WunHelper.tsx';
import { HintBody } from '../components/HintBody.tsx';
import type { PyCopy } from '../pysteps/copy.ts';
import type { PyAsk } from '../pysteps/types.ts';
import type { Copy, Hint, Locale } from '../types.ts';
import { explain } from './explain.ts';
import { PythonEditor, type PythonEditorHandle } from './PythonEditor.tsx';
import { runPython, runPythonCases, type RunResult } from './runtime/client.ts';
import { TRACE_MAX_STEPS } from './runtime/execute.ts';
import type { PyCaseInput, PyCheckResult } from './types.ts';
import './pycode.css';

/** What Check sends the server for each case: the screen output and whether Python stopped with an error or ran too long. */
export interface PyCaseOutput { id: string; out: string; error: string | null; timedOut: boolean }
export type CodeAsk = Extract<PyAsk, { kind: 'code' }>;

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
}

const stdin = (input: readonly string[]) => input.join('\n');

export function CodeTask(props: CodeTaskProps) {
  const { id, stepId, ask, locale, t, learner, code, wrong, passed } = props;
  const [running, setRunning] = useState(false); const [loadedOnce, setLoadedOnce] = useState(false);
  // run.code: the program as it was at Run (the replay is a snapshot); id remounts the replay for each Run
  const [run, setRun] = useState<(RunResult & { starter: boolean; code: string; id: number }) | null>(null);
  const runId = useRef(0);
  const [checking, setChecking] = useState(false); const [verdict, setVerdict] = useState<PyCheckResult | null>(null);
  const [localRuns, setLocalRuns] = useState<Record<string, PyCaseOutput>>({});
  const [problem, setProblem] = useState('');
  const [model, setModel] = useState<{ lines: readonly string[]; awarded: number } | null>(null);
  // Show me how disappears once the model is shown, so focus moves to the model's heading instead of the page
  const modelHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (model) modelHeading.current?.focus(); }, [model]);
  const editorRef = useRef<PythonEditorHandle>(null); const verdictRef = useRef<HTMLDivElement>(null);
  const busy = running || checking;
  const firstInput = ask.visibleCases[0]?.input ?? [];

  const doRun = async (program = code) => {
    if (busy) return;
    setRunning(true); setProblem('');
    try {
      const result = await runPython(program, stdin(firstInput), { trace: true }); setLoadedOnce(true);
      setRun({ ...result, starter: program === ask.starter && ask.mode === 'fix', code: program, id: ++runId.current });
      cue(result.kind === 'ok' ? 'fits' : 'look');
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

  return (
    <div className="pc-task-body" data-mode={ask.mode}>
      <p className="pc-task">{ask.mode === 'fix' ? t.fixTask : t.writeTask}</p>
      <div className="pc-editor">
        <p id={`${id}-help`} className="trace-help">{t.editorHelp}</p>
        <PythonEditor ref={editorRef} value={code} locale={locale} describedBy={`${id}-help`} disabled={passed || busy}
          errorLine={failed ? run.line : null}
          onChange={value => { props.onCode(value); setRun(previous => (previous?.steps?.length || previous?.kind === 'error' || previous?.kind === 'stepCap' ? null : previous)); }}
          onRun={() => void doRun()}/>
        <p className="py-tape-line">{firstInput.length ? <>{t.exampleInput}: {firstInput.map((value, i) => <kbd key={i} translate="no" lang="en">{value}</kbd>)}</> : t.noInput}</p>
      </div>
      <div className="py-actions">
        <button type="button" className="trace-btn" aria-disabled={busy || undefined} onClick={() => { if (!busy) void doRun(); }}>{running ? (loadedOnce ? t.running : t.loading) : t.runCode}</button>
        {!passed && <button type="button" className="trace-btn primary" aria-disabled={busy || undefined} onClick={() => { if (!busy) void check(); }}>{checking ? (loadedOnce ? t.checking : t.loading) : t.check}</button>}
        {!passed && props.canShow && wrong >= 3 && props.onRevealStep && !model && <button type="button" className="trace-btn" aria-disabled={busy || undefined} onClick={() => { if (!busy) void showMe(); }}>{t.showMe}</button>}
      </div>
      <div className="pc-run" aria-live="polite">
        {running && <p role="status">{loadedOnce ? t.running : t.loading}</p>}
        {run && !running && (
          <div className="py-run">
            <h4>{run.starter ? t.wrongFirst : t.screen}</h4>
            {run.kind === 'unavailable' ? <p role="alert">{t.pyUnavailable}</p>
              : run.steps?.length ? <LineRunner key={run.id} autoPlay code={run.code} steps={run.steps} input={firstInput} t={t}
                startAtEnd={run.kind === 'stepCap' || run.steps.length >= TRACE_MAX_STEPS}
                error={failed ? { line: run.line, text: errorText, detail: run.error ?? undefined, out: run.out } : undefined}/>
              : <pre translate="no" lang="en" dir="ltr">{run.out || t.noOutput}</pre>}
            {run.truncated && <p className="trace-help">{t.cut}</p>}
            {run.traceCut && <p className="trace-help">{t.traceCut}</p>}
            {run.kind === 'timeout' && <p className="py-run-error" role="alert">{t.timeout}</p>}
            {failed && !run.steps?.length && (
              <div className="py-run-error">
                <strong>{errorTitle}</strong>
                {why !== errorTitle && <p>{why}</p>}
                {run.error && <details><summary>{t.pyDetail}</summary><pre className="py-error-detail" translate="no" lang="en" dir="ltr">{run.error}</pre></details>}
              </div>
            )}
          </div>
        )}
      </div>
      <div ref={verdictRef} tabIndex={-1} className="py-verdict" data-verdict={verdict ? (verdict.correct ? 'right' : 'look') : undefined} role="status" aria-live="polite">
        {problem && <p role="alert">{problem}</p>}
        {verdict && <span className="py-verdict-friend" aria-hidden="true"><WunHelper step={wrong} mood={verdict.correct ? 'glow' : 'lean'}/></span>}
        {verdict && <p className="py-verdict-line">{verdict.correct ? (learner ? fill(t.allRight, { learner }) : t.allRightPlain) : fill(t.someWrong, { x: verdict.cases.filter(each => each.passed).length, y: verdict.cases.length })}
          {verdict.correct && verdict.awarded > 0 && <span> · {fill(t.points, { n: verdict.awarded })}</span>}</p>}
        {verdict && (
          <div className="pc-cases"><h4>{t.casesTitle}</h4><ul>{verdict.cases.map(each => {
            const name = each.visible && visibleIndex.has(each.id) ? fill(t.caseVisible, { n: visibleIndex.get(each.id)! }) : fill(t.caseHidden, { n: ++hiddenCount });
            const local = localRuns[each.id];
            return (
              <li key={each.id} data-passed={each.passed || undefined}>
                <span className="pc-case-name">{name}</span>: <strong>{each.passed ? t.casePass : t.caseFail}</strong>
                {!each.passed && each.visible && each.rescue?.line ? <span> · {fill(t.caseLine, { n: each.rescue.line })}</span> : null}
                {!each.passed && each.visible && each.rescue?.lines ? <span> · {each.rescue.lines === 1 ? t.caseLinesOne : fill(t.caseLines, { k: each.rescue.lines })}</span> : null}
                {!each.passed && local && (local.error || local.timedOut) ? <span> · {local.timedOut ? t.timeout : t.caseError}</span> : null}
              </li>
            );
          })}</ul></div>
        )}
        {stuck && <div className="py-nudge"><h4>{t.nudgeTitle}</h4><p><Prose text={props.nudge?.[locale] ?? t.nudgeCode}/></p></div>}
        {stuck && props.hint && <div className="py-rescue"><h4>{t.rescueTitle}</h4><h5>{t.stepHint}</h5><HintBody hint={props.hint} locale={locale}/></div>}
      </div>
      {model && (
        <div className="pc-model">
          <h4 ref={modelHeading} tabIndex={-1}>{modelTitle}</h4>
          <CodeBlock code={model.lines.join('\n')} label={modelTitle}/>
          <p className="py-shown">{t.modelPoints}{model.awarded > 0 && <> · {fill(t.shownPoints, { n: model.awarded })}</>}</p>
        </div>
      )}
    </div>
  );
}
