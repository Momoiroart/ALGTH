// S1 Quest List Picker (Owner #8674/#8735; mock evidence/ck-student-quest-picker-20261203 desktop + mobile, #7242
// pictures 2/7; Director 02:16 "the boat arrives, then the module list; module cover and cast tell the story; ready /
// locked / done with the lock reason in words"). Inside one course: module cards, the chosen module's banner (story with
// Talk place → problem → result, progress, Explore the island in 3D), the numbered quest list and the quest card that
// starts the chosen quest in this class. Presentation only: lessons, access and progress come from the course map.
import { Fragment, useId, useMemo, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, Lock, Map as MapIcon, Star } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { StudentCopy } from '../../../i18n/student.en';
import { LearnerLink as Link } from '../LearnerLink';
import { countLessons, lessonLink, mapLink, nextLesson, type CourseMap, type MapLesson, type MapModule } from '../courseMapModel';
import { islandPicture, knightWorldTitle, moduleNarrativeKey, moduleStoryArt } from '../assets/assetRegistry';
import lanternArt from '../players/knight/art/lantern.webp?url';
import palmArt from '../players/knight/art/palm.webp?url';
import crabArt from '../players/knight/art/crab.webp?url';
import crateArt from '../players/knight/art/crate.webp?url';
import guardianArt from '../players/knight/art/quest-prop-guardian.webp?url';
import iceBlockArt from '../players/knight/art/quest-prop-ice-block.webp?url';
import goldKeyArt from '../players/knight/art/quest-prop-gold-key.webp?url';
import babyDragonArt from '../players/knight/art/quest-prop-baby-dragon.webp?url';
import { GuideFace, guideFor } from '../harbor/HarborDispatch';
import { SELECTOR_STACKED, usePhone } from '../harbor/usePhone';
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
type Course = CourseMap['courses'][number];

export function QuestPicker({ map, course, modules, lessons, classId, locale, t, unit = '', calm, kind, onClass }: {
  map: CourseMap; course: Course; modules: MapModule[]; lessons: MapLesson[]; classId: string; locale: string; t: StudentCopy;
  unit?: string; calm: boolean; kind?: string;
  /** With more than one class, the class choice sits in the header beside the course (one row on phones). */
  onClass?: (id: string) => void;
}) {
  const lang = locale === 'th' ? 'th' : 'en';
  const navigate = useNavigate();
  const listId = useId(); const cardId = useId(); const bannerId = useId();
  const own = useMemo(() => modules.filter(module => module.courseId === course.id).sort((a, b) => a.sortOrder - b.sortOrder), [modules, course.id]);
  const byModule = (id: string) => lessons.filter(lesson => lesson.moduleId === id).sort((a, b) => a.sortOrder - b.sortOrder);
  const current = own.find(module => module.id === unit) ?? own.find(module => byModule(module.id).some(lesson => lesson.id === nextLesson(lessons)?.id)) ?? own[0];
  const quests = current ? byModule(current.id) : [];
  const [picked, setPicked] = useState<string>();
  const [beat, setBeat] = useState(0);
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
  const guide = guideFor(course.slug);
  // The list and card stack at 1010 px (quest-picker.css), so from there the card leads with its Start.
  const phone = usePhone(SELECTOR_STACKED);

  if (!current) return <p className="quest-empty">{t.noLessons}</p>;
  const story = (t.moduleStories as Record<string, { title: string; purpose: string; story: string }>)[moduleNarrativeKey(current.id, slugs(current.id))];
  const counts = countLessons(quests);
  const stars = quests.filter(lesson => lesson.state === 'completed' || lesson.state === 'mastered').length;
  const line = beat === 0 ? story?.purpose : beat === 1 ? story?.story : t.harborResult(course.slug);
  const chosenIndex = chosen ? quests.indexOf(chosen) : -1;
  const locked = chosen?.state === 'locked';
  const finished = chosen && (chosen.state === 'completed' || chosen.state === 'mastered');
  const propKey = chosen ? QUEST_PROP[chosen.slug] : undefined;
  const island = bannerIsland(course.slug);

  // Keyed so crossing the phone width moves the card without remounting it (focus kept), as on the harbour.
  const questCard = <Fragment key="card">
      {chosen && <section className="quest-card" id={cardId} aria-labelledby={`${cardId}-title`} data-state={chosen.state}>
        <div className="quest-card-body">
          <p className="quest-card-line">{t.questLessonLine(chosenIndex + 1, stateWord(chosen))}</p>
          <h2 id={`${cardId}-title`}>{title(chosen.title)}</h2>
          {story && <><h3>{t.questTry}</h3><p>{chosen.slug === 'ck-l1' ? t.campLessonMission : t.questTryLines[chosen.slug] ?? story.purpose}</p></>}
          <h3 className="quest-reward-title">{t.questRewardTitle}</h3>
          <p className="quest-reward"><Star size={16} fill="currentColor" aria-hidden="true"/>{t.questReward}</p>
          {locked
            ? <p className="quest-locked">{t.notOpen}</p>
            : <Link className="quest-start" to={lessonLink(chosen.id, classId, chosen)} lessonKind={kind} data-cue="select">
              <span>{finished ? t.actionReview : chosen.state === 'current' ? t.continueQuest : t.startQuest}</span><ArrowRight size={20} aria-hidden="true"/></Link>}
        </div>
        {propKey && <figure className="quest-card-art">
          <img src={PROPS[propKey]} alt="" width={256} height={256} draggable={false}/>
          <figcaption>{t.questFind(t.questProps[propKey])}</figcaption>
        </figure>}
      </section>}
  </Fragment>;

  return <div className="quest" data-calm={calm || undefined}>
    <header className="quest-head">
      <Link className="quest-back" to={classId ? `/learn?class=${encodeURIComponent(classId)}` : '/learn'} data-cue="select">
        <ChevronLeft size={18} aria-hidden="true"/>{t.questBack}</Link>
      <p className="quest-course-line">{title(course.title)}{className ? ` / ${className}` : ''}</p>
      <h1>{t.questTitle}</h1>
      {(map.courses.length > 1 || (onClass && map.classes.length > 1)) && <div className="quest-pickers">
        {map.courses.length > 1 && <label className="quest-course">
          <span>{t.questCourse}</span>
          <select className="quest-course-select" value={course.id} onChange={event => navigate(mapLink(classId, '', event.target.value))}>
            {map.courses.map(item => <option key={item.id} value={item.id}>{title(item.title)}</option>)}
          </select>
        </label>}
        {onClass && map.classes.length > 1 && <label className="quest-course">
          <span>{t.className}</span>
          <select className="quest-class-select" value={classId} onChange={event => onClass(event.target.value)}>
            <option value="">{t.allClasses}</option>
            {map.classes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>}
      </div>}
    </header>
    {phone && questCard}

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
    <section className="quest-banner" aria-labelledby={bannerId} data-beat={BEATS[beat]}>
      <div className="quest-banner-copy">
        <h2 id={bannerId}>{moduleTitle(current)}</h2>
        <p className="quest-banner-line" aria-live="polite">{line}</p>
        <p className="quest-banner-progress">
          <span className="quest-bar" aria-hidden="true"><span style={{ width: `${counts.total ? counts.completed / counts.total * 100 : 0}%` }}/></span>
          <span>{t.questProgress(counts.completed, counts.total, stars)}</span>
        </p>
        <Link className="quest-explore" to={`${withModule(current.id)}&view=3d`} data-cue="select"><MapIcon size={18} aria-hidden="true"/>{t.questExplore}</Link>
      </div>
      <img className="quest-banner-art" src={island} alt="" width={512} height={512} draggable={false}/>
      <button type="button" className="quest-talk" aria-label={t.harborTalk(guide.name[lang])} onClick={() => setBeat(value => Math.min(value + 1, 2))}>
        <GuideFace guide={guide}/><span aria-hidden="true">{t.harborTalk(guide.name[lang])}</span>
      </button>
    </section>
    {!phone && questCard}
    </div>

      <section className="quest-list" aria-labelledby={listId}>
        <h2 id={listId} className="quest-section-title">{t.questList}</h2>
        <ol>
          {quests.map((quest, index) => {
            const done = quest.state === 'completed' || quest.state === 'mastered';
            return <li key={quest.id}>
              <button type="button" className="quest-list-item" aria-pressed={quest.id === chosen?.id} aria-controls={cardId} data-state={quest.state} onClick={() => setPicked(quest.id)}>
                <span className="quest-list-number" aria-hidden="true">{done ? <Check size={16} strokeWidth={3}/> : index + 1}</span>
                <span className="quest-list-copy"><strong className="quest-list-title">{title(quest.title)}</strong><small className="quest-list-state">{stateWord(quest)}</small></span>
              </button>
            </li>;
          })}
        </ol>
      </section>
  </div>;
}
