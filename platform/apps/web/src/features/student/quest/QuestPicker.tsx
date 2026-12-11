// S1 Quest List Picker (Owner #8674/#8735; mock evidence/ck-student-quest-picker-20261203 desktop + mobile, #7242
// pictures 2/7; Director 02:16 "the boat arrives, then the module list; module cover and cast tell the story; ready /
// locked / done with the lock reason in words"). Inside one course: module cards, the chosen module's banner (story with
// Talk place → problem → result, progress, Explore the island in 3D), the numbered quest list and the quest card that
// starts the chosen quest in this class. Presentation only: lessons, access and progress come from the course map.
//
// v2 (Owner #11777 after plan #11754, Director c67dbb86):
//   Q3 ก  the course switcher is a row of picture cards (every course the learner has, Lobby banner stills), not a select.
//   Q4 ก  one module banner, a Wallpaper Engine scene (moduleWallpaper.ts) for Coding Knight modules 1-2; Start stays in
//         the first screen. Other courses keep the picture banner (Q7 ก).
//   Q5 ข  Kit with the module's guest (M1 the stone guardian and a cave crab, M2 the baby dragon) answering Talk.
//   Q6 ก  the quest card unrolls like a quest scroll; its first line is the goal as a quest (#7242 "Light all lantern to
//         show the way"), then what to try, the reward and Start.
//   #11777 every new feature opens with a short cutscene and a hands-on tutorial the first time (firstTime.tsx).
import { Fragment, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, Lock, Map as MapIcon, Star } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { StudentCopy } from '../../../i18n/student.en';
import { LearnerLink as Link } from '../LearnerLink';
import { countLessons, lessonLink, mapLink, nextLesson, type CourseMap, type MapLesson, type MapModule } from '../courseMapModel';
import { islandPicture, knightWorld, knightWorldTitle, moduleNarrativeKey, moduleStoryArt } from '../assets/assetRegistry';
import lanternArt from '../players/knight/art/lantern.webp?url';
import palmArt from '../players/knight/art/palm.webp?url';
import crabArt from '../players/knight/art/crab.webp?url';
import crateArt from '../players/knight/art/crate.webp?url';
import guardianArt from '../players/knight/art/quest-prop-guardian.webp?url';
import iceBlockArt from '../players/knight/art/quest-prop-ice-block.webp?url';
import goldKeyArt from '../players/knight/art/quest-prop-gold-key.webp?url';
import babyDragonArt from '../players/knight/art/quest-prop-baby-dragon.webp?url';
import { guideFor } from '../harbor/HarborDispatch';
import { SELECTOR_STACKED, usePhone } from '../harbor/usePhone';
import type { BannerState } from '../harbor/bannerScene';
import { CourseCards, courseCardArt } from './CourseCards';
import { FeatureIntro, useFirstTime } from '../intro/FeatureIntro';
import type { ModuleWallpaper, ModuleWallpaperKey } from './moduleWallpaper';
import { QuestBannerLayers } from './QuestBannerLayers';
import { bannerLayerSet, QUEST_BANNER_LAYER_SETS, type BannerLayerSets } from './bannerLayerSets';
import './quest-picker.css';

const BEATS = ['place', 'problem', 'result'] as const;
/** Cut-out (alpha) props the learner meets in each quest (mock: "What you will find"). A quest without a cut-out shows
 *  no picture rather than a boxed illustration; Engineer packs add the rest. */
const PROPS = { lantern: lanternArt, palm: palmArt, crab: crabArt, crate: crateArt, guardian: guardianArt, iceBlock: iceBlockArt, goldKey: goldKeyArt, babyDragon: babyDragonArt } as const;
const QUEST_PROP: Readonly<Record<string, keyof typeof PROPS>> = {
  'ck-l1': 'lantern', 'ck-l2': 'palm', 'ck-l3': 'crab', 'ck-l4': 'crate',
  // Engineer pack S1-QUEST-L5-L8-ALPHA-PACK (4 Dec 10:13).
  'ck-l5': 'guardian', 'ck-l6': 'iceBlock', 'ck-l7': 'goldKey', 'ck-l8': 'babyDragon',
  'ck-l9': 'lantern', 'ck-l10': 'palm', 'ck-l11': 'crab', 'ck-l12': 'guardian',
};
/** The module banner shows the course's own cut-out island (sea-map-r1), never a framed render. */
function bannerIsland(slug: string) {
  if (slug === 'coding-knight') return islandPicture('knight');
  if (slug === 'luau' || slug.startsWith('luau')) return islandPicture('train');
  if (/posn|fastx|python/.test(slug)) return islandPicture('garden');
  return islandPicture('meadow');
}
/** Coding Knight modules 1 and 2 (#11744: M1-M2 first) get the living module banner; every other module keeps its picture. */
export function moduleWallpaperKey(moduleId: string, slugs: readonly string[]): ModuleWallpaperKey | undefined {
  const world = knightWorld(moduleId, slugs);
  return world?.narrativeKey === 'knight' ? 'ck-m1' : world?.narrativeKey === 'knightFrost' ? 'ck-m2' : undefined;
}
/** The module's guest by Talk: M1 the stone guardian (with a crab), M2 the baby dragon. */
const GUEST_ART: Record<ModuleWallpaperKey, keyof typeof PROPS> = { 'ck-m1': 'guardian', 'ck-m2': 'babyDragon' };
const stills = import.meta.glob<string>('./assets/module-*.webp', { eager: true, query: '?url', import: 'default' });
type Course = CourseMap['courses'][number];

export function QuestPicker({ map, course, modules, lessons, classId, locale, t, unit = '', calm, still = calm, scene = false, kind, bannerLayerSets = QUEST_BANNER_LAYER_SETS, scopedCourses = map.courses, onClass }: {
  map: CourseMap; course: Course; modules: MapModule[]; lessons: MapLesson[]; classId: string; locale: string; t: StudentCopy;
  unit?: string;
  /** Lite or reduced motion: no transitions on the page. */
  calm: boolean;
  /** Reduced motion: the banner shows its still picture of the same scene (also Lite and no WebGL through `scene`). */
  still?: boolean;
  /** Full with WebGL: the living module banner. */
  scene?: boolean;
  kind?: string;
  /** Item 2 slot: the module's layered banner art (bg/mid/char/fg + still + TH/EN alt) keyed by module, defaulting to
   *  the product map (empty until Art's banners are accepted). Tests inject synthetic fixtures here. */
  bannerLayerSets?: BannerLayerSets;
  scopedCourses?: CourseMap['courses'];
  /** With more than one class, the class choice sits in the header beside the course (one row on phones). */
  onClass?: (id: string) => void;
}) {
  const lang = locale === 'th' ? 'th' : 'en';
  const navigate = useNavigate();
  const listId = useId(); const cardId = useId(); const bannerId = useId(); const coursesId = useId();
  const own = useMemo(() => modules.filter(module => module.courseId === course.id).sort((a, b) => a.sortOrder - b.sortOrder), [modules, course.id]);
  const byModule = (id: string) => lessons.filter(lesson => lesson.moduleId === id).sort((a, b) => a.sortOrder - b.sortOrder);
  const current = own.find(module => module.id === unit) ?? own.find(module => byModule(module.id).some(lesson => lesson.id === nextLesson(lessons)?.id)) ?? own[0];
  const quests = current ? byModule(current.id) : [];
  const [picked, setPicked] = useState<string>();
  const [beat, setBeat] = useState(0);
  const [unrolled, setUnrolled] = useState(0);
  // First-time tutorials end when the learner has really used the control.
  const [triedScroll, setTriedScroll] = useState(false);
  const [triedTalk, setTriedTalk] = useState(false);
  const [triedCourses, setTriedCourses] = useState(false);
  // One intro at a time: a later one holds while an earlier one is still to be seen on this visit.
  const [introStep, setIntroStep] = useState(0);
  const scrollSeen = useFirstTime('quest.scroll').seen, talkSeen = useFirstTime('quest.talk').seen;
  const chosen = quests.find(quest => quest.id === picked) ?? nextLesson(quests) ?? quests[0];
  // With no class in the URL, the one class that teaches this course still names it (mock: "Coding Knight / Class A").
  const teaching = map.classes.filter(item => item.courseIds.includes(course.id));
  const className = map.classes.find(item => item.id === classId)?.name ?? (teaching.length === 1 ? teaching[0]!.name : undefined);
  const title = (value: Record<string, string>) => value[lang] || value.en || '';
  const slugs = (id: string) => byModule(id).map(lesson => lesson.slug);
  const moduleTitle = (module: MapModule) => knightWorldTitle(module.id, slugs(module.id), t) ?? title(module.title);
  const stateWord = (lesson: MapLesson) => lesson.state === 'completed' || lesson.state === 'mastered' ? t.questStateDone
    : lesson.state === 'locked' ? t.questStateLocked : lesson.state === 'current' ? t.questStateCurrent : t.questStateReady;
  const chooseModule = (id: string) => { setPicked(undefined); setBeat(0); navigate(withModule(id)); };
  const withModule = (id: string) => mapLink(classId, id, course.id);
  const pickQuest = (id: string) => { setPicked(id); setUnrolled(value => value + 1); setTriedScroll(true); };
  const guide = guideFor(course.slug);
  // The list and card stack at 1010 px (quest-picker.css), so from there the card leads with its Start.
  const phone = usePhone(SELECTOR_STACKED);
  const compactIntro = usePhone('(max-width: 720px)');
  const narrowQuest = usePhone('(max-width: 360px)');
  const shortQuest = usePhone('(max-width: 360px) and (max-height: 640px)');
  const wallKey = current ? moduleWallpaperKey(current.id, slugs(current.id)) : undefined;
  // Item 2: a module with an accepted layer set renders the layered banner; otherwise the current banner stays exactly.
  const layerSet = bannerLayerSet(wallKey, bannerLayerSets);

  // ---- The living module banner (Full, WebGL, motion on). Lite, reduced motion or a failed scene: its still picture. ----
  const live = !!wallKey && scene && !still;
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

  if (!current) return <p className="quest-empty">{t.noLessons}</p>;
  const story = (t.moduleStories as Record<string, { title: string; purpose: string; story: string }>)[moduleNarrativeKey(current.id, slugs(current.id))];
  const counts = countLessons(quests);
  const stars = quests.filter(lesson => lesson.state === 'completed' || lesson.state === 'mastered').length;
  // Beat 2 (result) is the module's own outcome where one is written (M2: snow, castle, dragon tower, not M1's lanterns).
  // Director 97db32fc: a Coding Knight module with no wallpaper key (no world match) must not borrow M1's lanterns; it
  // ends on the chosen quest's own goal line, and only the camp quest (ck-l1) keeps the lantern result.
  const questOwnResult = !wallKey && course.slug === 'coding-knight' && chosen && chosen.slug !== 'ck-l1'
    ? t.questGoalLines[chosen.slug] : undefined;
  // Director 476e37c2: over a layered banner the three beat lines must fit one fixed two-line box, so the painted scene
  // never reframes on Talk. The module story (up to 194 characters) took 3-4 lines at beat 1; the layered banner uses the
  // course's short problem line (the camp lanterns are dark, the path is hidden), which the trail beat then answers.
  const line = beat === 0 ? story?.purpose : beat === 1 ? (layerSet ? t.harborProblem(course.slug) : story?.story)
    : (wallKey && t.questModuleResult[wallKey]) || questOwnResult || t.harborResult(course.slug);
  const chosenIndex = chosen ? quests.indexOf(chosen) : -1;
  const locked = chosen?.state === 'locked';
  const finished = chosen && (chosen.state === 'completed' || chosen.state === 'mastered');
  const propKey = chosen ? QUEST_PROP[chosen.slug] : undefined;
  const goal = chosen ? t.questGoalLines[chosen.slug] : undefined;
  const island = bannerIsland(course.slug);
  const wideStill = wallKey ? stills[`./assets/module-${wallKey}-wide.webp`] : undefined;
  const mobileStill = wallKey ? stills[`./assets/module-${wallKey}-mobile.webp`] : undefined;
  const showScene = live && sceneState !== 'fallback';
  const introArt = (compactIntro ? mobileStill : wideStill) ?? wideStill ?? courseCardArt(course.slug) ?? island;
  const talk = () => { setBeat(value => Math.min(value + 1, 2)); setTriedTalk(true); };
  // Item 3 (Owner verdict, QUEST-BANNERS-SPEC §4): the whole banner is the Talk control. The story line advances on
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
    if (el && !calm && typeof el.animate === 'function') el.animate(
      [{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(1.02)', filter: 'brightness(1.12)' }, { transform: 'scale(1)', filter: 'brightness(1)' }],
      { duration: 1800, easing: 'ease-in-out' });
    burstTimer.current = window.setTimeout(() => { burstLock.current = false; setBursting(false); }, 1800);
  };

  // QA 10 Dec, picture 11 (390, 84/100): on a phone the module banner sat under the fold, so the first screen showed no
  // story or cast. ≤720 px: a short strip of the same still (Kit + the module's guest) leads the page above the quest
  // card; tapping it is the same Talk as the banner (beat, burst, line). Still image only: no motion in any mode.
  const peekArt = compactIntro && wallKey ? layerSet?.peek ?? layerSet?.still ?? mobileStill ?? wideStill : undefined;
  // Director 225aea8a / Art 1ab368dd: a full-width 140 px strip of the 1600x600 still cuts the guest's head from 560 px up.
  // Art's own `peek` file (1440x280) fits every phone width ('strip'); without it the still keeps a 16:5 box on the right
  // with a blurred copy filling the rest ('box'; Lite: plain colour), as on the desktop banner.
  const peekFit = layerSet ? layerSet.peek ? 'strip' : 'box' : undefined;
  const peek = peekArt && <button type="button" key="peek" className="quest-peek" aria-label={t.harborTalk(guide.name[lang])}
    data-wallpaper={wallKey} data-fit={peekFit} data-bursting={bursting || undefined} data-cue="select" onClick={pokeKit}>
    {peekFit === 'box' && <img className="quest-peek-bleed" src={peekArt} alt="" aria-hidden="true" draggable={false}/>}
    <img className="quest-peek-art" src={peekArt} alt="" draggable={false}/>
  </button>;
  const courseCards = <CourseCards key="courses" courses={scopedCourses} current={course.id} unit={unit} lessons={classId ? map.byClass.get(classId) ?? [] : map.lessons} classId={classId} lang={lang} t={t} id={coursesId}
    onPick={() => setTriedCourses(true)}/>;
  const action = !chosen ? null : locked
    ? <p className="quest-locked" key="action"><Lock size={16} aria-hidden="true"/>{t.notOpen}</p>
    : <Link className="quest-start" key="action" to={lessonLink(chosen.id, classId, chosen)} lessonKind={kind} data-cue="select">
      <span>{finished ? t.actionReview : chosen.state === 'current' ? t.continueQuest : t.startQuest}</span><ArrowRight size={20} aria-hidden="true"/></Link>;
  const findLine = chosen && (t.questFindLines[chosen.slug] ?? story?.purpose);
  const findCopy = findLine && <><span className="quest-prop-label">{t.questFindLabel}</span><span className="quest-prop-full">{findLine}</span></>;
  const questProp = propKey && <figure className="quest-card-art" aria-hidden={shortQuest || undefined}>
    <img src={PROPS[propKey]} alt="" width={256} height={256} draggable={false}/>
    {shortQuest ? <figcaption><span className="quest-prop-label">{t.questFindLabel}</span>{t.questProps[propKey]}</figcaption> : findCopy && <figcaption>{findCopy}</figcaption>}
  </figure>;
  // Keyed so crossing the phone width moves the card without remounting it (focus kept), as on the harbour.
  // Stacked (Lead CP0, 320x568): Start/Continue follows the title, above the learner tab bar; the details come after it.
  // Wide too since the list moved beside the card (Owner 11 Dec): Start follows the goal so it stays in the first screen.
  const questCard = <Fragment key="card">
      {chosen && <section className="quest-card" id={cardId} aria-labelledby={`${cardId}-title`} data-state={chosen.state} data-scroll="" data-unroll={unrolled % 2}>
        <div className="quest-card-body">
          <p className="quest-card-line">{t.questLessonLine(chosenIndex + 1, stateWord(chosen))}</p>
          <h2 id={`${cardId}-title`}>{title(chosen.title)}</h2>
          {goal && <p className="quest-goal"><span className="quest-goal-label">{t.questGoal}</span>{goal}</p>}
          {action}
          {narrowQuest && questProp}
          {story && <><h3>{t.questTry}</h3><p>{chosen.slug === 'ck-l1' ? t.campLessonMission : t.questTryLines[chosen.slug] ?? story.purpose}</p></>}
          {(shortQuest || !propKey) && findCopy && <p className="quest-find-detail">{findCopy}</p>}
          <h3 className="quest-reward-title">{t.questRewardTitle}</h3>
          <p className="quest-reward"><Star size={16} fill="currentColor" aria-hidden="true"/>{t.questReward}</p>
        </div>
        {!narrowQuest && questProp}
      </section>}
  </Fragment>;

  // Owner 11 Dec / SCOPE-QUEST-ATLAS §2 (mock Quest-Picker-Desktop): wide, the numbered list sits on the left under the
  // banner and the quest card with Start on the right, so the heading, a real quest row and Start share the first screen
  // at 1366x768. Impeccable 24/40 (Director 8cbc7d86): Tab follows what is drawn, so wide DOM order is banner -> list
  // (left) -> card (right); each row names the card it opens (aria-controls). Stacked (<=1010 px) keeps card first.
  const questList = <section key="list" className="quest-list" aria-labelledby={listId}>
      <h2 id={listId} className="quest-section-title">{t.questList}</h2>
      <ol>
        {quests.map((quest, index) => {
          const done = quest.state === 'completed' || quest.state === 'mastered';
          return <li key={quest.id}>
            <button type="button" className="quest-list-item" aria-pressed={quest.id === chosen?.id} aria-controls={cardId} data-state={quest.state} onClick={() => pickQuest(quest.id)}>
              <span className="quest-list-number" aria-hidden="true">{done ? <Check size={16} strokeWidth={3}/> : index + 1}</span>
              <span className="quest-list-copy"><strong className="quest-list-title">{title(quest.title)}</strong><small className="quest-list-state">
                {/* Impeccable 24/40 (Director 8cbc7d86): a locked quest shows a lock, not only a grey word. */}
                {quest.state === 'locked' && <Lock size={14} aria-hidden="true"/>}{stateWord(quest)}</small></span>
            </button>
          </li>;
        })}
      </ol>
    </section>;
  return <div className="quest" data-calm={calm || undefined}>
    <header className="quest-head">
      <Link className="quest-back" to={classId ? `/learn?class=${encodeURIComponent(classId)}` : '/learn'} data-cue="select">
        <ChevronLeft size={18} aria-hidden="true"/>{t.questBack}</Link>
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
      {/* Wide: the course cards sit at the right of the title, where the mock had the course picker (Start stays in the
          first screen). Stacked: they follow the quest card, so Start still leads. */}
      {!phone && courseCards}
    </header>
    {peek}
    {phone && questCard}
    {phone && courseCards}

    <section className="quest-modules" aria-label={t.questModules}>
      <h2 className="quest-section-title">{t.questModules}</h2>
      <ul>
        {own.map((module, index) => {
          const items = byModule(module.id); const c = countLessons(items);
          const allLocked = items.length > 0 && items.every(lesson => lesson.state === 'locked');
          const art = moduleStoryArt(module.id, slugs(module.id));
          return <li key={module.id}>
            <button type="button" className="quest-module" aria-pressed={module.id === current.id} data-locked={allLocked || undefined}
              aria-describedby={allLocked ? `${module.id}-why` : undefined} onClick={() => chooseModule(module.id)}>
              {art && <img src={art} alt="" width={72} height={56} draggable={false}/>}
              <span className="quest-module-copy">
                <small>{t.questModuleNumber(index + 1)}</small>
                <strong className="quest-module-title">{moduleTitle(module)}</strong>
              </span>
              <span className="quest-module-count">{allLocked ? <><Lock size={14} aria-hidden="true"/>{t.questLocked}</> : t.questLessonsDone(c.completed, c.total)}</span>
              {allLocked && <span id={`${module.id}-why`} className="quest-sr">{t.questLockedWhy}</span>}
            </button>
          </li>;
        })}
      </ul>
    </section>

    {/* QA 09:59: wide, the banner and the quest card share one row so Start is in the first screen. */}
    <div className="quest-stage">
    <section className="quest-banner" aria-labelledby={bannerId} data-beat={BEATS[beat]} data-wallpaper={wallKey}
      data-layers={layerSet ? 'true' : undefined}
      data-bursting={bursting || undefined}
      data-scene={wallKey ? showScene ? sceneState : 'still' : undefined}>
      {/* Item 2: the accepted layer set replaces the backdrop; Lite (calm) and reduced motion show only its still. */}
      {/* Director d4bccf61: with a layer set the live scene still runs (Full + WebGL): its host takes the layers' char slot,
          so Talk keeps moving Kit and the guest, and each beat adds its overlays. One canvas at most; Lite, reduced motion,
          no WebGL or a failed scene show the painted char / the beat's still. */}
      {layerSet && <QuestBannerLayers art={layerSet} alt={layerSet.alt} locale={lang} calm={calm} beat={beat}
        live={showScene ? <div className="quest-banner-scene" ref={host}/> : undefined}/>}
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
        <h2 id={bannerId}>{moduleTitle(current)}</h2>
        {/* The still and the scene are decorative; say who is in the picture (Kit and the module's guest) in words. */}
        {wallKey && <p className="quest-sr">{t.questBannerCast[wallKey]}</p>}
        <p className="quest-banner-line" aria-live="polite">{line}</p>
        <p className="quest-banner-progress">
          <span className="quest-bar" aria-hidden="true"><span style={{ width: `${counts.total ? counts.completed / counts.total * 100 : 0}%` }}/></span>
          <span>{t.questProgress(counts.completed, counts.total, stars)}</span>
        </p>
        {/* Quest 09-11: «สำรวจเกาะ 3D» opens the course's 3D island sea (ModuleSea). With &unit= the same URL drew the flat
            lesson list instead (unitView); arriving at an island there comes back here on that module. */}
        <Link className="quest-explore" to={`${mapLink(classId, '', course.id)}&view=3d`} data-cue="select"><MapIcon size={18} aria-hidden="true"/>{t.questExplore}</Link>
      </div>
      {!wallKey && <img className="quest-banner-art" src={island} alt="" width={512} height={512} draggable={false}/>}
      {/* Wide: a short cue in the approved coach words until Kit is first tapped (the Talk chip stays gone, Q5 ข). */}
      {!phone && wallKey && !triedTalk && <span className="quest-banner-cue" aria-hidden="true">{t.introTalkTry(guide.name[lang])}</span>}
      <button type="button" ref={hit} className="quest-banner-hit" aria-label={t.harborTalk(guide.name[lang])}
        data-cue="select" onClick={pokeKit}/>
    </section>
    {!phone && questList}
    {!phone && questCard}
    </div>

    {phone && questList}

    {/* Owner #11777: the first time, a short cutscene and a hands-on tutorial per new feature (shared intro,
        features/student/intro), one after another: the quest scroll, then Talk, then the course cards. */}
    {chosen && <FeatureIntro featureId="quest.scroll" locale={lang} title={same(t.questTitle)}
      cutscene={t.introScroll.map(caption => ({ art: introArt, caption: same(caption) }))}
      tutorial={{ target: '.quest-list-item', say: same(t.introScrollTry), done: triedScroll }} onFinish={() => setIntroStep(1)}/>}
    <FeatureIntro featureId="quest.talk" locale={lang} title={same(t.harborTalk(guide.name[lang]))} hold={!!chosen && introStep < 1 && !scrollSeen}
      cutscene={t.introTalk(guide.name[lang]).map(caption => wallKey ? { art: PROPS[GUEST_ART[wallKey]], fit: 'contain' as const, caption: same(caption) } : { art: introArt, caption: same(caption) })}
      tutorial={{ target: () => [...document.querySelectorAll('.quest-peek, .quest-banner-hit')].find(node => node.getClientRects().length) ?? document.querySelector('.quest-banner-hit'), say: same(t.introTalkTry(guide.name[lang])), done: triedTalk }} onFinish={() => setIntroStep(2)}/>
    {scopedCourses.length > 1 && <FeatureIntro featureId="quest.course-switcher" locale={lang} title={same(t.questCourseCards)} hold={introStep < 2 && !talkSeen}
      cutscene={t.introCourses.map(caption => ({ art: courseCardArt(course.slug) ?? introArt, caption: same(caption) }))}
      tutorial={{ target: '.quest-course-card:not([aria-current])', say: same(t.introCoursesTry), done: triedCourses }}/>}
  </div>;
}

/** The copy object is already in the learner's language; the shared intro takes { th, en }. */
const same = (text: string) => ({ th: text, en: text });
