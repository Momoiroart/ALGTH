// HKICO E4: the first-time tutorial card for the four non-course first meetings (outline §5). Same look and behaviour as
// the E3 course tour: skipable, one seen bit per learner and module, TH/EN copy from roadCutscene. The selector of each
// step is exposed as data so the wrapper can highlight the surface it explains; this card only shows the words.
import { useEffect, useMemo, useState } from 'react';
import { tourFor, tourSteps, ROAD_TOURS, type RoadTourModule } from './roadCutscene';
import type { RoadLocale } from './roadModel';
import './scholarsRoad.css';

const COPY = {
  skip: { en: 'Skip', th: 'ข้าม' },
  next: { en: 'Next', th: 'ต่อไป' },
  start: { en: 'Got it', th: 'เข้าใจแล้ว' },
};

export interface RoadTourCardProps {
  module: RoadTourModule;
  locale?: RoadLocale;
  learnerId?: string;
  /** Force-show for review/testing; the seen bit still governs the default. */
  open?: boolean;
  onClose?: () => void;
}

export function RoadTourCard({ module, locale = 'th', learnerId = '', open, onClose }: RoadTourCardProps) {
  const tour = useMemo(() => tourFor(module, (() => { try { return globalThis.localStorage ?? null; } catch { return null; } })()), [module]);
  const [step, setStep] = useState(() => (open ?? (learnerId ? !tour.seen(learnerId) : false)) ? 0 : -1);
  useEffect(() => {
    if (step === 0 && learnerId) tour.mark(learnerId);
  }, [step, learnerId, tour]);
  const steps = tourSteps(module, locale);
  const close = () => { setStep(-1); onClose?.(); };
  if (step < 0 || !steps[step]) return null;
  return (
    <aside className="road-tour" role="dialog" aria-label={ROAD_TOURS[module].copy[locale]}
      data-testid={`road-tour-${module}`} data-step={steps[step].key} data-target={steps[step].selector}>
      <p>{steps[step].copy}</p>
      <div className="road-tour-actions">
        <button type="button" className="road-tour-skip" onClick={close}>{COPY.skip[locale]}</button>
        <button type="button" className="road-tour-next" onClick={() => (step + 1 < steps.length ? setStep(step + 1) : close())}>
          {step + 1 < steps.length ? COPY.next[locale] : COPY.start[locale]}
        </button>
      </div>
    </aside>
  );
}
