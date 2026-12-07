// The shared first-time intro (Owner #11777): a short cutscene, then a hands-on tutorial that waits until the learner
// really does the new thing. Any course can use it: CK, Mars, the Quest picker. Seen once per learner per device,
// skippable at every step (button or Esc), keyboard-only friendly, and calm under reduced motion or Lite (stills, no
// auto-advance, no pulsing ring).
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { cue, isCalm } from '@algorithmics/course-sdk';
import { useOptionalAuth } from '../../auth/AuthProvider';
import { tourPlacement } from '../../shell/pageTourModel';
import { intros, validFeatureId } from './introMemory';
import './intro.css';

type Locale = 'th' | 'en';
type Words = Record<Locale, string>;
export interface IntroShot {
  /** A still (the same scene's art), shown full bleed. */
  art: string;
  caption: Words;
  /** How long the shot stays before the next one in full motion (default 2600 ms; the whole cutscene is kept under 8 s). */
  ms?: number;
  /** 'cover' (default) fills the screen with a scene; 'contain' shows a whole prop or cut-out on a soft glow. */
  fit?: 'cover' | 'contain';
}
export interface IntroTutorial {
  /** What to point at: a selector, or a function for an element the caller holds. */
  target: string | (() => Element | null);
  say: Words;
  /** True once the learner has done it for real: the intro closes and is remembered. */
  done: boolean;
  /** Put the card above the target, so controls under the target stay free (e.g. a drag source under a drop strip). */
  side?: 'above';
}
export interface FeatureIntroProps {
  featureId: string;
  locale: Locale;
  title: Words;
  cutscene?: readonly IntroShot[];
  tutorial?: IntroTutorial;
  /** Wait (e.g. for an earlier intro or the scene to load) without losing the place. */
  hold?: boolean;
  /** Show even if seen (a "show me again" control). */
  force?: boolean;
  onFinish?: (how: 'done' | 'skipped') => void;
}

export const CUTSCENE_MAX_MS = 8000;
const SHOT_MS = 2600;

const COPY: Record<Locale, { skip: string; next: string; start: string; tryIt: string; shot: (n: number, total: number) => string }> = {
  en: { skip: 'Skip', next: 'Next', start: "Let's try", tryIt: 'Your turn', shot: (n, total) => `${n} of ${total}` },
  th: { skip: 'ข้าม', next: 'ถัดไป', start: 'ลองเลย', tryIt: 'ตาเธอแล้ว', shot: (n, total) => `${n} จาก ${total}` },
};

/** The learner this device remembers intros for: the signed-in user, or one shared guest (the kit page, tests). */
export function useIntroLearner() {
  return useOptionalAuth()?.session?.user?.id ?? 'guest';
}

/** Whether a feature's intro was seen, and a way to mark it. */
export function useFirstTime(featureId: string) {
  const learner = useIntroLearner();
  const [seen, setSeen] = useState(() => intros.seen(learner, featureId));
  useEffect(() => { setSeen(intros.seen(learner, featureId)); }, [learner, featureId]);
  const markSeen = useCallback(() => { intros.mark(learner, featureId); setSeen(true); }, [learner, featureId]);
  const replay = useCallback(() => { intros.forget(learner, featureId); setSeen(false); }, [learner, featureId]);
  return { seen, markSeen, replay };
}

/** Cut the shots so the whole cutscene stays under CUTSCENE_MAX_MS. */
export function shotTimes(shots: readonly IntroShot[]) {
  const asked = shots.map(shot => Math.max(1200, shot.ms ?? SHOT_MS));
  const total = asked.reduce((sum, ms) => sum + ms, 0);
  const scale = total > CUTSCENE_MAX_MS ? CUTSCENE_MAX_MS / total : 1;
  return asked.map(ms => Math.round(ms * scale));
}

/** Another guide or modal is on screen (the page tour, a dialog that is not ours). */
export function otherGuideOpen() {
  if (typeof document === 'undefined') return false;
  return !!document.querySelector('.page-tour, [role=dialog][aria-modal=true]:not(.intro-cutscene)');
}

function calmNow() {
  return isCalm() || (typeof document !== 'undefined' && document.documentElement.hasAttribute('data-lite'));
}

export function FeatureIntro({ featureId, locale, title, cutscene = [], tutorial, hold, force, onFinish }: FeatureIntroProps) {
  if (!validFeatureId(featureId)) throw new Error(`Invalid intro feature id: ${featureId}`);
  const { seen, markSeen } = useFirstTime(featureId);
  const [phase, setPhase] = useState<'cutscene' | 'tutorial' | 'closed'>(cutscene.length ? 'cutscene' : 'tutorial');
  const [shot, setShot] = useState(0);
  const finished = useRef(false);
  const t = COPY[locale];
  const id = useId();
  // Never on top of another guide (the page tour) or dialog: wait until it closes.
  const [blocked, setBlocked] = useState(() => otherGuideOpen());
  useEffect(() => {
    if (seen && !force) return;
    const timer = setInterval(() => setBlocked(otherGuideOpen()), 300);
    return () => clearInterval(timer);
  }, [seen, force]);
  const open = (force || !seen) && !hold && !blocked && phase !== 'closed';

  const finish = useCallback((how: 'done' | 'skipped') => {
    if (finished.current) return;
    finished.current = true;
    markSeen(); setPhase('closed'); onFinish?.(how);
  }, [markSeen, onFinish]);
  const toTutorial = useCallback(() => {
    if (tutorial) { setPhase('tutorial'); cue('enter'); } else finish('done');
  }, [tutorial, finish]);

  // A tutorial is done the moment the learner does the thing, even before the cutscene ends.
  useEffect(() => { if (open && tutorial?.done) finish('done'); }, [open, tutorial?.done, finish]);

  // Esc skips the whole intro from anywhere on the page.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); finish('skipped'); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, finish]);

  const times = useMemo(() => shotTimes(cutscene), [cutscene]);
  // Full motion moves on by itself; calm waits for Next (no content changes on a timer, WCAG 2.2.2).
  useEffect(() => {
    if (!open || phase !== 'cutscene' || calmNow()) return;
    const timer = setTimeout(() => { if (shot + 1 < cutscene.length) setShot(shot + 1); else toTutorial(); }, times[shot] ?? SHOT_MS);
    return () => clearTimeout(timer);
  }, [open, phase, shot, cutscene.length, times, toTutorial]);

  const nextButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (open && phase === 'cutscene') nextButton.current?.focus({ preventScroll: true }); }, [open, phase, shot]);

  if (!open) return null;
  if (phase === 'cutscene') {
    const current = cutscene[shot]!;
    const last = shot + 1 >= cutscene.length;
    return createPortal(<div className="intro-cutscene" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={`${id}-caption`}
      data-calm={calmNow() ? '' : undefined} data-feature={featureId}>
      <figure className="intro-shot" key={shot} style={{ '--intro-shot-ms': `${times[shot]}ms` } as CSSProperties}>
        <img src={current.art} alt="" draggable={false} data-fit={current.fit === 'contain' ? 'contain' : undefined}/>
        <figcaption>
          <h2 id={`${id}-title`}>{title[locale]}</h2>
          <p id={`${id}-caption`}>{current.caption[locale]}</p>
        </figcaption>
      </figure>
      <div className="intro-bar">
        <p className="intro-count" aria-live="polite">{t.shot(shot + 1, cutscene.length)}</p>
        <span className="intro-progress" aria-hidden="true">{cutscene.map((_, i) => <span key={i} data-on={i <= shot ? '' : undefined}/>)}</span>
        <button type="button" className="intro-skip" onClick={() => finish('skipped')}>{t.skip}</button>
        <button ref={nextButton} type="button" className="intro-next" onClick={() => last ? toTutorial() : setShot(shot + 1)}>
          {last ? tutorial ? t.start : t.next : t.next}
        </button>
      </div>
    </div>, document.body);
  }
  return tutorial ? <IntroCoach tutorial={tutorial} locale={locale} featureId={featureId} onSkip={() => finish('skipped')}/> : null;
}

type Box = { top: number; left: number; width: number; height: number; bottom: number; right: number };
function IntroCoach({ tutorial, locale, featureId, onSkip }: { tutorial: IntroTutorial; locale: Locale; featureId: string; onSkip: () => void }) {
  const [box, setBox] = useState<Box | null>(null);
  const card = useRef<HTMLElement>(null);
  const [place, setPlace] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);
  const find = useRef(tutorial.target); find.current = tutorial.target;
  // Follow the target while the page moves (scroll, resize, a phone keyboard): a light poll, nothing per frame.
  useEffect(() => {
    const measure = () => {
      const target = typeof find.current === 'function' ? find.current() : document.querySelector(find.current);
      const r = target?.getBoundingClientRect();
      setBox(r && r.width > 0 && r.height > 0 ? { top: r.top, left: r.left, width: r.width, height: r.height, bottom: r.bottom, right: r.right } : null);
    };
    measure();
    const timer = setInterval(measure, 250);
    window.addEventListener('resize', measure); window.addEventListener('scroll', measure, true);
    return () => { clearInterval(timer); window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true); };
  }, []);
  useLayoutEffect(() => {
    if (!box) { setPlace(null); return; }
    const height = card.current?.offsetHeight ?? 120;
    const placed = tourPlacement(box, { width: window.innerWidth, height: window.innerHeight }, height);
    setPlace(tutorial.side === 'above' ? { ...placed, top: Math.max(12, box.top - 12 - height) } : placed);
  }, [box?.top, box?.left, box?.width, box?.height, tutorial.side]); // eslint-disable-line react-hooks/exhaustive-deps
  const t = COPY[locale];
  return createPortal(<>
    {box && <div className="intro-ring" aria-hidden="true" data-calm={calmNow() ? '' : undefined}
      style={{ top: box.top - 6, left: box.left - 6, width: box.width + 12, height: box.height + 12 }}/>}
    <aside ref={card} className="intro-coach" role="note" aria-label={t.tryIt} data-feature={featureId}
      style={place ? { top: place.top, left: place.left, width: place.width } : { bottom: 12, left: 12, width: 'min(360px, calc(100vw - 24px))' }}>
      <p className="intro-coach-kicker">{t.tryIt}</p>
      <p className="intro-coach-say" aria-live="polite">{tutorial.say[locale]}</p>
      <button type="button" className="intro-skip" onClick={onSkip}>{t.skip}</button>
    </aside>
  </>, document.body);
}
