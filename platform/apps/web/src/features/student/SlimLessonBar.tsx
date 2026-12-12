import { useLayoutEffect, useState, type ReactNode, type RefObject } from 'react';
import { ChevronLeft, CloudAlert, CloudCheck, CloudUpload } from 'lucide-react';
import { useLanguagePicker } from '../shell/TopbarSlot';
import { LessonSoundToggle } from '../shell/DevicePreferences';
import { TourHelp } from '../shell/PageTour';
import { LearnerLink } from './LearnerLink';
import './slim-lesson-bar.css';

type Position = { current: number; total: number; label?: string };
type Props = {
  back: string;
  exit: string;
  title: string;
  shortTitle?: string;
  label: string;
  locale: 'th' | 'en';
  steps: ReactNode;
  slot: HTMLElement | null;
  page: RefObject<HTMLDivElement | null>;
  state: 'saving' | 'saved' | 'error' | null;
  message: string;
  retry: ReactNode;
};

// A player owns the position. The slot reports only a one-based index and count,
// never a grade. Older trails expose the same information through aria-current.
function usePosition(slot: HTMLElement | null, page: Props['page']) {
  const [position, setPosition] = useState<Position | null>(null);
  useLayoutEffect(() => {
    const root = page.current;
    if (!root || !slot || typeof MutationObserver === 'undefined') return;
    const read = () => {
      const source = slot.querySelector<HTMLElement>('[data-lesson-current][data-lesson-total]');
      const trail = source ? null : root.querySelector('.ck-head .kit-trail, .mars-steps');
      // Watch only the trail when present. Blockly and the game board redraw independently.
      observer.disconnect();
      observer.observe(slot, { subtree: true, childList: true, attributeFilter: ['data-lesson-current', 'data-lesson-total', 'aria-label'] });
      if (!source && root.dataset.tourCourse !== 'trace') observer.observe(trail ?? root, { subtree: true, childList: true, attributeFilter: ['aria-current'] });
      const selected = trail?.querySelector('[aria-current=step]');
      // Mars' free-build activity follows the numbered missions and has its own label.
      const build = selected?.closest('[data-build]');
      const stops = Array.from(trail?.querySelectorAll(build
        ? '[data-build] button'
        : '.kit-trail-stop, li:not([data-build]) button') ?? []);
      const current = source ? Number(source.dataset.lessonCurrent) : stops.findIndex(s => s.getAttribute('aria-current') === 'step') + 1;
      const total = source ? Number(source.dataset.lessonTotal) : stops.length;
      const label = source?.getAttribute('aria-label') ?? selected?.getAttribute('aria-label') ?? selected?.textContent ?? undefined;
      const valid = Number.isSafeInteger(current) && Number.isSafeInteger(total) && current > 0 && current <= total;
      setPosition(old => !valid ? null : old?.current === current && old.total === total && old.label === label ? old : { current, total, label });
    };
    const observer = new MutationObserver(read);
    read();
    return () => observer.disconnect();
  }, [page, slot]);
  return position;
}

export function SlimLessonBar({ back, exit, title, shortTitle, label, locale, steps, slot, page, state, message, retry }: Props) {
  const language = useLanguagePicker();
  const position = usePosition(slot, page);
  const Icon = state === 'error' ? CloudAlert : state === 'saving' ? CloudUpload : CloudCheck;
  return <header className="slim-lesson-bar" aria-label={label} lang={locale}>
    <LearnerLink to={back} className="slim-back" aria-label={exit} title={exit}>
      <ChevronLeft aria-hidden="true" size={26} strokeWidth={2.5}/>
    </LearnerLink>
    <h1 title={title} aria-label={title}><span>{title}</span><span>{shortTitle ?? title}</span></h1>
    <div className="slim-waypoints">
      {position && <span className="slim-count" role="status" aria-label={position.label}>
        {position.total <= 24 && <span className="slim-dots" aria-hidden="true">
          {Array.from({ length: position.total }, (_, i) => <i key={i} data-now={i + 1 === position.current || undefined}/>)}
        </span>}
        <b dir="ltr">{position.current} / {position.total}</b>
      </span>}
      {steps}
    </div>
    <span className="slim-save" role="status" data-state={state ?? undefined} title={state ? message : undefined}>
      {state && <><Icon size={18} aria-hidden="true"/><span>{message}</span></>}
    </span>
    <div className="slim-tools">
      {state === 'error' && retry}
      <LessonSoundToggle/>
      {language && <div className="slim-language"><span aria-hidden="true">{locale.toUpperCase()}</span>{language}</div>}
      <TourHelp lesson/>
    </div>
  </header>;
}
