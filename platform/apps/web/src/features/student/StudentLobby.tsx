import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, ChevronRight, Compass, FileText, Globe2, Lock, ShieldAlert, Sparkles, Star, X } from 'lucide-react';
import { isCalm, loadMotion, motionTokens, cue, LEARNER_SLOT } from '@algorithmics/course-sdk';
import { RevisedFriendArt as FriendArt } from '../auth/journey/RevisedFriendArt';
import { useAuth } from '../auth/AuthProvider';
import { useDevicePrefs } from '../../lib/devicePrefs';
import { Avatar } from './Avatar';
import { LearnerLink as Link } from './LearnerLink';
import { LearnerText } from './LearnerText';
import { ModuleIslandScene } from './chart/ModuleIslandScene';
import { moduleNarrativeKey, moduleStoryArt } from './chart/storyArt';
import './chart/lesson-journey.css';
import { dockFriend, playerKind } from './dock/model';
import { highlightLines } from './dock/speech';
import { getCompanionProgress } from './chart/companionProgress';
import { countLessons, lessonLink, mapLink, nextLesson, type CourseMap } from './courseMap';
import { levelFor, XP_PER_LEVEL, type Highlights } from './highlights';
import { practiceScorecard } from './practiceScorecard';
import { trapDeck } from './trapDeckModel';
import { LobbyParticles, type ParticleHandle } from './LobbyParticles';
import type { StudentCopy } from '../../i18n/student.en';
import './student-lobby.css';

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
  const particlesRef = useRef<ParticleHandle>(null);
  const trayId = useId();

  const xp = highlights?.xp ?? 0;
  const currentLevel = levelFor(xp);
  const xpIntoLevel = xp % XP_PER_LEVEL;

  // Next open lesson and module
  const next = nextLesson(map.lessons);
  const course = map.courses.find(item => item.id === next?.courseId);
  const activeModule = map.modules.find(item => item.id === next?.moduleId) ?? map.modules[0];
  const moduleLessons = activeModule ? map.lessons.filter(l => l.moduleId === activeModule.id) : [];
  const homeFriend = dockFriend(course?.slug, next?.moduleId ?? activeModule?.id);

  const moduleSlugs = moduleLessons.map(lesson => lesson.slug);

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

  return (
    <div className="student-lobby" data-tray-open={trayOpen || undefined}>
      <LobbyParticles ref={particlesRef} />

      {/* TOP HUD BAR */}
      <header className="lobby-hud" role="banner" aria-label="Explorer status">
        <div className="lobby-hud-explorer">
          <span className="lobby-hud-avatar-ring">
            <Avatar value={auth.student?.avatar} size={44} label={t.explorer} />
          </span>
          <div className="lobby-hud-profile">
            <h1 className="lobby-greeting">
              <LearnerText text={t.hello(LEARNER_SLOT)} name={auth.profile?.display_name} max={Infinity} />
            </h1>
            <div className="lobby-xp-pill">
              <span className="lobby-xp-bar" role="progressbar" aria-valuenow={xpIntoLevel} aria-valuemax={XP_PER_LEVEL}>
                <span className="lobby-xp-fill" style={{ width: `${(xpIntoLevel / XP_PER_LEVEL) * 100}%` }} />
              </span>
              <span className="lobby-xp-text">
                {t.levelLabel(currentLevel)} · {xpIntoLevel}/{XP_PER_LEVEL} XP
              </span>
            </div>
          </div>
        </div>

        <div className="lobby-hud-streak" aria-label={t.thisWeek}>
          <span className="lobby-streak-label">{t.thisWeek}</span>
          <div className="lobby-streak-dots" role="group" aria-label="7-day activity">
            {[0, 1, 2, 3, 4, 5, 6].map(day => {
              const active = day === 0 || day === 2; // Active days indicator
              return <span key={day} className="lobby-streak-dot" data-active={active || undefined} title={`Day ${day + 1}`} />;
            })}
          </div>
          <b className="lobby-streak-count">2/3</b>
        </div>

        <nav className="lobby-hud-nav" aria-label="Quick links">
          <Link to={mapLink(classId)} className="lobby-nav-link" data-cue="select">
            <BookOpen size={18} aria-hidden="true" />
            <span>{t.letsLearn}</span>
          </Link>
          <Link to="/learn/world" className="lobby-nav-link" data-cue="select">
            <Globe2 size={18} aria-hidden="true" />
            <span>{t.myWorld}</span>
          </Link>
        </nav>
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
        {activeModule && <ModuleIslandScene key={activeModule.id} lessons={moduleLessons} art={moduleStoryArt(activeModule.id, moduleSlugs)}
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
                {(course?.title[auth.locale] || course?.slug) ?? ''} ·{' '}
                {activeModule?.title[auth.locale] || activeModule?.title.en} · {lessonStepTotal}{' '}
                {auth.locale === 'th' ? 'ขั้น' : 'steps'}, 8 {auth.locale === 'th' ? 'ข้อ' : 'questions'}
              </p>

              <div className="quest-chips">
                <span className="quest-chip-hardest">
                  <Star size={14} fill="currentColor" aria-hidden="true" />
                  <span>{t.hardestStep(1)}</span>
                </span>
                <div className="quest-step-dots" aria-label="Step progress">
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

      {/* ISLANDS / UNITS BAR (CONCEPT B/C OVERVIEW) */}
      <section className="lobby-islands-bar" aria-label="Islands overview">
        {map.modules.map(module => {
          const lessons = map.lessons.filter(l => l.moduleId === module.id);
          const counts = countLessons(lessons);
          const isComplete = counts.total > 0 && counts.completed === counts.total;
          return (
            <Link
              key={module.id}
              to={mapLink(classId, module.id)}
              className="lobby-island-chip"
              data-cue="select"
              data-state={isComplete ? 'done' : undefined}
            >
              <span className="lobby-island-chip-title">{module.title[auth.locale] || module.title.en}</span>
              <span className="lobby-island-chip-count">{counts.completed}/{counts.total}</span>
            </Link>
          );
        })}
      </section>

      {/* FLOATING SIDE QUEST TOGGLE BUTTON */}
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
        <span className="side-quest-toggle-badge" aria-label="4 quests available">
          4
        </span>
      </button>

      {/* RETRACTABLE SIDE QUEST TRAY (CONCEPT B) */}
      {trayOpen && (
        <div className="side-quest-scrim" onClick={closeTray} aria-hidden="true" />
      )}

      <aside
        id={trayId}
        ref={trayRef}
        className="side-quest-tray"
        aria-label={t.sideQuests}
        hidden={!trayOpen}
      >
        <div className="side-quest-tray-header">
          <div className="side-quest-tray-title">
            <Compass size={22} className="side-quest-header-icon" aria-hidden="true" />
            <h2>{t.sideQuests}</h2>
          </div>
          <button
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
            <div className="companion-growth-strip" role="group" aria-label="Companion growth">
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

