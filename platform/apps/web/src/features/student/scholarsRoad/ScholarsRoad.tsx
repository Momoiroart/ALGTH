// HKICO E3+E4: the Scholar's Road page. Three language roads on one map (Scratch, Blockly, Python), each ending at the
// royal exam hall that sums the path's best score; route map + first-time cutscene/tutorial + themed whole-paper review
// screen. Presentation only: opening a paper calls `onOpenPaper(slug)` and the caller keeps the existing class/course
// IDs; this component never fetches lesson content, never grades, and never writes platform progress.
import { useEffect, useMemo, useState } from 'react';
import {
  PAUSED_SEAL, ROAD_COURSE_NAME, ROYAL_HALL, ROAD_PATH_TITLES, scholarRoads, sealUrl,
  type PathBest, type PathRoad, type RoadCopy, type RoadLocale, type RoadPath, type RoadStop,
} from './roadModel';
import { roadTour, roadTourSteps } from './roadCutscene';
import { ScholarsRoadStage } from './ScholarsRoadStage';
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
  hall: { en: 'Best on this path', th: 'คะแนนดีที่สุดของเส้นทาง' },
  noBest: { en: 'No score yet', th: 'ยังไม่มีคะแนน' },
};

const say = (key: string, locale: RoadLocale) => COPY[key]![locale];
const tour = roadTour((() => { try { return globalThis.localStorage ?? null; } catch { return null; } })());

export interface ScholarsRoadProps {
  locale?: RoadLocale;
  learnerId?: string;
  /** Paper facts from the course map or the papers catalog (all three languages); each path is built from its own slugs. */
  papers: readonly { slug: string; set: number; marked: boolean }[];
  completed?: readonly string[];
  /** Best score per path from the existing get_test_state; the hall shows it, this page never computes a score. */
  best?: PathBest;
  onOpenPaper?: (slug: string) => void;
  onClose?: () => void;
  showStage?: boolean;
}

const emptyCompleted: readonly string[] = [];
const emptyBest: PathBest = {};

export function ScholarsRoad({ locale = 'th', learnerId = '', papers, completed = emptyCompleted, best = emptyBest, onOpenPaper, onClose, showStage = false }: ScholarsRoadProps) {
  const roads = useMemo(() => scholarRoads(papers, completed, best), [papers, completed, best]);
  const [path, setPath] = useState<RoadPath>(() => roads[0]?.path ?? 'scratch');
  const road = roads.find(each => each.path === path) ?? roads[0];
  const [tourStep, setTourStep] = useState(() => (learnerId && !tour.seen(learnerId) ? 0 : -1));
  // The seen bit is written once the tour starts or is skipped, so a reload does not replay it.
  useEffect(() => {
    if (tourStep === 0 && learnerId) tour.mark(learnerId);
  }, [tourStep, learnerId]);
  const steps = roadTourSteps(locale);
  const gates = useMemo(() => road?.stops.map(stop => stop.gate) ?? [], [road]);
  const [preview, setPreview] = useState<number | null>(null);
  const focus = preview ?? Math.max(0, road?.now ?? 0);
  const open = (slug: string) => onOpenPaper?.(slug);

  return (
    <div className="scholars-road" data-locale={locale} data-testid="scholars-road">
      <header className="road-head">
        <button type="button" className="road-back" onClick={onClose} aria-label={locale === 'en' ? 'Back' : 'ย้อนกลับ'}>‹</button>
        <h1 className="road-title">{ROAD_COURSE_NAME[locale]}</h1>
        <p className="road-progress">{road ? (locale === 'en' ? `${road.done}/${road.total} gates on ${ROAD_PATH_TITLES[road.path][locale]}` : `ผ่านแล้ว ${road.done}/${road.total} ด่านบน${ROAD_PATH_TITLES[road.path][locale]}`) : ''}</p>
      </header>

      <div className="road-paths" data-road="paths" role="tablist" aria-label={ROAD_COURSE_NAME[locale]}>
        {roads.map(each => (
          <button key={each.path} type="button" role="tab" aria-selected={each.path === path}
            className={`road-path${each.path === path ? ' road-path-active' : ''}`} data-path={each.path}
            onClick={() => { setPath(each.path); setPreview(null); }}>
            {each.title[locale]}
            <span className="road-path-count">{each.done}/{each.total}</span>
          </button>
        ))}
      </div>

      {road && (
        <>
          {showStage && <ScholarsRoadStage key={road.path} gates={gates} focus={focus} locale={locale}
            title={road.stops[focus]?.title[locale]} intro={tourStep >= 0}/>}
          <ol className="road-map" data-road="map" aria-label={road.title[locale]}>
            {road.stops.map((stop, index) => <RoadGateCard key={stop.slug} stop={stop} index={index} locale={locale}
              onPreview={() => setPreview(index)} onOpen={() => open(stop.slug)} />)}
          </ol>

          <RoyalHall road={road} locale={locale} />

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
        </>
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

function RoyalHall({ road, locale }: { road: PathRoad; locale: RoadLocale }) {
  return (
    <section className="road-hall" data-road="hall" data-path={road.path} aria-label={ROYAL_HALL[locale]}>
      <span className="road-hall-lantern" aria-hidden="true" />
      <h2 className="road-hall-title">{ROYAL_HALL[locale]}</h2>
      <p className="road-hall-best">
        {road.hall.best ? `${say('hall', locale)}: ${road.hall.best.score}/${road.hall.best.total}` : say('noBest', locale)}
      </p>
      <img className="road-hall-seal" src={sealUrl(road.hall.seal, locale)} alt={road.hall.seal === 'pass' ? say('passSeal', locale) : say('savedSeal', locale)}
        width={56} height={56} loading="lazy" />
    </section>
  );
}

function RoadGateCard({ stop, index, locale, onOpen, onPreview }: { stop: RoadStop; index: number; locale: RoadLocale; onOpen: () => void; onPreview: () => void }) {
  const label = locale === 'en' ? `Gate ${index + 1}: ${stop.title.en}` : `ด่านที่ ${index + 1}: ${stop.title.th}`;
  const seal = stop.sealKind ?? (stop.state === 'done' && stop.marked ? 'pass' : 'saved');
  return (
    <li className={`road-gate road-${stop.state}${stop.special ? ' road-special' : ''}${seal === 'paused' ? ' road-paused' : ''}`}
      data-road={stop.special ? 'stop-special' : 'stop'} data-state={stop.state} data-slug={stop.slug} data-seal={seal}>
      <button type="button" className="road-gate-open" onFocus={onPreview} onMouseEnter={onPreview} onClick={onOpen} aria-label={`${label} — ${say('open', locale)}`}>
        <span className="road-gate-lantern" aria-hidden="true" />
        <span className="road-gate-name">{stop.title[locale]}</span>
        <span className="road-gate-set">{locale === 'en' ? `SET ${stop.set}` : `ชุดที่ ${stop.set}`}</span>
        <span className="road-gate-ribbon">{stop.seal[locale]}</span>
        <span className="road-gate-state">{stop.state === 'done' ? say('done', locale) : stop.marked ? '' : say('notScored', locale)}</span>
        <img className={`road-gate-seal${seal === 'paused' ? ' road-seal-paused' : ''}`} src={sealUrl(seal, locale)}
          alt={seal === 'pass' ? say('passSeal', locale) : seal === 'paused' ? PAUSED_SEAL[locale] : say('savedSeal', locale)}
          width={40} height={40} loading="lazy" />
      </button>
    </li>
  );
}
