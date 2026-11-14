import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cleanName, cue, fillLearner, type LearningEvidence, type LessonExecution } from '@algorithmics/course-sdk';
import { liteCeiling } from '@algorithmics/stage3d';
import type { Language, Lesson, PartId, RunResult } from './types';
import type { Cosmetics } from './lib/rewards';
// The 3D world (and three.js) loads only when it will show: Lite devices get the flat drawing (WorldFlat) and no download
// (motion plan §3, Luau 1; the Owner's Lite A with 2D art, 24 Oct 11:36).
const World = lazy(() => import('./components/World').then(module => ({ default: module.World })));
const liteDevice = () => liteCeiling() || (typeof document !== 'undefined' && !!document.documentElement?.hasAttribute?.('data-lite'));
import { CodeEditor } from './components/CodeEditor';
import { LearnerText } from './components/LearnerText';
import { AdaptCard } from './components/AdaptCard';
import { WorldFlat } from './components/WorldFlat';
import { createLuauRuntime } from './runtime/adapter';
import { playgroundCopy } from './copy';
import { nextStep, prefersReducedMotion, REPLAY_STEP_MS, replayNote, shownMetrics, shownScene, startReplay, stepCaption, stepScenes, type Replay } from './lib/replay';
import { collideWord, lineNote, luauFriendState, verdictOf } from './lib/effects';
import { Friend } from '@algorithmics/lantern-art/revised';
import { adaptNewlyDone, adaptNote, adaptOpen, adaptPassed, adaptScroll } from './lib/adapt';
import { changedValues, EXPLORER, firstStep, goalState, missingName, type FrameStep } from './lib/frame';
import './playground.css';

export interface LessonPlaygroundProps {
  lesson: Lesson; locale: Language; initialCode?: string; initialHints?: number; initialAnswerRevealed?: boolean; initialPrediction?: 'pass'|'more'|'unsure'|null; initialAttempts?: number;
  /** The lesson was passed before this visit (lesson_progress.status 'completed'): its "Try a change" card shows at once. */
  initialCompleted?: boolean;
  fullStudioHref?: string; experimentHref?: string;
  note?: string; onNoteChange?: (value: string) => void; cosmetics?: Cosmetics;
  /** profiles.display_name. Thai lesson text addresses the learner by it only in a {learner} slot. */
  learnerName?: string | null;
  /** The world places the learner's XP has opened (WORLD_UPGRADES ids); the app works them out, the world draws them. */
  upgrades?: readonly string[];
  /** lessons.xp_reward: the new look's code step shows it on the card (the Guess and Try a change steps award none). */
  points?: number;
  onProgress?: (value: { code: string; attempts: number }) => void;
  onPredict?: (value: 'pass'|'more'|'unsure') => void;
  onHint?: (value: { count: number; answerRevealed: boolean }) => void;
  /** What it resolves with is not read here (the app's answer says whether a POSN retry was clean). */
  onComplete?: (evidence: LearningEvidence<RunResult>) => Promise<unknown> | void;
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
  // As POSN's player (Relief's 12:23 item 3): the answer shown before the lesson was passed is the one recorded (no-hint
  // bonus gone, not mastered). Once the pass is saved (passed, below) the answer opens at once, with no confirm, and is
  // never recorded, so a lesson passed on one's own stays mastered; use_lesson_hint ignores index 3 after a pass too.
  // While a run is running or saving it waits (Relief's 15:15 P3 1): a pass in flight is no saved pass yet, so it would ask
  // and be recorded, which the server ignores once the pass is in. Pressed while running, it was also recorded before the
  // pass, whose evidence still said not shown, so the page celebrated a mastery the server did not give.
  const [shownBeforePass,setShownBeforePass] = useState(props.initialAnswerRevealed || false);
  // Where this visit started: the corner Wun counts this visit's runs and hints only (Relief 21 Oct P3).
  const [visit] = useState(() => ({ attempts: props.initialAttempts ?? 0, hints: Math.min(props.initialHints || 0, lesson.hints.length), revealed: props.initialAnswerRevealed || false }));
  const [prediction,setPrediction] = useState<'pass'|'more'|'unsure'|null>(props.initialPrediction || null); const [attempts,setAttempts] = useState(props.initialAttempts || 0);
  const [busy,setBusy] = useState(false); const [saving,setSaving] = useState(false); const [error,setError] = useState(''); const [resetKey,setResetKey] = useState(0);
  // "Try a change" (lesson idea 7): the lesson's adapt challenge shows once the lesson is passed and saved, before this visit
  // or on it after onComplete has finished, and stays when the code changes. Each run after it shows is also checked with
  // adapt.check; the first that meets it once the code has been edited since the card showed says "Done" (kept for the
  // visit) and is announced once. Such a run is recorded as any run (onRun; onComplete only when it also meets the
  // lesson's own checks, as call-a-function's does). Mission checks then say the goal was met and the lesson stays
  // finished, not "try one small change", and the recap stays; the ticks show the lesson's checks. Until that edit, a run
  // that meets it (a reload's restored draft, or the passing code itself) says only what the lesson's checks say, and the
  // recap ("Keep this idea") follows the same gate (Relief's 15:15 P3 3).
  const [passed,setPassed] = useState(!!props.initialCompleted); const adaptShown = adaptOpen(lesson,passed);
  const [adaptHint,setAdaptHint] = useState(false); const [adaptDone,setAdaptDone] = useState(false); const [adaptStatus,setAdaptStatus] = useState('');
  // The code edited since the card showed on this visit (any change, Reset included; the saved pass that opens the card
  // clears it): until then a run never turns the card Done (adaptNewlyDone) nor says the goal was met. An edit typed while
  // that pass was saving is kept (Relief's 15:15 P3 4): every edit moves generation on, so the pass's ticket is no longer
  // current. Saving blocks Run (and Stop shows only while running), so nothing else moves it then.
  const [edited,setEdited] = useState(false);
  const adaptMet = adaptShown&&!!execution&&adaptPassed(lesson.adapt,execution.result);
  // When the card opens on this visit, or turns Done, below the guide pane's fold, the pane (only) scrolls it into view.
  const [adaptReveal,setAdaptReveal] = useState(0);
  useEffect(()=>{if(!adaptReveal)return;const card=document.getElementById(`adapt-${lesson.id}`)?.parentElement;const pane=card?.closest<HTMLElement>('.luau-guide-pane');if(!card||!pane)return;const by=adaptScroll(card.getBoundingClientRect(),pane.getBoundingClientRect());if(by)pane.scrollBy({top:by,behavior:prefersReducedMotion()?'auto':'smooth'});},[adaptReveal,lesson.id]);
  const runtime = useRef<ReturnType<typeof createLuauRuntime>|null>(null); const generation=useRef(0); const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;runtime.current=createLuauRuntime(lesson);return()=>{mounted.current=false;generation.current++;runtime.current?.dispose();};},[lesson]);
  // "Watch it build" (lib/replay): after a run the world takes its changes one at a time, numbered, then the run's own final
  // scene; the avatar's simulation waits for the end. A new Run, an edit, Stop or Reset (an edit) cancels it. Saving, the checks and the callbacks keep their timing.
  const [replay,setReplay]=useState<Replay>(null); const [replayStatus,setReplayStatus]=useState(''); const skipButton=useRef<HTMLButtonElement>(null);
  // Skip hands focus to the chosen part's button in the parts list (set only while it shows), else the fold's own button.
  // In the new look the verdict turns the fold to Properties unless the run erred, so only an erring run keeps the list.
  const chosenPart=useRef<HTMLButtonElement>(null); const sceneToggle=useRef<HTMLButtonElement>(null);
  const cancelReplay=()=>{setReplay(null);setReplayStatus('');};
  const finishReplay=(total:number)=>{if(skipButton.current&&skipButton.current===document.activeElement){const keepsList=!look||!!execution?.result.error;((keepsList?chosenPart.current:null)??sceneToggle.current)?.focus();}setReplay(null);setReplayStatus(replayNote(locale,'replayDone',total));};
  useEffect(()=>{if(!replay)return;const timer=setTimeout(()=>{const next=nextStep(replay);if(next)setReplay(next);else finishReplay(replay.total);},REPLAY_STEP_MS);return()=>clearTimeout(timer);},[replay]);
  const change = (value:string) => {if(value.length>20000)return;setEdited(true);generation.current++;runtime.current?.dispose();runtime.current=createLuauRuntime(lesson);setBusy(false);setExecution(null);cancelReplay();setError('');setCode(value);onProgress?.({code:value,attempts});};
  const run = async()=>{
    if(busy||saving||!code.trim()||!runtime.current)return;const ticket=++generation.current;const next=attempts+1;setAttempts(next);setBusy(true);setError('');cancelReplay();onProgress?.({code,attempts:next});
    try {const outcome=await runtime.current.run(code);if(!mounted.current||ticket!==generation.current)return;setExecution(outcome);const steps=startReplay(outcome.result.changes.length,prefersReducedMotion());setReplay(steps);if(steps)setReplayStatus(replayNote(locale,'replayStart',steps.total));setBusy(false);const evidence={...outcome,lessonId:lesson.id,code,attempts:next,hintsUsed:hints,answerRevealed:shownBeforePass,prediction};if(adaptNewlyDone(adaptShown,edited,adaptDone,lesson.adapt,outcome.result)){setAdaptDone(true);setAdaptStatus(adaptNote(locale,fillLearner(lesson.adapt!.success[locale],learner)));setAdaptReveal(value=>value+1);}let stored=true;setSaving(true);try{await onRun?.(evidence);if(outcome.passed)await onComplete?.(evidence);}catch{stored=false;if(mounted.current&&ticket===generation.current)setError(t.saveError);}finally{if(mounted.current)setSaving(false);}if(stored&&outcome.passed&&mounted.current&&!passed){setPassed(true);if(ticket===generation.current)setEdited(false);if(lesson.adapt)setAdaptReveal(value=>value+1);}}catch{if(mounted.current&&ticket===generation.current){setError(t.error);setBusy(false);}}
  };
  const stop=()=>{generation.current++;runtime.current?.dispose();runtime.current=createLuauRuntime(lesson);setBusy(false);cancelReplay();};
  // The hint, answer, reset and guess actions, the same on both looks.
  const revealHint=()=>{const count=hints+1;setHints(count);onHint?.({count,answerRevealed:shownBeforePass});};
  const showAnswer=()=>{if(busy||saving)return;if(passed){setRevealed(true);return;}if(window.confirm(t.confirmAnswer)){setRevealed(true);setShownBeforePass(true);onHint?.({count:hints,answerRevealed:true});}};
  const resetCode=()=>{if(window.confirm(t.confirmReset)){change(lesson.starter);setResetKey(value=>value+1);}};
  const predict=(value:'pass'|'more'|'unsure')=>{setPrediction(value);onPredict?.(value);};
  const scenes=useMemo(()=>execution?stepScenes(lesson.initial,execution.result.changes):[],[execution,lesson.initial]);
  // The Owner (5 Oct 11:44): the checks' ticks and their status wait until the replay ends (or Skip), so the result
  // follows the build it judges. Saving, onComplete and the card keep their timing.
  // Its status line stays mounted, empty until there is a verdict (before a run, a cleared run, during the replay), so a
  // screen reader hears the verdict when it arrives (Relief's 15:15 P3 2); empty, it takes no room (playground.css).
  const checked=replay?null:execution;
  // The verdict's sound, once, when it shows (after the replay): pass, or a goal met in "Try a change", else fail.
  const verdictCue=checked?(checked.passed||(adaptMet&&edited)?'pass':'fail'):null;
  useEffect(()=>{if(verdictCue)cue(verdictCue);},[checked]);
  // A7: the world hears the verdict when the page shows it (after the replay), from the run's own checks only.
  const worldVerdict=useMemo(()=>verdictOf(checked,adaptMet&&edited,attempts),[checked,adaptMet,edited]);
  const [lite]=useState(liteDevice);
  // Student v2 P2: the new look (per device, html[data-look=v2]) adds Wun as a still in the world's corner; read at render.
  const look=typeof document!=='undefined'&&document.documentElement?.getAttribute?.('data-look')==='v2';
  const corner=look?<Friend id="wun" state={luauFriendState({verdict:worldVerdict,running:busy||!!replay,helped:hints>visit.hints||(revealed&&!visit.revealed),since:visit.attempts})} className="luau-friend"/>:null;
  // Each step of "Watch it build" places its change with a soft sound (motion plan §3, Luau 2); the world plays its beat.
  useEffect(()=>{if(replay)cue('place');},[replay?.step,replay?.total]);
  const state=shownScene(execution?.result.scene || lesson.initial,scenes,replay); const replayChange=replay?execution?.result.changes[replay.step-1]:undefined;
  // Student v2, the same frame (A4, lib/frame): the map's step, the scene's tab (Explorer after an error, else Properties
  // once a run is judged), the full task and the hints, each folded until asked for.
  const [step,setStep]=useState<FrameStep>(()=>firstStep({passed,hasAdapt:!!lesson.adapt,predicted:!!prediction,attempts}));
  const [panel,setPanel]=useState<'explorer'|'properties'>('explorer'); const [taskOpen,setTaskOpen]=useState(false); const [hintOpen,setHintOpen]=useState(false);
  // M3c #12: Explorer and Properties fold under the scene so the game keeps the room; a run that errs opens them on
  // Explorer, where the "In the code" name shows; a pass opens them on Properties, on a part the run changed, so the
  // child sees each value before → after.
  const [sceneOpen,setSceneOpen]=useState(false);
  // Relief 27 Oct 12:42: only the first pass opens the fold; a later pass (Try a change) leaves it as the child set it.
  const openedOnPass=useRef(false);
  const card=useRef<HTMLElement>(null); const actions=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!checked)return;const error=!!checked.result.error;setPanel(error?'explorer':'properties');
    if(error||(checked.passed&&!openedOnPass.current))setSceneOpen(true);if(checked.passed)openedOnPass.current=true;
    const moved=(id:PartId)=>changedValues(lesson.initial,checked.result.scene,id).length>0;
    if(look&&checked.passed&&!moved(selected)){const part=(Object.keys(lesson.initial) as PartId[]).find(moved);if(part)setSelected(part);}
  },[checked]);
  // The card keeps room for its sticky action row at its real height (it can wrap on a narrow phone or in Thai), so a
  // focused line is never under it.
  useEffect(()=>{const row=actions.current;if(!row||typeof ResizeObserver!=='function')return;const watch=new ResizeObserver(()=>card.current?.style.setProperty('--luau-actions-h',`${row.offsetHeight}px`));watch.observe(row);return()=>watch.disconnect();},[look]);
  // The scene's heading, the replay's caption and the world (or the Lite poster): the same on both looks.
  const sceneHeading=<header className="luau-world-heading"><span>{t.whereRuns}<b>{t.browserSimulation}</b></span><div>{props.fullStudioHref&&<a href={props.fullStudioHref}>{t.fullStudio}</a>}{props.experimentHref&&<a href={props.experimentHref}>{t.experiment}</a>}</div></header>;
  const caption=replay&&replayChange&&<div className="luau-replay"><div><p key={replay.step} aria-live="off">{stepCaption(locale,replay,replayChange)}{replayChange.line?<span className="luau-replay-line"> · {lineNote(locale,replayChange.line)}</span>:null}</p><button ref={skipButton} type="button" aria-label={t.skipLabel} onClick={()=>finishReplay(replay.total)}>{t.skip}</button></div></div>;
  const worldProps={state,selected,onSelect:setSelected,lang:locale,cosmetics:props.cosmetics||defaultCosmetics,metrics:shownMetrics(execution?.result.metrics,replay),upgrades:props.upgrades??noUpgrades,focus:replay&&replayChange?{object:replayChange.object,step:replay.step}:null,verdict:worldVerdict,running:busy};
  const world=lite?<WorldFlat {...worldProps}>{corner}</WorldFlat>:<Suspense fallback={<div className="world-shell"/>}><World {...worldProps} resetKey={resetKey}>{corner}</World></Suspense>;
  if(look){
    const missing=missingName(checked?.result.error); const goalMet=adaptMet&&edited; const failed=!!checked&&!checked.passed&&!goalMet;
    const steps:{id:FrameStep;label:ReactNode;done:boolean;open:boolean}[]=[{id:'guess',label:t.guessStep,done:!!prediction||attempts>0,open:true},{id:'code',label:say(lesson.stage[locale]),done:passed,open:true},...(lesson.adapt?[{id:'adapt' as const,label:t.adapt,done:adaptDone,open:adaptShown}]:[])];
    const found=steps.find(item=>item.id===step&&item.open); const shown=found??steps[1]; const at=steps.indexOf(shown);
    const changed=checked?changedValues(lesson.initial,checked.result.scene,selected):[];
    const line=busy||replay?t.sayRunning:goalMet?t.sayGoal:checked?.passed?t.sayPass:failed?(missing?t.sayName:t.sayFail):t.sayIdle;
    const tryAgain=()=>card.current?.querySelector<HTMLElement>('.cm-content')?.focus();
    const hintPanel=`luau-hints-${lesson.id}`; const taskPanel=`luau-task-${lesson.id}`; const scenePanel=`luau-scene-${lesson.id}`;
    return <div className="luau-playground luau-frame">
      <nav className="luau-map" aria-label={t.mapLabel}><ol>{steps.map((item,index)=><li key={item.id} data-done={item.done?'':undefined}>{item.open?<button type="button" aria-current={item===shown?'step':undefined} onClick={()=>setStep(item.id)}><span className="luau-map-mark" aria-hidden="true">{item.done?'✓':index+1}</span><span className="luau-map-label">{item.label}</span>{item.done&&<span className="luau-sr"> · {t.goalPass}</span>}</button>:<span className="luau-map-closed"><span className="luau-map-mark" aria-hidden="true">{index+1}</span><span className="luau-map-label">{item.label}</span></span>}</li>)}</ol></nav>
      <div className="luau-frame-body">
        <section ref={card} className="luau-card" aria-labelledby={`luau-title-${lesson.id}`}>
          <p className="luau-step-label">{t.stepOf.replace('{n}',String(at+1))} · {shown.label}{shown.id==='code'&&props.points ? ` · ${t.points.replace('{n}',String(props.points))}` : ''}</p>
          <h1 id={`luau-title-${lesson.id}`}>{say(lesson.title[locale])}</h1>
          <p className="luau-ask">{say(lesson.description[locale])}</p>
          <button type="button" className="luau-link" aria-expanded={taskOpen} aria-controls={taskPanel} onClick={()=>setTaskOpen(open=>!open)}>{taskOpen?t.hideTask:t.readTask} <span aria-hidden="true">›</span></button>
          <div id={taskPanel} className="luau-task" hidden={!taskOpen}><h2>{t.concept}</h2><p>{say(lesson.concept[locale])}</p>{lesson.docs.map((doc,index)=><p key={index}>{say(doc[locale])}</p>)}{props.onNoteChange&&<section className="luau-notebook"><label htmlFor={`note-${lesson.id}`}>{t.note}</label><textarea id={`note-${lesson.id}`} maxLength={2000} value={props.note||''} onChange={event=>props.onNoteChange?.(event.target.value)} placeholder={fillLearner(t.reflection,learner)}/></section>}<small>{t.source}: {lesson.source}</small></div>
          {shown.id==='guess'&&<fieldset className="luau-guess"><legend>{t.predict}</legend><p>{t.question}</p><div>{(['pass','more','unsure'] as const).map(value=><button key={value} type="button" disabled={attempts>0} aria-pressed={prediction===value} onClick={()=>{predict(value);setStep('code');}}>{t[value]}</button>)}</div><small>{attempts>0?t.predictionLocked:t.predictionHelp}</small></fieldset>}
          {shown.id==='code'&&<section className="luau-mission" aria-label={t.mission}><h2>{t.mission}</h2><ul>{lesson.checks.map((check,index)=>{const goal=goalState(!!checked,!!checked?.checks[index]?.passed);return <li key={index} data-goal={goal}><span aria-hidden="true">{goal==='pass'?'✓':goal==='fail'?'✗':'○'}</span><span>{say(check.label[locale])} <b>· {goal==='pass'?t.goalPass:goal==='fail'?t.goalFail:t.goalNone}</b></span></li>;})}</ul></section>}
          {shown.id==='adapt'&&adaptShown&&<AdaptCard adapt={lesson.adapt!} lessonId={lesson.id} locale={locale} learner={learner} hintOpen={adaptHint} onToggleHint={()=>setAdaptHint(open=>!open)} done={adaptDone}/>}
          <div className="luau-code-pane"><header><b>{lesson.id}.luau</b></header><CodeEditor value={code} onChange={change} onRun={run} label={t.editor} locale={locale} highlightLine={replayChange?.line??null}/></div>
          <section className="luau-output" aria-label={t.output}><h3>{t.output}</h3><pre tabIndex={0}>{execution?.result.output.join('\n') || execution?.result.error || (execution ? t.outputQuiet : t.empty)}</pre></section>
          <div className="luau-verdict" data-verdict={checked?.passed||goalMet?'pass':failed?'fail':undefined}><p role="status">{checked&&(goalMet?t.adaptChecks:checked.passed?<><b>{t.right}</b> {say(lesson.recap.changed[locale])}</>:<><b>{t.notYet}</b> {missing?t.sayName:t.failed}</>)}</p>{failed&&hints<lesson.hints.length&&<button type="button" className="luau-link" onClick={()=>{revealHint();setHintOpen(true);}}>{t.hintN.replace('{n}',String(hints+1))} <span aria-hidden="true">›</span></button>}{(checked?.passed||goalMet)&&<p className="luau-keep"><b>{t.recap}:</b> {say(lesson.recap.bigIdea[locale])}</p>}</div>
          {checked?.result.error&&<p className="luau-run-error">{checked.result.error}</p>}{error&&<p role="alert" className="luau-error">{error}</p>}{saving&&<p role="status">{t.saving}</p>}
          <section id={hintPanel} className="luau-hints" aria-label={t.hints} hidden={!hintOpen}><h2>{t.hints}</h2>{lesson.hints.slice(0,hints).map((hint,index)=><p key={index}>{say(hint[locale])}</p>)}<button type="button" disabled={hints>=lesson.hints.length} onClick={revealHint}>{t.hint} ({hints}/{lesson.hints.length})</button><button type="button" disabled={hints<lesson.hints.length||revealed||busy||saving} onClick={showAnswer}>{t.answer}</button>{revealed&&<pre tabIndex={0}>{lesson.solution}</pre>}</section>
          <div ref={actions} className="luau-actions">{busy?<button type="button" className="luau-primary" onClick={stop}>{t.stop}</button>:failed?<><button type="button" className="luau-primary" onClick={tryAgain}>{t.tryAgain}</button><button type="button" onClick={run} disabled={saving||!code.trim()}>{t.runShort}</button></>:checked?.passed&&adaptShown&&shown.id!=='adapt'?<><button type="button" className="luau-primary" onClick={()=>setStep('adapt')}>{t.adapt}</button><button type="button" onClick={run} disabled={saving||!code.trim()}>{t.runShort}</button></>:<button type="button" className="luau-primary" onClick={run} disabled={saving||!code.trim()}>{t.runShort}</button>}<button type="button" onClick={resetCode}>{t.resetShort}</button><button type="button" className="luau-link" aria-expanded={hintOpen} aria-controls={hintPanel} onClick={()=>setHintOpen(open=>!open)}><span className="luau-long">{t.needHint}</span><span className="luau-short" aria-hidden="true">{t.hintShort}</span></button></div>
        </section>
        <section className="luau-world-pane luau-scene" aria-label={t.world}>
          {sceneHeading}
          {caption}
          {world}
          <section className="luau-scene-panel">
            <button ref={sceneToggle} type="button" className="luau-scene-toggle" aria-expanded={sceneOpen} aria-controls={scenePanel} onClick={()=>setSceneOpen(open=>!open)}>{t.explorer} · {t.properties} <span aria-hidden="true">›</span></button>
            <div id={scenePanel} className="luau-scene-fold" hidden={!sceneOpen}>
            <div className="luau-scene-tabs">{(['explorer','properties'] as const).map(value=><button key={value} type="button" aria-pressed={panel===value} onClick={()=>setPanel(value)}>{t[value]}</button>)}</div>
            {panel==='explorer'?<ul className="luau-tree">{EXPLORER.map(row=><li key={row.name} style={{paddingInlineStart:row.depth*16}}>{row.part?<button ref={sceneOpen&&selected===row.part?chosenPart:undefined} type="button" aria-pressed={selected===row.part} onClick={()=>setSelected(row.part!)}>{row.name}</button>:<span>{row.name}</span>}</li>)}{missing&&<li className="luau-missing"><span aria-hidden="true">✗ </span>{t.inCode} <code>{missing}</code></li>}</ul>
            :<div className="luau-props"><h3>{t.properties}: {selected}</h3><dl>{Object.entries(state[selected]).map(([key,value])=>{const moved=changed.find(item=>item.property===key);return <div key={key} data-changed={moved?'':undefined}><dt>{key}</dt><dd>{moved?<>{String(moved.before)} → <b>{String(moved.after)}</b></>:String(value)}{key==='CanCollide'&&<span className="luau-collide" data-solid={value?'':undefined}> · {collideWord(locale,!!value)}</span>}</dd></div>;})}</dl>{checked&&!changed.length&&<p>{t.noChange}</p>}</div>}
            </div>
            <p className="luau-say">{line}</p>
          </section>
        </section>
      </div>
      <p className="luau-replay-status" role="status">{replayStatus}</p><p className="luau-adapt-status" role="status">{adaptStatus}</p>
    </div>;
  }
  return <div className="luau-playground"><nav className="luau-tabs" aria-label={t.guide}>{(['code','world','guide','output'] as const).map(value=><button key={value} aria-pressed={tab===value} onClick={()=>setTab(value)}>{t[value]}</button>)}</nav><div className="luau-columns" data-tab={tab}>
    <section className="luau-code-pane" aria-label={t.code}><header><b>{lesson.id}.luau</b></header><CodeEditor value={code} onChange={change} onRun={run} label={t.editor} locale={locale} highlightLine={replayChange?.line??null}/><div className="luau-editor-actions"><button onClick={busy?stop:run} disabled={saving||!code.trim()}>{busy?t.stop:t.run}</button><button className="luau-reset" onClick={resetCode}>{t.reset}</button></div><section className="luau-output" aria-label={t.output}><h3>{t.output}</h3><pre tabIndex={0}>{execution?.result.output.join('\n') || execution?.result.error || (execution ? t.ranQuietly : t.empty)}</pre>{execution?.result.error&&<p role="alert">{execution.result.error}</p>}{error&&<p role="alert">{error}</p>}{saving&&<p role="status">{t.saving}</p>}</section></section>
    <section className="luau-world-pane" aria-label={t.world}>{sceneHeading}{caption}{world}<div className="luau-inspector"><section><h3>{t.explorer}</h3>{(Object.keys(state) as PartId[]).map(id=><button key={id} ref={selected===id?chosenPart:undefined} aria-pressed={selected===id} onClick={()=>setSelected(id)}>{id}</button>)}</section><section><h3>{t.properties}: {selected}</h3><dl>{Object.entries(state[selected]).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{String(value)}{key==='CanCollide'&&<span className="luau-collide" data-solid={value?'':undefined}> · {collideWord(locale,!!value)}</span>}</dd></div>)}</dl></section></div><section aria-label={t.checks}><h2>{t.checks}</h2><p role="status">{checked&&(checked.passed?t.passed:adaptMet&&edited?t.adaptChecks:t.failed)}</p><ul>{lesson.checks.map((check,index)=><li key={index}>{checked?.checks[index]?.passed?'✓ ':''}{say(check.label[locale])}</li>)}</ul></section></section>
    <aside className="luau-guide-pane" aria-label={t.guide}><h1>{say(lesson.title[locale])}</h1><p>{say(lesson.description[locale])}</p><section><h2>{t.concept}</h2><p>{say(lesson.concept[locale])}</p>{lesson.docs.map((line,index)=><p key={index}>{say(line[locale])}</p>)}</section><fieldset><legend>{t.predict}</legend><p>{t.question}</p>{(['pass','more','unsure'] as const).map(value=><button key={value} disabled={attempts>0} aria-pressed={prediction===value} onClick={()=>predict(value)}>{t[value]}</button>)}<small>{attempts>0?t.predictionLocked:t.predictionHelp}</small></fieldset><section><h2>{t.hints}</h2>{lesson.hints.slice(0,hints).map((hint,index)=><p key={index}>{say(hint[locale])}</p>)}<button disabled={hints>=lesson.hints.length} onClick={revealHint}>{t.hint} ({hints}/{lesson.hints.length})</button><button disabled={hints<lesson.hints.length||revealed||busy||saving} onClick={showAnswer}>{t.answer}</button>{revealed&&<pre tabIndex={0}>{lesson.solution}</pre>}</section>{(execution?.passed||adaptMet&&edited)&&<section className="luau-practice"><h2>{t.recap}</h2><p>{say(lesson.recap.bigIdea[locale])}</p></section>}{adaptShown&&<AdaptCard adapt={lesson.adapt!} lessonId={lesson.id} locale={locale} learner={learner} hintOpen={adaptHint} onToggleHint={()=>setAdaptHint(open=>!open)} done={adaptDone}/>}{props.onNoteChange&&<section className="luau-notebook"><label htmlFor={`note-${lesson.id}`}>{t.note}</label><textarea id={`note-${lesson.id}`} maxLength={2000} value={props.note||''} onChange={event=>props.onNoteChange?.(event.target.value)} placeholder={fillLearner(t.reflection,learner)}/></section>}<small>{t.source}: {lesson.source}</small></aside>
  </div><p className="luau-replay-status" role="status">{replayStatus}</p><p className="luau-adapt-status" role="status">{adaptStatus}</p><button className="luau-mobile-run" onClick={busy?stop:run} disabled={saving||!code.trim()}>{busy?t.stop:t.run}</button></div>;
}
export function LessonPlayground(props:LessonPlaygroundProps){return <Playground key={props.lesson.id} {...props}/>;}
