import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, Lock, Map as MapIcon } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { atlasFor } from '../atlas/atlasWorlds';
import { SUPPLIED_SCRATCH_COURSE } from '@algorithmics/posn/catalog';
import { hkicoAtlasLink } from '../atlas/HkicoAtlasRedirect';
import { scratchLanterns } from '../atlas/hallRecords';
import { expansionFor, paperStops, paperTracks } from '../atlas/expansion';
import type { StudentCopy } from '../../../i18n/student.en';
import { LearnerLink as Link } from '../LearnerLink';
import { countLessons, mapLink, nextLesson, type CourseMap, type MapLesson, type MapModule } from '../courseMapModel';
import { islandPicture, knightWorld, knightWorldTitle, moduleNarrativeKey } from '../assets/assetRegistry';
import guardianArt from '../players/knight/art/quest-prop-guardian.webp?url';
import babyDragonArt from '../players/knight/art/quest-prop-baby-dragon.webp?url';
import { guideFor } from '../harbor/HarborDispatch';
import { usePhone } from '../harbor/usePhone';
import type { BannerState } from '../harbor/bannerScene';
import { CourseCards, courseCardArt, useChoiceRail } from './CourseCards';
import { FeatureIntro, useFirstTime } from '../intro/FeatureIntro';
import type { ModuleWallpaper, ModuleWallpaperKey } from './moduleWallpaper';
import { ScholarBanner } from './ScholarBanner';
import { MarsQuestStation } from '../players/mars/MarsQuestStation';
import { marsQuestPreview } from '../players/mars/marsQuestPreview';
import { QuestBannerLayers } from './QuestBannerLayers';
import { bannerLayerSet, QUEST_BANNER_LAYER_SETS, type BannerLayerSets, type QuestWallpaperKey } from './bannerLayerSets';
import './quest-picker.css';

const BEATS = ['place', 'problem', 'result'] as const;
const PROPS = { guardian: guardianArt, babyDragon: babyDragonArt } as const;
/** The module banner shows the course's own cut-out island (sea-map-r1), never a framed render. */
function bannerIsland(slug: string) {
  if (slug === 'coding-knight') return islandPicture('knight');
  if (slug === 'luau' || slug.startsWith('luau')) return islandPicture('train');
  if (/posn|fastx|python/.test(slug)) return islandPicture('garden');
  return islandPicture('meadow');
}
// Resolve the product slot separately from the two legacy WebGL scenes.
export function moduleWallpaperKey(moduleId: string, slugs: readonly string[]): QuestWallpaperKey | undefined {
  if (moduleId === 'ck-m1' || moduleId === 'ck-m2') return moduleId;
  if (moduleId === 'mars-m1' || (slugs.length && slugs.every(slug => /^mars-m1l[1-5]$/.test(slug)))) return 'mars-m1';
  if (/^hkico(?:-|$)/.test(moduleId) || (slugs.length && slugs.every(slug => slug.startsWith('hkico-')))) return 'hkico';
  const world = knightWorld(moduleId, slugs);
  return world?.narrativeKey === 'knight' ? 'ck-m1' : world?.narrativeKey === 'knightFrost' ? 'ck-m2' : undefined;
}
/** The module's guest by Talk: M1 the stone guardian (with a crab), M2 the baby dragon. */
const GUEST_ART: Record<ModuleWallpaperKey, keyof typeof PROPS> = { 'ck-m1': 'guardian', 'ck-m2': 'babyDragon' };
const stills = import.meta.glob<string>('./assets/module-*.webp', { eager: true, query: '?url', import: 'default' });
type Course = CourseMap['courses'][number];

export function QuestPicker({ map, course, modules, lessons, classId, locale, t, unit = '', calm, still = calm, scene = false, bannerLayerSets = QUEST_BANNER_LAYER_SETS, scopedCourses = map.courses, onClass }: {
  map: CourseMap; course: Course; modules: MapModule[]; lessons: MapLesson[]; classId: string; locale: string; t: StudentCopy;
  unit?: string;
  /** Lite or reduced motion: no transitions on the page. */
  calm: boolean;
  /** Reduced motion: the banner shows its still picture of the same scene (also Lite and no WebGL through `scene`). */
  still?: boolean;
  /** Lazy capability test for legacy 3D. Motion packs never call it. */
  scene?: boolean | (() => boolean);
  kind?: string;
  /** Item 2 slot: the module's layered banner art (bg/mid/char/fg + still + TH/EN alt) keyed by module, defaulting to
   *  the approved product map. Tests inject synthetic fixtures here. */
  bannerLayerSets?: BannerLayerSets;
  scopedCourses?: CourseMap['courses'];
  /** With more than one class, the class choice sits in the header beside the course (one row on phones). */
  onClass?: (id: string) => void;
}) {
  const lang = locale === 'th' ? 'th' : 'en';
  const navigate = useNavigate();
  const listId = useId(); const cardId = useId(); const bannerId = useId(); const coursesId = useId();
  const location = useLocation();
  const official = expansionFor(course, '') === 'hkico';
  const supplied = course.slug === SUPPLIED_SCRATCH_COURSE;
  const exam = official || supplied;
  // Only expose papers validated for the map. Separate class lanterns never inflate the 9-paper route.
  const rows = useMemo(() => {
    if (official) return paperStops(map.lessons).map(stop => stop.lesson);
    if (!supplied) return lessons;
    const available = scratchLanterns(map, classId).filter(item => item.classes.length);
    return lessons.filter(row => available.some(({ paper }) => paper.lessonId === row.id && paper.slug === row.slug));
  }, [official, supplied, lessons, map, classId]);
  const byModule = (id: string) => rows.filter(lesson => lesson.moduleId === id).sort((a, b) => a.sortOrder - b.sortOrder);
  const own = modules.filter(module => module.courseId === course.id && byModule(module.id).length)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const stop = new URLSearchParams(location.search).get('stop');
  const returned = rows.find(row => row.slug === stop) ?? rows.find(row => row.id === location.state?.atlasLesson);
  const preferred = unit || returned?.moduleId || nextLesson(rows)?.moduleId;
  const current = own.find(module => module.id === preferred) ?? own[0];
  const quests = current ? byModule(current.id) : [];
  const chosen = quests.find(quest => quest.id === returned?.id) ?? nextLesson(quests) ?? quests[0];
  const [beat, setBeat] = useState(0);
  const [unrolled, setUnrolled] = useState(0);
  // First-time tutorials end when the learner has really used the control.
  const [triedScroll, setTriedScroll] = useState(false);
  const [triedTalk, setTriedTalk] = useState(false);
  const [triedCourses, setTriedCourses] = useState(false);
  // One intro at a time: a later one holds while an earlier one is still to be seen on this visit.
  const [introStep, setIntroStep] = useState(0);
  const scrollSeen = useFirstTime('quest.scroll').seen, talkSeen = useFirstTime('quest.talk').seen;
  // With no class in the URL, the one class that teaches this course still names it (mock: "Coding Knight / Class A").
  const teaching = map.classes.filter(item => item.courseIds.includes(course.id));
  const className = map.classes.find(item => item.id === classId)?.name ?? (teaching.length === 1 ? teaching[0]!.name : undefined);
  const title = (value: Record<string, string>) => value[lang] || value.en || '';
  const slugs = (id: string) => byModule(id).map(lesson => lesson.slug);
  const compactIntro = usePhone('(max-width: 720px)');
  const moduleTitle = (module: MapModule) => {
    if (supplied) return lang === 'th' ? 'Scratch ชุดพิเศษ' : 'Special Scratch sets';
    if (official) return paperTracks.find(track => track.moduleId === module.id)?.title ?? title(module.title);
    const key = moduleWallpaperKey(module.id, slugs(module.id));
    if (compactIntro && (key === 'ck-m1' || key === 'ck-m2')) return t.questWorlds[key].name;
    return knightWorldTitle(module.id, slugs(module.id), t) ?? title(module.title);
  };
  const rail = useChoiceRail<HTMLOListElement>(current?.id, own.length, lang);
  const withModule = (id: string) => mapLink(classId, id, course.id);
  const chooseModule = (id: string) => {
    setTriedScroll(true);
    if (id === current?.id) return;
    setUnrolled(value => value + 1);
    setBeat(0);
    navigate(withModule(id), { replace: true, preventScrollReset: true });
  };
  const guide = guideFor(course.slug);
  const slot = current ? moduleWallpaperKey(current.id, slugs(current.id)) : undefined;
  const wallKey = slot === 'ck-m1' || slot === 'ck-m2' ? slot : undefined;
  const layerSet = bannerLayerSet(slot, bannerLayerSets);
  const wallpaper = layerSet ? slot : wallKey;
  const station = current && wallpaper === 'mars-m1' && layerSet?.motion
    ? marsQuestPreview({ course, unit: current.id, quests, chosenId: chosen?.id, classId })
    : undefined;
  // Reset both the clue and the keyed layer timer if the lesson changes mid-signal.
  useLayoutEffect(() => { setBeat(0); }, [station?.slug]);
  // A capability probe itself creates a WebGL context. Only ask for it on the legacy scene path.
  const live = !!wallKey && !layerSet?.motion && !still && !calm && (typeof scene === 'function' ? scene() : scene);
  const host = useRef<HTMLDivElement>(null);
  const paper = useRef<ModuleWallpaper | null>(null);
  const beatNow = useRef(beat); beatNow.current = beat;
  const [sceneState, setSceneState] = useState<BannerState>('loading');
  // Director d4bccf61: over an accepted layer set the scene draws only Kit + guest (cast only) on a transparent canvas, in
  // the layers' char slot; without one it draws the whole module world as before.
  const castOnly = !!layerSet;
  useEffect(() => {
    if (!live || !wallKey) return;
    let cancelled = false;
    setSceneState('loading');
    void import('./moduleWallpaper').then(({ mountModuleWallpaper }) => {
      if (cancelled || !host.current) return;
      paper.current = mountModuleWallpaper(host.current, wallKey, { still: false, beat: beatNow.current, castOnly }, { onState: next => { if (!cancelled) setSceneState(next); } });
    }).catch(() => { if (!cancelled) setSceneState('fallback'); });
    return () => { cancelled = true; paper.current?.dispose(); paper.current = null; };
  }, [live, wallKey, castOnly]);
  useEffect(() => { paper.current?.talk(beat); }, [beat]);

  const world = wallKey && t.questWorlds[wallKey];
  const story = (t.moduleStories as Record<string, { title: string; purpose: string; story: string }>)[moduleNarrativeKey(current?.id ?? '', quests.map(lesson => lesson.slug))];
  const counts = countLessons(quests);

  // Beat 2 (result) is the module's own outcome where one is written (M2: snow, castle, dragon tower, not M1's lanterns).
  // Director 97db32fc: a Coding Knight module with no wallpaper key (no world match) must not borrow M1's lanterns; it
  // ends on the chosen quest's own goal line, and only the camp quest (ck-l1) keeps the lantern result.
  const questOwnResult = !wallKey && course.slug === 'coding-knight' && chosen && chosen.slug !== 'ck-l1'
    ? t.questGoalLines[chosen.slug] : undefined;
  const marsLines = lang === 'th'
    ? ['โรเวอร์รอสัญญาณ', 'หันกล้องหาฐาน', 'ส่งสัญญาณได้แล้ว']
    : ['The rover waits.', 'Scan for the base.', 'Signal received!'];
  // Short captions keep the scene readable on phones.
  const frostLines = lang === 'th'
    ? ['คิตพบกุญแจ', 'ประตูปราสาทเปิดแล้ว']
    : ['Kit finds a key.', 'The gate opens!'];
  const line = wallpaper === 'mars-m1' ? (station?.lines[lang] ?? marsLines)[beat]
    : compactIntro && wallKey === 'ck-m2' && layerSet?.motion && beat > 0 ? frostLines[beat - 1]
    : beat === 0 ? world?.place ?? story?.purpose
    : wallKey === 'ck-m1' && layerSet ? (beat === 1 ? t.questWorlds['ck-m1'].trail : t.questWorlds['ck-m1'].cave)
    : beat === 1 ? (wallKey === 'ck-m2' ? t.questFrostTrail : story?.story)
    : (wallKey && t.questModuleResult[wallKey]) || questOwnResult || t.harborResult(course.slug);
  const island = bannerIsland(course.slug);
  const wideStill = wallKey ? stills[`./assets/module-${wallKey}-wide.webp`] : undefined;
  const mobileStill = wallKey ? stills[`./assets/module-${wallKey}-mobile.webp`] : undefined;
  const showScene = live && sceneState !== 'fallback';
  const introArt = (compactIntro ? mobileStill : wideStill) ?? wideStill ?? courseCardArt(course.slug) ?? island;
  const talk = () => { setBeat(value => Math.min(value + 1, 2)); setTriedTalk(true); };
  // Legacy banners keep the full Talk surface. The 2D engine owns a separate, narrower trigger. The legacy line advances on
  // every activation; the motion burst never stacks — a click during a burst only moves the words (SPEC: re-trigger
  // only after the current burst finishes). Full motion uses the Web Animations API; Lite/reduced keep the CSS
  // highlight ([data-bursting]) and the same story lines.
  const hit = useRef<HTMLButtonElement>(null);
  const burstLock = useRef(false);
  const burstTimer = useRef<number | undefined>(undefined);
  const [bursting, setBursting] = useState(false);
  useEffect(() => () => window.clearTimeout(burstTimer.current), []);
  const pokeKit = () => {
    talk();
    if (burstLock.current) return;
    burstLock.current = true;
    setBursting(true);
    const el = hit.current;
    if (el && !calm && !still && typeof el.animate === 'function') el.animate(
      [{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(1.02)', filter: 'brightness(1.12)' }, { transform: 'scale(1)', filter: 'brightness(1)' }],
      { duration: 1800, easing: 'ease-in-out' });
    burstTimer.current = window.setTimeout(() => { burstLock.current = false; setBursting(false); }, 1800);
  };

  const courseCards = <CourseCards key="courses" courses={scopedCourses} current={course.id} unit={unit} lessons={classId ? map.byClass.get(classId) ?? [] : map.lessons} classId={classId} lang={lang} t={t} id={coursesId}
    onPick={() => setTriedCourses(true)}/>;
  if (!current || !chosen) return <p className="quest-empty" role="status">{t.noLessons}</p>;
  const mapped = atlasFor(course.slug, quests) || expansionFor(course, current.id);
  const mapView = exam ? hkicoAtlasLink(classId, chosen.slug)
    : withModule(current.id) + (mapped ? '&view=atlas' + (chosen === returned ? '&stop=' + encodeURIComponent(chosen.slug) : '') : '&view=3d');
  const progress = (items: ReturnType<typeof countLessons>) => {
    const { completed, total } = items;
    return exam ? (lang === 'th' ? `ทำแล้ว ${completed} / ${total} ชุด` : `${completed} / ${total} sets`) : t.questLessonsDone(completed, total);
  };
  const detail = wallpaper === 'mars-m1'
    ? (lang === 'th' ? 'พาโรเวอร์ส่งแบตเตอรี่ เปิดแผงโซลาร์ แล้วเขียนคำสั่งปลุกฐานดาวอังคาร' : 'Guide the rover, power the solar panels and program the Mars base to wake up.')
    : wallKey === 'ck-m1'
    ? (lang === 'th' ? 'เรียงคำสั่งเดินและเลี้ยวให้คิตไปถึงธงตามเส้นทาง' : 'Put moves and turns in order to guide Kit to the flag.')
    : wallKey === 'ck-m2'
    ? (lang === 'th' ? 'หาชุดคำสั่งที่ใช้ซ้ำ แล้วใช้ลูปพาคิตข้ามหิมะไปหาลูกมังกร' : 'Find the steps that repeat and use a loop to reach the baby dragon.')
    : exam
    ? (lang === 'th' ? 'เลือกหมุดชุดสอบบนแผนที่ แล้วอ่านคำแนะนำก่อนเริ่ม' : 'Pick a set on the map and read the instructions before starting.')
    : (story?.purpose ?? (lang === 'th' ? 'เลือกบทเรียนบนแผนที่' : 'Choose a lesson on the map.'));
  const moduleList = <section className="quest-list" aria-labelledby={listId}>
    <h2 id={listId} className="quest-section-title">{t.questModules}</h2>
    <ol ref={rail}>
      {own.map((module, index) => {
        const items = byModule(module.id);
        const count = countLessons(items);
        const locked = count.locked === count.total;
        return <li key={module.id}>
          <button type="button" className="quest-list-item" aria-pressed={module.id === current.id}
            aria-controls={cardId} onClick={() => chooseModule(module.id)} data-cue="select">
            <span className="quest-list-number" aria-hidden="true">{index + 1}</span>
            <span className="quest-list-copy">
              <strong className="quest-list-title"><span className="quest-sr">{t.questModuleNumber(index + 1)} </span>{moduleTitle(module)}</strong>
              <small className="quest-list-state">{locked ? <><Lock size={14} aria-hidden="true"/>{t.questLocked}</>
                : <>{count.completed === count.total && <Check size={16} aria-hidden="true"/>}{progress(count)}</>}</small>
            </span>
          </button>
        </li>;
      })}
    </ol>
  </section>;
  const moduleCard = <section className="quest-card" id={cardId} aria-labelledby={cardId + '-title'} data-scroll="" data-unroll={unrolled % 2}>
    <div className="quest-card-body">
      <div aria-live="polite" aria-atomic="true">
        <p className="quest-card-line">{t.questModuleNumber(own.indexOf(current) + 1)} · {progress(counts)}</p>
        <h2 id={cardId + '-title'}>{moduleTitle(current)}</h2>
      </div>
      {counts.locked === counts.total
        ? <p className="quest-locked"><Lock size={18} aria-hidden="true"/>{t.questLockedWhy}</p>
        : <Link className="quest-start" to={mapView} data-cue="select">
          <MapIcon size={20} aria-hidden="true"/><span>{t.questMap}</span><ArrowRight size={20} aria-hidden="true"/>
        </Link>}
      <p>{detail}</p>
    </div>
  </section>;
  const header = <header className="quest-head">
      <Link className="quest-back" to={classId ? `/learn?class=${encodeURIComponent(classId)}` : '/learn'} data-cue="select">
        <ChevronLeft size={18} aria-hidden="true"/><span>{t.questBack}</span></Link>
      <p className="quest-course-line">{title(course.title)}{className ? ` / ${className}` : ''}</p>
      <h1>{t.questTitle}</h1>
      {onClass && map.classes.length > 1 && <div className="quest-pickers">
        <label className="quest-course">
          <span>{t.className}</span>
          <select className="quest-class-select" value={classId} onChange={event => onClass(event.target.value)}>
            <option value="">{t.allClasses}</option>
            {map.classes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
      </div>}
      {courseCards}
    </header>;
  return <div className="quest" data-world={exam ? 'hkico' : wallpaper ?? 'course'} data-calm={calm || undefined}>
    {header}
    <div className="quest-stage">
      {exam ? <ScholarBanner key={current.id} locale={lang} t={t} calm={calm || still}/> :
        <section className="quest-banner" aria-labelledby={bannerId} data-beat={BEATS[beat]} data-wallpaper={wallpaper} data-motion-pack={layerSet?.motion ? '' : undefined}
          data-layers={layerSet ? 'true' : undefined}
          data-bursting={(!layerSet?.motion && bursting) || undefined}
          data-scene={layerSet?.motion ? 'layers' : wallKey ? showScene ? sceneState : 'still' : undefined}>
          {layerSet && <QuestBannerLayers key={station?.slug ?? current.id} art={layerSet} alt={layerSet.alt} locale={lang} calm={calm || still} beat={beat}
            trigger={{ label: t.harborTalk(guide.name[lang]), onTalk: talk }}
            live={showScene ? <div className="quest-banner-scene" ref={host}/> : undefined}/>}
          {station && <MarsQuestStation preview={station} locale={lang}/>}
          {!layerSet && wallKey && <div className="quest-banner-backdrop" aria-hidden="true">
            {mobileStill && <img className="quest-banner-still-bleed" src={mobileStill} alt="" draggable={false}/>}
            {(wideStill || mobileStill) && <picture>
              {/* Wide (>=1011 px) is a full-width short strip now (Owner 11 Dec), so it takes the wide still, not the 720x420 crop. */}
              {mobileStill && <source media="(max-width: 720px)" srcSet={mobileStill}/>}
              <img className="quest-banner-still" src={wideStill ?? mobileStill} alt="" draggable={false}/>
            </picture>}
            {showScene && <div className="quest-banner-scene" ref={host}/>}
          </div>}
          <div className="quest-banner-copy">
            <h2 id={bannerId}>{station && compactIntro ? station.name[lang]
              : wallpaper === 'mars-m1' ? (lang === 'th' ? 'ภารกิจดาวอังคาร' : 'Mars mission') : world?.heading ?? moduleTitle(current)}</h2>
            {/* The still and the scene are decorative; say who is in the picture (Kit and the module's guest) in words. */}
            {wallKey && <p className="quest-sr">{t.questBannerCast[wallKey]}</p>}
            <p className="quest-banner-line" aria-live="polite">{line}</p>
            <p className="quest-banner-progress">
              <span className="quest-bar" aria-hidden="true"><span style={{ width: `${counts.total ? counts.completed / counts.total * 100 : 0}%` }}/></span>
              <span>{t.questProgress(counts.completed, counts.total, counts.completed)}</span>
            </p>
          </div>
          {!wallpaper && <img className="quest-banner-art" src={island} alt="" width={512} height={512} draggable={false}/>}
          {!layerSet?.motion && <button type="button" ref={hit} className="quest-banner-hit" aria-label={t.harborTalk(guide.name[lang])}
            data-cue="select" onClick={pokeKit}/>}
        </section>}
      {moduleList}
      {moduleCard}
    </div>

    {/* Owner #11777: the first time, a short cutscene and a hands-on tutorial per new feature (shared intro,
        features/student/intro), one after another: the quest scroll, then Talk, then the course cards. */}
    {!exam && <FeatureIntro featureId="quest.scroll" locale={lang} title={same(t.questTitle)}
      cutscene={t.introScroll.map(caption => ({ art: introArt, caption: same(caption) }))}
      tutorial={{ target: '.quest-list-item', say: same(t.introScrollTry), done: triedScroll }} onFinish={() => setIntroStep(1)}/>}
    {!exam && <FeatureIntro featureId="quest.talk" locale={lang} title={same(t.harborTalk(guide.name[lang]))} hold={!!chosen && introStep < 1 && !scrollSeen}
      cutscene={t.introTalk(guide.name[lang]).map(caption => wallKey ? { art: PROPS[GUEST_ART[wallKey]], fit: 'contain' as const, caption: same(caption) } : { art: introArt, caption: same(caption) })}
      tutorial={{ target: layerSet?.motion ? '.quest-motion-hit' : '.quest-banner-hit', say: same(t.introTalkTry(guide.name[lang])), done: triedTalk }} onFinish={() => setIntroStep(2)}/>}
    {!exam && scopedCourses.length > 1 && <FeatureIntro featureId="quest.course-switcher" locale={lang} title={same(t.questCourseCards)} hold={introStep < 2 && !talkSeen}
      cutscene={t.introCourses.map(caption => ({ art: courseCardArt(course.slug) ?? introArt, caption: same(caption) }))}
      tutorial={{ target: '.quest-course-card:not([aria-current])', say: same(t.introCoursesTry), done: triedCourses }}/>}
  </div>;
}

/** The copy object is already in the learner's language; the shared intro takes { th, en }. */
const same = (text: string) => ({ th: text, en: text });
