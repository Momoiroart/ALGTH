// HKICO E3: the Scholar's Road page. Route map + first-time cutscene/tutorial + themed whole-paper review screen, one
// path (Scratch). Presentation only: opening a paper calls `onOpenPaper(slug)` and the caller keeps the existing
// class/course IDs; this component never fetches lesson content, never grades, and never writes platform progress.
import { useEffect, useMemo, useState } from 'react';
import { ROAD_COURSE_NAME, scholarRoad, sealUrl, type RoadCopy, type RoadLocale, type RoadStop } from './roadModel';
import { roadTour, roadTourSteps } from './roadCutscene';
import './scholarsRoad.css';

const COPY: Record<string, RoadCopy> = {
  begin: { en: 'Begin the road', th: 'เริ่มเดินทาง' },
  continue: { en: 'Continue the road', th: 'เดินทางต่อ' },
  review: { en: 'Review the whole paper', th: 'ตรวจข้อสอบทั้งชุด' },
  reviewTitle: { en: 'The road is walked', th: 'เดินครบเส้นทางแล้ว' },
  reviewBody: {
    en: 'Every gate on the road is done. Reopen any paper, or review the whole set again.',
    th: 'ผ่านครบทุกด่านแล้ว เปิดข้อสอบชุดใดกลับมาดูได้ หรือทบทวนทั้งชุดอีกครั้ง',
  },
  skip: { en: 'Skip', th: 'ข้าม' },
  next: { en: 'Next', th: 'ต่อไป' },
  done: { en: 'Done', th: 'ผ่านแล้ว' },
  open: { en: 'Open paper', th: 'เปิดข้อสอบ' },
  notScored: { en: 'Saved, not scored', th: 'บันทึกแล้ว ยังไม่คิดคะแนน' },
  savedSeal: { en: 'Answers saved', th: 'บันทึกคำตอบแล้ว' },
  passSeal: { en: 'Paper marked', th: 'ตรวจข้อสอบแล้ว' },
};

const say = (key: string, locale: RoadLocale) => COPY[key]![locale];
const tour = roadTour((() => { try { return globalThis.localStorage ?? null; } catch { return null; } })());

export interface ScholarsRoadProps {
  locale?: RoadLocale;
  learnerId?: string;
  /** Paper facts of the Scratch path only (slug, set, marked) — from the course map or the papers catalog. */
  papers: readonly { slug: string; set: number; marked: boolean }[];
  completed?: readonly string[];
  onOpenPaper?: (slug: string) => void;
  onClose?: () => void;
}

export function ScholarsRoad({ locale = 'th', learnerId = '', papers, completed = [], onOpenPaper, onClose }: ScholarsRoadProps) {
  const road = useMemo(() => scholarRoad(papers, completed), [papers, completed]);
  const [tourStep, setTourStep] = useState(() => (learnerId && !tour.seen(learnerId) ? 0 : -1));
  // The seen bit is written once the tour starts or is skipped, so a reload does not replay it.
  useEffect(() => {
    if (tourStep === 0 && learnerId) tour.mark(learnerId);
  }, [tourStep, learnerId]);
  const steps = roadTourSteps(locale);
  const open = (slug: string) => onOpenPaper?.(slug);

  return (
    <div className="scholars-road" data-locale={locale} data-testid="scholars-road">
      <header className="road-head">
        <button type="button" className="road-back" onClick={onClose} aria-label={locale === 'en' ? 'Back' : 'ย้อนกลับ'}>‹</button>
        <h1 className="road-title">{ROAD_COURSE_NAME[locale]}</h1>
        <p className="road-progress">{locale === 'en' ? `${road.done}/${road.stops.length} gates` : `ผ่านแล้ว ${road.done}/${road.stops.length} ด่าน`}</p>
      </header>

      <ol className="road-map" data-road="map" aria-label={say('reviewTitle', locale)}>
        {road.stops.map((stop, index) => <RoadGateCard key={stop.slug} stop={stop} index={index} locale={locale}
          onOpen={() => open(stop.slug)} />)}
      </ol>

      {road.complete ? (
        <section className="road-review" data-road="review" aria-live="polite">
          <img className="road-seal" src={sealUrl('pass', locale)} alt={say('passSeal', locale)} width={96} height={96} />
          <h2>{say('reviewTitle', locale)}</h2>
          <p>{say('reviewBody', locale)}</p>
          <button type="button" className="road-main" onClick={() => road.stops[road.stops.length - 1] && open(road.stops[road.stops.length - 1].slug)}>
            {say('review', locale)}
          </button>
        </section>
      ) : (
        road.stops[road.now] && (
          <button type="button" className="road-main" onClick={() => open(road.stops[road.now].slug)}>
            {road.done === 0 ? say('begin', locale) : say('continue', locale)} · {road.stops[road.now].title[locale]}
          </button>
        )
      )}

      {tourStep >= 0 && steps[tourStep] && (
        <aside className="road-tour" role="dialog" aria-label={ROAD_COURSE_NAME[locale]} data-testid="scholars-road-tour">
          <p>{steps[tourStep].copy}</p>
          <div className="road-tour-actions">
            <button type="button" className="road-tour-skip" onClick={() => setTourStep(-1)}>{say('skip', locale)}</button>
            <button type="button" className="road-tour-next" onClick={() => setTourStep(step => (step + 1 < steps.length ? step + 1 : -1))}>
              {tourStep + 1 < steps.length ? say('next', locale) : say('begin', locale)}
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}

function RoadGateCard({ stop, index, locale, onOpen }: { stop: RoadStop; index: number; locale: RoadLocale; onOpen: () => void }) {
  const label = locale === 'en' ? `Gate ${index + 1}: ${stop.title.en}` : `ด่านที่ ${index + 1}: ${stop.title.th}`;
  return (
    <li className={`road-gate road-${stop.state}${stop.special ? ' road-special' : ''}`}
      data-road={stop.special ? 'stop-special' : 'stop'} data-state={stop.state} data-slug={stop.slug}>
      <button type="button" className="road-gate-open" onClick={onOpen} aria-label={`${label} — ${say('open', locale)}`}>
        <span className="road-gate-lantern" aria-hidden="true" />
        <span className="road-gate-name">{stop.title[locale]}</span>
        <span className="road-gate-set">{locale === 'en' ? `SET ${stop.set}` : `ชุดที่ ${stop.set}`}</span>
        <span className="road-gate-ribbon">{stop.seal[locale]}</span>
        <span className="road-gate-state">{stop.state === 'done' ? say('done', locale) : stop.marked ? '' : say('notScored', locale)}</span>
        <img className="road-gate-seal" src={sealUrl(stop.state === 'done' && stop.marked ? 'pass' : 'saved', locale)}
          alt={stop.state === 'done' && stop.marked ? say('passSeal', locale) : say('savedSeal', locale)} width={40} height={40} loading="lazy" />
      </button>
    </li>
  );
}
