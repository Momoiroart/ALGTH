// Robotics in v2 (RB1, the Owner's 24 Oct 11:40 picks 1a/2a/3a): the Luau L1 frame on the robot player. A map with
// Read · Try · Check and one card; the web simulator sits beside it. Try is the lesson's Create challenge judged on the
// simulator (lib/goals; a plan lesson's Try is its Build sequence), Check is the quiz, judged on the server as a gate step
// (check_lesson_step 'quiz'), so the right option never needs to be known here. The lesson completes once both pass.
import {useEffect,useRef,useState} from 'react';
import type {CheckEvidence,LearningEvidence} from '@algorithmics/course-sdk';
import PythonEditor from './PythonEditor';
import RobotPlayground from './RobotPlayground';
import RobotUploadGuide from './RobotUploadGuide';
import {createRobotRuntime,defaultRobotInputs,ROBOTICS_VERSION} from './runtime/adapter';
import {buildStep,isPlanLesson,judgeGoal,planCheckLabel,robotGoals} from './lib/goals';
import {localizeLesson} from './lib/localize';
import type {RobotLesson,RobotRunResult} from './types';
import {frameCopy,robotCopy,uploadCopy} from './copy';
import './playground.css';
import './frame.css';

type Prediction='pass'|'more'|'unsure';
export type RobotEvidence=LearningEvidence<{error:string|null}>;
export interface RobotFrameProps{
 lesson:RobotLesson;locale:'en'|'th';initialCode?:string;initialHints?:number;initialAttempts?:number;initialCompleted?:boolean;initialPrediction?:Prediction|null;
 note?:string;onNoteChange?:(value:string)=>void;
 onProgress?:(value:{code:string;attempts:number})=>void;
 onHint?:(value:{count:number;answerRevealed:boolean})=>void;
 onRun?:(evidence:RobotEvidence)=>Promise<void>|void;
 onComplete?:(evidence:RobotEvidence)=>Promise<unknown>|void;
 onCheckStep?:(step:string,answer:string)=>Promise<{correct:boolean}>;
}
type Step='read'|'try'|'check';

function Frame(props:RobotFrameProps){
 const {locale}=props;const lesson=localizeLesson(props.lesson,locale);const t=frameCopy[locale];const rc=robotCopy[locale];const u=uploadCopy[locale];
 const plan=isPlanLesson(lesson);const goal=robotGoals[lesson.id];const practice=buildStep(lesson);
 const challenge=lesson.steps.find(step=>step.challenge)?.challenge;const starter=plan?'':challenge?.starter??'';
 const hintList=[...new Set([...lesson.steps.flatMap(step=>step.hint?[step.hint]:[]),...(practice?.hints??[])])];
 const [step,setStep]=useState<Step>(props.initialCompleted?'check':props.initialAttempts?'try':'read');
 const [code,setCode]=useState(props.initialCode||starter);const [attempts,setAttempts]=useState(props.initialAttempts??0);
 // A plan lesson's saved draft is its chosen blocks, one text per line (what onProgress stored), in either language.
 const english=buildStep(props.lesson)?.blocks;
 const [order,setOrder]=useState<string[]>(()=>{const ids:string[]=[];for(const line of (props.initialCode??'').split('\n')){const block=practice?.blocks.find((item,index)=>(item.text===line||english?.[index]?.text===line)&&!ids.includes(item.id));if(block)ids.push(block.id);}return ids;});
 const [runs,setRuns]=useState<RobotRunResult[]|null>(null);const [shown,setShown]=useState(0);const [checks,setChecks]=useState<CheckEvidence[]|null>(null);
 const [busy,setBusy]=useState(false);const [saving,setSaving]=useState(false);const [error,setError]=useState('');
 const [tryPassed,setTryPassed]=useState(false);const [done,setDone]=useState(!!props.initialCompleted);
 const [choice,setChoice]=useState<number|null>(null);const [quiz,setQuiz]=useState<'right'|'wrong'|null>(null);
 const [hints,setHints]=useState(Math.min(props.initialHints??0,hintList.length));const [hintOpen,setHintOpen]=useState(false);const [taskOpen,setTaskOpen]=useState(false);const [copyNote,setCopyNote]=useState('');
 // The passing evidence, and the last one recorded: complete_lesson takes only the run recorded last, so a later run is
 // followed by the passing one again before completing.
 const passing=useRef<RobotEvidence|null>(null);const recorded=useRef<RobotEvidence|null>(null);const quizRight=useRef(false);
 const active=useRef<ReturnType<typeof createRobotRuntime>|null>(null);const generation=useRef(0);const mounted=useRef(true);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;generation.current++;active.current?.dispose();};},[]);
 const save=async(work:()=>Promise<void>)=>{setSaving(true);setError('');try{await work();}catch{if(mounted.current)setError(rc.saveError);}finally{if(mounted.current)setSaving(false);}};
 const record=async(evidence:RobotEvidence)=>{recorded.current=evidence;await props.onRun?.(evidence);};
 const finish=async()=>{const evidence=passing.current;if(!evidence)return;if(recorded.current!==evidence)await record(evidence);await props.onComplete?.(evidence);if(mounted.current)setDone(true);};
 const judged=async(evidence:RobotEvidence)=>save(async()=>{await record(evidence);if(!evidence.passed)return;passing.current=evidence;if(mounted.current)setTryPassed(true);if(quizRight.current)await finish();});
 const evidenceOf=(result:{error:string|null},found:CheckEvidence[],source:string,count:number):RobotEvidence=>({result,checks:found,passed:found.every(check=>check.passed),contentVersion:ROBOTICS_VERSION,lessonId:lesson.id,code:source,attempts:count,hintsUsed:hints,answerRevealed:false,prediction:props.initialPrediction??null});
 const stop=()=>{generation.current++;active.current?.dispose();active.current=null;setBusy(false);};
 const edit=(value:string)=>{stop();setRuns(null);setChecks(null);setCode(value);props.onProgress?.({code:value,attempts});};
 const run=async()=>{
  if(!goal||busy||saving||!code.trim())return;const ticket=++generation.current;const next=attempts+1;setAttempts(next);setBusy(true);setError('');setRuns(null);setChecks(null);props.onProgress?.({code,attempts:next});
  const results:RobotRunResult[]=[];
  try{
   // shortcut: one Pyodide worker per case (each starts Python again), so a 3-world lesson takes 3 starts; upgrade to a multi-case worker if that feels slow.
   for(const inputs of goal.cases){const runtime=createRobotRuntime({...defaultRobotInputs,...inputs});active.current=runtime;try{results.push((await runtime.run(code)).result);}finally{runtime.dispose();}if(!mounted.current||ticket!==generation.current)return;if(results[results.length-1].status!=='success')break;}
  }catch{if(mounted.current&&ticket===generation.current){setBusy(false);setError(rc.blocked);}return;}
  active.current=null;const found=judgeGoal(lesson.id,results,code);setRuns(results);setShown(results.length-1);setChecks(found);setBusy(false);
  await judged(evidenceOf({error:results.find(item=>item.error)?.error??null},found,code,next));
 };
 // The real robot (RB3): the code leaves through Walnut; nothing here uploads it or confirms it runs on hardware.
 const copyCode=()=>{void Promise.resolve().then(()=>navigator.clipboard.writeText(code)).then(()=>setCopyNote(u.copied),()=>setCopyNote(u.copyFailed));};
 const download=()=>{const url=URL.createObjectURL(new Blob([code],{type:'text/x-python'}));const a=document.createElement('a');a.href=url;a.download=`${lesson.id}.py`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const blockText=(id:string)=>practice?.blocks.find(block=>block.id===id)?.text??'';
 const pick=(next:string[])=>{setOrder(next);setChecks(null);props.onProgress?.({code:next.map(blockText).join('\n'),attempts});};
 const checkPlan=async()=>{
  if(!practice||saving||!order.length)return;const next=attempts+1;setAttempts(next);const source=order.map(blockText).join('\n');props.onProgress?.({code:source,attempts:next});
  const found=[{id:`${lesson.id}:0`,label:planCheckLabel,passed:JSON.stringify(order)===JSON.stringify(practice.solution)}];setChecks(found);
  await judged(evidenceOf({error:null},found,source,next));
 };
 const answer=()=>{const check=props.onCheckStep;if(choice===null||!check||saving)return;void save(async()=>{const reply=await check('quiz',String(choice));if(!mounted.current)return;setQuiz(reply.correct?'right':'wrong');if(!reply.correct)return;quizRight.current=true;if(passing.current)await finish();});};
 const revealHint=()=>{const count=hints+1;setHints(count);props.onHint?.({count,answerRevealed:false});};
 const reset=()=>{if(plan)pick([]);else if(window.confirm(t.resetConfirm))edit(starter);};
 const passed=!!checks&&checks.every(check=>check.passed);const failed=!!checks&&!passed;
 const labels:Record<Step,string>={read:t.read,try:t.try,check:t.check};const order3:Step[]=['read','try','check'];
 const stepDone:Record<Step,boolean>={read:step!=='read'||attempts>0,try:tryPassed||done,check:done};
 const explore=lesson.steps.find(item=>item.walkthrough);const predict=lesson.steps.find(item=>item.activity);
 const missionList=plan?[planCheckLabel]:goal.checks.map(check=>check.label);
 const world=runs?.[shown];const taskPanel=`robot-task-${lesson.id}`;const hintPanel=`robot-hints-${lesson.id}`;
 return <div className="robot-frame">
  <nav className="robot-map" aria-label={t.mapLabel}><ol>{order3.map((id,index)=><li key={id}><button type="button" aria-current={id===step?'step':undefined} onClick={()=>setStep(id)}><span className="robot-map-mark" aria-hidden="true">{stepDone[id]?'✓':index+1}</span>{labels[id]}{stepDone[id]&&<span className="robot-sr"> · {t.goalPass}</span>}</button></li>)}</ol></nav>
  <div className="robot-frame-body" data-plan={plan?'':undefined}>
   <section className="robot-card" aria-labelledby={`robot-title-${lesson.id}`}>
    <p className="robot-step-label">{t.stepOf.replace('{n}',String(order3.indexOf(step)+1))} · {labels[step]}</p>
    <h1 id={`robot-title-${lesson.id}`}>{lesson.title}</h1>
    <p className="robot-ask">{lesson.mission?.goal??lesson.summary}</p>
    <button type="button" className="robot-link" aria-expanded={taskOpen} aria-controls={taskPanel} onClick={()=>setTaskOpen(open=>!open)}>{taskOpen?t.hideTask:t.readTask} <span aria-hidden="true">›</span></button>
    <div id={taskPanel} className="robot-task" hidden={!taskOpen}>
     {lesson.steps.map((item,index)=><section key={index}><h2>{item.title}</h2><p>{item.body}</p>{item.code&&<pre tabIndex={0}>{item.code}</pre>}{item.challenge&&<><p>{item.challenge.prompt}</p><ul>{item.challenge.criteria.map(line=><li key={line}>{line}</li>)}</ul></>}</section>)}
     {!plan&&<><RobotUploadGuide locale={locale} hasCode={!!code.trim()} onCopy={copyCode} onDownload={download}/><p role="status" className="robot-upload-done">{copyNote}</p></>}
     {props.onNoteChange&&<section className="robot-notebook"><label htmlFor={`note-${lesson.id}`}>{rc.notes}</label><textarea id={`note-${lesson.id}`} maxLength={2000} value={props.note??''} onChange={event=>props.onNoteChange?.(event.target.value)}/></section>}
     <small>{rc.source}: {lesson.source.document} · {Array.isArray(lesson.source.pages)?lesson.source.pages.join(', '):lesson.source.pages}</small>
    </div>
    {step==='read'&&<div className="robot-read">
     {lesson.mission&&<p>{lesson.mission.story}</p>}
     <ul>{lesson.objectives.map(line=><li key={line}>{line}</li>)}</ul>
     {explore?.walkthrough&&<section><h2>{explore.walkthrough.title}</h2><ol className="robot-walk">{explore.walkthrough.lines.map((line,index)=><li key={index}><code>{line.code}</code><p>{line.explanation}</p><p><b>→</b> {line.result}</p></li>)}</ol></section>}
     {predict?.activity&&<p className="robot-predict"><b>{rc.predict}:</b> {predict.activity.prompt}</p>}
     <div className="robot-actions"><button type="button" className="robot-primary" onClick={()=>setStep('try')}>{t.startTry}</button></div>
    </div>}
    {step==='try'&&<>
     <p>{plan?practice?.prompt:challenge?.prompt}</p>
     <section className="robot-mission" aria-label={t.mission}><h2>{t.mission}</h2><ul>{missionList.map((label,index)=>{const state=!checks?'none':checks[index]?.passed?'pass':'fail';return <li key={index} data-goal={state}><span aria-hidden="true">{state==='pass'?'✓':state==='fail'?'✗':'○'}</span><span>{label[locale]} <b>· {state==='pass'?t.goalPass:state==='fail'?t.goalFail:t.goalNone}</b></span></li>;})}</ul></section>
     {plan&&practice?<section className="robot-plan" aria-label={t.plan}>
      <h2>{practice.title}</h2>
      <ol className="robot-order">{order.map(id=><li key={id}><code>{blockText(id)}</code></li>)}</ol>
      <div className="robot-blocks">{practice.blocks.map(block=><button key={block.id} type="button" disabled={order.includes(block.id)||saving} onClick={()=>pick([...order,block.id])}><code>{block.text}</code></button>)}</div>
     </section>:<>
      <div className="robot-code-pane"><header><b>{lesson.id}.py</b></header><PythonEditor value={code} onChange={edit} onRun={run}/></div>
      <section className="robot-output" aria-label={rc.output}><h3>{rc.output}</h3><pre tabIndex={0}>{busy?t.running:world?(world.output.join('\n')||world.error||''):rc.empty}</pre></section>
     </>}
     <div className="robot-verdict" data-verdict={passed?'pass':failed?'fail':undefined}><p role="status">{checks&&(passed?<><b>{t.right}</b> {plan?practice?.success:lesson.recap?.bigIdea}</>:<><b>{t.notYet}</b> {plan?t.planWrong:t.failed}</>)}</p>{passed&&<button type="button" className="robot-link" onClick={()=>setStep('check')}>{t.toCheck} <span aria-hidden="true">›</span></button>}</div>
     {world?.error&&<p role="alert" className="robot-error">{world.error}</p>}
     <div className="robot-actions">
      {plan?<button type="button" className="robot-primary" onClick={checkPlan} disabled={saving||!order.length}>{rc.checkBlocks}</button>
       :busy?<button type="button" className="robot-primary" onClick={stop}>{t.stop}</button>
       :<button type="button" className="robot-primary" onClick={run} disabled={saving||!code.trim()}>{t.run}</button>}
      <button type="button" onClick={reset} disabled={busy||saving}>{plan?rc.clearBlocks:t.reset}</button>
      <button type="button" className="robot-link" aria-expanded={hintOpen} aria-controls={hintPanel} onClick={()=>setHintOpen(open=>!open)}>{t.needHint}</button>
     </div>
     <section id={hintPanel} className="robot-hints" aria-label={t.hints} hidden={!hintOpen}><h2>{t.hints}</h2>{hintList.slice(0,hints).map(hint=><p key={hint}>{hint}</p>)}<button type="button" disabled={hints>=hintList.length} onClick={revealHint}>{t.hint} ({hints}/{hintList.length})</button></section>
    </>}
    {step==='check'&&<>
     <fieldset className="robot-quiz" disabled={saving}><legend>{lesson.quiz.question}</legend>{lesson.quiz.options.map((option,index)=><label key={index}><input type="radio" name={`robot-quiz-${lesson.id}`} checked={choice===index} onChange={()=>{setChoice(index);setQuiz(null);}}/><span>{option}</span></label>)}</fieldset>
     <div className="robot-verdict" data-verdict={done?'pass':quiz==='wrong'?'fail':undefined}><p role="status">{done?<><b>{t.done}</b> {lesson.quiz.explanation}</>:quiz==='right'?<><b>{t.quizRight}</b> {t.tryFirst}</>:quiz==='wrong'?<><b>{t.quizWrong}</b> {lesson.quiz.hint}</>:null}</p>{quiz==='right'&&!tryPassed&&!done&&<button type="button" className="robot-link" onClick={()=>setStep('try')}>{t.try} <span aria-hidden="true">›</span></button>}</div>
     <div className="robot-actions"><button type="button" className="robot-primary" onClick={answer} disabled={choice===null||saving||!props.onCheckStep}>{rc.check}</button></div>
    </>}
    {error&&<p role="alert" className="robot-error">{error}</p>}{saving&&<p role="status">{t.saving}</p>}
   </section>
   {!plan&&<section className="robot-scene" aria-label={t.simulator}>
    <header className="robot-scene-heading"><b>{t.simulator}</b>{goal.cases.length>1&&<div className="robot-worlds">{goal.cases.map((_,index)=><button key={index} type="button" aria-pressed={shown===index} disabled={busy} onClick={()=>setShown(index)}>{t.world.replace('{n}',String(index+1))}</button>)}</div>}</header>
    <RobotPlayground simulation={world?.simulation} inputs={{...defaultRobotInputs,...goal.cases[shown]}} busy={busy} runStatus={world?.status} resetKey={`${code}:${shown}`}/>
   </section>}
  </div>
 </div>;
}
export function RobotFrame(props:RobotFrameProps){return <Frame key={props.lesson.id} {...props}/>;}
