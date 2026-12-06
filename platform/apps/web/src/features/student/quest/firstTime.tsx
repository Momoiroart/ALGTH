// Owner #11777 ("อยากให้มี Cutscene และ Tutorial ทุกครั้งที่เริ่มต้น ฟีเจอร์ใหม่ๆ"): the first time a learner meets a new
// feature it opens with a short cutscene (one picture a beat, at most 3 s each, Skip and Esc) and then a hands-on
// tutorial that points at the real control and waits until the learner has used it. Seen once per account and device.
//
// Interim copy of ALGTH-Game-Engineer's shared intro (features/student/intro/, branch game-engineer/ck-l1-camp, not yet
// committed): the same storage key, feature ids and API, so moving to the shared one is an import change.
//   key   algth.intro.v1.<studentUserId>.<featureId>   value '1' = seen (no DB; unreadable storage counts as seen)
//   ids   <course|shared>.<feature>, e.g. quest.course-switcher, quest.scroll, quest.talk
// Reduced motion keeps the cutscene, as still pictures that wait for Next (never skipped for the learner).
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import './first-time.css';

export type IntroText = { th: string; en: string };
export type CutsceneBeat = { art?: string; caption: IntroText };
export type Tutorial = { target: string; say: IntroText; done: boolean };

export const introKey = (learner: string, feature: string) => `algth.intro.v1.${learner}.${feature}`;
export const CUTSCENE_BEAT_MS = 3000;

function storage(): Pick<Storage, 'getItem' | 'setItem'> | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}
/** Seen once per learner and feature on this device. A storage that cannot be read counts as seen (never every visit). */
export function readSeen(learner: string, feature: string) {
  if (!learner) return true;
  try { const store = storage(); return !store || store.getItem(introKey(learner, feature)) === '1'; } catch { return true; }
}
export function writeSeen(learner: string, feature: string) {
  if (!learner) return;
  try { storage()?.setItem(introKey(learner, feature), '1'); } catch { /* seen for this visit only */ }
}

export function useFirstTime(learner: string, feature: string) {
  const [seen, setSeen] = useState(() => readSeen(learner, feature));
  useEffect(() => { setSeen(readSeen(learner, feature)); }, [learner, feature]);
  const markSeen = useCallback(() => { writeSeen(learner, feature); setSeen(true); }, [learner, feature]);
  return { seen, markSeen };
}

type Phase = 'cutscene' | 'tutorial' | 'done';

/** A short cutscene, then the tutorial that points at the real control until the learner has used it. */
export function FeatureIntro({ learner, featureId, cutscene, tutorial, locale, calm, labels, onFinish }: {
  learner: string; featureId: string; cutscene: CutsceneBeat[]; tutorial?: Tutorial; locale: string; calm: boolean;
  labels: { skip: string; next: string; gotIt: string; step: (n: number, total: number) => string };
  onFinish?: () => void;
}) {
  const { seen, markSeen } = useFirstTime(learner, featureId);
  const lang = locale === 'th' ? 'th' : 'en';
  const [phase, setPhase] = useState<Phase>(cutscene.length ? 'cutscene' : 'tutorial');
  const [beat, setBeat] = useState(0);
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const before = useRef<HTMLElement | null>(null);

  const finish = useCallback(() => { markSeen(); setPhase('done'); onFinish?.(); }, [markSeen, onFinish]);
  const toTutorial = useCallback(() => {
    if (tutorial) setPhase('tutorial'); else finish();
    before.current?.focus?.({ preventScroll: true });
  }, [tutorial, finish]);
  const next = useCallback(() => { if (beat + 1 < cutscene.length) setBeat(beat + 1); else toTutorial(); }, [beat, cutscene.length, toTutorial]);

  // The cutscene plays on its own (3 s a beat); with reduced motion each picture waits for Next.
  useEffect(() => {
    if (seen || phase !== 'cutscene' || calm) return;
    const timer = window.setTimeout(next, CUTSCENE_BEAT_MS);
    return () => window.clearTimeout(timer);
  }, [seen, phase, calm, next]);
  useLayoutEffect(() => {
    if (seen || phase !== 'cutscene') return;
    before.current ??= document.activeElement as HTMLElement | null;
    dialog.current?.querySelector<HTMLButtonElement>('.intro-next')?.focus({ preventScroll: true });
  }, [seen, phase, beat]);
  useEffect(() => {
    if (seen || phase !== 'cutscene') return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); toTutorial(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [seen, phase, toTutorial]);
  // The tutorial ends when the learner has really used the control.
  useEffect(() => { if (!seen && phase === 'tutorial' && tutorial?.done) finish(); }, [seen, phase, tutorial?.done, finish]);

  if (seen || phase === 'done') return null;
  if (phase === 'cutscene') {
    const shot = cutscene[beat]!;
    return <div className="intro-cutscene" role="dialog" aria-modal="true" aria-labelledby={titleId} data-feature={featureId} data-calm={calm || undefined} ref={dialog}>
      <div className="intro-frame" key={beat}>
        {shot.art && <img className="intro-art" src={shot.art} alt="" draggable={false}/>}
        <p className="intro-caption" id={titleId} aria-live="polite">{shot.caption[lang]}</p>
        <div className="intro-actions">
          <span className="intro-step">{labels.step(beat + 1, cutscene.length)}</span>
          <button type="button" className="intro-skip" onClick={toTutorial}><X size={16} aria-hidden="true"/>{labels.skip}</button>
          <button type="button" className="intro-next" onClick={next}>{beat + 1 < cutscene.length ? labels.next : labels.gotIt}</button>
        </div>
        {!calm && <span className="intro-timer" aria-hidden="true" style={{ animationDuration: `${CUTSCENE_BEAT_MS}ms` }}/>}
      </div>
    </div>;
  }
  return tutorial ? <TutorialPointer target={tutorial.target} say={tutorial.say[lang]} gotIt={labels.gotIt} onClose={finish}/> : null;
}

/** A note beside the real control with a ring around it; the control stays usable (nothing covers the page). */
function TutorialPointer({ target, say, gotIt, onClose }: { target: string; say: string; gotIt: string; onClose: () => void }) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  useLayoutEffect(() => {
    const place = () => { const node = document.querySelector(target); setRect(node ? node.getBoundingClientRect() : null); };
    place();
    window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
    const node = document.querySelector(target); node?.setAttribute('data-intro-target', '');
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); node?.removeAttribute('data-intro-target'); };
  }, [target]);
  if (!rect) return null;
  const below = rect.bottom + 12 + 120 < window.innerHeight;
  const style = { top: below ? rect.bottom + 12 : Math.max(8, rect.top - 12), left: Math.max(8, Math.min(rect.left, window.innerWidth - 328)), transform: below ? undefined : 'translateY(-100%)' };
  return <div className="intro-tip" role="status" style={style} data-below={below || undefined}>
    <p>{say}</p>
    <button type="button" onClick={onClose}>{gotIt}</button>
  </div>;
}
