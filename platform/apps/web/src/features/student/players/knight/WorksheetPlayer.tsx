import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { PlayerProps, Evidence } from '../../players';
import { worksheetLessons, isWorksheetComplete, type WorksheetLesson } from './tasks-worksheets';
import { cue } from '@algorithmics/course-sdk';
import { useGameFeel } from './useGameFeel';
import { executeTheater, type TheaterExecution, type TheaterState } from './theaterEngine';
import { FaceCard, GameZone, Pong, ProgramStrip, RepeatCountControl, TaskTrail } from '@algorithmics/ui';
import type { SpriteClip } from '@algorithmics/ui';
import { ArrowLeft, ArrowRight, Flag, Maximize2, Minimize2, Play, Repeat, RotateCcw, Sparkles, Timer, Zap } from 'lucide-react';
import { kitSprite } from './kitSprite';
import pongIdle from './art/pong-face-idle.webp';
import pongHappy from './art/pong-face-happy.webp';
import pongOops from './art/pong-face-oops.webp';
import { studentEn } from '../../../../i18n/student.en';
import { studentTh } from '../../../../i18n/student.th';
import { TheaterBlock } from './TheaterBlock';
import { WinCelebration } from './WinCelebration';
import curtainScene from './art/ws-scene-curtain.webp';
import bridgeScene from './art/ws-scene-bridge.webp';
import bellScene from './art/ws-scene-bell.webp';
import spotlightScene from './art/ws-scene-spotlight.webp';
const scenePictures: Record<string, string> = { curtain: curtainScene, bridge: bridgeScene, bell: bellScene, spotlight: spotlightScene };
import './theater.css';

export const WORKSHEET_VERSION = 'ck-ws-2026-11-v1';
const commandCategories: Record<string, 'movement' | 'looks' | 'control' | 'start'> = {
  start: 'start', movement: 'movement', looks: 'looks', control: 'control',
  hop: 'movement', left: 'movement', right: 'movement', show: 'looks', grow: 'looks', shrink: 'looks',
  wait: 'control', speed: 'control', repeat: 'control',
};
const icons: Record<string, typeof Play> = { start: Flag, show: Sparkles, hop: Sparkles, left: ArrowLeft, right: ArrowRight, grow: Maximize2, shrink: Minimize2, wait: Timer, speed: Zap, movement: ArrowRight, looks: Maximize2, control: Repeat };
function savedResponses(code: string | undefined, lesson: WorksheetLesson | undefined): Record<string, string[]> {
  try {
    const saved = JSON.parse(code || '{}')?.responses;
    if (!saved || typeof saved !== 'object' || Array.isArray(saved) || !lesson) return {};
    return Object.fromEntries(lesson.steps.flatMap(step => {
      const value: unknown = saved[step.id];
      return Array.isArray(value) && value.length <= step.answer.length && new Set(value).size === value.length && value.every(id => typeof id === 'string' && step.options.some(o => o.id === id)) ? [[step.id, value]] : [];
    }));
  } catch { return {}; }
}
/** Module 3 preserves the legacy responses/evidence boundary, but Play now executes command beats, not radio answers. */
export function WorksheetPlayer({ slug, locale = 'th', initialCode, initialAttempts = 0, initialCompleted = false, initialHints = 0, initialAnswerRevealed = false, initialPrediction = null, onProgress, onRun, onComplete }: PlayerProps) {
  const lesson: WorksheetLesson | undefined = worksheetLessons[slug as keyof typeof worksheetLessons];
  const th = locale === 'th', copy = th ? studentTh : studentEn;
  const theaterCopy = copy.theaterAdventure;
  const name = (key: string) => {
    const commands: Readonly<Record<string, string>> = theaterCopy.commands;
    const categories: Readonly<Record<string, string>> = theaterCopy.categories;
    return commands[key] ?? categories[key] ?? key;
  };
  const [responses, setResponses] = useState(() => savedResponses(initialCode, lesson));
  const [index, setIndex] = useState(() => Math.max(0, lesson?.steps.findIndex(s => !executeTheater(slug, s.id, responses[s.id] ?? []).passed) ?? 0));
  const [banner, setBanner] = useState('');
  const bannerTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const step = lesson?.steps[index];
  const [program, setProgram] = useState<string[]>(() => step ? responses[step.id] ?? [] : []);
  const [repeatCount, setRepeatCount] = useState(3);
  const [status, setStatus] = useState<'idle' | 'running' | 'wrong' | 'correct'>('idle');
  const [attempts, setAttempts] = useState(initialAttempts);
  const [finished, setFinished] = useState(initialCompleted);
  const [saving, setSaving] = useState(false), [saveFailed, setSaveFailed] = useState(false);
  const [stage, setStage] = useState<TheaterState>(() => executeTheater(slug, step?.id ?? '', []).initial);
  const [beat, setBeat] = useState(-1), [clip, setClip] = useState<SpriteClip>('idle');
  const lock = useRef(false), generation = useRef(0), mounted = useRef(true), runRecorded = useRef(false);
  const pending = useRef<Evidence | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const releaseWait = useRef<(() => void) | undefined>(undefined);
  const stageRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null), traysRef = useRef<HTMLDivElement>(null);
  const [blockNotice, setBlockNotice] = useState('');
  const { feel, tier: feelTier } = useGameFeel(stageRef);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; generation.current++; clearTimeout(timer.current); clearTimeout(bannerTimer.current); releaseWait.current?.(); }; }, []);
  const calm = () => typeof window === 'undefined' || typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.getAttribute('data-motion') === 'calm' || document.documentElement.hasAttribute('data-lite');
  const saveDraft = (next: Record<string, string[]>, count = attempts) => onProgress?.({ code: JSON.stringify({ responses: next }), attempts: count });
  const recordProgram = (next: string[]) => {
    if (lock.current || finished || saveFailed || !step) return;
    setProgram(next); setStatus('idle');
    // Only the legacy serializable choices go into responses. Arbitrary builder commands are kept locally until Play.
    const persistable = next.length <= step.answer.length && next.every(id => step.options.some(o => o.id === id)) && new Set(next).size === next.length;
    const draft = { ...responses, [step.id]: persistable ? next : [] }; setResponses(draft); saveDraft(draft);
  };
  const append = (command: string) => {
    if (slug === 'ck-l9' || slug === 'ck-l10') recordProgram([command]);
    else recordProgram(program.length < 24 ? [...program, command] : program);
  };
  const getBlockTargets = () => [
    ...Array.from(traysRef.current?.querySelectorAll<HTMLElement>('[data-drop-category]') ?? []),
    ...(stripRef.current ? [stripRef.current] : []),
  ];
  const pickBlock = (command: string, category?: string) => {
    if (lock.current || saving || finished || saveFailed || !step) return;
    const chosen = slug === 'ck-l9' ? category ?? command : command;
    append(chosen);
    setBlockNotice(slug === 'ck-l9' ? theaterCopy.categoryChosen(name(chosen)) : theaterCopy.commandAdded(name(chosen)));
  };
  const reset = () => {
    if (saving || finished || saveFailed) return;
    generation.current++; clearTimeout(timer.current); releaseWait.current?.(); lock.current = false;
    setProgram([]); setStatus('idle'); setBeat(-1); setClip('idle'); setStage(executeTheater(slug, step?.id ?? '', []).initial);
    if (step) { const next = { ...responses, [step.id]: [] }; setResponses(next); saveDraft(next); }
  };
  const saveCompletion = async (evidence: Evidence) => {
    setSaving(true); setSaveFailed(false);
    try {
      if (!runRecorded.current) { await onRun(evidence); runRecorded.current = true; }
      if (!mounted.current) return;
      await onComplete(evidence);
      if (mounted.current) { setFinished(true); setStatus('correct'); }
    } catch { if (mounted.current) setSaveFailed(true); }
    finally { lock.current = false; if (mounted.current) setSaving(false); }
  };
  const play = async () => {
    if (lock.current || finished || !step || !lesson) return;
    lock.current = true;
    if (pending.current && saveFailed) { await saveCompletion(pending.current); return; }
    if (!program.length) { lock.current = false; return; }
    const token = ++generation.current;
    const execution: TheaterExecution = executeTheater(slug, step.id, [...program]);
    setStatus('running'); setStage(execution.initial); setBeat(-1);
    for (let i = 0; i < execution.trace.length; i++) {
      if (!mounted.current || token !== generation.current) return;
      const current = execution.trace[i]; setBeat(i); setStage(current.after);
      setClip(['right', 'left', 'speed', 'route-wing'].includes(current.action) ? 'walk' : 'idle');
      feel(current.action === 'wait' ? 'wait' : 'action'); cue('step');
      if (!calm()) await new Promise<void>(resolve => { releaseWait.current = resolve; timer.current = setTimeout(() => { releaseWait.current = undefined; resolve(); }, current.action === 'wait' ? 850 : 420); });
    }
    if (!mounted.current || token !== generation.current) return;
    const count = attempts + 1; setAttempts(count);
    const next = { ...responses, [step.id]: execution.response }; setResponses(next); saveDraft(next, count);
    setStatus(execution.passed ? 'correct' : 'wrong'); setClip(execution.passed ? 'cheer' : 'look-again');
    if (execution.passed) { feel('win'); cue('win'); } else { feel('fail'); cue('look'); }
    if (!execution.passed || !isWorksheetComplete(lesson, next)) { lock.current = false; return; }
    const evidence: Evidence = { result: { error: null }, checks: lesson.steps.map(s => ({ id: s.id, label: s.prompt, passed: true })), passed: true, contentVersion: WORKSHEET_VERSION, lessonId: slug, code: JSON.stringify({ responses: next }), attempts: count, hintsUsed: initialHints, answerRevealed: initialAnswerRevealed, prediction: initialPrediction };
    pending.current = evidence; await saveCompletion(evidence);
  };
  const showBanner = (text: string) => { clearTimeout(bannerTimer.current); setBanner(text); bannerTimer.current = setTimeout(() => { if (mounted.current) setBanner(''); }, calm() ? 0 : 450); };
  const nextStage = () => {
    if (lock.current || saveFailed || !lesson || index >= lesson.steps.length - 1) return;
    const n = index + 1; setIndex(n); setProgram(responses[lesson.steps[n].id] ?? []); setStatus('idle'); setBeat(-1); setClip('idle'); setStage(executeTheater(slug, lesson.steps[n].id, []).initial);
    showBanner(theaterCopy.nextStage);
  };
  if (!lesson || !step) return <p>{theaterCopy.unavailable}</p>;
  const palette = slug === 'ck-l9' ? ['movement', 'looks', 'control'] : slug === 'ck-l10' ? ['show', 'right', 'wait', 'grow'] : slug === 'ck-l11' ? ['hop', 'right', 'wait'] : ['start', 'show', 'right', 'wait', 'grow'];
  const labelFor = (id: string) => commandCategories[id] ? name(id) : step.options.find(o => o.id === id)?.label[locale] ?? name(id);
  const wingX = stage.wing === 'movement' ? -1 : stage.wing === 'control' ? 1 : 0;
  const DemoIcon = icons[step.id] ?? Repeat;
  const demoPose = slug === 'ck-l9' && status === 'idle' && !program.length;
  const demoX = demoPose ? step.id === 'left' ? -1 : step.id === 'right' || step.id === 'speed' ? 1 : 0 : stage.x + wingX;
  const demoScale = demoPose ? step.id === 'grow' ? 1.3 : step.id === 'shrink' ? .65 : 1 : stage.scale;
  return <section className="ck theater" lang={locale} data-stage-result={status}>
    <header className="ck-head"><h2>{lesson.title[locale]}</h2><TaskTrail label={theaterCopy.stageTrail} stops={lesson.steps.map((s, i) => ({ id: s.id, label: String(i + 1), state: i === index ? 'now' : executeTheater(slug, s.id, responses[s.id] ?? []).passed ? 'done' : 'ahead' }))} stateName={s => s.label} onPick={id => {
      if (lock.current || saving || saveFailed || finished) return;
      const target = lesson.steps.findIndex(s => s.id === id);
      if (target < 0 || (target !== index && !executeTheater(slug, id, responses[id] ?? []).passed)) return;
      generation.current++; clearTimeout(timer.current); releaseWait.current?.();
      setIndex(target); setProgram(responses[id] ?? []); setStatus('idle'); setBeat(-1); setClip('idle');
      setStage(executeTheater(slug, id, []).initial);
    }}/><p className="theater-goal">{step.prompt[locale]}</p></header>
    <GameZone theme="star" background={<div className="theater-backdrop" aria-hidden="true"><span/><span/></div>} label={theaterCopy.theaterLabel} header={<div ref={stripRef} data-theater-strip><ProgramStrip label={theaterCopy.stageProgram} steps={program.map((id, i) => { const Icon = icons[id] ?? Play; return { id: `${i}-${id}`, key: id, label: labelFor(id), icon: <span data-category={commandCategories[id]}><Icon aria-hidden/></span> }; })} active={beat} playing={status === 'running'} playLabel={theaterCopy.play} clearLabel={theaterCopy.clear} onPlay={() => void play()} onClear={reset} onRemove={i => recordProgram(program.filter((_, n) => n !== i))} controls={false}/><p className="theater-drop-hint">{theaterCopy.dropHint}</p><span className="kit-sr" role="status">{blockNotice}</span></div>} dock={<div className="theater-dock">
      <div className="theater-palette">{palette.map(command => { const Icon = icons[command] ?? Play; return <TheaterBlock command={command} category={commandCategories[command]} key={command} label={name(command)} disabled={status === 'running' || saving || finished || saveFailed} onPick={pickBlock} getTargets={getBlockTargets}><Icon aria-hidden strokeWidth={2.25}/></TheaterBlock>; })}</div>
      {slug === 'ck-l11' && <div className="theater-repeat"><RepeatCountControl value={repeatCount} onChange={setRepeatCount} disabled={status === 'running' || saving || finished || saveFailed} label={theaterCopy.repeatCount} decreaseLabel={theaterCopy.fewerRepeats} increaseLabel={theaterCopy.moreRepeats}/><button type="button" disabled={!program.length || status === 'running' || finished || saveFailed} onClick={() => { const last = program.at(-1); if (last && (last === 'hop' || last === 'right')) recordProgram([...program.slice(0, -1), ...Array.from({ length: repeatCount }, () => last)].slice(0, 24)); }}><Repeat aria-hidden/>{theaterCopy.repeatLast}</button></div>}
      <div className="theater-controls"><button type="button" data-stage-play disabled={status === 'running' || saving || finished || (!program.length && !saveFailed)} onClick={() => void play()}><Play aria-hidden/>{saving ? copy.saving : saveFailed ? copy.tryAgain : theaterCopy.play}</button><button type="button" data-stage-clear disabled={saving || finished || saveFailed} onClick={reset}>{theaterCopy.clear}</button><button type="button" disabled={saving || finished || saveFailed} onClick={reset}><RotateCcw aria-hidden/>{theaterCopy.resetStage}</button>{status === 'correct' && !finished && index < lesson.steps.length - 1 && <button type="button" data-stage-next onClick={nextStage}>{theaterCopy.nextStage}<ArrowRight aria-hidden/></button>}</div>
    </div>}>
      <div ref={stageRef} className="theater-floor" data-feel={feelTier} data-scene={step.id} data-demo={slug === 'ck-l9' ? step.id : undefined} data-beat={beat} data-hops={stage.hops} data-waits={stage.waits}>
        {banner && <p className="theater-banner" role="status">{banner}</p>}
        {slug === 'ck-l9' && <div className="theater-demo" aria-label={theaterCopy.commandRehearsal}><DemoIcon aria-hidden strokeWidth={2.25}/><span>{name(step.id)}</span>{step.id === 'repeat' && <span aria-label={th ? 'กระโดดสามครั้ง' : 'Three hops'}>3 × {name('hop')}</span>}{step.id === 'wait' && <span>{th ? 'หยุดหนึ่งจังหวะ' : 'Pause for one beat'}</span>}</div>}
        {slug !== 'ck-l9' && <figure className="theater-scene-preview" aria-label={theaterCopy.commandRehearsal}><img src={scenePictures[step.id] ?? (slug === 'ck-l11' ? bridgeScene : spotlightScene)} alt=""/><figcaption>{step.prompt[locale]}</figcaption></figure>}
        {slug === 'ck-l10' && <div className="theater-scenery" aria-hidden="true">
          {step.id === 'curtain' && <div className="theater-curtain" data-open={stage.visible}><span/><span/></div>}
          {step.id === 'bridge' && <div className="theater-bridge">{[0, 1, 2].map(n => <span key={n} data-reached={stage.x >= n}/>)}</div>}
          {step.id === 'bell' && <div className="theater-bell" data-rung={stage.waits > 0}><Timer/><span>{stage.waits}</span></div>}
          {step.id === 'spotlight' && <div className="theater-spotlight" data-filled={stage.scale >= 1.3}/>}
        </div>}
        {slug === 'ck-l9' && <div className="theater-wings" ref={traysRef}>{['movement', 'looks', 'control'].map(id => <span key={id} data-drop-category={id} data-wing={id} data-category={commandCategories[id]} data-selected={stage.wing === id || undefined}>{name(id)}</span>)}</div>}
        <div className="theater-actor" data-visible={stage.visible} style={{ '--actor-x': demoX, '--actor-scale': demoScale, '--actor-hop': demoPose && step.id === 'hop' ? '-28px' : beat >= 0 && executeTheater(slug, step.id, program).trace[beat]?.action === 'hop' ? '-28px' : '0px', visibility: stage.visible ? 'visible' : 'hidden' } as CSSProperties}><Pong sprite={kitSprite} clip={clip} face={stage.x < 0 ? 'left' : 'right'}/></div>
        <ol className="theater-beats" aria-label={theaterCopy.executedBeats}>{Array.from({ length: Math.max(3, beat + 1) }, (_, i) => <li key={i} data-done={i <= beat || undefined}>{i + 1}</li>)}</ol>
      </div>
    </GameZone>
    {/* R7 G13: help, not a debug readout. A wrong try announces Pong's hint and a short Try again; a right try says so.
        The beat and position numbers stay only in the stage's data attributes for tests. */}
    <p aria-hidden="true" className="theater-state">{status === 'wrong'
      ? `${step.hint[locale]} ${theaterCopy.tryAgain}`
      : status === 'correct' ? (theaterCopy.success) : ''}</p>
    {saveFailed && <p role="alert">{copy.saveFailed}</p>}
    {finished && <div className="theater-finished" data-stage-finished><p role="status">{theaterCopy.performanceFinished}</p>{!initialCompleted && <WinCelebration stars={1} locale={locale}/>}</div>}
    <FaceCard face={<img src={status === 'correct' ? pongHappy : status === 'wrong' ? pongOops : pongIdle} alt=""/>} name={th ? 'ป๋อง' : 'Pong'} mood={status === 'wrong' ? 'wrong' : status === 'correct' ? 'right' : 'idle'} lineKey={status === 'wrong' ? attempts : status} line={status === 'wrong' ? `${step.hint[locale]} ${theaterCopy.tryAgain}` : status === 'correct' ? theaterCopy.successFeedback : step.prompt[locale]}/>
  </section>;
}
