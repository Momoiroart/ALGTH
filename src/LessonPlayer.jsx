import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import GuidedPractice from './GuidedPractice';
import WorkedExample from './WorkedExample';
import { ArrowLeft, ArrowRight, BookOpen, Check, CircleHelp, Copy, Flag, Lightbulb, LockKeyhole, NotebookPen, Sparkles, Star, X } from 'lucide-react';

const CodeStudio = lazy(() => import('./CodeStudio'));

const RESPONSE_KEY = 'momoiro.responses.v2';
const LEGACY_RESPONSE_KEY = 'momoiro.responses.v1';
function readResponses(key = RESPONSE_KEY) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch { return {}; }
}

function Hint({ text }) {
  if (!text) return null;
  return <details className="lesson-hint"><summary><Lightbulb size={18} aria-hidden="true" />Need a hint?</summary><p>{text}</p></details>;
}

function Activity({ activity, response, onChange, preview, creation }) {
  if (!activity) return null;
  const labels = {
    predict: { title: 'Make a prediction', field: 'My prediction', placeholder: 'I think this will happen because...' },
    try: { title: 'Your turn to explore', field: 'My observations', placeholder: 'I tried... I noticed...' },
    reflect: { title: 'Stop and think', field: 'My reflection', placeholder: 'One thing I discovered...' },
  };
  const label = creation ? { title: 'Save your creation', field: 'My program or plan and reflection', placeholder: 'My program or plan:\n\nMy prediction:\n\nWhy I chose this:' } : labels[activity.type] || labels.reflect;
  return <section className={`learning-activity activity-${activity.type}${creation ? ' creation-response' : ''}`} aria-labelledby="activity-title">
    <div className="activity-heading"><span><Sparkles size={21} aria-hidden="true" /></span><div><small>Your mini mission</small><h3 id="activity-title">{label.title}</h3></div></div>
    <p>{activity.prompt}</p>
    <label htmlFor="activity-response">{label.field} <span>(optional)</span></label>
    <textarea id="activity-response" maxLength={2000} value={response} onChange={e => onChange(e.target.value)} placeholder={label.placeholder} />
    <small className="activity-save-note">{preview ? 'Teacher preview: this response is not saved.' : 'Saved on this device. This is your thinking space, not a graded answer.'}</small>
    {activity.answer && <details className="activity-answer"><summary><BookOpen size={17} aria-hidden="true" />Compare your thinking</summary><p>{activity.answer}</p></details>}
  </section>;
}

export default function LessonPlayer({ lesson, progress, unlocked, preview, update, note, setNote, onBack, onNext, notify, onOpenStudio }) {
  const [step, setStep] = useState(Number.isInteger(progress.step) ? Math.max(0, Math.min(progress.step, lesson.steps.length)) : 0);
  const [answer, setAnswer] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [responses, setResponses] = useState(() => preview ? {} : readResponses());
  const [saveError, setSaveError] = useState('');
  const [earlierResponses] = useState(() => preview ? {} : readResponses(LEGACY_RESPONSE_KEY));
  const [panel, setPanel] = useState(null);
  const workspaceView = panel === 'lesson' ? 'lesson' : 'code';
  const [focusRequest, setFocusRequest] = useState(0);
  const hasCode = lesson.steps.some(step => step.walkthrough?.language === 'python');
  const heading = useRef(null);
  const guideOpener = useRef(null);
  const previousStep = useRef(step);
  const isQuiz = step === lesson.steps.length;
  const item = lesson.steps[step];
  const response = typeof responses[lesson.id]?.[step] === 'string' ? responses[lesson.id][step] : '';
  const earlierResponse = typeof earlierResponses[lesson.id]?.[step] === 'string' ? earlierResponses[lesson.id][step] : '';

  useEffect(() => {
    if (preview) return;
    try { localStorage.setItem(RESPONSE_KEY, JSON.stringify(responses)); setSaveError(''); }
    catch { setSaveError('Your browser could not save this response. Keep this tab open to keep your work.'); }
  }, [responses, preview]);
  useEffect(() => {
    if (previousStep.current !== step) {
      const target = hasCode && panel !== 'lesson' ? document.querySelector('.studio-mission-pane .visual-mission h2') : heading.current;
      target?.focus({ preventScroll: true });
      if (panel === 'lesson' || !hasCode) target?.scrollIntoView({ block: 'start' });
      previousStep.current = step;
    }
  }, [step]);

  const changeStep = value => {
    setPanel(hasCode ? 'lesson' : null);
    setStep(value); setFeedback(''); setAnswer(null);
    if (!preview) update({ step: value });
  };
  const advance = () => {
    if (!preview) update({ completedSteps: Math.max(progress.completedSteps || 0, step + 1), step: step + 1 });
    changeStep(step + 1);
  };
  const check = () => {
    if (answer === lesson.quiz.answer) {
      setFeedback('correct');
      if (!preview) update({ completed: true, completedSteps: lesson.steps.length + 1, score: 100 });
    } else setFeedback('incorrect');
  };
  const saveResponse = value => setResponses(old => ({ ...old, [lesson.id]: { ...old[lesson.id], [step]: value } }));

  const stepNavigation = <aside className="step-sidebar panel"><span className="eyebrow">Your mission steps</span><ol>
        {[...lesson.steps.map(s => s.title), 'Knowledge check'].map((title, i) => <li key={i}><button disabled={i > (progress.completedSteps || 0) && i !== step && !progress.completed && !preview} className={step === i ? 'current' : ''} aria-current={step === i ? 'step' : undefined} onClick={() => changeStep(i)}><span>{progress.completed || i < (progress.completedSteps || 0) ? <Check size={16} aria-hidden="true" /> : i + 1}</span><span className="step-label">{title}</span></button></li>)}
      </ol><div className="lesson-source"><span className="eyebrow">Where this lesson comes from</span><p>{lesson.source.document}</p><small>Pages {Array.isArray(lesson.source.pages) ? lesson.source.pages.join(', ') : lesson.source.pages}</small></div></aside>;
  const showCode = () => { setPanel(null); setFocusRequest(value => value + 1); requestAnimationFrame(() => { if (window.innerWidth < 1200) document.getElementById('lesson-code-workspace')?.scrollIntoView({ block: 'start' }); }); };
  const showLesson = () => { guideOpener.current = document.activeElement; setPanel(hasCode ? 'lesson' : null); requestAnimationFrame(() => heading.current?.focus()); };
  const closeLesson = () => {
    setPanel(null);
    requestAnimationFrame(() => {
      const candidates = [guideOpener.current, document.querySelector('.editor-tools-toggle'), document.querySelector('.workbench-focus-tabs button[aria-pressed=true]')];
      candidates.find(target => target?.isConnected && target.getClientRects().length)?.focus();
    });
  };
  useEffect(() => {
    if (panel !== 'lesson') return;
    const escape = event => { if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open]')) { event.preventDefault(); closeLesson(); } };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [panel]);


  if (!unlocked) return <div className="empty-state panel"><LockKeyhole size={40} aria-hidden="true" /><h1>This lesson comes next.</h1><p>Complete the previous lesson to unlock it.</p><button onClick={onBack}>Back to classroom</button></div>;

  return <div className={hasCode ? 'lesson-lab-page' : 'lesson-reader-page'} data-workspace={workspaceView}>
    <button className="back-link" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" />{preview ? 'Back to teaching studio' : 'Back to classroom'}</button>
    <div className="page-heading lesson-page-heading"><div><span className="eyebrow">Chapter {lesson.unit} / Python robotics{preview ? ' / Teacher preview' : ''}</span><h1>{lesson.title}</h1><p>{lesson.summary}</p></div>{hasCode && <button className="lesson-step-trigger" onClick={showLesson}>Step {step + 1} of {lesson.steps.length + 1}<BookOpen size={17} aria-hidden="true" /></button>}</div>
    {!hasCode && lesson.steps.some(item => item.phase) && <ol className="learning-cycle" aria-label="Lesson learning cycle">{lesson.steps.map((item, index) => <li key={index} aria-current={step === index ? 'step' : undefined}><span>{index + 1}</span>{item.phase || item.title}</li>)}<li aria-current={isQuiz ? 'step' : undefined}><span>5</span>Reflect &amp; check</li></ol>}
    <div className={hasCode ? 'lesson-lab-layout' : ''} data-view={workspaceView}>
    <div className={`lesson-workspace${hasCode ? " lesson-instruction-drawer" : ""}`} id="lesson-instructions" hidden={hasCode && panel !== "lesson"} role={hasCode ? "region" : undefined} aria-label={hasCode ? "Lesson guide" : undefined}>
      {hasCode && <><header className="lesson-drawer-heading"><h2>Lesson guide</h2><button aria-label="Close lesson guide" onClick={closeLesson}><X size={19} aria-hidden="true" /></button></header><div className="lesson-step-strip">{stepNavigation}</div><button className="lesson-code-return" onClick={showCode}>Try code here<ArrowRight size={16} aria-hidden="true" /></button></>}

      {!hasCode && stepNavigation}
      <div className="lesson-content">
        {saveError && <p className="notice" role="alert">{saveError}</p>}
        <article className="panel reading-panel">
          <div className="step-dots" role="img" aria-label={`Step ${step + 1} of ${lesson.steps.length + 1}`}>{Array.from({ length: lesson.steps.length + 1 }, (_, i) => <span key={i} className={i <= step ? 'reached' : ''} />)}</div>
          <span className="eyebrow">Step {step + 1} of {lesson.steps.length + 1} <span className="step-time">/ Take your time</span></span>
          <h2 ref={heading} tabIndex={-1}>{isQuiz ? 'Ready for a little quiz?' : item.title}</h2>
          {!isQuiz ? <>
            {step === 0 && lesson.mission && <section className="mission-brief" aria-label="Today's mission"><span className="eyebrow">Your mission</span><h3>{lesson.mission.goal}</h3><p>{lesson.mission.story}</p><div><b>Bring this idea with you</b><p>{lesson.mission.connection}</p></div></section>}
            <div className="lesson-prose">{item.body.split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</div>
            {step === 0 && <details className="objectives mission-targets"><summary><Flag size={18} aria-hidden="true" />What will I discover?</summary><ul>{lesson.objectives.map(o => <li key={o}>{o}</li>)}</ul></details>}
            {item.code && !item.walkthrough && <div className="code-block"><div className="code-toolbar"><span>{item.language === 'plan' ? 'Worked plan / paper activity' : 'Python / Buggy Ultra example'}</span><button onClick={async () => { try { await navigator.clipboard.writeText(item.code); notify(item.language === 'plan' ? 'Plan copied. Use it on paper with your teacher.' : 'Code copied. Try it in Code studio, or with your teacher on Buggy Ultra.'); } catch { notify('Copy is unavailable. Select the code and copy it manually.'); } }}><Copy size={14} aria-hidden="true" />Copy</button></div><pre tabIndex={0} role="region" aria-label={item.language === 'plan' ? 'Plan example' : 'Python code example'}><code>{item.code}</code></pre><p className="code-environment">{item.language === 'plan' ? 'Read and trace this plan on paper.' : 'Make a prediction, then try this example in the code workspace in this lesson.'}</p></div>}
            {item.walkthrough && <WorkedExample key={JSON.stringify([step, item.walkthrough])} walkthrough={item.walkthrough} />}
            {item.practice && <GuidedPractice key={JSON.stringify([lesson.id, step, preview, item.practice])} practice={item.practice} lessonId={lesson.id} stepIndex={step} preview={preview} />}
            {item.challenge && <section className="creation-challenge" aria-label="Your creation challenge"><span className="eyebrow">Make something of your own</span><h3>{item.challenge.title}</h3><p>{item.challenge.prompt}</p>{item.challenge.starter && <div className="code-block"><div className="code-toolbar"><span>{item.language === 'plan' ? 'A starting plan' : 'A starting program'}</span></div><pre tabIndex={0} role="region" aria-label="Creation starter"><code>{item.challenge.starter}</code></pre></div>}<h4>How will you know your idea works?</h4><p className="challenge-check-note">Compare your plan with these goals. These are checks for you and your teacher, not an automatic score.</p><ul>{item.challenge.criteria.map(criterion => <li key={criterion}><Check size={17} aria-hidden="true" /><span>{criterion}</span></li>)}</ul><details><summary>Ready for an extra challenge?</summary><p>{item.challenge.stretch}</p></details></section>}
            <Activity key={`activity-${step}`} activity={item.activity} response={response} onChange={saveResponse} preview={preview} creation={!!item.challenge} />
            {!preview && earlierResponse && <details className="earlier-response"><summary>Earlier saved response</summary><p>This is from an earlier version of the lesson. It may answer a different question. Your original words are kept here.</p><blockquote>{earlierResponse}</blockquote></details>}
            <Hint key={`hint-${step}`} text={item.hint} />
            <div className="step-actions"><button onClick={() => changeStep(step - 1)} disabled={step === 0}><ArrowLeft size={16} aria-hidden="true" />Previous</button><button className="primary" onClick={advance}>{step === lesson.steps.length - 1 ? 'Take the knowledge check' : 'Got it. Next step'}<ArrowRight size={16} aria-hidden="true" /></button></div>
          </> : <>
            <p>{lesson.quiz.question}</p>
            <fieldset className="quiz-options"><legend>Choose one answer. You can try again.</legend>{lesson.quiz.options.map((option, i) => <label key={option} className={answer === i ? 'chosen' : ''}><input type="radio" name="quiz" value={i} checked={answer === i} onChange={() => { setAnswer(i); setFeedback(''); }} /><span>{option}</span></label>)}</fieldset>
            <Hint key="quiz-hint" text={lesson.quiz.hint} />
            {feedback && <div className="quiz-feedback" role="status">{feedback === 'correct' && <span className="earned-star"><Star size={36} aria-hidden="true" /></span>}<h3>{feedback === 'correct' ? 'You’ve got it. Nice work!' : 'Not quite. Give it another go.'}</h3><p>{feedback === 'correct' ? lesson.quiz.explanation : lesson.quiz.hint || 'Look back at the lesson, then try another answer.'}</p>{feedback === 'correct' && !preview && <p className="star-earned-note">Knowledge check complete. One star in your collection!</p>}</div>}
            {(feedback === 'correct' || progress.completed) && lesson.recap && <section className="lesson-recap" aria-labelledby="recap-title"><span className="eyebrow">Keep this big idea</span><h3 id="recap-title">Look what you discovered!</h3><div><b>What you explored</b><p>{lesson.recap.did}</p></div><div className="recap-big-idea"><b>The big idea</b><p>{lesson.recap.bigIdea}</p></div><details><summary><Sparkles size={18} aria-hidden="true" />Try a little remix</summary><p>{lesson.recap.tryNext}</p><small>This extra challenge is just for exploring. No score, no rush.</small></details></section>}
            <div className="step-actions"><button onClick={() => changeStep(step - 1)}><ArrowLeft size={16} aria-hidden="true" />Review lesson</button>{feedback === 'correct' || progress.completed ? <button className="primary" onClick={onNext}>{preview ? 'Continue preview' : 'Next lesson'}<ArrowRight size={16} aria-hidden="true" /></button> : <button className="primary" disabled={answer === null} onClick={check}>Check answer<Check size={16} aria-hidden="true" /></button>}</div>
          </>}
        </article>
        <details className="word-helper"><summary><BookOpen size={18} aria-hidden="true" />What does that word mean?</summary><dl><dt>API</dt><dd>A list of commands your robot understands.</dd><dt>Boolean</dt><dd>A yes-or-no answer: True or False.</dd><dt>Luminance</dt><dd>How bright a light is.</dd><dt>Blocking</dt><dd>The next instruction waits until this one finishes.</dd><dt>Threshold</dt><dd>A cutoff number that helps the robot choose what to do.</dd></dl></details>
        <div className="panel lesson-notes"><label htmlFor="lesson-note"><NotebookPen size={20} aria-hidden="true" />A thought worth keeping?</label><textarea id="lesson-note" placeholder="Write what you learned, or something you want to try..." value={preview ? '' : note} disabled={preview} onChange={e => setNote(e.target.value)} /><small>{preview ? 'Teacher preview: learner notes are not changed.' : 'Saved automatically to My notebook on this device.'}</small></div>
        {hasCode && <details className="lesson-inline-source"><summary>Lesson sources</summary><p>{lesson.source.document}</p><p>Pages {Array.isArray(lesson.source.pages) ? lesson.source.pages.join(', ') : lesson.source.pages}</p></details>}
      </div>
    </div>
    {hasCode && <section id="lesson-code-workspace" className="lesson-code-workspace" tabIndex={0} aria-label="Lesson code workspace"><Suspense fallback={<p role="status">Opening your code workspace...</p>}><CodeStudio lessonStep={step} onOpenGuide={showLesson} onLessonAdvance={() => { advance(); if (step < lesson.steps.length - 1) setPanel(null); }} panel={panel} onPanelChange={setPanel} hasLessonPanel workspaceView={workspaceView} lesson={lesson} preview={preview} embedded activity={item} onOpenFull={onOpenStudio} focusRequest={focusRequest} /></Suspense></section>}
    </div>
  </div>;
}
