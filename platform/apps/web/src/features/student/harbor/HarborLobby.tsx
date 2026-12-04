// S1 Harbor Lobby (Owner #8674/#8735; target: Harbor round 2 #7055/#7064 and #7242 pictures 1/5/6; Director 01:15).
// The learner's own course islands on one sea with a Map/List switch, a story card for the chosen island (place →
// problem → result, then Start/Continue), and the gift row when real new rewards exist. Presentation only: lessons,
// access, progress and XP come from the course map; choosing an island never leaves the page.
import { Fragment, useEffect, useId, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight, Globe2, Map as MapIcon, Ship, Star } from 'lucide-react';
import type { StudentCopy } from '../../../i18n/student.en';
import { useAuth } from '../../auth/AuthProvider';
import { LearnerLink as Link } from '../LearnerLink';
import { mapLink, nextLesson, type CourseMap } from '../courseMap';
import { playerKind } from '../dock/model';
import { levelFor, XP_PER_LEVEL } from '../highlights';
import { HarborDispatch } from './HarborDispatch';
import { HarborSea, harborFleet, harborTall } from './HarborSea';
import { HARBOUR_STACKED, usePhone } from './usePhone';
import { useHarborScene, webglAvailable } from './useHarborScene';
import './harbor-lobby.css';

/** How long the boat sails to the island before the lesson opens (matches --duration-voyage in harbor-lobby.css). */
const SAIL_MS = 800;

export function HarborLobby({ map, classId, t, calm, lite = false, still = calm, xp = 0, newRewards = 0, sideQuests }: {
  map: CourseMap; classId: string; t: StudentCopy; calm: boolean; xp?: number; newRewards?: number; sideQuests: ReactNode;
  /** Lite: the approved pictures, no models. */
  lite?: boolean;
  /** Reduced motion: the 3D sea stays, still. */
  still?: boolean;
}) {
  const auth = useAuth(); const locale = auth.locale === 'th' ? 'th' : 'en';
  const headingId = useId(); const cardId = useId(); const giftId = useId(); const atlasId = useId();
  const phone = usePhone(HARBOUR_STACKED);
  const courseCount = map.courses.filter(course => map.lessons.some(lesson => lesson.courseId === course.id)).length;
  // Stacked with more than four courses: a taller two-column zig-zag (harborSlots), shared by the 3D and picture seas.
  const tall = harborTall(phone, courseCount);
  const fleet = useMemo(() => harborFleet(map.courses, map.modules, map.lessons, tall), [map, tall]);
  const home = fleet.find(item => item.course.id === nextLesson(map.lessons)?.courseId) ?? fleet[0];
  const [picked, setPicked] = useState<string>();
  const [view, setView] = useState<'map' | 'list'>('map');
  const chosen = fleet.find(item => item.course.id === picked) ?? home;
  // Owner #10147: Full draws the sea in WebGL (dock, boat, a GLB island per course, the route); Lite and no WebGL keep
  // the pictures; the island buttons stay in the DOM at the scene's projected anchors.
  const seaCourses = useMemo(() => fleet.map(item => ({ id: item.course.id, slug: item.course.slug })), [fleet]);
  const sea = useHarborScene({ lite, active: view === 'map', courses: seaCourses, selected: chosen?.course.id ?? '', still, tall });
  const choose = (id: string) => {
    if (sailing) return;
    setPicked(id);
    // On a phone the card sits above the sea (QA #9217): bring it back into view with the new course.
    if (typeof matchMedia === 'function' && matchMedia(HARBOUR_STACKED).matches)
      requestAnimationFrame(() => document.getElementById(cardId)?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }));
  };
  // Director 02:16: Start sails the boat along the chosen route, then opens the lesson; a second tap skips the voyage,
  // and calm motion opens it at once.
  const navigate = useNavigate();
  const [sailing, setSailing] = useState<string>();
  const voyage = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(voyage.current), []);
  const onStart = (href: string) => {
    if (calm) return false;
    if (sailing) { window.clearTimeout(voyage.current); navigate(sailing); return true; }
    setSailing(href);
    // The 3D boat sails the real route; the picture sea keeps its timed CSS voyage.
    if (sea.mode === 'ready' && chosen) void sea.sail(chosen.course.id).then(() => navigate(href));
    else voyage.current = window.setTimeout(() => navigate(href), SAIL_MS);
    return true;
  };
  const toIslands = (event: MouseEvent) => {
    event.preventDefault();
    document.getElementById(atlasId)?.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
    document.getElementById(headingId)?.focus({ preventScroll: true });
  };
  const className = map.classes.find(item => item.id === classId)?.name ?? map.classes[0]?.name;
  const level = levelFor(xp); const intoLevel = xp % XP_PER_LEVEL;

  const intro = <header className="harbor-intro">
    <div className="harbor-intro-copy">
      <h1>{t.harborTitle}</h1>
      <p>{t.harborSubtitle}</p>
    </div>
    <div className="harbor-intro-actions">
      <span className="harbor-level" aria-label={`${t.levelLabel(level)} · ${t.xpOf(intoLevel, XP_PER_LEVEL)}`}>
        <Star size={18} fill="currentColor" aria-hidden="true"/><b>{t.levelLabel(level)}</b><span aria-hidden="true">{t.xpOf(intoLevel, XP_PER_LEVEL)}</span>
      </span>
      <Link to="/learn/world" className="harbor-world" data-cue="select"><Globe2 size={18} aria-hidden="true"/>{t.myWorld}</Link>
      {sideQuests}
      {/* QA #9397: stacked, the card leads and the sea starts under the fold, so the title row offers the way to it. */}
      {phone && chosen && <a href={`#${atlasId}`} className="harbor-jump" aria-label={t.harborJumpLabel} data-cue="select" onClick={toIslands}>
        <MapIcon size={18} aria-hidden="true"/>{t.harborJump}</a>}
    </div>
  </header>;

  if (!chosen) return <div className="harbor" data-calm={calm || undefined}>{intro}<p className="harbor-empty">{t.noLessons}</p></div>;

  // Keyed siblings: crossing the phone breakpoint reorders them (DOM order = drawn order) without remounting the card,
  // so its focused Talk button and story beat stay (QA #9246).
  const atlas = <Fragment key="atlas">
      <HarborSea id={atlasId} headingId={headingId} cardId={cardId} fleet={fleet} chosen={chosen} onChoose={choose} view={view} onView={setView}
        sea={sea} tall={tall} sailing={!!sailing} t={t} locale={locale}
        footer={<Link to={mapLink(classId)} className="harbor-sail" data-cue="select"><MapIcon size={18} aria-hidden="true"/>{t.harborSail}<ArrowRight size={18} aria-hidden="true"/></Link>}/>
  </Fragment>;
  const card = <Fragment key="card">
      <HarborDispatch id={cardId} course={chosen.course} lessons={chosen.lessons} modules={map.modules} className={className}
        classId={classId} t={t} kind={playerKind(map, chosen.course.id)} locale={locale} onStart={onStart} scene={!lite && webglAvailable()} still={still} key={chosen.course.id}/>
  </Fragment>;
  return <div className="harbor" data-calm={calm || undefined}>
    {intro}
    <div className="harbor-voyage">
      {(phone ? [card, atlas] : [atlas, card])}
    </div>

    {newRewards > 0 && <section className="harbor-gift" aria-labelledby={giftId}>
      <span className="harbor-gift-art" aria-hidden="true"><Ship size={28}/></span>
      <div><h2 id={giftId}>{t.harborGiftTitle}</h2><p>{t.harborGiftLine(newRewards)}</p></div>
      <Link to="/learn/world" className="harbor-gift-open" data-cue="select">{t.harborGiftOpen}<ArrowRight size={18} aria-hidden="true"/></Link>
    </section>}
  </div>;
}
