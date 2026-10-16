// The Python step player (fastx phase 1, the Owner 16 Oct): Predict → Learn → Practise → Challenge → Done, with the
// line runner, the choice card and the output console instead of the C table. It never knows a right answer: each step
// goes to the server (check_lesson_step), which says right or look again, gives the practice points once, and hands back
// the recorded run of the child's own pick. The lesson passes when the challenge is right on the server.
// The clarity pass (Relief's list 16 Oct): a monotonic bar and a step counter, intro cards for new ways of answering and
// new ideas, a console reminder, and a rescue from the 2nd wrong try that never gives the answer.
import { useEffect, useMemo, useRef, useState } from 'react';
import { cue, type LearningEvidence } from '@algorithmics/course-sdk';
import { POSN_CONTENT_VERSION } from './catalog.ts';
import { fill } from './trace-core.ts';
import { ChoiceCard, choiceAnswer } from './components/ChoiceCard.tsx';
import { IntroCard } from './components/IntroCard.tsx';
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
import { pyAnswerIntros } from './pysteps/intros.ts';
import { pyPrograms, pyRunners } from './pysteps/lessons.ts';
import type { PyPhase, PyStepsLesson } from './pysteps/types.ts';
import type { Locale, TraceResult } from './types.ts';
import type { PlayerCopy } from './components/shared.ts';
import './trace.css';
import './pysteps.css';

/** The server's rescue on a 2nd or later wrong try (check_lesson_step): a tick-many step counts the child's own ticks,
 * a console step names the first line that differs. Never a right option id. */
export type StepRescue = { right: number; wrongIds: string[]; missing: number } | { line: number | null; lines: number };
export type StepVerdict = { correct: boolean; awarded: number; tries: number; run?: { out: string; error: string | null } | null; rescue?: StepRescue };
/** The worksheet draft: each step's answer, and `seen`, the intro cards (and 'R', the console reminder) this learner has met. */
type Saved = { v: 1; answers: Record<string, { answer: string; correct: boolean; awarded: number }>; seen?: string[] };
const PHASES: readonly PyPhase[] = ['predict', 'learn', 'practise', 'challenge'];
const MEADOW_MIN_PX = 480;
const NO_NOTES: ReadonlySet<string> = new Set();

const readDraft = (code: string): Saved => {
  try {
    const value = JSON.parse(code) as Saved;
    if (value?.v === 1 && value.answers && typeof value.answers === 'object') return { ...value, seen: Array.isArray(value.seen) ? value.seen.filter(id => typeof id === 'string') : [] };
  } catch { /* a first visit */ }
  return { v: 1, answers: {}, seen: [] };
};
/** The furthest phase reached over steps 0..at (the bar never goes back on a second Learn step, clarity list §1 #5). */
export const reachedPhase = (lesson: PyStepsLesson, at: number) => Math.max(0, ...lesson.steps.slice(0, at + 1).map(step => PHASES.indexOf(step.phase)));
/** Thai 'ๆ' stays on the line of the word before it (clarity list §5). */
const keepMai = (text: string) => text.replace(/ ๆ/g, ' ๆ');
/** Lines of a typed answer as the server compares them (CRLF -> LF, trailing newlines dropped). */
const lineCount = (text: string) => text.replace(/\r\n/g, '\n').replace(/\n+$/, '').split('\n').length;

export interface PyStepsPlayerProps {
  lesson: PyStepsLesson; locale: Locale; initialCode?: string; initialHints?: number; initialAnswerRevealed?: boolean; initialAttempts?: number;
  initialCompleted?: boolean; learnerName?: string | null; note?: string; onNoteChange?: (value: string) => void;
  onProgress?: (value: { code: string; attempts: number }) => void; onHint?: (value: { count: number; answerRevealed: boolean }) => void;
  onRun?: (evidence: LearningEvidence<TraceResult>) => Promise<void>; onComplete?: (evidence: LearningEvidence<TraceResult>) => Promise<{ cleanRetry: boolean }>;
  onRetry?: () => Promise<boolean>; finishSlot?: React.ReactNode;
  /** The server's step check (LessonPage: check_lesson_step). Absent: the step cannot be checked, and says so. */
  onCheckStep?: (step: string, answer: string) => Promise<StepVerdict>;
  /** "Show me how" after 3 wrong tries on a Learn/Practise step (LessonPage: reveal_lesson_step): the right answer, half points. */
  onRevealStep?: (step: string) => Promise<{ awarded: number; answer: readonly string[] }>;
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
  // Wrong tries on the step on screen (reset on a new step): from the 2nd, the nudge and the rescue (the Owner 10:48; §4).
  const [wrong, setWrong] = useState(0);
  // The answer was shown on this step ("Show me how").
  const [shown, setShown] = useState(false);
  // How far the line runner is on this step: Check waits until it reaches the end (§4).
  const [runnerAt, setRunnerAt] = useState(0);
  // The step's intro opened again ('Show the intro again', or the rescue's pointer).
  const [reopen, setReopen] = useState(false);
  const step = lesson.steps[at]; const done = at >= lesson.steps.length;
  const learner = (props.learnerName ?? '').trim();
  const prose = useMemo(() => ({ locale, words: null, learner }), [locale, learner]);
  const id = `py-${lesson.id}`;
  const verdictRef = useRef<HTMLDivElement>(null); const headingRef = useRef<HTMLHeadingElement>(null); const moved = useRef(false);
  useEffect(() => { if (verdict) verdictRef.current?.focus(); }, [verdict]);
  // A new step (Next, Practise again) takes focus to its heading, so the keyboard never falls back to the page (#9).
  useEffect(() => { if (moved.current) headingRef.current?.focus(); moved.current = true; }, [at]);

  // The five steps of the bar: the furthest phase reached so far is current, the ones before it done, Done once passed.
  const phaseAt = done ? PHASES.length : reachedPhase(lesson, at);
  const doneBar = [...PHASES.map((_, i) => i < phaseAt), done && completed];
  const barCopy = { ...t, steps: t.steps } as unknown as PlayerCopy;

  const persist = (next: Saved, nextAttempts = attempts) => { setSaved(next); props.onProgress?.({ code: JSON.stringify(next), attempts: nextAttempts }); };
  const answerOf = () => (step?.ask.kind === 'console' ? typed : choiceAnswer(picked));
  const ready = step && (step.ask.kind === 'console' ? typed.trim().length > 0 : picked.size > 0);

  const program = step?.program ? programs[step.program] : undefined;
  const runnerSteps = step?.runner ? runners[step.runner] : undefined;
  const runnerProgram = step?.runner ? programs[step.runner] : undefined;
  const runnerDone = !runnerSteps || !runnerProgram || runnerAt >= runnerSteps.length - 1;

  // Intro cards (§3): an answer-type demo until this learner has met it, a concept card each time (one line once seen),
  // and the console reminder the first time a console step opens in the lesson.
  const seen = new Set(saved.seen ?? []);
  const intro = step?.intro ? [...pyAnswerIntros, ...(lesson.intros ?? [])].find(each => each.id === step.intro) : undefined;
  const introFull = !!intro && (reopen || !seen.has(intro.id));
  const introLine = !!intro && !introFull && intro.kind === 'concept';
  const remind = step?.ask.kind === 'console' && !seen.has('R') && !introFull;
  const markSeen = (...ids: (string | false | undefined)[]) => {
    const fresh = ids.filter((each): each is string => !!each && !seen.has(each));
    if (fresh.length) persist({ ...saved, seen: [...seen, ...fresh] });
  };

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
    // Checking before the runner reaches the end is not a try: it says what to do first.
    if (!runnerDone) { setProblem(t.runFirst); return; }
    if (!props.onCheckStep) { setProblem(t.unavailable); return; }
    setBusy(true); setProblem('');
    try {
      const answer = answerOf(); const result = await props.onCheckStep(step.id, answer);
      setVerdict(result); cue(result.correct ? 'fits' : 'look');
      const nextAttempts = step.phase === 'challenge' ? attempts + 1 : attempts; setAttempts(nextAttempts);
      const was = saved.answers[step.id];
      const next: Saved = { ...saved, answers: { ...saved.answers, [step.id]: { answer, correct: !!was?.correct || result.correct, awarded: (was?.awarded ?? 0) + result.awarded } } };
      persist(next, nextAttempts);
      if (!result.correct) setWrong(count => count + 1);
      if (result.correct) { setCheer(count => count + 1); if (step.phase === 'challenge') await pass(next, nextAttempts); }
    } catch { setProblem(t.unavailable); } finally { setBusy(false); }
  };

  // "Show me how": the server gives the right answer and half points; the step then counts as done.
  const showMe = async () => {
    if (!step || !props.onRevealStep || busy) return;
    setBusy(true); setProblem('');
    try {
      const result = await props.onRevealStep(step.id); const answer = [...result.answer];
      if (step.ask.kind === 'console') setTyped(answer.join('\n')); else setPicked(new Set(answer));
      setShown(true); setVerdict({ correct: true, awarded: result.awarded, tries: wrong, run: null });
      const was = saved.answers[step.id];
      persist({ ...saved, answers: { ...saved.answers, [step.id]: { answer: step.ask.kind === 'console' ? answer.join('\n') : answer.join(','), correct: true, awarded: (was?.awarded ?? 0) + result.awarded } } });
    } catch { setProblem(t.unavailable); } finally { setBusy(false); }
  };
  const freshStep = () => { setVerdict(null); setPicked(new Set()); setTyped(''); setWrong(0); setShown(false); setRunnerAt(0); setReopen(false); setProblem(''); };
  // Leaving a step counts its intro and reminder as met, even if 'Got it' was never pressed.
  const nextStep = () => { markSeen(introFull && intro?.id, remind && 'R'); freshStep(); setAt(index => index + 1); };
  const openHint = (count: number) => {
    const reveal = count >= 2; if (count <= hints && reveal === revealed) return;
    setHints(Math.max(hints, count)); if (reveal) setRevealed(true);
    props.onHint?.({ count: Math.max(hints, count), answerRevealed: revealed || reveal });
  };
  const practiseAgain = async () => {
    const opened = (await props.onRetry?.()) ?? false;
    if (!opened) return;
    persist({ v: 1, answers: {}, seen: saved.seen ?? [] }); setAt(0); freshStep(); setHints(0); setRevealed(false); setRoundPassed(false); setSaveError(false);
  };

  // The cast: the 3D meadow where it can run (full mode, room for the ring), Wun alone otherwise; both answer every step.
  const [want3d] = useState(() => island3d('meadow'));
  const sceneRef = useRef<HTMLDivElement>(null); const [roomy, setRoomy] = useState(false); const [failed, setFailed] = useState(false); const [ready3d, setReady3d] = useState(false);
  useEffect(() => { if (want3d) setRoomy((sceneRef.current?.clientWidth ?? 0) >= MEADOW_MIN_PX); }, [want3d]);
  const mood = verdict ? (verdict.correct ? 'fits' : 'look') : 'idle';
  const meadowView = { count: 3, actor: 1, moods: [mood, mood, mood] as const, phase: verdict ? 'react' as const : 'idle' as const, ended: completed, cheer, won: completed, longCheer: true };
  const on3d = want3d && roomy && !failed;

  const practice = Object.values(saved.answers).reduce((sum, each) => sum + (each.awarded ?? 0), 0);
  // A right challenge whose save did not finish (a reload after a failed save): it offers the save again (#2).
  const pendingPass = !done && !completed && step?.phase === 'challenge' && !!saved.answers[step.id]?.correct && !verdict;

  // The rescue (§4), from the 2nd wrong try on this step. Notes: the judged pick; on a tick-many step only the wrongly
  // ticked sentences the server names in its rescue (before that a wrong tick-many check shows no notes).
  const many = step?.ask.kind === 'choice' && !!step.ask.many;
  const stuck = !!verdict && !verdict.correct && wrong >= 2;
  const rescue = stuck ? verdict.rescue : undefined;
  const ticks = rescue && 'wrongIds' in rescue ? rescue : undefined;
  const lines = rescue && 'lines' in rescue ? rescue : undefined;
  // pick one / tile / program: a pointer back to the step's intro card.
  const pointer = !!intro && step?.ask.kind === 'choice' && !many;
  const notes = !verdict ? NO_NOTES : verdict.correct || !many ? picked : new Set(ticks?.wrongIds ?? []);

  return (
    <ProseContext.Provider value={prose}>
      <div className="py-player trace-player" data-done={done || undefined} data-program={(!done && (!!program || !!runnerSteps)) || undefined}>
        <header className="py-header">
          <StepBar t={barCopy} done={doneBar} fixNotNeeded={false} helper={<WunHelper step={at} mood={verdict?.correct ? 'glow' : verdict ? 'lean' : 'idle'}/>}/>
          <p className="py-story"><Prose text={keepMai(lesson.story[locale])}/></p>
        </header>
        <div ref={sceneRef} className="py-scene trace-game-scene trace-slimes" data-beat={meadowView.phase} data-ended={completed || undefined} data-cheer={cheer} data-want3d={want3d || undefined} data-roomy={roomy || undefined} data-three={(on3d && ready3d) || undefined} aria-hidden="true">
          {on3d && <div className="meadow-field" data-3d={ready3d || undefined}><Meadow3DView view={meadowView} onLayout={(_: MeadowLayout) => undefined} onReady={() => setReady3d(true)} onFail={() => setFailed(true)}/></div>}
          {!(on3d && ready3d) && <div className="py-scene-flat"><WunHelper step={at + cheer} mood={completed ? 'glow' : verdict?.correct ? 'glow' : verdict ? 'lean' : 'idle'}/></div>}
          {completed && <div className="trace-confetti" aria-hidden="true">{Array.from({ length: 12 }, (_, k) => <i key={k} style={{ ['--k' as string]: k }}/>)}</div>}
        </div>

        {!done && step && (
          <section className="py-step" aria-labelledby={`${id}-step`} data-phase={step.phase}>
            <div className="py-top">
              <div className="py-heading">
                <h2 id={`${id}-step`} ref={headingRef} tabIndex={-1}>{t.steps[PHASES.indexOf(step.phase)]}</h2>
                <p className="py-count">{fill(t.task, { n: at + 1, total: lesson.steps.length })}</p>
                {intro && !introFull && !introLine && <button type="button" className="trace-btn py-intro-again" onClick={() => setReopen(true)}>{t.introAgain}</button>}
              </div>
              <p className="py-prompt"><Prose text={keepMai(step.prompt[locale])}/></p>
              {step.source && <p className="py-source trace-help">{step.source[locale]}</p>}
              {introFull && <IntroCard key={`${step.id}-${intro.id}`} intro={intro} locale={locale} t={t} focus={reopen} onDone={() => { markSeen(intro.id); setReopen(false); }}/>}
              {introLine && <p className="py-intro-line"><span>{intro.title[locale]}</span><button type="button" className="trace-btn" onClick={() => setReopen(true)}>{t.introOpen}</button></p>}
            </div>
            {(runnerSteps && runnerProgram) || program ? (
              <div className="py-program">
                {runnerSteps && runnerProgram ? <LineRunner key={step.id} code={runnerProgram.code} steps={runnerSteps} input={runnerProgram.input} t={t} onStep={next => { setRunnerAt(next); setProblem(''); }}/>
                  : program && <><CodeBlock code={program.code} label={t.code}/>{program.input?.length ? <p className="py-tape-line">{t.input}: {program.input.map((value, i) => <kbd key={i} translate="no" lang="en">{value}</kbd>)}</p> : null}</>}
              </div>
            ) : null}
            <div className="py-task">
              {remind && <p className="py-remind" role="note"><span>{t.remind}</span><button type="button" className="trace-btn" onClick={() => markSeen('R')}>{t.introDone}</button></p>}
              {step.ask.kind === 'choice'
                ? <ChoiceCard id={`${id}-${step.id}`} ask={step.ask} picked={picked} onPick={next => { setPicked(next); setVerdict(null); }} notes={notes} locale={locale} t={t} disabled={busy || !!verdict?.correct || pendingPass}/>
                : <OutputConsole id={`${id}-${step.id}`} value={typed} onChange={value => { setTyped(value); setVerdict(null); }} t={t} disabled={busy || !!verdict?.correct}/>}
              <div ref={verdictRef} tabIndex={-1} className="py-verdict" data-verdict={verdict ? (verdict.correct ? 'right' : 'look') : undefined} role="status" aria-live="polite">
                {problem && <p role="alert">{problem}</p>}
                {verdict && <span className="py-verdict-friend" aria-hidden="true"><WunHelper step={cheer * 2 + verdict.tries} mood={verdict.correct ? 'glow' : 'lean'}/></span>}
                {verdict && <p className="py-verdict-line">{verdict.correct ? (learner ? fill(t.right, { learner }) : t.rightPlain) : t.look}
                  {verdict.correct && verdict.awarded > 0 && <span> · {fill(t.points, { n: verdict.awarded })}</span>}</p>}
                {verdict?.run && <div className="py-run"><h4>{t.runTitle}</h4><pre translate="no" lang="en" dir="ltr">{verdict.run.out || t.noOutput}</pre>{verdict.run.error && <p className="py-run-error"><strong>{t.runError}</strong><code translate="no" lang="en" dir="ltr">{verdict.run.error}</code></p>}</div>}
                {stuck && <div className="py-nudge"><h4>{t.nudgeTitle}</h4><p><Prose text={step.nudge?.[locale] ?? fill(t.nudge[step.ask.kind === 'console' ? 'console' : step.ask.mode], { n: step.ask.kind === 'choice' ? step.ask.count ?? '' : '' })}/></p></div>}
                {stuck && (ticks || lines || step.hint || pointer) && (
                  <div className="py-rescue">
                    <h4>{t.rescueTitle}</h4>
                    {ticks && <p>{fill(t.rescueTicks, { x: ticks.right, y: ticks.wrongIds.length + ticks.missing })}</p>}
                    {lines?.line && <p>{fill(t.rescueLine, { n: lines.line })}</p>}
                    {lines && lineCount(typed) !== lines.lines && <p>{fill(t.rescueLines, { k: lines.lines })}</p>}
                    {pointer && <button type="button" className="trace-btn" onClick={() => setReopen(true)}>{t.introCard}</button>}
                    {step.hint && <><h5>{t.stepHint}</h5><HintBody hint={step.hint} locale={locale}/></>}
                  </div>
                )}
              </div>
              <div className="py-actions">
                {pendingPass && <><p>{t.savePending}</p><button type="button" className="trace-btn primary" disabled={saving} onClick={() => void pass(saved, attempts)}>{t.retrySave}</button></>}
                {!verdict?.correct && !pendingPass && <>
                  <button type="button" className="trace-btn primary" disabled={!ready || busy} aria-describedby={!ready ? `${id}-why` : undefined} onClick={() => void check()}>{busy ? t.checking : t.check}</button>
                  {!ready && <span id={`${id}-why`} className="py-check-why">{step.ask.kind === 'console' ? t.checkWhyType : t.checkWhyPick}</span>}
                </>}
                {!verdict?.correct && wrong >= 3 && (step.phase === 'learn' || step.phase === 'practise') && props.onRevealStep && <button type="button" className="trace-btn" disabled={busy} onClick={() => void showMe()}>{t.showMe}</button>}
                {shown && <p className="py-shown">{t.shownLine}{verdict && verdict.awarded > 0 && <> · {fill(t.shownPoints, { n: verdict.awarded })}</>}</p>}
                {verdict?.correct && step.phase !== 'challenge' && <button type="button" className="trace-btn primary" onClick={nextStep}>{t.next}</button>}
                {verdict?.correct && step.phase === 'challenge' && saving && <p role="status">{t.saving}</p>}
                {saveError && <><p role="alert">{t.saveError}</p><button type="button" className="trace-btn" onClick={() => void pass(saved, attempts)}>{t.retrySave}</button></>}
                {(verdict?.correct || pendingPass) && step.phase === 'challenge' && roundPassed && !saving && <button type="button" className="trace-btn primary" onClick={nextStep}>{t.next}</button>}
              </div>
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
            </div>
          </section>
        )}

        {done && (
          <section className="py-done" aria-labelledby={`${id}-done`}>
            <h2 id={`${id}-done`}>{t.doneTitle}</h2>
            {practice > 0 && <p>{fill(t.points, { n: practice })}</p>}
            {props.finishSlot}
            <div className="py-recap"><h3>{t.recap}</h3><p><Prose text={keepMai(lesson.recap[locale])}/></p></div>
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

// A hint's maths lines (fix 9, clarity list §2 L5 step 6): each run of code or maths ('y = y ** (1/2)', 's = 1/1² + …')
// is one chip that never breaks inside, so 'y = y' or 's = 1/1' is never split from the rest; words stay prose.
const MATH_TOKEN = /[=+\-*/%()<>²³≈×÷…\d'"[\]]/;
const THAI = /[฀-๿]/;
export function mathPieces(line: string): { text: string; code: boolean }[] {
  const tokens = line.split(' ').filter(Boolean);
  const maths = tokens.map(token => MATH_TOKEN.test(token) && !THAI.test(token));
  // A lone one-letter name beside maths is maths too: both s in 's = s + 1'.
  const code = tokens.map((token, i) => maths[i] || (/^[A-Za-z_]$/.test(token) && (!!maths[i - 1] || !!maths[i + 1])));
  const out: { text: string; code: boolean }[] = [];
  tokens.forEach((token, i) => {
    const prev = out.at(-1);
    if (code[i] && prev?.code) prev.text += ` ${token}`;
    else out.push({ text: token, code: code[i]! });
  });
  // Punctuation after a chip is prose ('7.69:' -> '7.69' and ':').
  return out.flatMap(piece => {
    const end = piece.code ? /[,:;]+$/.exec(piece.text)?.[0] : undefined;
    return end ? [{ text: piece.text.slice(0, -end.length), code: true }, { text: end, code: false }] : [piece];
  });
}
function MathLine({ text }: { text: string }) {
  const pieces = mathPieces(text);
  return pieces.map((piece, i) => <span key={i}>{i > 0 && !(piece.code === false && /^[,:;]/.test(piece.text)) ? ' ' : ''}{piece.code ? <code className="py-chip" translate="no" lang="en" dir="ltr">{piece.text}</code> : piece.text}</span>);
}

function HintBody({ hint, locale }: { hint: PyStepsLesson['hints'][number]; locale: Locale }) {
  return (
    <div className="py-hint">
      <p><Prose text={keepMai(hint[locale])}/></p>
      {hint.math && <ol className="py-hint-math">{hint.math.map((line, i) => <li key={i}><MathLine text={line[locale]}/></li>)}</ol>}
    </div>
  );
}
