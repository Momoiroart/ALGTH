import { useId, useRef, useState } from 'react';
import { ArrowRight, Check, Map as MapIcon } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router';
import type { MapLesson } from '../courseMapModel';
import { done } from '../atlas/atlasWorlds';
import { markerFor } from '../atlas/expansionArt';
import { hkicoAtlasLink } from '../atlas/HkicoAtlasRedirect';
import { openStop, paperStops, paperTracks, type ExpansionStop } from '../atlas/expansion';
import type { StudentCopy } from '../../../i18n/student.en';
import { usePhone } from '../harbor/usePhone';
import { QUEST_BANNER_LAYER_SETS } from './bannerLayerSets';
import { QuestBannerLayers } from './QuestBannerLayers';
import './quest-picker.css';

function ScholarBanner({ to, locale, t, calm }: {
  to: string; locale: string; t: StudentCopy; calm: boolean;
}) {
  const id = useId();
  const compact = usePhone();
  const [lit, setLit] = useState(false);
  const th = locale === 'th';
  const art = QUEST_BANNER_LAYER_SETS.hkico;
  const line = lit ? (th ? 'หอสอบเปิดไฟแล้ว' : 'The hall lights up.')
    : (th ? 'ข้ามสะพานไปยังหอสอบ' : 'Cross the bridge to the exam hall.');
  return <section className="quest-banner" aria-labelledby={id} data-wallpaper="hkico" data-motion-pack=""
    data-layers="true" data-scene="layers" data-beat={lit ? 'result' : 'place'}>
    <QuestBannerLayers art={art} alt={art.alt} locale={locale} calm={calm}
      trigger={{ label: th ? 'สำรวจหอสอบ' : 'Explore the exam hall', onTalk: () => setLit(value => !value) }}/>
    <div className="quest-banner-copy">
      <h2 id={id}>{compact ? (th ? 'เส้นทางสอบหลวง' : "Scholar's Road") : t.questScholarRoad}</h2>
      <p className="quest-banner-line" aria-live="polite">{line}</p>
      <span className="quest-banner-progress">{compact ? 'HKICO' : 'Scratch · Blockly · Python'}</span>
      <Link className="quest-map" to={to} data-cue="select">
        <MapIcon size={18} aria-hidden="true"/>{compact ? t.questMapShort : t.questMap}
      </Link>
    </div>
  </section>;
}

// Only the organization-wide papers eligible for the painted map can appear here.
export function ScholarPicker({ lessons, classId, locale, t, calm, stacked }: {
  lessons: MapLesson[]; classId: string; locale: 'th' | 'en'; t: StudentCopy; calm: boolean; stacked: boolean;
}) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const cardId = useId();
  const detail = useRef<HTMLElement>(null);
  const stops = paperStops(lessons);
  const selected = stops.find(s => s.lesson.slug === params.get('stop'))
    ?? stops.find(s => s.lesson.id === location.state?.atlasLesson)
    ?? stops.find(s => s.lesson.state === 'current') ?? stops.find(s => s.lesson.state === 'ready') ?? stops[0];
  if (!selected) return <p role="status">{t.noLessons}</p>;
  const th = locale === 'th';
  const status = (s: ExpansionStop) => !s.paper?.marked ? (th ? 'ไม่คิดคะแนน' : 'No score')
    : done(s.lesson) ? (th ? 'ทำแล้ว' : 'Done') : (th ? 'เปิดได้' : 'Available');
  function choose(slug: string) {
    const query = new URLSearchParams(params);
    query.set('stop', slug);
    setParams(query, { replace: true, preventScrollReset: true });
    if (stacked) {
      detail.current?.focus({ preventScroll: true });
      detail.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }
  const list = <section className="quest-list scholar-sets" aria-labelledby={cardId + '-list'}>
    <h2 className="quest-section-title" id={cardId + '-list'}>{th ? 'เลือกชุดสอบ' : 'Choose a paper'}</h2>
    {paperTracks.map(track => {
      const group = stops.filter(s => s.paper?.language === track.language);
      if (!group.length) return null;
      return <div key={track.language}>
        <h3>{track.title}</h3>
        <ol aria-label={track.title}>
          {group.map(s => {
            const active = s === selected;
            return <li key={s.lesson.slug}>
              <button type="button" className="quest-list-item" aria-pressed={active} aria-controls={cardId}
                aria-label={s.title[locale] + ' · ' + status(s)} onClick={() => choose(s.lesson.slug)}>
                <strong>{active && <Check size={14} aria-hidden="true"/>}{th ? 'ชุดที่ ' : 'Set '}{s.paper!.set}</strong>
                <small className="quest-list-state">{status(s)}</small>
              </button>
            </li>;
          })}
        </ol>
      </div>;
    })}
  </section>;
  const href = openStop(selected, classId);
  const card = <section ref={detail} className="quest-card" id={cardId} tabIndex={-1} data-scroll=""
    aria-labelledby={cardId + '-title'}>
    <div className="quest-card-body">
      <p className="quest-card-line">HKICO · {status(selected)}</p>
      <h2 id={cardId + '-title'} aria-live="polite">{selected.title[locale]}</h2>
      {href ? <Link className="quest-start" to={href} data-cue="select">
        {th ? 'เปิดชุดสอบ' : 'Open paper'}<ArrowRight size={20} aria-hidden="true"/>
      </Link> : <p className="quest-locked">{th ? 'ห้องสอบยังไม่พร้อม' : 'Exam room unavailable'}</p>}
      <h3>{th ? 'ก่อนเริ่ม' : 'Before you start'}</h3>
      <p>{selected.goal[locale]}</p>
    </div>
    {!stacked && <figure className="quest-card-art" aria-hidden="true">
      <img src={markerFor(selected.lesson.slug).still} width={240} height={260} alt=""/>
    </figure>}
  </section>;
  return <>
    <div className="quest-stage">
      <ScholarBanner to={hkicoAtlasLink(classId, selected.lesson.slug)} locale={locale} t={t} calm={calm}/>
      {!stacked && list}
      {card}
    </div>
    {stacked && list}
  </>;
}
