import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router';
import { suppliedScratchSlugs } from '@algorithmics/posn/catalog';
import { ArrowRight, ChevronLeft, Lock } from 'lucide-react';
import type { StudentCopy } from '../../../i18n/student.en';
import { RankBadge } from '../scholarsRoad/cultivation/RankBadge';
import type { Rank } from '../scholarsRoad/cultivation/rank';
import { LearnerLink } from '../LearnerLink';
import { mapLink } from '../courseMapModel';
import { done } from './atlasWorlds';
import { openStop, type Expansion, type ExpansionStop } from './expansion';
import { project, trail, type Box } from './expansionLayout';
import { atlasImage, markerFor } from './expansionArt';
import './expanded-atlas.css';
import { ImperialHall } from './ImperialHall';

type Props = {
  world: Expansion;
  stops: ExpansionStop[];
  locale: string;
  classId: string;
  t: StudentCopy;
  calm: boolean;
  kind?: string;
  rank?: Rank;
  suppliedCourseId?: string;
};

function rect([left, top, width, height]: Box): CSSProperties {
  return { position: 'absolute', left, top, width, height };
}

function useProjection(world: Expansion) {
  const ref = useRef<HTMLElement>(null);
  const [size, setSize] = useState(() => typeof window === 'undefined' ? [1440,828] : [window.innerWidth, window.innerHeight-72]);
  useEffect(() => {
    if (!ref.current || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width && height) setSize([width, height]);
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return { ref, ...project(world, Math.max(320,size[0]!), Math.max(568,size[1]!)) };
}

export function ExpandedAtlas({ world, stops, locale, classId, t, calm, kind, rank, suppliedCourseId }: Props) {
  const [params, setParams] = useSearchParams();
  const cardId = useId();
  const layout = useProjection(world);
  const { mode, camera } = layout;
  const lang = locale === 'th' ? 'th' : 'en';
  const text = (th: string, en: string) => lang === 'th' ? th : en;
  const isExam = world === 'hkico';
  const stopSlug = params.get('stop') ?? '';
  const atLantern = isExam && !!rank && suppliedScratchSlugs.has(stopSlug);
  const [focusStop, setFocusStop] = useState<string>();
  // Native dialog.close() first restores its opener. Move focus after the map
  // has committed the requested selection, even when revisiting the same pin.
  useLayoutEffect(() => {
    if (!focusStop || focusStop !== stopSlug) return;
    layout.ref.current?.querySelector<HTMLButtonElement>(
      atLantern ? '.hall-lantern[aria-current]' : '.exp-pin[aria-pressed=true]',
    )?.focus();
    setFocusStop(undefined);
  }, [focusStop, stopSlug, atLantern, layout.ref]);
  const selected = stops.find(s => s.lesson.slug === stopSlug)
    ?? stops.find(s => s.lesson.state === 'current') ?? stops.find(s => s.lesson.state === 'ready')
    ?? stops.find(s => done(s.lesson)) ?? stops[0];
  if (!selected) return <p role="status">{t.noLessons}</p>;
  const { lesson, paper } = selected;
  const href = openStop(selected, classId);
  const select = (slug: string, suppliedClass?: string) => {
    const query = new URLSearchParams(params);
    query.set('stop', slug);
    if (suppliedClass && !classId && suppliedScratchSlugs.has(slug)) query.set('scratchClass', suppliedClass);
    else query.delete('scratchClass');
    setParams(query, { replace: true, preventScrollReset: true });
  };
  function status(stop: ExpansionStop) {
    const { lesson: row, paper } = stop;
    if (paper) {
      if (!paper.marked) return text('ไม่คิดคะแนน', 'No score');
      return done(row) ? text('ทำแล้ว', 'Done') : text('เปิดได้', 'Available');
    }
    if (done(row)) return t.questStateDone;
    if (row.state === 'locked') return t.questStateLocked;
    return row.state === 'current' ? t.questStateCurrent : text('พร้อมเล่น', 'Ready');
  }
  const title = isExam ? text('เส้นทางสอบหลวง', 'Scholar’s Road') : 'Mars Academy';
  const mobileHall = isExam && rank && mode !== 'wide';
  const scratchClass = classId || (suppliedScratchSlugs.has(stopSlug) ? params.get('scratchClass') ?? '' : '');
  const back = atLantern && suppliedCourseId
    ? mapLink(scratchClass, '', suppliedCourseId) + '&stop=' + encodeURIComponent(stopSlug)
    : mapLink(classId, isExam ? '' : lesson.moduleId, lesson.courseId);
  const cardStyle = rect(layout.card);
  const actionStyle = rect(relativeCTA(layout.card, layout.cta));
  const backBox: Box = mobileHall ? [8, layout.back[1], mode === 'compact' ? 48 : 74, 48] : layout.back;
  const sub = mobileHall ? 'HKICO' : isExam ? text(`HKICO · ${stops.length} ชุด`, `HKICO · ${stops.length} sets`)
    : t.questModuleNumber(1) + ' · ' + t.questLessonsDone(stops.filter(s => done(s.lesson)).length, stops.length);
  const action = isExam ? text('เปิดชุดสอบ', 'Open paper')
    : done(lesson) ? t.actionReview : lesson.state === 'current' ? t.continueQuest : t.startQuest;

  return <section ref={layout.ref} className="lesson-atlas expanded-atlas" data-world={world} data-camera={mode}
    data-calm={calm || undefined} aria-labelledby={cardId + '-title'}>
    <img className="atlas-plate" src={atlasImage(world + '-plate-' + camera.width)} alt="" draggable={false}/>
    <header className="exp-key" data-ranked={isExam && rank ? '' : undefined} style={rect(layout.key)}>
      <h1 id={cardId + '-title'}>{title}</h1><p>{sub}</p>
      {isExam && rank && <RankBadge placement="header" rank={rank} locale={lang}/>}
    </header>
    <LearnerLink className="exp-back" aria-label={t.atlasBack} style={rect(backBox)} to={back} state={{ atlasLesson: lesson.id }} data-cue="select">
      <ChevronLeft size={18} aria-hidden="true"/>{mode === 'wide' ? t.atlasBack : mobileHall && mode === 'compact' ? null : t.atlasBackShort}
    </LearnerLink>
    <svg className="atlas-trails" viewBox={`0 0 ${camera.width} ${camera.height}`} preserveAspectRatio="none" aria-hidden="true">
      {stops.map((stop, i) => {
        if (stops[i+1]?.index !== stop.index+1) return null;
        const path = trail(world, camera, stop.index);
        return path && <g key={stop.lesson.slug} data-cleared={done(stop.lesson)}>
          <path d={path} className="atlas-bank"/><path d={path} className="atlas-line"/><path d={path} className="atlas-dashes"/>
        </g>;
      })}
    </svg>
    <ol className="exp-stops" aria-label={t.pathTitle}>
      {stops.map(stop => {
        const active = !atLantern && stop === selected;
        const { slug } = stop.lesson;
        const { hit, art, rise, pinH } = layout.points[stop.index]!;
        const { still, completed, Active } = markerFor(slug);
        const name = stop.name[lang];
        return <li key={slug} style={rect(hit)} data-stop={slug}>
          <button className="exp-pin" type="button" aria-controls={cardId} aria-pressed={active}
            aria-label={stop.title[lang] + ' · ' + status(stop)} data-cue="select" onClick={() => select(slug)}>
            <span className="exp-site" aria-hidden="true" style={{ width: art, top: rise }}>
              <img src={done(stop.lesson) && completed ? completed : still} alt="" width={240} height={260} draggable={false}/>
              {active && !calm && Active && <Active lesson={stop.lesson}/>}
            </span>
            <span className="exp-tag" data-done={done(stop.lesson)} data-paused={stop.paper?.marked === false} style={{ height: pinH }}>
              <span className="atlas-number">{stop.paper?.set ?? stop.index + 1}</span>
              <strong>{stop.paper && mode !== 'wide' ? name + ' ' + stop.paper.set : name}</strong>
              <span className="exp-state">{isExam && active && <span className="exp-choice" aria-hidden="true"/>}{status(stop)}</span>
            </span>
          </button>
        </li>;
      })}
    </ol>
    {isExam && rank && <ImperialHall key={JSON.stringify([rank.learner, scratchClass])}
      onLocate={(slug, group) => { setFocusStop(slug); select(slug, group); }}
      returned={stopSlug} cardId={cardId} cardStyle={cardStyle} actionStyle={actionStyle}
      stops={stops} classId={scratchClass} rank={rank} lang={lang} mode={mode}/>}
    {!atLantern && <section id={cardId} className="exp-card" style={cardStyle} aria-labelledby={cardId+'-name'}>
      <div aria-live="polite" aria-atomic="true">
        <p className="exp-status">{paper ? 'HKICO · ' + status(selected) : t.questLessonLine(selected.index+1, status(selected))}</p>
        <h2 id={cardId+'-name'}>{selected.title[lang]}</h2>
        {mode === 'wide' && <h3>{isExam ? text('ก่อนเริ่ม', 'Before you start') : t.questGoal}</h3>}
        <p className="exp-goal">{selected.goal[lang]}</p>
        {mode === 'wide' && <p className="exp-track">{paper ? text('เส้นทาง ' + selected.name.th, selected.name.en + ' path')
          : t.questModuleNumber(1) + ' · ' + text('บทที่ ', 'Lesson ') + (selected.index+1)}</p>}
      </div>
      {href ? <LearnerLink className="atlas-start" style={actionStyle}
        to={href} state={isExam && classId ? { atlasClass: classId } : undefined}
        data-cue="select" lessonKind={isExam ? undefined : kind}>
        {action}<ArrowRight size={18} aria-hidden="true"/>
      </LearnerLink> : <p className="atlas-locked" role="status" style={actionStyle}>
        <Lock size={16} aria-hidden="true"/>{isExam ? text('ห้องสอบยังไม่พร้อม', 'Exam room unavailable') : t.notOpen}
      </p>}
    </section>}
  </section>;
}

function relativeCTA(card: Box, [x,y,w,h]: Box): Box {
  return [x-card[0], y-card[1], w, h];
}
