import { useEffect, useId, useRef, useState } from 'react';
import { ChevronRight, Compass, FileText, ShieldAlert, Sparkles, Star, X } from 'lucide-react';
import { isCalm, loadMotion, motionTokens, cue } from '@algorithmics/course-sdk';
import { RevisedFriendArt as FriendArt } from '../auth/journey/RevisedFriendArt';
import { useAuth } from '../auth/AuthProvider';
import { useDevicePrefs } from '../../lib/devicePrefs';
import { LearnerLink as Link } from './LearnerLink';
import { playerKind } from './dock/model';
import { getCompanionProgress } from './chart/companionProgress';
import { lessonLink, mapLink, type CourseMap } from './courseMap';
import type { Highlights } from './highlights';
import { practiceScorecard } from './practiceScorecard';
import { trapDeck } from './trapDeckModel';
import { inertOutside, trayFocusTarget } from './trayFocus';
import { LobbyParticles, type ParticleHandle } from './LobbyParticles';
import type { StudentCopy } from '../../i18n/student.en';
import { HarborLobby } from './harbor/HarborLobby';
import './student-lobby.css';

interface StudentLobbyProps {
  map: CourseMap;
  classId: string;
  highlights?: Highlights;
  t: StudentCopy;
  /** Real new rewards (new badges + newly opened places) since the learner last looked. */
  newRewards?: number;
}

export function StudentLobby({ map, classId, highlights, t, newRewards = 0 }: StudentLobbyProps) {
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

  
  // One Side quests button; where it sits in the page follows the floating breakpoint (student-lobby.css, 900px).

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

      {/* S1 Harbor (Owner #8674/#8735; Harbor round 2 #7055/#7064): title row, the course-island sea with a Map/List
          switch and the story card for the chosen island, then the gift row when real new rewards exist. */}
      <HarborLobby map={map} classId={classId} t={t} calm={calm} lite={prefs.lite} still={prefs.reducedMotion || isCalm()} xp={xp} newRewards={newRewards} sideQuests={sideQuestToggle} />

      {/* Dev blog link (tester site only, VITE_DEVBLOG_URL; Relief REQUEST 21:00) */}
      {(import.meta as { env?: Record<string, string> }).env?.VITE_DEVBLOG_URL && (
        <footer className="lobby-devblog">
          <a className="kit-devblog-link" href={(import.meta as { env?: Record<string, string> }).env?.VITE_DEVBLOG_URL} target="_blank" rel="noopener noreferrer">
            {t.devBlog}
          </a>
        </footer>
      )}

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

