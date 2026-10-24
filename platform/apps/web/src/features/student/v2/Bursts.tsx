// Student v2 P1 (brief section 7): the lesson and module celebrations over the page. The step size stays the player's
// own right-answer cue. Both end at a tap or Esc; calm (Lite, Motion off, reduced motion) shows no motion: the lesson
// size then adds nothing over the Done card (its badge and sound stay), the module size shows its card still.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { ChevronRight, Globe2 } from 'lucide-react';
import { calm, useDevicePrefs } from '../../../lib/devicePrefs';
import { playCue } from '../../../lib/sound';
import type { StudentCopy } from '../../../i18n/student.en';
import './bursts.css';

const useEsc = (end: () => void) => useEffect(() => {
  const key = (event: KeyboardEvent) => { if (event.key === 'Escape') end(); };
  addEventListener('keydown', key);
  return () => removeEventListener('keydown', key);
}, [end]);

/** The lesson size: petals fall for about 2 s over the page, then it goes by itself. */
export function LessonBurst({ t }: { t: StudentCopy }) {
  const prefs = useDevicePrefs(); const [on, setOn] = useState(true); const end = useRef(() => setOn(false)).current;
  useEffect(() => { const timer = setTimeout(end, 2200); return () => clearTimeout(timer); }, [end]);
  useEsc(end);
  if (!on || calm(prefs)) return null;
  return <button type="button" className="v2-burst" onClick={end}>
    <span className="v2-burst-skip">{t.burstSkip}</span>
    <span className="v2-petals" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties}/>)}</span>
  </button>;
}

/** The module size, once per finished module: lanterns light one by one (3-5 s, never faster than 3 a second), then a
 * card that stays until the learner picks: the world, the next lesson, or staying here. */
export function ModuleBurst({ t, title, total, stars, next, onClose }: { t: StudentCopy; title: string; total: number; stars: number; next?: string; onClose: () => void }) {
  const prefs = useDevicePrefs(); const [skipped, setSkipped] = useState(false); const heading = useRef<HTMLHeadingElement>(null);
  const still = skipped || calm(prefs);
  useEffect(() => { heading.current?.focus(); playCue('win'); const timer = setTimeout(() => playCue('pass'), 700); return () => clearTimeout(timer); }, []);
  useEsc(onClose);
  return <div className="v2-module" role="dialog" aria-modal="true" aria-labelledby="v2-module-title" data-still={still || undefined}>
    {!still && <button type="button" className="v2-burst-skip" onClick={() => setSkipped(true)}>{t.burstSkip}</button>}
    <p className="v2-lanterns" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties}/>)}</p>
    <div className="v2-module-card">
      <h2 id="v2-module-title" ref={heading} tabIndex={-1}>{t.moduleDone}</h2>
      <p>{t.moduleLine(title, total, stars)}</p>
      <Link to="/learn/world" className="v2-module-world"><Globe2 size={20} aria-hidden="true"/>{t.moduleWorld}</Link>
      {next ? <Link to={next} className="v2-module-next" data-cue="select">{t.nextLesson}<ChevronRight size={20} aria-hidden="true"/></Link>
        : <button type="button" className="v2-module-next" onClick={onClose}>{t.moduleStay}</button>}
    </div>
  </div>;
}
