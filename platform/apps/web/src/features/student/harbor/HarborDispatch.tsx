// S1 Harbor story card (Harbor round 2 #7055/#7064, #7242 picture 2): the chosen course's place, its guide, the next
// lesson and its real progress. "Talk" walks place → problem → result; Start/Continue keeps the class. Shared by the
// Lobby harbour (/learn) and the 3D course selector (/learn/courses).
import { useEffect, useRef, useState } from 'react';
import type { BannerBeat, BannerScene, BannerState } from './bannerScene';
import type { CourseWallpaper, CourseWallpaperKey } from './courseWallpaper';
import type { CkOverlook } from './ckOverlook';
import { ckNextWorld } from './ckWorlds';
import { ArrowRight, Compass, Lock } from 'lucide-react';
import type { StudentCopy } from '../../../i18n/student.en';
import { RevisedFriendArt as FriendArt } from '../../auth/journey/RevisedFriendArt';
import { LearnerLink as Link } from '../LearnerLink';
import { countLessons, lessonLink, mapLink, nextLesson, type CourseMap, type MapLesson, type MapModule } from '../courseMapModel';
import { circuitCover, courseCoverArt } from '../assets/assetRegistry';
import lanternProp from '../players/knight/art/lantern.webp?url';
import lanternLit from './assets/art-007-fallback-lit.webp?url';
import campWide from './assets/art-014-camp-wide.webp?url';
import campMobile from './assets/art-014-camp-mobile.webp?url';
import { lessonScene } from './lessonScenes';
import { isDesertCourse } from '../chart/desertPlaces';
import { dockFriend } from '../dock/model';
import kitFace from '../players/knight/art/kit-face-ready.webp?url';
import pongFace from '../players/knight/art/pong-face-idle.webp?url';
// Mars A Basecamp handoff (Engineer2, manifest 6cbcc3a7…/53bb19ef…): the base surface half of the atlas, and the Rover.
import marsCover from './assets/mars-basecamp-cover.webp?url';
import marsRover from './assets/mars-rover-face.png?url';
import './harbor-lobby.css';
import './harbor-story.css';

type Guide = { name: { en: string; th: string }; face?: string; friend?: ReturnType<typeof dockFriend> };
export function guideFor(slug: string): Guide {
  if (slug === 'coding-knight') return { name: { en: 'Kit', th: 'คิต' }, face: kitFace };
  // Mars (A Basecamp, Owner-chosen direction): the Rover is the field guide (the pack's own sprite).
  if (slug === 'mars') return { name: { en: 'Rover', th: 'โรเวอร์' }, face: marsRover };
  if (isDesertCourse(slug)) return { name: { en: 'Pong', th: 'ป๋อง' }, face: pongFace };
  const friend = dockFriend(slug);
  return { name: friend === 'tumtum' ? { en: 'Tumtum', th: 'ตุ่มตุ่ม' } : friend === 'tao' ? { en: 'Tao', th: 'เต่า' } : { en: 'Wun', th: 'วุ้น' }, friend };
}
export function GuideFace({ guide }: { guide: Guide }) {
  return guide.face ? <img src={guide.face} alt="" width={64} height={64}/> : <FriendArt friend={guide.friend!}/>;
}

const BEATS = ['place', 'problem', 'result'] as const;
// Each still is the same scene and camera as Full, with exactly that many lanterns alight.
const campFrames = import.meta.glob<string>('./assets/camp-*.webp', { eager: true, query: '?url', import: 'default' });
/** Director r5: the Mars / HKICO wallpaper stills (same scene and camera as Full), wide and phone. */
const courseStills = import.meta.glob<string>('./assets/course-*.webp', { eager: true, query: '?url', import: 'default' });
/** Talk beat (place, problem, result) to the course wallpaper's lit status lights (none, one, all three). */
const talkLights = (beat: number) => beat >= 2 ? 3 : beat;
/** CK8 World 1 (Circuit Isle) has its own course cover (54dd2030), also when the next lesson is a legacy one. */
const CIRCUIT_ISLE_MODULE_ID = 'e1c80001-0000-4000-8000-000000000001';

export function HarborDispatch({ id, course, lessons, modules, className, classId, t, kind, locale: given, onStart, scene = false, still = false, lobbyStory = false, placeholder }: {
  id: string; course: CourseMap['courses'][number]; lessons: MapLesson[]; modules: MapModule[];
  className?: string; classId: string; t: StudentCopy; kind?: string; locale?: string;
  /** The harbour sails the boat before opening the lesson; return true to take over the navigation. */
  onStart?: (href: string) => boolean;
  /** Owner #10147: Full with WebGL draws the Coding Knight banner as a 3D camp that follows the story beats. */
  scene?: boolean;
  /** Reduced motion: the camp jumps to each beat's end state. */
  still?: boolean;
  /** The harbour's CK-l1 composition is confined to /learn. */
  lobbyStory?: boolean;
  /** Director #10620: the island picture the sea already loaded, shown until the card's own picture has loaded. */
  placeholder?: string;
}) {
  const locale = (given ?? 'en') === 'th' ? 'th' : 'en';
  const [beat, setBeat] = useState(0);
  const next = nextLesson(lessons); const counts = countLessons(lessons);
  // Director #10786 item 2: nothing open and nothing done yet means "not open yet", never "you finished".
  const noneOpen = !next && counts.completed === 0 && counts.locked > 0;
  // HARBOR-10328 (plan #10321 §6 CK-02..CK-05): only the exact lesson + version gets its layered scene; Talk then lights
  // its lanterns one per press instead of the place → problem → result beats. Lite, reduced motion or a failed scene
  // show the same end: every lantern lit, the route words and the lit picture.
  // Owner #11127 (concept A "The Overlook"): in the Lobby the Coding Knight card is Kit on the cliff over the eight
  // worlds in every state; Talk points to the next world. The lantern story stays on the course map's own card.
  const overlook = lobbyStory && course.slug === 'coding-knight';
  const story = overlook ? undefined : lessonScene(next);
  const revised = lobbyStory && !!story;
  const wallpaper = false;
  const camp = scene && course.slug === 'coding-knight' && !overlook;
  const overlookScene = overlook && scene && !still;
  const overlookStill = overlook ? courseStills['./assets/course-ck-overlook-wide.webp'] : undefined;
  const overlookMobile = overlook ? courseStills['./assets/course-ck-overlook-mobile.webp'] : undefined;
  const overlookTalked = useRef(false);
  const overlookPaper = useRef<CkOverlook | null>(null);
  const [overlookState, setOverlookState] = useState<BannerState>('loading');
  const nextWorld = overlook ? ckNextWorld(next, modules, course.id, !next && counts.total > 0 && counts.completed === counts.total) : 0;
  const nextWorldNow = useRef(nextWorld); nextWorldNow.current = nextWorld;
  useEffect(() => {
    if (!overlookScene) return;
    let cancelled = false; setOverlookState('loading');
    void import('./ckOverlook').then(({ mountCkOverlook }) => {
      if (cancelled || !bannerHost.current) return;
      overlookPaper.current = mountCkOverlook(bannerHost.current, { still: false }, { onState: next => { if (!cancelled) setOverlookState(next); } });
      if (overlookTalked.current) overlookPaper.current.talk(nextWorldNow.current);
    }).catch(() => { if (!cancelled) setOverlookState('fallback'); });
    return () => { cancelled = true; overlookPaper.current?.dispose(); overlookPaper.current = null; };
  }, [overlookScene]);
  // Director r5: Mars (A Basecamp) and HKICO (exam island) get the same living wallpaper in the Lobby; Lite, reduced
  // motion and a failed scene show the still pictures rendered from it.
  const courseKey: CourseWallpaperKey | undefined = !lobbyStory ? undefined
    : course.slug === 'mars' ? 'mars' : isDesertCourse(course.slug) ? 'hkico' : undefined;
  const courseStill = courseKey ? courseStills[`./assets/course-${courseKey}-wide.webp`] : undefined;
  const courseMobile = courseKey ? courseStills[`./assets/course-${courseKey}-mobile.webp`] : undefined;
  const courseScene = scene && !!courseKey && !still;
  const coursePaper = useRef<CourseWallpaper | null>(null);
  const [courseState, setCourseState] = useState<BannerState>('loading');
  useEffect(() => {
    if (!courseScene || !courseKey) return;
    let cancelled = false; setCourseState('loading');
    void import('./courseWallpaper').then(({ mountCourseWallpaper }) => {
      if (cancelled || !bannerHost.current) return;
      coursePaper.current = mountCourseWallpaper(bannerHost.current, courseKey, { still: false }, { onState: next => { if (!cancelled) setCourseState(next); } });
      if (beatNow.current > 0) coursePaper.current.talk(talkLights(beatNow.current));
    }).catch(() => { if (!cancelled) setCourseState('fallback'); });
    return () => { cancelled = true; coursePaper.current?.dispose(); coursePaper.current = null; };
  }, [courseScene, courseKey]);
  const [pressed, setPressed] = useState(0);
  const [renderedLit, setRenderedLit] = useState(0);
  const bannerHost = useRef<HTMLDivElement>(null), banner = useRef<BannerScene | null>(null);
  const [bannerState, setBannerState] = useState<BannerState>('loading');
  const staticStory = !!story && (!camp || still || bannerState === 'fallback');
  const lit = revised
    ? camp && bannerState === 'ready' ? renderedLit : pressed
    : story && staticStory ? story.lanternSteps : pressed;
  const beatNow = useRef(beat); beatNow.current = beat;
  const requested = revised ? pressed : lit;
  const litNow = useRef(requested); litNow.current = requested;
  useEffect(() => {
    if (!camp) return;
    let cancelled = false; setBannerState('loading');
    void import('./bannerScene').then(({ mountBanner }) => {
      if (cancelled || !bannerHost.current) return;
      const storyScene = wallpaper ? { key: 'ck-lantern' as const, lanternSteps: story?.lanternSteps ?? 4, composition: 'harbor' as const } : story;
      banner.current = mountBanner(
        bannerHost.current,
        { beat: beatNow.current as BannerBeat, still, scene: storyScene },
        {
          onState: next => { if (!cancelled) setBannerState(next); },
          onLit: count => { if (!cancelled && revised) setRenderedLit(count); },
        },
      );
      if (story && litNow.current > 0) banner.current.lightTo(litNow.current);
    }).catch(() => { if (!cancelled) setBannerState('fallback'); });
    return () => { cancelled = true; banner.current?.dispose(); banner.current = null; };
  }, [camp, still, story, revised, wallpaper]);
  useEffect(() => { banner.current?.setBeat(beat as BannerBeat); coursePaper.current?.talk(talkLights(beat)); }, [beat]);
  useEffect(() => { if (story && requested > 0) banner.current?.lightTo(requested); }, [story, requested]);
  const guide = guideFor(course.slug);
  const title = course.title[locale] || course.title.en || course.slug;
  // Only cut-out (alpha) props sit on the cover; the opaque waypoint discs showed a dark square (QA 9035). Coding Knight's
  // lantern is ART-007's own sprite; courses without a cut-out prop show the cover alone.
  const prop = next && course.slug === 'coding-knight' ? lanternProp : undefined;
  const render = isDesertCourse(course.slug);
  // Lite / no WebGL / reduced: the camp (ART-014 poster) with the lit lanterns standing on it as cut-outs.
  const cover = staticStory ? campWide
    : course.slug === 'mars' ? marsCover
    : course.slug === 'coding-knight' && modules.some(unit => unit.courseId === course.id && unit.id === CIRCUIT_ISLE_MODULE_ID)
      ? circuitCover : courseCoverArt(course.slug);
  const posterStep = !revised || camp && bannerState === 'ready' ? 0 : lit;
  const routeLit = !!story && lit >= story.lanternSteps;
  // Switching islands mounts a new card whose picture may still be downloading: until it has loaded (or the 3D camp is
  // ready), the island picture stands in so the banner is never an empty panel.
  const coverRef = useRef<HTMLImageElement>(null);
  const [coverLoaded, setCoverLoaded] = useState(false);
  useEffect(() => { if (coverRef.current?.complete && coverRef.current.naturalWidth > 0) setCoverLoaded(true); }, []);
  const standIn = !!placeholder && !coverLoaded && !(camp && bannerState === 'ready') && !(courseScene && courseState === 'ready') && !(overlookScene && overlookState === 'ready');
  const onCover = { ref: coverRef, onLoad: () => setCoverLoaded(true) };
  useEffect(() => {
    if (!revised || !staticStory || routeLit) return;
    const size = window.matchMedia?.('(max-width: 720px)').matches ? 'mobile' : 'wide';
    const nextFrame = new Image();
    nextFrame.src = campFrames[`./assets/camp-${size}-${posterStep + 1}.webp`]!;
  }, [revised, staticStory, routeLit, posterStep]);
  const [overlookSaid, setOverlookSaid] = useState(false);
  const line = overlook ? (overlookSaid ? t.harborOverlookTalk(t.harborOverlookWorld(nextWorld)) : noneOpen ? t.harborNoneOpenLine : t.harborOverlookLine)
    : noneOpen ? t.harborNoneOpenLine : story
    ? routeLit ? t.harborLanternRoute(story.lanternSteps)
      : lit > 0 ? (revised ? t.harborCampLit : t.harborLanternStep)(lit, story.lanternSteps)
      : revised ? t.harborCampPrompt : t.harborPlace(course.slug)
    : beat === 1 ? t.harborProblem(course.slug) : beat === 2 ? t.harborResult(course.slug) : t.harborPlace(course.slug);
  const talkStep = overlook
    ? () => { overlookTalked.current = true; setOverlookSaid(true); overlookPaper.current?.talk(nextWorldNow.current); }
    : story
    ? () => setPressed(current => Math.min(current + 1, story.lanternSteps))
    : () => setBeat(current => Math.min(current + 1, 2));
  // Director r5: Talk to Rover / the HKICO guide sits in the same dialogue row as Talk to Kit.
  const dialogue = revised || overlook || !!(courseKey && courseStill);
  const dialogueComplete = revised && routeLit;
  const talkLabel = dialogueComplete ? t.harborCampReady : t.harborTalk(guide.name[locale]);
  const talk = (
    <button type="button" className="harbor-talk" aria-label={talkLabel}
      aria-disabled={dialogueComplete || undefined} onClick={dialogueComplete ? undefined : talkStep}>
      <GuideFace guide={guide}/>
      <span aria-hidden="true">{talkLabel}</span>
    </button>
  );
  return <section className="harbor-dispatch" data-story={revised ? 'lanterns' : undefined} data-wallpaper={overlook ? 'ck-overlook' : wallpaper ? true : courseKey && courseStill ? courseKey : undefined} id={id} aria-labelledby={`${id}-title`} data-beat={story ? (routeLit ? 'result' : 'problem') : BEATS[beat]}
    data-course={course.slug} data-lanterns={story ? lit : undefined}>
    <div className="harbor-dispatch-art" aria-hidden="true" data-cover={render && !courseStill ? 'render' : 'scene'} data-scene={camp ? bannerState : courseScene ? courseState : overlookScene ? overlookState : undefined} data-talk={overlook && overlookSaid ? String(nextWorld) : undefined}>
      {standIn && <img className="harbor-cover-standin" src={placeholder} alt="" width={240} height={180} draggable={false}/>}
      {(camp || courseScene || overlookScene) && <div className="harbor-banner-scene" ref={bannerHost}/>}
      {overlook && overlookStill ? <picture>
        <source media="(max-width: 720px)" srcSet={overlookMobile}/>
        <img className="harbor-cover" src={overlookStill} alt="" width={860} height={400} draggable={false} {...onCover}/>
      </picture> : revised || wallpaper ? <picture>
        <source media="(max-width: 720px)" srcSet={campFrames[`./assets/camp-mobile-${posterStep}.webp`]}/>
        <img className="harbor-cover" src={campFrames[`./assets/camp-wide-${posterStep}.webp`]} alt=""
          width={860} height={400} draggable={false} {...onCover}/>
      </picture> : courseStill ? <picture>
        <source media="(max-width: 720px)" srcSet={courseMobile}/>
        <img className="harbor-cover" src={courseStill} alt="" width={860} height={400} draggable={false} {...onCover}/>
      </picture> : staticStory ? <picture>
        <source media="(max-width: 720px)" srcSet={campMobile}/>
        <img className="harbor-cover" src={cover} alt="" width={1280} height={768} draggable={false} {...onCover}/>
      </picture> : <img className="harbor-cover" src={cover} alt="" width={800} height={500} draggable={false} {...onCover}/>}
      {!revised && staticStory && story && <span className="harbor-lit-route">
        {Array.from({ length: story.lanternSteps }, (_, index) => <img key={index} className="harbor-lit-lantern" src={lanternLit} alt="" width={96} height={96} draggable={false}/>)}
      </span>}
      {prop && !overlook && !staticStory && !revised && !wallpaper && <img className="harbor-prop" src={prop} alt="" width={160} height={160} draggable={false}/>}
    </div>
    {!dialogue && talk}
    <div className="harbor-dispatch-body">
      <p className="harbor-course-line">{title}{className && <> <span aria-hidden="true">/</span> {className}</>}</p>
      <h2 id={`${id}-title`}>{next ? next.title[locale] || next.title.en || next.slug : noneOpen ? t.harborNoneOpen : t.allDone}</h2>
      {story && !revised && <p className="harbor-lantern-intro">{t.harborLanternIntro}</p>}
      {dialogue ? <div className="harbor-story-dialogue">
        {talk}
        <p className="harbor-guide" aria-live="polite">{line}</p>
      </div> : <p className="harbor-guide" aria-live="polite">{line}</p>}
      {story && !revised && <ol className="harbor-lanterns" aria-hidden="true">
        {Array.from({ length: story.lanternSteps }, (_, index) => <li key={index} data-lit={index < lit ? 'on' : 'off'}/>)}
      </ol>}
      <div className="harbor-progress">
        <strong>{t.lessonsDoneOf(counts.completed, counts.total)}</strong>
        <ol className="harbor-steps" aria-hidden="true">
          {lessons.map(lesson => <li key={lesson.id}
            data-state={lesson.state === 'completed' || lesson.state === 'mastered' ? 'done' : lesson.id === next?.id ? 'next' : 'ahead'}/>)}
        </ol>
      </div>
      {next
        ? <Link className="harbor-start" to={lessonLink(next.id, classId, next)} data-cue="select" lessonKind={kind}
          onClick={event => { if (onStart?.(lessonLink(next.id, classId, next))) event.preventDefault(); }}>
          <span>{next.state === 'current' ? t.continueQuest : t.startQuest}</span><ArrowRight size={20} aria-hidden="true"/></Link>
        : noneOpen
          ? <p className="harbor-start" data-locked="true" role="status"><Lock size={18} aria-hidden="true"/><span>{t.harborLocked}</span></p>
          : <Link className="harbor-start" to={mapLink(classId, '', course.id)} data-cue="select"><span>{t.chartOverview}</span><ArrowRight size={20} aria-hidden="true"/></Link>}
      <Link className="harbor-modules" to={mapLink(classId, '', course.id)} data-cue="select"><Compass size={16} aria-hidden="true"/>{t.harborModules}</Link>
    </div>
  </section>;
}
