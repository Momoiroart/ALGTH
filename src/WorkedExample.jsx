import { useId, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';

export default function WorkedExample({ walkthrough }) {
  const exampleId = useId();
  const [active, setActive] = useState(0);
  const current = walkthrough.lines[active];
  return <section className="worked-example" aria-label="Worked example">
    <div className="activity-heading"><span><BookOpen size={22} aria-hidden="true" /></span><div><small>Explore a complete example</small><h3>{walkthrough.title}</h3></div></div>
    <p>Choose a line to unpack it. These are expected results for this example, not a live robot test.</p>
    <div className="trace-code" role="group" aria-label={walkthrough.language === 'plan' ? 'Worked plan' : 'Worked Python example'}>{walkthrough.lines.map((line, index) => <button key={index} aria-label={`Explain line ${index + 1}`} aria-describedby={`${exampleId}-line-${index}`} aria-pressed={active === index} onClick={() => setActive(index)}><span aria-hidden="true">{index + 1}</span><code id={`${exampleId}-line-${index}`} className={walkthrough.language === 'plan' ? 'plan-text' : ''}>{line.code || '(blank line)'}</code></button>)}</div>
    <div className="trace-explanation" role="status"><span className="eyebrow">Line {active + 1} of {walkthrough.lines.length}</span><p>{current.explanation}</p><b>Expected result</b><p>{current.result}</p></div>
    <div className="trace-controls"><button disabled={active === 0} onClick={() => setActive(active - 1)}><ArrowLeft size={17} aria-hidden="true" />Previous line</button><button disabled={active === walkthrough.lines.length - 1} onClick={() => setActive(active + 1)}>Next line<ArrowRight size={17} aria-hidden="true" /></button></div>
  </section>;
}
