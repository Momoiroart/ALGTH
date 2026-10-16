// The POSN Python coding player (B2): fix the bug or write your own program, in the CodeMirror editor, run in the
// browser by the Pyodide runtime (runtime/client.ts). It never knows a right answer: Run shows what the program does
// with the first example's input, and Check runs the program on every case the server hands over (onCaseInputs) and
// sends the outputs to the server (onCheckCases), which judges them. The same feel as the step player: Wun and the
// meadow react, intro cards the first time, a nudge and hint 1 after 2 wrong checks, Show me how after 3 at half points.
import { useEffect, useMemo, useRef, useState } from 'react';
import { cue, type LearningEvidence } from '@algorithmics/course-sdk';
import { POSN_CONTENT_VERSION } from '../catalog.ts';
import { fill } from '../trace-core.ts';
import { IntroCard } from '../components/IntroCard.tsx';
import { CodeBlock } from '../components/LineRunner.tsx';
import { Prose, ProseContext } from '../components/Prose.tsx';
import { StepBar } from '../components/StepBar.tsx';
import { TrapTiles } from '../components/TrapCard.tsx';
import { WunHelper } from '../components/WunHelper.tsx';
import { Meadow3DView } from '../components/scenes/SlimeScene.tsx';
import { island3d } from '../components/scenes/islandGate.ts';
import type { MeadowLayout } from '../components/scenes/meadow3d.ts';
import type { PlayerCopy } from '../components/shared.ts';
import type { Locale, TraceResult } from '../types.ts';
import { pyCodeCopy } from './copy.ts';
import { pyCodeIntros } from './intros.ts';
import { HintBody, keepMai } from '../components/HintBody.tsx';
import { PythonEditor, type PythonEditorHandle } from './PythonEditor.tsx';
import { runPython, runPythonCases, type RunResult } from './runtime/client.ts';
import type { PyCaseInput, PyCheckResult, PyCodeLesson } from './types.ts';
import '../trace.css';
import '../pysteps.css';
import './pycode.css';

/** What Check sends the server for each case: the screen output and whether Python stopped with an error or ran too long. */
export interface PyCaseOutput { id: string; out: string; error: string | null; timedOut: boolean }
/** The worksheet draft: the child's program and the intro cards this learner has met. */
type Saved = { v: 1; code: string; seen: string[]; wrong?: number };
const MEADOW_MIN_PX = 480;

const readDraft = (code: string, starter: string): Saved => {
  try {
    const value = JSON.parse(code) as Saved;
    if (value?.v === 1 && typeof value.code === 'string') return { v: 1, code: value.code, seen: Array.isArray(value.seen) ? value.seen.filter(id => typeof id === 'string') : [], wrong: Number.isInteger(value.wrong) && value.wrong! > 0 ? value.wrong : 0 };
  } catch { /* a first visit, or a plain program */ }
  return { v: 1, code: code.trim() ? code : starter, seen: [] };
};
const stdin = (input: readonly string[]) => input.join('\n');

export interface PyCodePlayerProps {
  lesson: PyCodeLesson; locale: Locale; initialCode?: string; initialHints?: number; initialAnswerRevealed?: boolean; initialAttempts?: number;
  initialCompleted?: boolean; learnerName?: string | null; note?: string; onNoteChange?: (value: string) => void;
  onProgress?: (value: { code: string; attempts: number }) => void; onHint?: (value: { count: number; answerRevealed: boolean }) => void;
  onRun?: (evidence: LearningEvidence<TraceResult>) => Promise<void>; onComplete?: (evidence: LearningEvidence<TraceResult>) => Promise<{ cleanRetry: boolean }>;
  onRetry?: () => Promise<boolean>; finishSlot?: React.ReactNode;
  /** Every case to check (visible and hidden): ids and inputs only (B3: the server). Absent: Check says it is unavailable. */
  onCaseInputs?: (step: string) => Promise<readonly PyCaseInput[]>;
  /** The server judges the outputs (B3). Absent: Check says it is unavailable. */
  onCheckCases?: (step: string, code: string, outputs: readonly PyCaseOutput[]) => Promise<PyCheckResult>;
  /** "Show me how" after 3 wrong checks (step 'code:how'): a model program's lines, half points. */
  onRevealStep?: (step: string) => Promise<{ awarded: number; answer: readonly string[] }>;
}

// shortcut: one code step per lesson, named 'code' on the server (CP-A); CP-B's step player names each step.
const CODE_STEP = 'code';

export function PyCodePlayer(props: PyCodePlayerProps) {
  const { lesson, locale } = props; const t = pyCodeCopy[locale];
  const [saved, setSaved] = useState<Saved>(() => readDraft(props.initialCode ?? '', lesson.starter));
  const [attempts, setAttempts] = useState(props.initialAttempts ?? 0);
  const [completed, setCompleted] = useState(!!props.initialCompleted);
  // This round is passed (Practise again opens a new round with the starter).
  const [passed, setPassed] = useState(!!props.initialCompleted);
  const [running, setRunning] = useState(false); const [loadedOnce, setLoadedOnce] = useState(false);
  const [run, setRun] = useState<(RunResult & { starter: boolean }) | null>(null);
  const [checking, setChecking] = useState(false); const [verdict, setVerdict] = useState<PyCheckResult | null>(null);
  const [localRuns, setLocalRuns] = useState<Record<string, PyCaseOutput>>({});
  const [problem, setProblem] = useState('');
  const [wrong, setWrong] = useState(() => readDraft(props.initialCode ?? '', lesson.starter).wrong ?? 0); const [model, setModel] = useState<{ lines: readonly string[]; awarded: number } | null>(null);
  const [hints, setHints] = useState(props.initialHints ?? 0); const [revealed, setRevealed] = useState(!!props.initialAnswerRevealed);
  const [saving, setSaving] = useState(false); const [saveError, setSaveError] = useState(false);
  const [cheer, setCheer] = useState(0); const [reopen, setReopen] = useState(false);
  const learner = (props.learnerName ?? '').trim();
  const prose = useMemo(() => ({ locale, words: null, learner }), [locale, learner]);
  const id = `pc-${lesson.id}`;
  const editorRef = useRef<PythonEditorHandle>(null); const verdictRef = useRef<HTMLDivElement>(null);
  const busy = running || checking;
  const code = saved.code;
  const firstInput = lesson.visibleCases[0]?.input ?? [];

  const persist = (next: Saved, nextAttempts = attempts) => { setSaved(next); props.onProgress?.({ code: JSON.stringify(next), attempts: nextAttempts }); };
  const seen = new Set(saved.seen);
  const markSeen = (introId: string) => { if (!seen.has(introId)) persist({ ...saved, seen: [...saved.seen, introId] }); };
  const intro = pyCodeIntros.find(each => each.id === (lesson.intro ?? (lesson.mode === 'fix' ? 'AT-8' : 'AT-7')));
  const introFull = !!intro && (reopen || !seen.has(intro.id));

  const runOnce = async (program: string, input: readonly string[]) => {
    const result = await runPython(program, stdin(input)); setLoadedOnce(true); return result;
  };
  const doRun = async (program = code) => {
    if (busy) return;
    setRunning(true); setProblem('');
    try {
      const result = await runOnce(program, firstInput);
      setRun({ ...result, starter: program === lesson.starter && lesson.mode === 'fix' });
      cue(result.kind === 'ok' ? 'fits' : 'look');
      if (result.kind === 'error' && result.line) editorRef.current?.focusLine(result.line);
    } finally { setRunning(false); }
  };
  // Fix mode shows the wrong output first: the starter runs once when the lesson opens on it.
  const autoRan = useRef(false);
  useEffect(() => {
    if (autoRan.current || lesson.mode !== 'fix' || passed || code !== lesson.starter) return;
    autoRan.current = true; void doRun(lesson.starter);
    // Once, on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (verdict) verdictRef.current?.focus(); }, [verdict]);

  const pass = async (nextAttempts: number) => {
    const evidence: LearningEvidence<TraceResult> = {
      result: { error: null }, checks: [{ id: `${lesson.id}:cases`, label: lesson.title, passed: true }], passed: true,
      contentVersion: POSN_CONTENT_VERSION, lessonId: lesson.id, code: JSON.stringify(saved), attempts: nextAttempts, hintsUsed: hints, answerRevealed: revealed, prediction: null,
    };
    setSaving(true); setSaveError(false);
    try { await props.onRun?.(evidence); await props.onComplete?.(evidence); setCompleted(true); setPassed(true); cue('win'); }
    catch { setSaveError(true); } finally { setSaving(false); }
  };

  const openHint = (count: number) => {
    const reveal = count >= 2; if (count <= hints && (!reveal || revealed)) return;
    setHints(Math.max(hints, count)); if (reveal) setRevealed(true);
    props.onHint?.({ count: Math.max(hints, count), answerRevealed: revealed || reveal });
  };

  const check = async () => {
    if (busy || passed) return;
    if (!props.onCaseInputs || !props.onCheckCases) { setProblem(t.checkUnavailable); return; }
    setChecking(true); setProblem('');
    try {
      const cases = await props.onCaseInputs(CODE_STEP);
      // One worker for the whole Check (B3): Pyodide loads once, each case runs in its own fresh namespace.
      const results = await runPythonCases(code, cases.map(each => stdin(each.input))); setLoadedOnce(true);
      // Python did not start: not a try, nothing goes to the server.
      if (results.some(result => result.kind === 'unavailable')) { setProblem(t.pyUnavailable); return; }
      const outputs: PyCaseOutput[] = cases.map((each, i) => ({ id: each.id, out: results[i]!.out, timedOut: results[i]!.timedOut,
        error: results[i]!.kind === 'notRun' ? 'Not run: an earlier test ran too long.' : results[i]!.error }));
      const result = await props.onCheckCases(CODE_STEP, code, outputs);
      const nextAttempts = attempts + 1; setAttempts(nextAttempts); persist({ ...saved, wrong: result.correct ? wrong : wrong + 1 }, nextAttempts);
      setLocalRuns(Object.fromEntries(outputs.map(each => [each.id, each]))); setVerdict(result);
      cue(result.correct ? 'fits' : 'look');
      if (result.correct) { setCheer(count => count + 1); await pass(nextAttempts); }
      else { const nextWrong = wrong + 1; setWrong(nextWrong); if (nextWrong >= 2) openHint(1); }
    } catch { setProblem(t.unavailable); } finally { setChecking(false); }
  };

  const showMe = async () => {
    if (busy || !props.onRevealStep) return;
    setChecking(true); setProblem('');
    try {
      const result = await props.onRevealStep(`${CODE_STEP}:how`);
      setModel({ lines: result.answer, awarded: result.awarded });
      if (!revealed) { setRevealed(true); props.onHint?.({ count: hints, answerRevealed: true }); }
    } catch { setProblem(t.unavailable); } finally { setChecking(false); }
  };

  const practiseAgain = async () => {
    const opened = (await props.onRetry?.()) ?? false;
    if (!opened) return;
    persist({ ...saved, code: lesson.starter }); setPassed(false); setVerdict(null); setRun(null); setWrong(0); setModel(null);
    setHints(0); setRevealed(false); setSaveError(false); setProblem(''); setLocalRuns({});
  };

  // The cast, as in the step player: the 3D meadow where it fits, Wun alone otherwise; both react to Run and Check.
  const [want3d] = useState(() => island3d('meadow'));
  const sceneRef = useRef<HTMLDivElement>(null); const [roomy, setRoomy] = useState(false); const [failed, setFailed] = useState(false); const [ready3d, setReady3d] = useState(false);
  useEffect(() => { if (want3d) setRoomy((sceneRef.current?.clientWidth ?? 0) >= MEADOW_MIN_PX); }, [want3d]);
  const runMood = run ? (run.kind === 'ok' ? 'fits' : 'look') : 'idle';
  const mood = verdict ? (verdict.correct ? 'fits' : 'look') : runMood;
  const meadowView = { count: 3, actor: 1, moods: [mood, mood, mood] as const, phase: mood === 'idle' ? 'idle' as const : 'react' as const, ended: completed, cheer, won: completed, longCheer: true };
  const on3d = want3d && roomy && !failed;
  const wunMood = completed || verdict?.correct ? 'glow' : mood === 'look' ? 'lean' : 'idle';

  const steps = lesson.mode === 'fix' ? t.stepsFix : t.stepsWrite;
  const learnt = !!run || (!!intro && seen.has(intro.id));
  const barCopy = { ...t, steps } as unknown as PlayerCopy;
  const stuck = !!verdict && !verdict.correct && wrong >= 2;
  const visibleIndex = new Map(lesson.visibleCases.map((each, i) => [each.id, i + 1]));
  let hiddenCount = 0;

  return (
    <ProseContext.Provider value={prose}>
      <div className="py-player trace-player pc-player" data-mode={lesson.mode} data-done={passed || undefined}>
        <header className="py-header">
          <StepBar t={barCopy} done={[learnt || passed, passed, passed]} fixNotNeeded={false} helper={<WunHelper step={cheer} mood={wunMood}/>}/>
          <p className="py-story"><Prose text={keepMai(lesson.story[locale])}/></p>
        </header>
        <div ref={sceneRef} className="py-scene trace-game-scene trace-slimes" data-beat={meadowView.phase} data-ended={completed || undefined} data-cheer={cheer} data-want3d={want3d || undefined} data-roomy={roomy || undefined} data-three={(on3d && ready3d) || undefined} aria-hidden="true">
          {on3d && <div className="meadow-field" data-3d={ready3d || undefined}><Meadow3DView view={meadowView} onLayout={(_: MeadowLayout) => undefined} onReady={() => setReady3d(true)} onFail={() => setFailed(true)}/></div>}
          {!(on3d && ready3d) && <div className="py-scene-flat"><WunHelper step={cheer + (run ? 1 : 0)} mood={wunMood}/></div>}
          {completed && <div className="trace-confetti" aria-hidden="true">{Array.from({ length: 12 }, (_, k) => <i key={k} style={{ ['--k' as string]: k }}/>)}</div>}
        </div>

        <section className="py-step pc-step" aria-labelledby={`${id}-title`}>
          <div className="py-top">
            <div className="py-heading">
              <h2 id={`${id}-title`}>{steps[1]}</h2>
              {intro && !introFull && <button type="button" className="trace-btn py-intro-again" onClick={() => setReopen(true)}>{t.introAgain}</button>}
            </div>
            <p className="pc-task">{lesson.mode === 'fix' ? t.fixTask : t.writeTask}</p>
            <p className="py-prompt"><Prose text={keepMai(lesson.prompt[locale])}/></p>
            {introFull && intro && <IntroCard key={intro.id} intro={intro} locale={locale} t={t} focus={reopen} onDone={() => { markSeen(intro.id); setReopen(false); }}/>}
          </div>
          <div className="pc-editor">
            <p id={`${id}-help`} className="trace-help">{t.editorHelp}</p>
            <PythonEditor ref={editorRef} value={code} locale={locale} describedBy={`${id}-help`} disabled={passed || busy}
              errorLine={run?.kind === 'error' ? run.line : null}
              onChange={value => { persist({ ...saved, code: value }); setRun(previous => (previous?.kind === 'error' ? null : previous)); }}
              onRun={() => void doRun()}/>
            <p className="py-tape-line">{firstInput.length ? <>{t.exampleInput}: {firstInput.map((value, i) => <kbd key={i} translate="no" lang="en">{value}</kbd>)}</> : t.noInput}</p>
          </div>
          <div className="py-actions">
            <button type="button" className="trace-btn" aria-disabled={busy || undefined} onClick={() => { if (!busy) void doRun(); }}>{running ? (loadedOnce ? t.running : t.loading) : t.run}</button>
            {!passed && <button type="button" className="trace-btn primary" aria-disabled={busy || undefined} onClick={() => { if (!busy) void check(); }}>{checking ? (loadedOnce ? t.checking : t.loading) : t.check}</button>}
            {!passed && wrong >= 3 && props.onRevealStep && !model && <button type="button" className="trace-btn" aria-disabled={busy || undefined} onClick={() => { if (!busy) void showMe(); }}>{t.showMe}</button>}
          </div>
          <div className="pc-run" aria-live="polite">
            {running && <p role="status">{loadedOnce ? t.running : t.loading}</p>}
            {run && !running && (
              <div className="py-run">
                <h4>{run.starter ? t.wrongFirst : t.screen}</h4>
                {run.kind === 'unavailable' ? <p role="alert">{t.pyUnavailable}</p> : <pre translate="no" lang="en" dir="ltr">{run.out || t.noOutput}</pre>}
                {run.truncated && <p className="trace-help">{t.cut}</p>}
                {run.kind === 'timeout' && <p className="py-run-error" role="alert">{t.timeout}</p>}
                {run.kind === 'error' && <p className="py-run-error"><strong>{run.line ? fill(t.errorAt, { n: run.line }) : t.errorPlain}</strong><code translate="no" lang="en" dir="ltr">{run.error}</code></p>}
              </div>
            )}
          </div>
          <div ref={verdictRef} tabIndex={-1} className="py-verdict" data-verdict={verdict ? (verdict.correct ? 'right' : 'look') : undefined} role="status" aria-live="polite">
            {problem && <p role="alert">{problem}</p>}
            {verdict && <span className="py-verdict-friend" aria-hidden="true"><WunHelper step={cheer * 2 + wrong} mood={verdict.correct ? 'glow' : 'lean'}/></span>}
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
                    {!each.passed && each.visible && each.rescue?.lines ? <span> · {fill(t.caseLines, { k: each.rescue.lines })}</span> : null}
                    {!each.passed && local && (local.error || local.timedOut) ? <span> · {local.timedOut ? t.timeout : t.caseError}</span> : null}
                  </li>
                );
              })}</ul></div>
            )}
            {stuck && <div className="py-nudge"><h4>{t.nudgeTitle}</h4><p>{t.nudgeCode}</p></div>}
            {stuck && <div className="py-rescue"><h4>{t.rescueTitle}</h4><h5>{t.stepHint}</h5><HintBody hint={lesson.hints[0]} locale={locale}/></div>}
          </div>
          {model && (
            <div className="pc-model">
              <h4>{lesson.showHow === 'partial' ? t.modelPlanTitle : t.modelTitle}</h4>
              <CodeBlock code={model.lines.join('\n')} label={lesson.showHow === 'partial' ? t.modelPlanTitle : t.modelTitle}/>
              <p className="py-shown">{t.modelPoints}{model.awarded > 0 && <> · {fill(t.shownPoints, { n: model.awarded })}</>}</p>
            </div>
          )}
          <div className="py-actions">
            {saving && <p role="status">{t.saving}</p>}
            {saveError && <><p role="alert">{t.saveError}</p><button type="button" className="trace-btn" onClick={() => void pass(attempts)}>{t.retrySave}</button></>}
          </div>
          {!passed && (
            <details key={stuck ? 'stuck' : 'calm'} className="py-hints" open={stuck || undefined}>
              <summary>{t.hints}</summary>
              <button type="button" className="trace-btn" onClick={() => openHint(1)}>{t.hint1}</button>
              {hints >= 1 && <HintBody hint={lesson.hints[0]} locale={locale}/>}
              <p className="trace-help">{t.hint2Warn}</p>
              <button type="button" className="trace-btn" onClick={() => openHint(2)}>{t.hint2}</button>
              {hints >= 2 && <HintBody hint={lesson.hints[1]} locale={locale}/>}
            </details>
          )}
        </section>

        {passed && (
          <section className="py-done" aria-labelledby={`${id}-done`}>
            <h2 id={`${id}-done`}>{t.doneTitle}</h2>
            {props.finishSlot}
            <div className="py-recap"><h3>{t.recap}</h3><p><Prose text={keepMai(lesson.recap[locale])}/></p></div>
            {lesson.trap && <div className="py-trap"><h3>{t.trapTitle}</h3><TrapTiles card={lesson.trap}/></div>}
            <div className="trace-notebook">
              <label htmlFor={`${id}-note`}>{t.noteTitle}</label>
              <p id={`${id}-note-help`} className="trace-help"><Prose text={lesson.notePrompt[locale]}/></p>
              <textarea id={`${id}-note`} value={props.note ?? ''} rows={3} maxLength={2000} aria-describedby={`${id}-note-help`} onChange={event => props.onNoteChange?.(event.target.value)}/>
            </div>
            {props.onRetry && <button type="button" className="trace-btn" onClick={() => void practiseAgain()}>{t.again}</button>}
          </section>
        )}
      </div>
    </ProseContext.Provider>
  );
}
