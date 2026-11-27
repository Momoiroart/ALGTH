import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, ChevronRight, Compass, FileText, Globe2, Lock, ShieldAlert, Ship, Sparkles, Star, X } from 'lucide-react';
import { isCalm, loadMotion, motionTokens, cue, LEARNER_SLOT } from '@algorithmics/course-sdk';
import { RevisedFriendArt as FriendArt } from '../auth/journey/RevisedFriendArt';
import { useAuth } from '../auth/AuthProvider';
import { useDevicePrefs } from '../../lib/devicePrefs';
import { Avatar } from './Avatar';
import { LearnerLink as Link } from './LearnerLink';
import { LearnerText } from './LearnerText';
import { ModuleIslandScene } from './chart/ModuleIslandScene';
import { placePicture } from './chart/DesertMap';
import { desertPlace, isDesertCourse } from './chart/desertPlaces';
import { courseCoverArt, lessonWaypointArt, moduleNarrativeKey, moduleStoryArt } from './chart/storyArt';
import './chart/lesson-journey.css';
import { dockFriend, playerKind } from './dock/model';
import { highlightLines } from './dock/speech';
import { getCompanionProgress } from './chart/companionProgress';
import { countLessons, lessonLink, mapLink, nextLesson, type CourseMap } from './courseMap';
import { lessonWeek, levelFor, XP_PER_LEVEL, type Highlights } from './highlights';
import { worldPlaces } from './worldGrowth';
import { practiceScorecard } from './practiceScorecard';
import { trapDeck } from './trapDeckModel';
import { inertOutside, trayFocusTarget } from './trayFocus';
import { LobbyParticles, type ParticleHandle } from './LobbyParticles';
import type { StudentCopy } from '../../i18n/student.en';
import { questMeta } from './questMeta';
import './student-lobby.css';

const WIDE = '(min-width: 901px)';
// Phones put the Side quests button back in the greeting row (student-lobby.css, 639px): floating, it covered the stage.
const PHONE = '(max-width: 639px)';
const inGreetingRow = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  && (window.matchMedia(WIDE).matches || window.matchMedia(PHONE).matches);

interface StudentLobbyProps {
  map: CourseMap;
  classId: string;
  highlights?: Highlights;
  t: StudentCopy;
}

export function StudentLobby({ map, classId, highlights, t }: StudentLobbyProps) {
  const auth = useAuth();
  const prefs = useDevicePrefs();
  const calm = prefs.lite || prefs.reducedMotion || isCalm();

  const [trayOpen, setTrayOpen] = useState(false);
  const trayRef = useRef<HTMLDivElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const trayWasOpen = useRef(false);
  const particlesRef = useRef<ParticleHandle>(null);
  const trayId = useId();

  const xp = highlights?.xp ?? 0;
  const currentLevel = levelFor(xp);
  const xpIntoLevel = xp % XP_PER_LEVEL;
  const week = lessonWeek(highlights?.learnedAt);
  const nextPlace = worldPlaces(xp).find(place => place.state === 'next');
  const weekId = useId();
  const coursesId = useId();

  // Next open lesson and module
  const next = nextLesson(map.lessons);
  const activeModule = map.modules.find(item => item.id === next?.moduleId) ?? map.modules[0];
  const course = map.courses.find(item => item.id === (next?.courseId ?? activeModule?.courseId));
  const moduleLessons = activeModule ? map.lessons.filter(l => l.moduleId === activeModule.id) : [];
  const homeFriend = dockFriend(course?.slug, next?.moduleId ?? activeModule?.id);

  const moduleSlugs = moduleLessons.map(lesson => lesson.slug);
  const desertPreview = course && isDesertCourse(course.slug) ? placePicture(desertPlace(moduleSlugs)) : undefined;

  // Each course with its units' lesson counts, in map order; a course or unit with no lessons here is left out.
  const courseCards = map.courses.map(item => {
    const lessons = map.lessons.filter(lesson => lesson.courseId === item.id);
    const units = map.modules.filter(module => module.courseId === item.id)
      .map(module => ({ id: module.id, ...countLessons(lessons.filter(lesson => lesson.moduleId === module.id)) }))
      .filter(unit => unit.total > 0);
    return { course: item, units, counts: countLessons(lessons) };
  }).filter(card => card.counts.total > 0);

  // Companion growth count
  const grownCount = map.modules.filter(module => {
    const progress = getCompanionProgress({ moduleId: module.id, lessons: map.lessons });
    return progress.form === 'evolved';
  }).length;

  // Side quest items data
  const deck = trapDeck(map.lessons);
  const practiceScores = practiceScorecard(map.lessons);
  const topPaper = practiceScores[0];
  const masteredLesson = map.lessons.find(l => l.state === 'mastered') ?? map.lessons.find(l => l.state === 'completed');

  // Next lesson details
  const nextLessonIndex = moduleLessons.findIndex(l => l.id === next?.id);
  const lessonStepTotal = 6;
  const lessonStepsDone = next ? Math.min(2, lessonStepTotal) : 0;
  const islandNumber = activeModule ? map.modules.findIndex(m => m.id === activeModule.id) + 1 : 1;

  // Tray toggle with GSAP 3.13.0 and particle burst
  const handleToggleTray = (event: React.MouseEvent<HTMLButtonElement>) => {
    const nextState = !trayOpen;
    if (nextState) {
      cue('select');
      const rect = event.currentTarget.getBoundingClientRect();
      particlesRef.current?.burst(rect.left + rect.width / 2, rect.top + rect.height / 2);
      setTrayOpen(true);

      if (!calm) {
        void loadMotion().then(gsap => {
          if (!gsap || !trayRef.current) return;
          gsap.fromTo(
            trayRef.current,
            { x: '100%', opacity: 0 },
            { x: '0%', opacity: 1, duration: motionTokens.enter, ease: 'power3.out' }
          );
        });
      }
    } else {
      closeTray();
    }
  };

  const closeTray = () => {
    cue('tap');
    if (calm) {
      setTrayOpen(false);
      return;
    }
    void loadMotion().then(gsap => {
      if (!gsap || !trayRef.current) {
        setTrayOpen(false);
        return;
      }
      gsap.to(trayRef.current, {
        x: '100%',
        opacity: 0,
        duration: motionTokens.exit,
        ease: 'power2.in',
        onComplete: () => setTrayOpen(false),
      });
    });
  };

  // Focus follows the tray (trayFocus.ts): into it on open, back to the Side quests button on close. While it is open it
  // is a modal dialog: the rest of the page is inert, apart from the dimmed backdrop that closes it on a tap. The cleanup
  // frees the page before the next run gives focus back to the button.
  useEffect(() => {
    const target = trayFocusTarget(trayOpen, trayWasOpen.current);
    trayWasOpen.current = trayOpen;
    const free = trayOpen && trayRef.current ? inertOutside(trayRef.current, node => node.hasAttribute('data-tray-backdrop')) : undefined;
    if (target === 'close') closeBtnRef.current?.focus();
    else if (target === 'toggle') toggleBtnRef.current?.focus();
    return free;
  }, [trayOpen]);

  // Close tray on Escape key
  useEffect(() => {
    if (!trayOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTray();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [trayOpen, calm]);

  const friendLines = highlightLines(map, highlights, auth.locale, t);

  // One Side quests button; where it sits in the page follows the floating breakpoint (student-lobby.css, 900px).
  // In the greeting row on a wide screen and on a phone (a round button there, Part 2 fix 3); floating only on a tablet.
  const [wide, setWide] = useState(inGreetingRow);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const medias = [window.matchMedia(WIDE), window.matchMedia(PHONE)], update = () => setWide(inGreetingRow());
    update(); medias.forEach(media => media.addEventListener('change', update));
    return () => medias.forEach(media => media.removeEventListener('change', update));
  }, []);
  const sideQuestToggle = (
    <button
      ref={toggleBtnRef}
      type="button"
      className="side-quest-toggle"
      aria-expanded={trayOpen}
      aria-controls={trayId}
      aria-label={trayOpen ? t.hideSideQuests : t.openSideQuests}
      onClick={handleToggleTray}
    >
      <span className="side-quest-toggle-icon">
        <Sparkles size={20} aria-hidden="true" />
      </span>
      <span className="side-quest-toggle-label">{t.sideQuests}</span>
      <span className="side-quest-toggle-badge" aria-hidden="true">
        4
      </span>
    </button>
  );

  return (
    <div className="student-lobby" data-tray-open={trayOpen || undefined}>
      <LobbyParticles ref={particlesRef} />

      {/* TOP HUD BAR */}
      <header className="lobby-hud" role="banner" aria-label="Explorer status">
        <div className="lobby-hud-explorer">
          <span className="lobby-hud-avatar-ring">
            <Avatar value={auth.student?.avatar} size={44} label={t.explorer} />
          </span>
          <h1 className="lobby-greeting">
            <LearnerText text={t.hello(LEARNER_SLOT)} name={auth.profile?.display_name} max={Infinity} />
          </h1>
          {/* Side quests sit in the greeting row on a wide screen (Relief 30 Oct 12:08: floating, it covered the My world
              tile's corner), and on a phone as a round button (Part 2 fix 3); a tablet keeps it floating, last in the tab order. */}
          {wide && sideQuestToggle}
        </div>

        {/* Three labelled tiles (Owner pick B, 23 Oct 22:36): Level, this week's real lesson days, what My world opens next. */}
        <div className="lobby-tiles-frame">
          <div className="lobby-tiles">
            <div className="lobby-tile">
              <b className="lobby-tile-label"><Star size={16} fill="currentColor" aria-hidden="true" />{t.levelLabel(currentLevel)}</b>
              <strong className="lobby-tile-value">{t.xpOf(xpIntoLevel, XP_PER_LEVEL)}</strong>
              <span className="lobby-xp-bar" role="progressbar" aria-label={t.levelLabel(currentLevel)} aria-valuenow={xpIntoLevel} aria-valuemax={XP_PER_LEVEL}>
                <span className="lobby-xp-fill" style={{ width: `${(xpIntoLevel / XP_PER_LEVEL) * 100}%` }} />
              </span>
              <small className="lobby-tile-note">{t.xpToLevel(XP_PER_LEVEL - xpIntoLevel, currentLevel + 1)}</small>
            </div>
  
            <div className="lobby-tile lobby-tile-week">
              <b className="lobby-tile-label" id={weekId}>{t.thisWeek}</b>
              <ol className="lobby-week" aria-labelledby={weekId}>
                {t.weekDays.map((day, index) => (
                  <li key={index} className="lobby-week-day" data-on={week.on[index] || undefined} data-today={index === week.today || undefined}>
                    <span className="lobby-week-mark" aria-hidden="true">{week.on[index] && <Check size={16} strokeWidth={3} />}</span>
                    <span aria-hidden="true">{day}</span>
                    <span className="lobby-sr">{t.weekDayState(t.weekDayNames[index]!, week.on[index]!, index === week.today)}</span>
                  </li>
                ))}
              </ol>
              <small className="lobby-tile-note">{t.learnedDays(week.count)}</small>
            </div>
  
            <Link to="/learn/world" className="lobby-tile lobby-tile-world" data-cue="select">
              <strong className="lobby-tile-value"><Globe2 size={20} aria-hidden="true" />{t.myWorld}</strong>
              <small className="lobby-tile-note">{nextPlace ? t.worldNext(nextPlace.toGo, nextPlace.name[auth.locale]) : t.worldXp(xp)}</small>
            </Link>
          </div>
        </div>
      </header>

      {/* VOYAGE RIBBON (CONCEPT C) */}
      {moduleLessons.length > 0 && (
        <section className="lobby-voyage-ribbon" aria-label="Voyage ribbon">
          <div className="voyage-chain">
            {moduleLessons.slice(0, 6).map((lesson, index) => {
              const isCurrent = lesson.id === next?.id;
              const isDone = lesson.state === 'completed' || lesson.state === 'mastered';
              const isLocked = lesson.state === 'locked';
              const isLast = index === Math.min(moduleLessons.length - 1, 5);

              const innerBody = isDone ? (
                <CheckCircle2 size={18} className="voyage-icon-done" aria-hidden="true" />
              ) : isCurrent ? (
                <span className="voyage-current-badge">
                  <FriendArt friend={homeFriend} className="voyage-friend-icon" />
                </span>
              ) : isLast ? (
                <Star size={16} className="voyage-icon-star" fill="currentColor" aria-hidden="true" />
              ) : isLocked ? (
                <Lock size={15} aria-hidden="true" />
              ) : (
                <span className="voyage-number">{index + 1}</span>
              );

              return (
                <div key={lesson.id} className="voyage-stop-wrapper">
                  {index > 0 && <span className="voyage-chain-link" aria-hidden="true" />}
                  {isLocked ? (
                    <div
                      className="voyage-stop"
                      data-state="locked"
                      title={lesson.title[auth.locale] || lesson.slug}
                    >
                      {innerBody}
                    </div>
                  ) : (
                    <Link
                      to={lessonLink(lesson.id, classId, lesson)}
                      className="voyage-stop"
                      data-state={isCurrent ? 'current' : isDone ? 'done' : 'upcoming'}
                      data-cue="select"
                      lessonKind={playerKind(map, lesson.courseId)}
                      title={lesson.title[auth.locale] || lesson.slug}
                    >
                      {innerBody}
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
          <p className="voyage-caption">
            <Link to={mapLink(classId, activeModule?.id)} className="voyage-caption-link" data-cue="select">
              {t.voyageProgress(
                islandNumber,
                activeModule?.title[auth.locale] || activeModule?.title.en || '',
                nextLessonIndex >= 0 ? nextLessonIndex + 1 : 1,
                moduleLessons.length
              )}
            </Link>
          </p>
        </section>
      )}

      {/* CENTER 3D DOCK STAGE */}
      <div className="lobby-stage">
        {/* The learner's current island, live: the same authored scene and resident as the course map (Owner 22:59). */}
        {activeModule && <ModuleIslandScene key={`${activeModule.id}:${next?.slug ?? ''}`} activeSlug={next?.slug} posterOnly={!!desertPreview} lessons={moduleLessons} art={desertPreview ?? (next?.slug.startsWith('ck-') ? lessonWaypointArt(next.slug) : undefined) ?? moduleStoryArt(activeModule.id, moduleSlugs)}
          title={t.moduleStories[moduleNarrativeKey(activeModule.id, moduleSlugs)].title} t={t}/>}
        <div className="lobby-stage-callout">
          {auth.student?.world_name && <span className="lobby-world-badge">{auth.student.world_name}</span>}
          <p className="lobby-stage-speech"><FriendArt friend={homeFriend} className="lobby-stage-speaker"/>{friendLines[0] ?? t.friendSpeechDefault}</p>
        </div>

        {/* PRIMARY QUEST CARD (BOTTOM RIGHT FOCUS) */}
        {next ? (
          <aside className="lobby-primary-quest" aria-labelledby="primary-quest-heading">
            <div className="quest-scroll-badge">
              <Sparkles size={14} aria-hidden="true" />
              <span>{t.nextQuest}</span>
            </div>

            <div className="quest-scroll-body">
              <h2 id="primary-quest-heading" className="quest-title">
                {next.title[auth.locale] || next.slug}
              </h2>
              <p className="quest-meta">
                {/* The course is said once, also when the unit's title starts with it (Relief 30 Oct 12:59). */}
                {questMeta(course?.title[auth.locale] || course?.slug || '', activeModule?.title[auth.locale] || activeModule?.title.en || '')} · {lessonStepTotal}{' '}
                {auth.locale === 'th' ? 'ขั้น' : 'steps'}, 8 {auth.locale === 'th' ? 'ข้อ' : 'questions'}
              </p>

              <div className="quest-chips">
                <span className="quest-chip-hardest">
                  <Star size={14} fill="currentColor" aria-hidden="true" />
                  <span>{t.hardestStep(1)}</span>
                </span>
                {/* Decorative: the step counts are still the concept's placeholders, so screen readers are not told them. */}
                <div className="quest-step-dots" aria-hidden="true">
                  {Array.from({ length: lessonStepTotal }).map((_, i) => (
                    <span key={i} className="quest-step-dot" data-done={i < lessonStepsDone || undefined} />
                  ))}
                </div>
              </div>

              {/* THE ONE FILLED BUTTON ON THE LOBBY SCREEN */}
              <Link
                className="quest-continue-btn primary-action"
                to={lessonLink(next.id, classId, next)}
                data-cue="select"
                lessonKind={playerKind(map, next.courseId)}
              >
                <span>{t.continueQuest}</span>
                <ArrowRight size={20} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        ) : (
          <aside className="lobby-primary-quest all-done-card" aria-labelledby="primary-quest-heading">
            <div className="quest-scroll-badge">
              <Star size={14} fill="currentColor" aria-hidden="true" />
              <span>{t.allDone}</span>
            </div>
            <div className="quest-scroll-body">
              <h2 id="primary-quest-heading" className="quest-title all-done">
                <Star size={22} fill="currentColor" aria-hidden="true" />
                {t.allDone}
              </h2>
              <Link to={mapLink(classId)} className="quest-continue-btn primary-action" data-cue="select">
                <span>{t.chartOverview}</span>
                <ArrowRight size={20} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        )}
      </div>

      {/* One card per course (Owner pick B): lessons done, a bar with one piece per unit, and where to continue. */}
      <section className="lobby-courses" aria-labelledby={coursesId}>
        <h2 id={coursesId} className="lobby-courses-title">{t.myCourses}</h2>
        <div className="lobby-course-cards">
          {courseCards.map(card => {
            const here = card.course.id === next?.courseId;
            const cover = courseCoverArt(card.course.slug);
            return (
              <Link
                key={card.course.id}
                to={mapLink(classId, here ? activeModule?.id : '', card.course.id)}
                className="lobby-course-card"
                data-cue="select"
                data-here={here || undefined}
                data-state={card.counts.completed === card.counts.total ? 'done' : undefined}
                data-cover={cover ? '' : undefined}
              >
                {/* 54dd2030: the course's own cover, when it has one; decorative because the name follows. */}
                {cover && <img className="lobby-course-cover" src={cover} alt="" width={400} height={224} loading="lazy" decoding="async"/>}
                <span className="lobby-course-name">
                  {card.course.title[auth.locale] || card.course.slug}
                  <ChevronRight size={20} aria-hidden="true" />
                </span>
                <small className="lobby-course-count">
                  {t.unitCount(card.units.length)} · {t.lessonsDoneOf(card.counts.completed, card.counts.total)}
                </small>
                <span className="lobby-course-units" aria-hidden="true">
                  {card.units.map(unit => (
                    <span key={unit.id} style={{ flexGrow: unit.total }}>
                      <span style={{ width: `${(unit.completed / unit.total) * 100}%` }} />
                    </span>
                  ))}
                </span>
                {here && activeModule && (
                  <span className="lobby-course-here">
                    <Ship size={18} aria-hidden="true" />
                    {t.continueAt(activeModule.title[auth.locale] || activeModule.title.en)}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Dev blog link (tester site only, VITE_DEVBLOG_URL; Relief REQUEST 21:00) */}
      {(import.meta as { env?: Record<string, string> }).env?.VITE_DEVBLOG_URL && (
        <footer className="lobby-devblog">
          <a className="kit-devblog-link" href={(import.meta as { env?: Record<string, string> }).env?.VITE_DEVBLOG_URL} target="_blank" rel="noopener noreferrer">
            {auth.locale === 'th' ? 'บันทึกงาน · Dev blog ↗' : 'Dev blog · Updates ↗'}
          </a>
        </footer>
      )}

      {/* Floating on a tablet, so it comes after the page in the tab order (WCAG 2.4.3, Relief 30 Oct 12:59). */}
      {!wide && sideQuestToggle}

      {/* RETRACTABLE SIDE QUEST TRAY (CONCEPT B) */}
      {trayOpen && (
        <div className="side-quest-scrim" data-tray-backdrop onClick={closeTray} aria-hidden="true" />
      )}

      <aside
        id={trayId}
        ref={trayRef}
        className="side-quest-tray"
        role="dialog"
        aria-modal="true"
        aria-label={t.sideQuests}
        hidden={!trayOpen}
      >
        <div className="side-quest-tray-header">
          <div className="side-quest-tray-title">
            <Compass size={22} className="side-quest-header-icon" aria-hidden="true" />
            <h2>{t.sideQuests}</h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="side-quest-close-btn"
            aria-label={t.hideSideQuests}
            onClick={closeTray}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="side-quest-cards-list">
          {/* CARD 1: ★ CHALLENGE REPLAY */}
          <section className="side-quest-card challenge-card">
            <div className="side-quest-icon-wrap gold">
              <Star size={24} fill="currentColor" aria-hidden="true" />
            </div>
            <div className="side-quest-card-copy">
              <h3>{t.challengeAgain}</h3>
              <p>{t.challengeBonus}</p>
              {masteredLesson ? (
                <Link
                  to={lessonLink(masteredLesson.id, classId, masteredLesson)}
                  className="side-quest-link"
                  data-cue="select"
                  lessonKind={playerKind(map, masteredLesson.courseId)}
                  onClick={closeTray}
                >
                  <span>{masteredLesson.title[auth.locale] || masteredLesson.slug}</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </Link>
              ) : (
                <small className="side-quest-note">{t.growFriendsHint}</small>
              )}
            </div>
          </section>

          {/* CARD 2: TRAP DECK */}
          <section className="side-quest-card trap-card">
            <div className="side-quest-icon-wrap purple">
              <ShieldAlert size={24} aria-hidden="true" />
            </div>
            <div className="side-quest-card-copy">
              <h3>{t.trapCardCount(deck.collected.length)}</h3>
              <p>{t.reviewTraps}</p>
              <Link
                to={mapLink(classId)}
                className="side-quest-link"
                data-cue="select"
                onClick={closeTray}
              >
                <span>{t.trapDeckTitle}</span>
                <ChevronRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </section>

          {/* CARD 3: PRACTICE PAPER */}
          <section className="side-quest-card practice-card">
            <div className="side-quest-icon-wrap teal">
              <FileText size={24} aria-hidden="true" />
            </div>
            <div className="side-quest-card-copy">
              <h3>
                {topPaper
                  ? t.practicePaperSet(topPaper.paper.short[auth.locale], topPaper.questions)
                  : t.practicePaperSet('2560', 12)}
              </h3>
              <p>{t.tryFullSet}</p>
              <Link
                to={mapLink(classId)}
                className="side-quest-link"
                data-cue="select"
                onClick={closeTray}
              >
                <span>{t.practiceTitle}</span>
                <ChevronRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </section>

          {/* CARD 4: COMPANION GROWTH */}
          <section className="side-quest-card growth-card">
            <div className="side-quest-growth-header">
              <h3>{t.friendsGrownTitle(grownCount, 5)}</h3>
              <p>{t.growFriendsHint}</p>
            </div>
            <div className="companion-growth-strip" role="group" aria-label={t.friendsGrownTitle(grownCount, 5)}>
              {(['wun', 'tumtum', 'tao', 'mok', 'young'] as const).map((comp, idx) => {
                const isEvolved = idx < grownCount || idx === 0;
                return (
                  <div
                    key={comp}
                    className="companion-chip"
                    data-grown={isEvolved || undefined}
                    title={comp}
                  >
                    <FriendArt friend={comp} className="companion-avatar-img" />
                    {isEvolved && <span className="growth-star-dot" aria-hidden="true" />}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}

