import { useEffect, useId, useMemo, useState } from 'react';
import {
  GATE_ORDER, PATH_NAME, ROAD_COURSE_NAME, ROYAL_HALL, scholarRoads,
  type PathBest, type RoadLocale, type RoadPath, type RoadStop,
} from './roadModel';
import { roadTour, roadTourSteps } from './roadCutscene';
import { ScholarsRoadStage } from './ScholarsRoadStage';
import { RankBadge, RankGuide } from './cultivation/RankBadge';
import type { Rank } from './cultivation/rank';
import './scholarsRoad.css';

const tour = roadTour((() => { try { return globalThis.localStorage ?? null; } catch { return null; } })());

export interface ScholarsRoadProps {
  rank?: Rank;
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

export function ScholarsRoad({ locale = 'th', learnerId = '', rank, papers, completed = emptyCompleted, best = emptyBest, onOpenPaper, onClose, showStage = false }: ScholarsRoadProps) {
  const roads = useMemo(() => scholarRoads(papers, completed, best), [papers, completed, best]);
  const [path, setPath] = useState<RoadPath>(() => roads[0]?.path ?? 'scratch');
  const road = roads.find(each => each.path === path) ?? roads[0];
  const [tourStep, setTourStep] = useState(() => (learnerId && !tour.seen(learnerId) ? 0 : -1));
  // The seen bit is written once the tour starts or is skipped, so a reload does not replay it.
  useEffect(() => {
    if (tourStep === 0 && learnerId) tour.mark(learnerId);
  }, [tourStep, learnerId]);
  const steps = roadTourSteps(locale);
  const id = useId();
  const en = locale === 'en';
  const [preview, setPreview] = useState<string>();
  const active = road?.stops.find(stop => stop.slug === preview) ?? road?.stops[road.now] ?? road?.stops.at(-1);
  const bestScore = road?.hall.best;
  const select = (next: RoadPath) => { setPath(next); setPreview(undefined); };

  return (
    <div className="scholars-road" data-locale={locale} data-testid="scholars-road">
      <header className="road-head">
        <h1 className="road-title">{ROAD_COURSE_NAME[locale]}</h1>
        <button type="button" className="road-back" onClick={onClose}>{en ? 'Back' : 'กลับ'}</button>
      </header>
      {rank && rank.learner === learnerId && <RankBadge rank={rank} locale={locale} placement="hub"/>}
      <div className="road-paths" data-road="paths" role="tablist" aria-label={ROAD_COURSE_NAME[locale]}>
        {roads.map((each, i) => (
          <button key={each.path} type="button" role="tab" aria-selected={each === road}
            id={id + each.path} aria-controls={id} tabIndex={each === road ? 0 : -1}
            className="road-path" data-path={each.path} onClick={() => select(each.path)}
            onKeyDown={event => {
              const keys: Record<string, number> = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: roads.length - 1 };
              const next = keys[event.key];
              if (next === undefined) return;
              event.preventDefault();
              const target = roads[(next + roads.length) % roads.length].path;
              select(target);
              document.getElementById(id + target)?.focus();
            }}>
            {PATH_NAME[each.path]}
          </button>
        ))}
      </div>

      {road && active && <div className="road-layout" role="tabpanel" id={id} aria-labelledby={id + road.path}>
        <div className="road-visual">
          {showStage && <ScholarsRoadStage gates={GATE_ORDER} focus={GATE_ORDER.indexOf(active.gate)}
            locale={locale} title={active.title[locale]} intro={tourStep >= 0}/>}
          {tourStep >= 0 && steps[tourStep] && (
            <aside className="road-tour" aria-label={ROAD_COURSE_NAME[locale]} data-testid="scholars-road-tour">
              <p aria-live="polite">{steps[tourStep].copy}</p>
              <div className="road-tour-actions">
                <button type="button" className="road-tour-skip" onClick={() => setTourStep(-1)}>{en ? 'Skip' : 'ข้าม'}</button>
                <button type="button" className="road-tour-next" onClick={() => setTourStep(tourStep + 1 < steps.length ? tourStep + 1 : -1)}>
                  {tourStep + 1 < steps.length ? (en ? 'Next' : 'ถัดไป') : (en ? 'Choose a set' : 'เลือกชุดสอบ')}
                </button>
              </div>
            </aside>
          )}
        </div>
        <div className="road-list">
          <div className="road-list-head">
            <h2>{en ? 'Choose a set' : 'เลือกชุดสอบ'}</h2>
            <span>{en ? `${road.done} of ${road.total} done` : `ทำแล้ว ${road.done} จาก ${road.total} ชุด`}</span>
          </div>
          <ol className="road-map" data-road="map" aria-label={road.title[locale]}>
            {road.stops.map(stop => <RoadGateCard key={stop.slug} stop={stop} locale={locale}
              onPreview={() => setPreview(stop.slug)} onOpen={() => onOpenPaper?.(stop.slug)} />)}
          </ol>
          <section className="road-hall" data-road="hall" data-path={road.path} aria-label={ROYAL_HALL[locale]}>
            <h2>{ROYAL_HALL[locale]}</h2>
            {bestScore ? <p>{en ? 'Best on this path' : 'คะแนนดีที่สุดของเส้นทาง'} {bestScore.score}/{bestScore.total}</p>
              : <p>{road.done ? (en ? 'Open a set to see its record.' : 'เปิดดูข้อมูลในแต่ละชุด')
                : (en ? 'No result available' : 'ยังไม่มีข้อมูลผลสอบ')}</p>}
            {road.complete && <p data-road="review">{en ? 'Choose a set above to review it.' : 'เลือกชุดด้านบนเพื่อทบทวน'}</p>}
            {rank && rank.learner === learnerId && <RankGuide rank={rank} locale={locale}/>}
          </section>
        </div>
      </div>}
    </div>
  );
}

function RoadGateCard({ stop, locale, onOpen, onPreview }: {
  stop: RoadStop; locale: RoadLocale; onOpen: () => void; onPreview: () => void;
}) {
  const en = locale === 'en';
  const title = `${PATH_NAME[stop.path]} ${en ? 'Set' : 'ชุด'} ${stop.set}`;
  const action = stop.state === 'done' ? (en ? 'Review' : 'ทบทวน')
    : stop.state === 'now' ? (en ? 'Start' : 'เริ่ม') : (en ? 'Open' : 'เปิด');
  const detail = [stop.title[locale], stop.special && stop.seal[locale],
    !stop.marked && (en ? 'Not scored' : 'ไม่คิดคะแนน'),
    stop.state === 'done' && (en ? 'Completed' : 'ทำแล้ว')].filter(Boolean).join(' · ');
  return (
    <li className="road-gate" data-road={stop.special ? 'stop-special' : 'stop'} data-state={stop.state}
      data-slug={stop.slug} data-site={stop.gate} data-slot={stop.slot} data-seal={stop.sealKind}>
      <button type="button" className="road-gate-open" onFocus={onPreview} onMouseEnter={onPreview}
        onClick={onOpen} aria-label={`${title}, ${action}, ${detail}`}>
        <span><strong>{title}</strong><small>{detail}</small></span>
        <b>{action}</b>
      </button>
    </li>
  );
}
