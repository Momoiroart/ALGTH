// The Python step player (fastx phase 1, the Owner 16 Oct): Predict → Learn → Practise → Challenge → Done, with the
// line runner, the choice card and the output console instead of the C table. It never knows a right answer: each step
// goes to the server (check_lesson_step), which says right or look again, gives the practice points once, and hands back
// the recorded run of the child's own pick. The lesson passes when the challenge is right on the server.
import { useEffect, useMemo, useRef, useState } from 'react';
import { cue, type LearningEvidence } from '@algorithmics/course-sdk';
import { POSN_CONTENT_VERSION } from './catalog.ts';
import { fill } from './trace-core.ts';
import { ChoiceCard, choiceAnswer } from './components/ChoiceCard.tsx';
import { CodeBlock, LineRunner } from './components/LineRunner.tsx';
import { OutputConsole } from './components/OutputConsole.tsx';
import { Prose, ProseContext } from './components/Prose.tsx';
import { StepBar } from './components/StepBar.tsx';
import { TrapTiles } from './components/TrapCard.tsx';
import { WunHelper } from './components/WunHelper.tsx';
import { Meadow3DView } from './components/scenes/SlimeScene.tsx';
import { island3d } from './components/scenes/islandGate.ts';
import type { MeadowLayout } from './components/scenes/meadow3d.ts';
import { pyCopy } from './pysteps/copy.ts';
import { pyPrograms, pyRunners } from './pysteps/lessons.ts';
import type { PyPhase, PyStepsLesson } from './pysteps/types.ts';
import type { Locale, TraceResult } from './types.ts';
import type { PlayerCopy } from './components/shared.ts';
import './trace.css';
import './pysteps.css';

export type StepVerdict = { correct: boolean; awarded: number; tries: number; run?: { out: string; error: string | null } | null };
type Saved = { v: 1; answers: Record<string, { answer: string; correct: boolean; awarded: number }> };
const PHASES: readonly PyPhase[] = ['predict', 'learn', 'practise', 'challenge'];
const MEADOW_MIN_PX = 480;

const readDraft = (code: string): Saved => {
  try { const value = JSON.parse(code) as Saved; if (value?.v === 1 && value.answers && typeof value.answers === 'object') return value; } catch { /* a first visit */ }
  return { v: 1, answers: {} };
};

export interface PyStepsPlayerProps {
  lesson: PyStepsLesson; locale: Locale; initialCode?: string; initialHints?: number; initialAnswerRevealed?: boolean; initialAttempts?: number;
  initialCompleted?: boolean; learnerName?: string | null; note?: string; onNoteChange?: (value: string) => void;
  onProgress?: (value: { code: string; attempts: number }) => void; onHint?: (value: { count: number; answerRevealed: boolean }) => void;
  onRun?: (evidence: LearningEvidence<TraceResult>) => Promise<void>; onComplete?: (evidence: LearningEvidence<TraceResult>) => Promise<{ cleanRetry: boolean }>;
  onRetry?: () => Promise<boolean>; finishSlot?: React.ReactNode;
  /** The server's step check (LessonPage: check_lesson_step). Absent: the step cannot be checked, and says so. */
  onCheckStep?: (step: string, answer: string) => Promise<StepVerdict>;
}

export function PyStepsPlayer(props: PyStepsPlayerProps) {
  const { lesson, locale } = props; const t = pyCopy[locale];
  const programs = pyPrograms[lesson.id] ?? {}; const runners = pyRunners[lesson.id] ?? {};
  const [saved, setSaved] = useState<Saved>(() => readDraft(props.initialCode ?? ''));
  const [attempts, setAttempts] = useState(props.initialAttempts ?? 0);
  const [completed, setCompleted] = useState(!!props.initialCompleted);
  const firstOpen = lesson.steps.findIndex(step => !readDraft(props.initialCode ?? '').answers[step.id]?.correct);
  const [at, setAt] = useState(props.initialCompleted ? lesson.steps.length : firstOpen < 0 ? lesson.steps.length - 1 : firstOpen);
  // This round's pass is saved (a retry starts a new round): Next after the challenge waits for it (#8).
  const [roundPassed, setRoundPassed] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set()); const [typed, setTyped] = useState('');
  const [verdict, setVerdict] = useState<StepVerdict | null>(null); const [busy, setBusy] = useState(false); const [problem, setProblem] = useState('');
  const [hints, setHints] = useState(props.initialHints ?? 0); const [revealed, setRevealed] = useState(!!props.initialAnswerRevealed);
  const [saving, setSaving] = useState(false); const [saveError, setSaveError] = useState(false);
  const [cheer, setCheer] = useState(0);
  // Wrong tries on the step on screen: after two, a nudge says what to look at (the Owner 10:48).
  const [wrong, setWrong] = useState(0);
  const step = lesson.steps[at]; const done = at >= lesson.steps.length;
  const learner = (props.learnerName ?? '').trim();
  const prose = useMemo(() => ({ locale, words: null, learner }), [locale, learner]);
  const id = `py-${lesson.id}`;
  const verdictRef = useRef<HTMLDivElement>(null); const headingRef = useRef<HTMLHeadingElement>(null); const moved = useRef(false);
  useEffect(() => { if (verdict) verdictRef.current?.focus(); }, [verdict]);
  // A new step (Next, Practise again) takes focus to its heading, so the keyboard never falls back to the page (#9).
  useEffect(() => { if (moved.current) headingRef.current?.focus(); moved.current = true; }, [at]);

  // The five steps of the bar follow the step on screen (#10): the phases before it are done, Done once passed.
  const phaseAt = done ? PHASES.length : PHASES.indexOf(lesson.steps[at]!.phase);
  const doneBar = [...PHASES.map((_, i) => i < phaseAt), done && completed];
  const barCopy = { ...t, steps: t.steps } as unknown as PlayerCopy;

  const persist = (next: Saved, nextAttempts = attempts) => { setSaved(next); props.onProgress?.({ code: JSON.stringify(next), attempts: nextAttempts }); };
  const answerOf = () => (step?.ask.kind === 'console' ? typed : choiceAnswer(picked));
  const ready = step && (step.ask.kind === 'console' ? typed.trim().length > 0 : picked.size > 0);

  const pass = async (next: Saved, nextAttempts: number) => {
    const evidence: LearningEvidence<TraceResult> = {
      result: { error: null }, checks: [{ id: `${lesson.id}:challenge`, label: lesson.title, passed: true }], passed: true,
      contentVersion: POSN_CONTENT_VERSION, lessonId: lesson.id, code: JSON.stringify(next), attempts: nextAttempts, hintsUsed: hints, answerRevealed: revealed, prediction: null,
    };
    setSaving(true); setSaveError(false);
    try { await props.onRun?.(evidence); await props.onComplete?.(evidence); setCompleted(true); setRoundPassed(true); cue('win'); }
    catch { setSaveError(true); } finally { setSaving(false); }
  };

  const check = async () => {
    if (!step || !ready || busy) return;
    if (!props.onCheckStep) { setProblem(t.unavailable); return; }
    setBusy(true); setProblem('');
    try {
      const answer = answerOf(); const result = await props.onCheckStep(step.id, answer);
      setVerdict(result); cue(result.correct ? 'fits' : 'look');
      const nextAttempts = step.phase === 'challenge' ? attempts + 1 : attempts; setAttempts(nextAttempts);
      const was = saved.answers[step.id];
      const next: Saved = { v: 1, answers: { ...saved.answers, [step.id]: { answer, correct: !!was?.correct || result.correct, awarded: (was?.awarded ?? 0) + result.awarded } } };
      persist(next, nextAttempts);
      if (!result.correct) setWrong(count => count + 1);
      if (result.correct) { setCheer(count => count + 1); if (step.phase === 'challenge') await pass(next, nextAttempts); }
    } catch { setProblem(t.unavailable); } finally { setBusy(false); }
  };

  const nextStep = () => { setVerdict(null); setPicked(new Set()); setTyped(''); setWrong(0); setAt(index => index + 1); };
  const openHint = (count: number) => {
    const reveal = count >= 2; if (count <= hints && reveal === revealed) return;
    setHints(Math.max(hints, count)); if (reveal) setRevealed(true);
    props.onHint?.({ count: Math.max(hints, count), answerRevealed: revealed || reveal });
  };
  const practiseAgain = async () => {
    const opened = (await props.onRetry?.()) ?? false;
    if (!opened) return;
    persist({ v: 1, answers: {} }); setAt(0); setVerdict(null); setPicked(new Set()); setTyped(''); setHints(0); setRevealed(false); setRoundPassed(false); setSaveError(false);
  };

  // The cast: the 3D meadow where it can run (full mode, room for the ring), Wun alone otherwise; both answer every step.
  const [want3d] = useState(() => island3d('meadow'));
  const sceneRef = useRef<HTMLDivElement>(null); const [roomy, setRoomy] = useState(false); const [failed, setFailed] = useState(false); const [ready3d, setReady3d] = useState(false);
  useEffect(() => { if (want3d) setRoomy((sceneRef.current?.clientWidth ?? 0) >= MEADOW_MIN_PX); }, [want3d]);
  const mood = verdict ? (verdict.correct ? 'fits' : 'look') : 'idle';
  const meadowView = { count: 3, actor: 1, moods: [mood, mood, mood] as const, phase: verdict ? 'react' as const : 'idle' as const, ended: completed, cheer, won: completed, longCheer: true };
  const on3d = want3d && roomy && !failed;

  const program = step?.program ? programs[step.program] : undefined;
  const runnerSteps = step?.runner ? runners[step.runner] : undefined;
  const runnerProgram = step?.runner ? programs[step.runner] : undefined;
  const practice = Object.values(saved.answers).reduce((sum, each) => sum + (each.awarded ?? 0), 0);
  // A right challenge whose save did not finish (a reload after a failed save): it offers the save again (#2).
  const pendingPass = !done && !completed && step?.phase === 'challenge' && !!saved.answers[step.id]?.correct && !verdict;

  return (
    <ProseContext.Provider value={prose}>
      <div className="py-player trace-player" data-done={done || undefined}>
        <header className="py-header">
          <StepBar t={barCopy} done={doneBar} fixNotNeeded={false} helper={<WunHelper step={at} mood={verdict?.correct ? 'glow' : verdict ? 'lean' : 'idle'}/>}/>
          <p className="py-story"><Prose text={lesson.story[locale]}/></p>
        </header>
        <div ref={sceneRef} className="py-scene trace-game-scene trace-slimes" data-beat={meadowView.phase} data-ended={completed || undefined} data-cheer={cheer} data-want3d={want3d || undefined} data-roomy={roomy || undefined} data-three={(on3d && ready3d) || undefined} aria-hidden="true">
          {on3d && <div className="meadow-field" data-3d={ready3d || undefined}><Meadow3DView view={meadowView} onLayout={(_: MeadowLayout) => undefined} onReady={() => setReady3d(true)} onFail={() => setFailed(true)}/></div>}
          {!(on3d && ready3d) && <div className="py-scene-flat"><WunHelper step={at + cheer} mood={completed ? 'glow' : verdict?.correct ? 'glow' : verdict ? 'lean' : 'idle'}/></div>}
          {completed && <div className="trace-confetti" aria-hidden="true">{Array.from({ length: 12 }, (_, k) => <i key={k} style={{ ['--k' as string]: k }}/>)}</div>}
        </div>

        {!done && step && (
          <section className="py-step" aria-labelledby={`${id}-step`} data-phase={step.phase}>
            <h2 id={`${id}-step`} ref={headingRef} tabIndex={-1}>{t.steps[PHASES.indexOf(step.phase)]}</h2>
            <p className="py-prompt"><Prose text={step.prompt[locale]}/></p>
            {step.source && <p className="py-source trace-help">{step.source[locale]}</p>}
            {runnerSteps && runnerProgram ? <LineRunner key={step.id} code={runnerProgram.code} steps={runnerSteps} input={runnerProgram.input} t={t}/>
              : program && <><CodeBlock code={program.code} label={t.code}/>{program.input?.length ? <p className="py-tape-line">{t.input}: {program.input.map((value, i) => <kbd key={i} translate="no" lang="en">{value}</kbd>)}</p> : null}</>}
            {step.ask.kind === 'choice'
              ? <ChoiceCard id={`${id}-${step.id}`} ask={step.ask} picked={picked} onPick={next => { setPicked(next); setVerdict(null); }} judged={!!verdict && (verdict.correct || !step.ask.many)} locale={locale} t={t} disabled={busy || !!verdict?.correct || pendingPass}/>
              : <OutputConsole id={`${id}-${step.id}`} value={typed} onChange={value => { setTyped(value); setVerdict(null); }} t={t} disabled={busy || !!verdict?.correct}/>}
            {step.phase === 'challenge' && (
              <details className="py-hints">
                <summary>{t.hints}</summary>
                <button type="button" className="trace-btn" onClick={() => openHint(1)}>{t.hint1}</button>
                {hints >= 1 && <HintBody hint={lesson.hints[0]} locale={locale}/>}
                <p className="trace-help">{t.hint2Warn}</p>
                <button type="button" className="trace-btn" onClick={() => openHint(2)}>{t.hint2}</button>
                {hints >= 2 && <HintBody hint={lesson.hints[1]} locale={locale}/>}
              </details>
            )}
            <div ref={verdictRef} tabIndex={-1} className="py-verdict" data-verdict={verdict ? (verdict.correct ? 'right' : 'look') : undefined} role="status" aria-live="polite">
              {problem && <p role="alert">{problem}</p>}
              {verdict && <span className="py-verdict-friend" aria-hidden="true"><WunHelper step={cheer * 2 + verdict.tries} mood={verdict.correct ? 'glow' : 'lean'}/></span>}
              {verdict && <p className="py-verdict-line">{verdict.correct ? (learner ? fill(t.right, { learner }) : t.rightPlain) : t.look}
                {verdict.correct && verdict.awarded > 0 && <span> · {fill(t.points, { n: verdict.awarded })}</span>}</p>}
              {verdict && !verdict.correct && wrong >= 2 && <div className="py-nudge"><h4>{t.nudgeTitle}</h4><p><Prose text={step.nudge?.[locale] ?? fill(t.nudge[step.ask.kind === 'console' ? 'console' : step.ask.mode], { n: step.ask.kind === 'choice' ? step.ask.count ?? '' : '' })}/></p></div>}
              {verdict?.run && <div className="py-run"><h4>{t.runTitle}</h4><pre translate="no" lang="en" dir="ltr">{verdict.run.out || t.noOutput}</pre>{verdict.run.error && <p className="py-run-error"><strong>{t.runError}:</strong> <code translate="no" lang="en">{verdict.run.error}</code></p>}</div>}
            </div>
            <div className="py-actions">
              {pendingPass && <><p>{t.savePending}</p><button type="button" className="trace-btn primary" disabled={saving} onClick={() => void pass(saved, attempts)}>{t.retrySave}</button></>}
              {!verdict?.correct && !pendingPass && <button type="button" className="trace-btn primary" disabled={!ready || busy} onClick={() => void check()}>{busy ? t.checking : t.check}</button>}
              {verdict?.correct && step.phase !== 'challenge' && <button type="button" className="trace-btn primary" onClick={nextStep}>{t.next}</button>}
              {verdict?.correct && step.phase === 'challenge' && saving && <p role="status">{t.saving}</p>}
              {saveError && <><p role="alert">{t.saveError}</p><button type="button" className="trace-btn" onClick={() => void pass(saved, attempts)}>{t.retrySave}</button></>}
              {(verdict?.correct || pendingPass) && step.phase === 'challenge' && roundPassed && !saving && <button type="button" className="trace-btn primary" onClick={nextStep}>{t.next}</button>}
            </div>
          </section>
        )}

        {done && (
          <section className="py-done" aria-labelledby={`${id}-done`}>
            <h2 id={`${id}-done`}>{t.doneTitle}</h2>
            {practice > 0 && <p>{fill(t.points, { n: practice })}</p>}
            {props.finishSlot}
            <div className="py-recap"><h3>{t.recap}</h3><p><Prose text={lesson.recap[locale]}/></p></div>
            <div className="py-trap"><h3>{t.trapTitle}</h3><TrapTiles card={lesson.trap}/></div>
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

function HintBody({ hint, locale }: { hint: PyStepsLesson['hints'][number]; locale: Locale }) {
  return (
    <div className="py-hint">
      <p><Prose text={hint[locale]}/></p>
      {hint.math && <ol className="py-hint-math">{hint.math.map((line, i) => <li key={i}><Prose text={line[locale]} whole/></li>)}</ol>}
    </div>
  );
}
