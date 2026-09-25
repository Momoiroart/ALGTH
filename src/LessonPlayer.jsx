import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, CircleHelp, Copy, Flag, Lightbulb, LockKeyhole, NotebookPen, Sparkles, Star } from 'lucide-react';

const RESPONSE_KEY = 'momoiro.responses.v1';
function readResponses() {
  try {
    const saved = JSON.parse(localStorage.getItem(RESPONSE_KEY));
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch { return {}; }
}

function Hint({ text }) {
  if (!text) return null;
  return <details className="lesson-hint"><summary><Lightbulb size={18} aria-hidden="true" />Need a hint?</summary><p>{text}</p></details>;
}

function Activity({ activity, response, onChange, preview }) {
  if (!activity) return null;
  const labels = {
    predict: { title: 'Make a prediction', field: 'My prediction', placeholder: 'I think this will happen because...' },
    try: { title: 'Your turn to explore', field: 'My observations', placeholder: 'I tried... I noticed...' },
    reflect: { title: 'Stop and think', field: 'My reflection', placeholder: 'One thing I discovered...' },
  };
  const label = labels[activity.type] || labels.reflect;
  return <section className={`learning-activity activity-${activity.type}`} aria-labelledby="activity-title">
    <div className="activity-heading"><span><Sparkles size={21} aria-hidden="true" /></span><div><small>Your mini mission</small><h3 id="activity-title">{label.title}</h3></div></div>
    <p>{activity.prompt}</p>
    <label htmlFor="activity-response">{label.field} <span>(optional)</span></label>
    <textarea id="activity-response" maxLength={2000} value={response} onChange={e => onChange(e.target.value)} placeholder={label.placeholder} />
    <small className="activity-save-note">{preview ? 'Teacher preview: this response is not saved.' : 'Saved on this device. This is your thinking space, not a graded answer.'}</small>
    {activity.answer && <details className="activity-answer"><summary><BookOpen size={17} aria-hidden="true" />Compare your thinking</summary><p>{activity.answer}</p></details>}
  </section>;
}

export default function LessonPlayer({ lesson, progress, unlocked, preview, update, note, setNote, onBack, onNext, notify }) {
  const [step, setStep] = useState(Number.isInteger(progress.step) ? Math.max(0, Math.min(progress.step, lesson.steps.length)) : 0);
  const [answer, setAnswer] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [responses, setResponses] = useState(() => preview ? {} : readResponses());
  const [saveError, setSaveError] = useState('');
  const heading = useRef(null);
  const previousStep = useRef(step);
  const isQuiz = step === lesson.steps.length;
  const item = lesson.steps[step];
  const response = typeof responses[lesson.id]?.[step] === 'string' ? responses[lesson.id][step] : '';

  useEffect(() => {
    if (preview) return;
    try { localStorage.setItem(RESPONSE_KEY, JSON.stringify(responses)); setSaveError(''); }
    catch { setSaveError('Your browser could not save this response. Keep this tab open to keep your work.'); }
  }, [responses, preview]);
  useEffect(() => {
    if (previousStep.current !== step) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: 'start' });
      previousStep.current = step;
    }
  }, [step]);

  const changeStep = value => {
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

  if (!unlocked) return <div className="empty-state panel"><LockKeyhole size={40} aria-hidden="true" /><h1>This lesson comes next.</h1><p>Complete the previous lesson to unlock it.</p><button onClick={onBack}>Back to classroom</button></div>;

  return <>
    <button className="back-link" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" />{preview ? 'Back to teaching studio' : 'Back to classroom'}</button>
    <div className="page-heading"><div><span className="eyebrow">Chapter {lesson.unit} / Python robotics{preview ? ' / Teacher preview' : ''}</span><h1>{lesson.title}</h1><p>{lesson.summary}</p></div></div>
    <div className="lesson-workspace">
      <aside className="step-sidebar panel"><span className="eyebrow">Your mission steps</span><ol>
        {[...lesson.steps.map(s => s.title), 'Knowledge check'].map((title, i) => <li key={i}><button disabled={i > (progress.completedSteps || 0) && i !== step && !progress.completed && !preview} className={step === i ? 'current' : ''} aria-current={step === i ? 'step' : undefined} onClick={() => changeStep(i)}><span>{progress.completed || i < (progress.completedSteps || 0) ? <Check size={16} aria-hidden="true" /> : i + 1}</span>{title}</button></li>)}
      </ol><div className="lesson-source"><span className="eyebrow">Where this lesson comes from</span><p>{lesson.source.document}</p><small>Pages {Array.isArray(lesson.source.pages) ? lesson.source.pages.join(', ') : lesson.source.pages}</small></div></aside>
      <div className="lesson-content">
        {saveError && <p className="notice" role="alert">{saveError}</p>}
        <article className="panel reading-panel">
          <div className="step-dots" role="img" aria-label={`Step ${step + 1} of ${lesson.steps.length + 1}`}>{Array.from({ length: lesson.steps.length + 1 }, (_, i) => <span key={i} className={i <= step ? 'reached' : ''} />)}</div>
          <span className="eyebrow">Step {step + 1} of {lesson.steps.length + 1} <span className="step-time">/ Take your time</span></span>
          <h2 ref={heading} tabIndex={-1}>{isQuiz ? 'Ready for a little quiz?' : item.title}</h2>
          {!isQuiz ? <>
            <div className="lesson-prose">{item.body.split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</div>
            {step === 0 && <details className="objectives mission-targets"><summary><Flag size={18} aria-hidden="true" />What will I discover?</summary><ul>{lesson.objectives.map(o => <li key={o}>{o}</li>)}</ul></details>}
            {item.code && <div className="code-block"><div className="code-toolbar"><span>Python / Buggy Ultra example</span><button onClick={async () => { try { await navigator.clipboard.writeText(item.code); notify('Code copied. Ask your teacher to help you try it on Buggy Ultra.'); } catch { notify('Copy is unavailable. Select the code and copy it manually.'); } }}><Copy size={14} aria-hidden="true" />Copy</button></div><pre tabIndex={0} role="region" aria-label="Python code example"><code>{item.code}</code></pre><p className="code-environment">Read and predict here. Run on your robot with a teacher.</p></div>}
            <Activity key={`activity-${step}`} activity={item.activity} response={response} onChange={saveResponse} preview={preview} />
            <Hint key={`hint-${step}`} text={item.hint} />
            <div className="step-actions"><button onClick={() => changeStep(step - 1)} disabled={step === 0}><ArrowLeft size={16} aria-hidden="true" />Previous</button><button className="primary" onClick={advance}>{step === lesson.steps.length - 1 ? 'Take the knowledge check' : 'Got it. Next step'}<ArrowRight size={16} aria-hidden="true" /></button></div>
          </> : <>
            <p>{lesson.quiz.question}</p>
            <fieldset className="quiz-options"><legend>Choose one answer. You can try again.</legend>{lesson.quiz.options.map((option, i) => <label key={option} className={answer === i ? 'chosen' : ''}><input type="radio" name="quiz" value={i} checked={answer === i} onChange={() => { setAnswer(i); setFeedback(''); }} /><span>{option}</span></label>)}</fieldset>
            <Hint key="quiz-hint" text={lesson.quiz.hint} />
            {feedback && <div className="quiz-feedback" role="status">{feedback === 'correct' && <span className="earned-star"><Star size={36} aria-hidden="true" /></span>}<h3>{feedback === 'correct' ? 'You’ve got it. Nice work!' : 'Not quite. Give it another go.'}</h3><p>{feedback === 'correct' ? lesson.quiz.explanation : lesson.quiz.hint || 'Look back at the lesson, then try another answer.'}</p>{feedback === 'correct' && !preview && <p className="star-earned-note">Lesson complete. One star in your collection!</p>}</div>}
            {(feedback === 'correct' || progress.completed) && lesson.recap && <section className="lesson-recap" aria-labelledby="recap-title"><span className="eyebrow">Keep this big idea</span><h3 id="recap-title">Look what you discovered!</h3><div><b>What you explored</b><p>{lesson.recap.did}</p></div><div className="recap-big-idea"><b>The big idea</b><p>{lesson.recap.bigIdea}</p></div><details><summary><Sparkles size={18} aria-hidden="true" />Try a little remix</summary><p>{lesson.recap.tryNext}</p><small>This extra challenge is just for exploring. No score, no rush.</small></details></section>}
            <div className="step-actions"><button onClick={() => changeStep(step - 1)}><ArrowLeft size={16} aria-hidden="true" />Review lesson</button>{feedback === 'correct' || progress.completed ? <button className="primary" onClick={onNext}>{preview ? 'Continue preview' : 'Next lesson'}<ArrowRight size={16} aria-hidden="true" /></button> : <button className="primary" disabled={answer === null} onClick={check}>Check answer<Check size={16} aria-hidden="true" /></button>}</div>
          </>}
        </article>
        <details className="word-helper"><summary><BookOpen size={18} aria-hidden="true" />What does that word mean?</summary><dl><dt>API</dt><dd>A list of commands your robot understands.</dd><dt>Boolean</dt><dd>A yes-or-no answer: True or False.</dd><dt>Luminance</dt><dd>How bright a light is.</dd><dt>Blocking</dt><dd>The next instruction waits until this one finishes.</dd><dt>Threshold</dt><dd>A cutoff number that helps the robot choose what to do.</dd></dl></details>
        <div className="panel lesson-notes"><label htmlFor="lesson-note"><NotebookPen size={20} aria-hidden="true" />A thought worth keeping?</label><textarea id="lesson-note" placeholder="Write what you learned, or something you want to try..." value={preview ? '' : note} disabled={preview} onChange={e => setNote(e.target.value)} /><small>{preview ? 'Teacher preview: learner notes are not changed.' : 'Saved automatically to My notebook on this device.'}</small></div>
      </div>
    </div>
  </>;
}
