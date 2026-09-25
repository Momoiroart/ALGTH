import { ArrowRight, BookOpen, Code2, Eye, Lightbulb, Play } from 'lucide-react';

const EXAMPLE = 'clear()\nprint_data("Hello, explorer!")\nlight_on("front", color="green", luminance=30)\n';

export default function StudioGuide({ lesson, onOpenLesson, onUseExample }) {
  const lessonExample = lesson?.steps?.find(step => step.walkthrough?.language === 'python')?.code;
  const example = lessonExample || EXAMPLE;
  return <div className="lesson-guide-content" role="region" aria-label="Studio guide">
    <header className="lesson-guide-heading"><h2>Studio guide</h2></header>
    <article className="panel reading-panel">
      <span className="eyebrow">Your idea lab</span>
      <h2>Try one little change</h2>
      {lesson?.mission?.goal ? <section aria-label="Lesson connection"><h3>{lesson.title}</h3><p>{lesson.mission.goal}</p>{onOpenLesson && <button onClick={onOpenLesson}><BookOpen size={17} aria-hidden="true" />Return to lesson</button>}</section> : <p>Make a greeting, change a light, or draw a small robot route.</p>}
      <ol aria-label="Experiment steps">
        <li><Code2 size={18} aria-hidden="true" /><b> Write.</b> Change one value. Predict what it will do.</li>
        <li><Play size={18} aria-hidden="true" /><b> Run.</b> Press Run code to try your Python.</li>
        <li><Eye size={18} aria-hidden="true" /><b> Watch.</b> Use Watch run. Compare the robot and Output with your prediction.</li>
      </ol>
      <section aria-label="Commands to try"><h3><Lightbulb size={18} aria-hidden="true" />A few commands</h3>
        <dl><dt><code>print("Hello")</code></dt><dd>Write in Output.</dd><dt><code>print_data("Hello")</code></dt><dd>Write on the robot screen.</dd><dt><code>display("heart")</code></dt><dd>Show a heart picture.</dd><dt><code>clear()</code></dt><dd>Clear the robot screen.</dd></dl>
        {onUseExample && <button onClick={() => onUseExample(example, lessonExample ? 'Use the lesson example?' : 'Use a greeting example?')}>Use {lessonExample ? 'lesson' : 'greeting'} example<ArrowRight size={17} aria-hidden="true" /></button>}
      </section>
      <section aria-label="Practice world"><h3>Change the practice world</h3><p>Open Change the practice world below the robot, choose sensor inputs, then run again. On a phone, use the Robot tab. Readings stay fixed during a run: moving Buggy does not change them.</p></section>
      <section aria-label="Real robot handoff"><h3>Trying a real robot?</h3><p>Choose Real robot above the robot view to open the Walnut handoff guide with your teacher. This website does not upload directly to a robot.</p></section>
      <p>Free experiments do not award lesson stars. Keep a useful discovery in your notes below.</p>
    </article>
  </div>;
}
