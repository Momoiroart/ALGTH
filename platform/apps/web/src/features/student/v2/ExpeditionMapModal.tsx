import { useEffect } from 'react';
import {
  X,
  Star,
  Award,
  Lock,
  Compass,
  ShieldCheck,
  Wrench,
  BookOpen,
  Crown,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import type { HkicoExamPaper } from './HkicoExamRunner';
import {
  EXPEDITION_MILESTONES,
  calculateExpeditionSummary,
  isStageUnlocked,
  ISLAND_PLACES,
} from './hkicoExamData';
import './expeditionMapModal.css';

export interface ExpeditionMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  locale: 'en' | 'th';
  paper: HkicoExamPaper;
  availablePapers?: readonly HkicoExamPaper[];
  onSelectPaper?: (paperId: string) => void;
  currentStageIndex: number;
  completedStages: readonly string[];
  stageStars: Record<string, number>;
  onSelectStage: (stageIndex: number) => void;
}

function getMilestoneIcon(iconName: string) {
  switch (iconName) {
    case 'compass':
      return <Compass size={22} aria-hidden="true" />;
    case 'shield-check':
      return <ShieldCheck size={22} aria-hidden="true" />;
    case 'wrench':
      return <Wrench size={22} aria-hidden="true" />;
    case 'book-open':
      return <BookOpen size={22} aria-hidden="true" />;
    case 'crown':
      return <Crown size={22} aria-hidden="true" />;
    default:
      return <Award size={22} aria-hidden="true" />;
  }
}

export function ExpeditionMapModal({
  isOpen,
  onClose,
  locale = 'th',
  paper,
  availablePapers,
  onSelectPaper,
  currentStageIndex,
  completedStages,
  stageStars,
  onSelectStage,
}: ExpeditionMapModalProps) {
  // ESC key listener to close modal
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const summary = calculateExpeditionSummary(paper, completedStages, stageStars);
  const unlockedMilestoneIds = new Set(summary.milestones.map(m => m.id));

  const t = {
    title:
      locale === 'th'
        ? 'แผนที่การสำรวจทะเลทรายและบันทึกเหรียญรางวัล'
        : 'Desert Expedition Map & Milestone Log',
    subtitle:
      locale === 'th'
        ? 'ตัวอย่างที่แต่งขึ้น ไม่ใช่ข้อสอบจริง บันทึกการทบทวนเฉพาะอุปกรณ์นี้ ไม่ให้ XP และไม่ปลดล็อกบทเรียน'
        : 'Authored examples, not verified exam questions. Device-only walkthrough history; no XP or lesson unlocks.',
    close: locale === 'th' ? 'ปิดหน้าต่าง' : 'Close map',
    statsStages: locale === 'th' ? 'ตัวอย่างที่ทบทวน' : 'References Reviewed',
    statsStars: locale === 'th' ? 'ดาวที่ได้รับ' : 'Stars Earned',
    statsMilestones: locale === 'th' ? 'เหรียญตรา' : 'Milestones',
    statsXp: locale === 'th' ? 'XP ที่ได้รับ: ไม่มี' : 'XP awarded: none',
    milestonesTitle: locale === 'th' ? 'เหรียญรางวัลเกียรติยศ' : 'Expedition Milestones',
    milestonesSubtitle:
      locale === 'th'
        ? 'บรรลุเป้าหมายสำคัญตามระยะทางเพื่อปลดล็อกเหรียญตราพิเศษ'
        : 'Reach distance milestones across the desert to unlock exclusive badges',
    paperSelectorLabel: locale === 'th' ? 'ชุดข้อสอบจำลอง' : 'Simulated Paper',
    stagesTitle: locale === 'th' ? 'เส้นทางภารกิจ 10 ด่าน' : '10-Stage Mission Journey',
    unlockedStatus: locale === 'th' ? 'ปลดล็อกแล้ว' : 'Unlocked',
    lockedStatus: locale === 'th' ? 'ล็อกอยู่' : 'Locked',
    threshold: locale === 'th' ? 'สำเร็จด่านที่' : 'Requires Stage',
    stageLabel: locale === 'th' ? 'ด่านที่' : 'Stage',
    currentStage: locale === 'th' ? 'ด่านปัจจุบัน' : 'Current Stage',
    completedBadge: locale === 'th' ? 'ผ่านแล้ว' : 'Completed',
    lockedDesc: locale === 'th' ? 'ผ่านด่านก่อนหน้าเพื่อปลดล็อก' : 'Complete earlier stages to unlock',
    startMission: locale === 'th' ? 'เริ่มภารกิจ' : 'Start Mission',
    replayMission: locale === 'th' ? 'ทบทวนภารกิจ' : 'Replay Stage',
    activeMission: locale === 'th' ? 'กำลังทำภารกิจ' : 'Active Stage',
  };

  return (
    <div
      className="expedition-modal-backdrop"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="expedition-modal-title"
    >
      <div className="expedition-modal-card">
        {/* Header Bar */}
        <header className="expedition-modal-header">
          <div className="modal-header-copy">
            <div className="modal-title-cluster">
              <span className="modal-badge-tag">{locale === 'th' ? 'แบบฝึกแต่งขึ้น' : 'Authored practice'}</span>
              <h2 id="expedition-modal-title" className="modal-title">
                {t.title}
              </h2>
            </div>
            <p className="modal-subtitle">{t.subtitle}</p>
          </div>

          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label={t.close}
            title={t.close}
          >
            <X size={22} aria-hidden="true" />
          </button>
        </header>

        {/* Paper Switcher Tabs (when multiple papers are available) */}
        {availablePapers && availablePapers.length > 1 && (
          <nav className="expedition-paper-nav" aria-label={t.paperSelectorLabel}>
            <div className="paper-tabs-cluster" role="tablist">
              {availablePapers.map(p => {
                const isSelected = p.id === paper.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`paper-tab-btn ${isSelected ? 'is-active' : ''}`.trim()}
                    onClick={() => onSelectPaper?.(p.id)}
                  >
                    <span className="paper-tab-season">{p.season[locale]}</span>
                    <span className="paper-tab-title">{p.title[locale]}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}

        {/* Expedition Statistics KPI Summary */}
        <section className="expedition-stats-bar" aria-label="Expedition Statistics">
          <div className="expedition-stat-item">
            <span className="stat-icon-wrapper stat-icon-stages">
              <CheckCircle2 size={20} aria-hidden="true" />
            </span>
            <div className="stat-data">
              <span className="stat-value">
                {summary.completedCount} <span className="stat-divider">/</span> {summary.totalStages}
              </span>
              <span className="stat-label">{t.statsStages}</span>
            </div>
          </div>

          <div className="expedition-stat-item">
            <span className="stat-icon-wrapper stat-icon-stars">
              <Star size={20} className="fill-current" aria-hidden="true" />
            </span>
            <div className="stat-data">
              <span className="stat-value">
                {summary.totalStars} <span className="stat-divider">/</span> {summary.maxPossibleStars}
              </span>
              <span className="stat-label">{t.statsStars}</span>
            </div>
          </div>

          <div className="expedition-stat-item">
            <span className="stat-icon-wrapper stat-icon-milestones">
              <Award size={20} aria-hidden="true" />
            </span>
            <div className="stat-data">
              <span className="stat-value">
                {summary.milestones.length} <span className="stat-divider">/</span> {EXPEDITION_MILESTONES.length}
              </span>
              <span className="stat-label">{t.statsMilestones}</span>
            </div>
          </div>

          <div className="expedition-stat-item">
            <span className="stat-icon-wrapper stat-icon-xp">
              <Sparkles size={20} aria-hidden="true" />
            </span>
            <div className="stat-data">
              <span className="stat-value">{summary.earnedXp}</span>
              <span className="stat-label">{t.statsXp}</span>
            </div>
          </div>
        </section>

        {/* Milestone Honor Badges Row */}
        <section className="expedition-milestones-section">
          <div className="section-title-cluster">
            <h3 className="section-title">{t.milestonesTitle}</h3>
            <span className="section-subtitle">{t.milestonesSubtitle}</span>
          </div>

          <div className="milestones-card-grid">
            {EXPEDITION_MILESTONES.map(badge => {
              const isUnlocked = unlockedMilestoneIds.has(badge.id);

              return (
                <div
                  key={badge.id}
                  className={`milestone-badge-card ${isUnlocked ? 'is-unlocked' : 'is-locked'}`}
                  data-unlocked={isUnlocked}
                >
                  <div className="badge-icon-bubble">
                    {isUnlocked ? (
                      getMilestoneIcon(badge.icon)
                    ) : (
                      <Lock size={20} aria-hidden="true" />
                    )}
                  </div>

                  <div className="badge-details">
                    <div className="badge-name-row">
                      <span className="badge-name">{badge.name[locale]}</span>
                      <span className={`badge-status-pill ${isUnlocked ? 'pill-unlocked' : 'pill-locked'}`}>
                        {isUnlocked ? t.unlockedStatus : `${t.threshold} ${badge.stageThreshold}`}
                      </span>
                    </div>
                    <p className="badge-desc">{badge.description[locale]}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 10-Stage Route Map & Selection Grid */}
        <section className="expedition-stages-section">
          <div className="section-title-cluster">
            <h3 className="section-title">{t.stagesTitle}</h3>
            <span className="section-subtitle">
              {locale === 'th'
                ? 'เลือกด่านที่ต้องการเพื่อเริ่มแก้โจทย์หรือทบทวนความรู้'
                : 'Select an unlocked stage to solve the challenge or review concepts'}
            </span>
          </div>

          <div className="stages-selector-grid">
            {paper.questions.map((q, idx) => {
              const isUnlocked = isStageUnlocked(idx, completedStages, paper);
              const isCompleted = completedStages.includes(q.id);
              const isCurrent = idx === currentStageIndex;
              const stars = stageStars[q.id] || 0;

              return (
                <article
                  key={q.id}
                  className={[
                    'stage-card',
                    isCurrent && 'is-current',
                    isCompleted && 'is-completed',
                    isUnlocked ? 'is-unlocked' : 'is-locked',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <div className="stage-card-header">
                    <div className="stage-header-tags">
                      <span className="stage-number-tag">
                        {t.stageLabel} {q.questionNumber}
                      </span>
                      {q.islandPlace && ISLAND_PLACES[q.islandPlace] && (
                        <span
                          className={`stage-place-tag stage-place-${q.islandPlace}`}
                          title={ISLAND_PLACES[q.islandPlace].description[locale]}
                        >
                          {ISLAND_PLACES[q.islandPlace].name[locale]}
                        </span>
                      )}
                    </div>
                    <span className="stage-category-chip">{q.category}</span>
                  </div>

                  <h4 className="stage-card-title">{q.title[locale]}</h4>

                  {/* Stars Row */}
                  <div className="stage-stars-row" aria-label={`Rating: ${stars} of 3 stars`}>
                    {[1, 2, 3].map(starIdx => (
                      <Star
                        key={starIdx}
                        size={16}
                        className={starIdx <= stars ? 'star-filled' : 'star-empty'}
                        aria-hidden="true"
                      />
                    ))}
                    {isCompleted && (
                      <span className="stage-stars-count">{stars}/3</span>
                    )}
                  </div>

                  <div className="stage-card-footer">
                    <span className="stage-xp-tag">{locale === 'th' ? 'แบบฝึก · ไม่ให้ XP' : 'Practice · No XP'}</span>

                    {isUnlocked ? (
                      <button
                        type="button"
                        className={`stage-action-btn ${isCurrent ? 'btn-active-stage' : 'btn-select-stage'}`}
                        onClick={() => {
                          onSelectStage(idx);
                          onClose();
                        }}
                      >
                        {isCurrent
                          ? t.activeMission
                          : isCompleted
                            ? t.replayMission
                            : t.startMission}
                      </button>
                    ) : (
                      <span className="stage-locked-notice">
                        <Lock size={14} aria-hidden="true" />
                        <span>{t.lockedStatus}</span>
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
