import { useEffect, useMemo, useRef, useState } from 'react';
import { cleanName, fillLearner, type LearningEvidence, type LessonExecution } from '@algorithmics/course-sdk';
import type { Language, Lesson, PartId, RunResult } from './types';
import type { Cosmetics } from './lib/rewards';
import { World } from './components/World';
import { CodeEditor } from './components/CodeEditor';
import { LearnerText } from './components/LearnerText';
import { createLuauRuntime } from './runtime/adapter';
import { playgroundCopy } from './copy';
import { nextStep, prefersReducedMotion, REPLAY_STEP_MS, replayNote, shownMetrics, shownScene, startReplay, stepCaption, stepScenes, type Replay } from './lib/replay';
import './playground.css';

export interface LessonPlaygroundProps {
  lesson: Lesson; locale: Language; initialCode?: string; initialHints?: number; initialAnswerRevealed?: boolean; initialPrediction?: 'pass'|'more'|'unsure'|null; initialAttempts?: number;
  fullStudioHref?: string; experimentHref?: string;
  note?: string; onNoteChange?: (value: string) => void; cosmetics?: Cosmetics;
  /** profiles.display_name. Thai lesson text addresses the learner by it only in a {learner} slot. */
  learnerName?: string | null;
  /** The world places the learner's XP has opened (WORLD_UPGRADES ids); the app works them out, the world draws them. */
  upgrades?: readonly string[];
  onProgress?: (value: { code: string; attempts: number }) => void;
  onPredict?: (value: 'pass'|'more'|'unsure') => void;
  onHint?: (value: { count: number; answerRevealed: boolean }) => void;
  onComplete?: (evidence: LearningEvidence<RunResult>) => Promise<void> | void;
  onRun?: (evidence: LearningEvidence<RunResult>) => Promise<void> | void;
}
const defaultCosmetics: Cosmetics = { shirt: '#663bc4', pants: '#2f5b9c', hat: null, props: [] };
const noUpgrades: readonly string[] = [];
function Playground(props: LessonPlaygroundProps) {
  const { lesson, locale, onProgress, onHint, onPredict, onComplete, onRun } = props; const t = playgroundCopy[locale];
  // Every lesson text goes through the {learner} renderer: the name as plain text, or the sentence without it.
  const learner = cleanName(props.learnerName); const say = (text: string) => <LearnerText text={text} name={learner}/>;
  const [code,setCode] = useState(props.initialCode ?? lesson.starter); const [tab,setTab] = useState<'code'|'world'|'guide'|'output'>('code');
  const [selected,setSelected] = useState<PartId>('Platform'); const [execution,setExecution] = useState<LessonExecution<RunResult>|null>(null);
  const [hints,setHints] = useState(Math.min(props.initialHints || 0,lesson.hints.length)); const [revealed,setRevealed] = useState(props.initialAnswerRevealed || false);
  const [prediction,setPrediction] = useState<'pass'|'more'|'unsure'|null>(props.initialPrediction || null); const [attempts,setAttempts] = useState(props.initialAttempts || 0);
  const [busy,setBusy] = useState(false); const [saving,setSaving] = useState(false); const [error,setError] = useState(''); const [resetKey,setResetKey] = useState(0);
  const runtime = useRef<ReturnType<typeof createLuauRuntime>|null>(null); const generation=useRef(0); const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;runtime.current=createLuauRuntime(lesson);return()=>{mounted.current=false;generation.current++;runtime.current?.dispose();};},[lesson]);
  // "Watch it build" (lib/replay): after a run the world takes its changes one at a time, numbered, then the run's own final
  // scene; the avatar's simulation waits for the end. A new Run, an edit, Stop or Reset (an edit) cancels it. Saving, the checks and the callbacks keep their timing.
  const [replay,setReplay]=useState<Replay>(null); const [replayStatus,setReplayStatus]=useState(''); const skipButton=useRef<HTMLButtonElement>(null); const explorer=useRef<HTMLElement>(null);
  const cancelReplay=()=>{setReplay(null);setReplayStatus('');};
  const finishReplay=(total:number)=>{if(skipButton.current&&skipButton.current===document.activeElement)explorer.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.focus();setReplay(null);setReplayStatus(replayNote(locale,'replayDone',total));};
  useEffect(()=>{if(!replay)return;const timer=setTimeout(()=>{const next=nextStep(replay);if(next)setReplay(next);else finishReplay(replay.total);},REPLAY_STEP_MS);return()=>clearTimeout(timer);},[replay]);
  const change = (value:string) => {if(value.length>20000)return;generation.current++;runtime.current?.dispose();runtime.current=createLuauRuntime(lesson);setBusy(false);setExecution(null);cancelReplay();setError('');setCode(value);onProgress?.({code:value,attempts});};
  const run = async()=>{
    if(busy||saving||!code.trim()||!runtime.current)return;const ticket=++generation.current;const next=attempts+1;setAttempts(next);setBusy(true);setError('');cancelReplay();onProgress?.({code,attempts:next});
    try {const outcome=await runtime.current.run(code);if(!mounted.current||ticket!==generation.current)return;setExecution(outcome);const steps=startReplay(outcome.result.changes.length,prefersReducedMotion());setReplay(steps);if(steps)setReplayStatus(replayNote(locale,'replayStart',steps.total));setBusy(false);const evidence={...outcome,lessonId:lesson.id,code,attempts:next,hintsUsed:hints,answerRevealed:revealed,prediction};setSaving(true);try{await onRun?.(evidence);if(outcome.passed)await onComplete?.(evidence);}catch{if(mounted.current&&ticket===generation.current)setError(t.saveError);}finally{if(mounted.current)setSaving(false);}}catch{if(mounted.current&&ticket===generation.current){setError(t.error);setBusy(false);}}
  };
  const stop=()=>{generation.current++;runtime.current?.dispose();runtime.current=createLuauRuntime(lesson);setBusy(false);cancelReplay();};
  const scenes=useMemo(()=>execution?stepScenes(lesson.initial,execution.result.changes):[],[execution,lesson.initial]);
  const state=shownScene(execution?.result.scene || lesson.initial,scenes,replay); const replayChange=replay?execution?.result.changes[replay.step-1]:undefined;
  return <div className="luau-playground"><nav className="luau-tabs" aria-label={t.guide}>{(['code','world','guide','output'] as const).map(value=><button key={value} aria-pressed={tab===value} onClick={()=>setTab(value)}>{t[value]}</button>)}</nav><div className="luau-columns" data-tab={tab}>
    <section className="luau-code-pane" aria-label={t.code}><header><b>{lesson.id}.luau</b></header><CodeEditor value={code} onChange={change} onRun={run} label={t.editor} locale={locale} highlightLine={replayChange?.line??null}/><div className="luau-editor-actions"><button onClick={busy?stop:run} disabled={saving||!code.trim()}>{busy?t.stop:t.run}</button><button className="luau-reset" onClick={()=>{if(window.confirm(t.confirmReset)){change(lesson.starter);setResetKey(value=>value+1);}}}>{t.reset}</button></div><section className="luau-output" aria-label={t.output}><h3>{t.output}</h3><pre tabIndex={0}>{execution?.result.output.join('\n') || execution?.result.error || (execution ? t.ranQuietly : t.empty)}</pre>{execution?.result.error&&<p role="alert">{execution.result.error}</p>}{error&&<p role="alert">{error}</p>}{saving&&<p role="status">{t.saving}</p>}</section></section>
    <section className="luau-world-pane" aria-label={t.world}><header className="luau-world-heading"><span>{t.whereRuns}<b>{t.browserSimulation}</b></span><div>{props.fullStudioHref&&<a href={props.fullStudioHref}>{t.fullStudio}</a>}{props.experimentHref&&<a href={props.experimentHref}>{t.experiment}</a>}</div></header>{replay&&replayChange&&<div className="luau-replay"><div><p key={replay.step} aria-live="off">{stepCaption(locale,replay,replayChange)}</p><button ref={skipButton} type="button" aria-label={t.skipLabel} onClick={()=>finishReplay(replay.total)}>{t.skip}</button></div></div>}<World state={state} selected={selected} onSelect={setSelected} resetKey={resetKey} lang={locale} cosmetics={props.cosmetics||defaultCosmetics} metrics={shownMetrics(execution?.result.metrics,replay)} upgrades={props.upgrades??noUpgrades}/><div className="luau-inspector"><section ref={explorer}><h3>{t.explorer}</h3>{(Object.keys(state) as PartId[]).map(id=><button key={id} aria-pressed={selected===id} onClick={()=>setSelected(id)}>{id}</button>)}</section><section><h3>{t.properties}: {selected}</h3><dl>{Object.entries(state[selected]).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{String(value)}</dd></div>)}</dl></section></div><section aria-label={t.checks}><h2>{t.checks}</h2>{execution&&<p role="status">{execution.passed?t.passed:t.failed}</p>}<ul>{lesson.checks.map((check,index)=><li key={index}>{execution?.checks[index]?.passed?'✓ ':''}{say(check.label[locale])}</li>)}</ul></section></section>
    <aside className="luau-guide-pane" aria-label={t.guide}><h1>{say(lesson.title[locale])}</h1><p>{say(lesson.description[locale])}</p><section><h2>{t.concept}</h2><p>{say(lesson.concept[locale])}</p>{lesson.docs.map((line,index)=><p key={index}>{say(line[locale])}</p>)}</section><fieldset><legend>{t.predict}</legend><p>{t.question}</p>{(['pass','more','unsure'] as const).map(value=><button key={value} disabled={attempts>0} aria-pressed={prediction===value} onClick={()=>{setPrediction(value);onPredict?.(value);}}>{t[value]}</button>)}<small>{attempts>0?t.predictionLocked:t.predictionHelp}</small></fieldset><section><h2>{t.hints}</h2>{lesson.hints.slice(0,hints).map((hint,index)=><p key={index}>{say(hint[locale])}</p>)}<button disabled={hints>=lesson.hints.length} onClick={()=>{const count=hints+1;setHints(count);onHint?.({count,answerRevealed:revealed});}}>{t.hint} ({hints}/{lesson.hints.length})</button><button disabled={hints<lesson.hints.length||revealed} onClick={()=>{if(window.confirm(t.confirmAnswer)){setRevealed(true);onHint?.({count:hints,answerRevealed:true});}}}>{t.answer}</button>{revealed&&<pre tabIndex={0}>{lesson.solution}</pre>}</section>{execution?.passed&&<section className="luau-practice"><h2>{t.recap}</h2><p>{say(lesson.recap.bigIdea[locale])}</p>{lesson.adapt&&<><h3>{t.adapt}</h3><p>{say(lesson.adapt.goal[locale])}</p><p>{say(lesson.adapt.hint[locale])}</p></>}</section>}{props.onNoteChange&&<section className="luau-notebook"><label htmlFor={`note-${lesson.id}`}>{t.note}</label><textarea id={`note-${lesson.id}`} maxLength={2000} value={props.note||''} onChange={event=>props.onNoteChange?.(event.target.value)} placeholder={fillLearner(t.reflection,learner)}/></section>}<small>{t.source}: {lesson.source}</small></aside>
  </div><p className="luau-replay-status" role="status">{replayStatus}</p><button className="luau-mobile-run" onClick={busy?stop:run} disabled={saving||!code.trim()}>{busy?t.stop:t.run}</button></div>;
}
export function LessonPlayground(props:LessonPlaygroundProps){return <Playground key={props.lesson.id} {...props}/>;}
