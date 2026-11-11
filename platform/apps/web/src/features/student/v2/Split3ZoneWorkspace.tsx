import { useState, useRef, useEffect, type ReactNode } from 'react';
import {
  Code,
  Compass,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Eye,
  Sparkles,
  ArrowRight,
  HelpCircle,
  Activity,
} from 'lucide-react';
import './split3ZoneWorkspace.css';

export interface TraceLine {
  lineNum: number;
  code: string;
  indent?: number;
  comment?: string;
}

export interface MissionTask {
  title?: { en: string; th: string };
  do: { en: string; th: string };
  have: { en: string; th: string };
  doneWhen: { en: string; th: string };
  check: { en: string; th: string };
  learn: { en: string; th: string };
  hints?: readonly { en: string; th: string }[];
}

export interface Split3ZoneWorkspaceProps {
  locale: 'en' | 'th';
  traceCode: readonly TraceLine[];
  activeLine?: number;
  variables?: Readonly<Record<string, string | number | boolean>>;
  previousVariables?: Readonly<Record<string, string | number | boolean>>;
  onLineClick?: (lineNum: number) => void;
  task: MissionTask;
  hintsUsed?: number;
  onUseHint?: (hintIndex: number) => void;
  answerRevealed?: boolean;
  onRevealAnswer?: () => void;
  stageContent: ReactNode;
  telemetry?: {
    x?: number;
    y?: number;
    direction?: number;
    step?: number;
    totalSteps?: number;
    fuel?: number;
  };
  playbackControls?: {
    canPrev?: boolean;
    canNext?: boolean;
    onPrev?: () => void;
    onNext?: () => void;
    onRewind?: () => void;
    isPlaying?: boolean;
    onTogglePlay?: () => void;
  };
  verdict?: {
    status: 'pass' | 'fail' | 'partial';
    title: { en: string; th: string };
    message: { en: string; th: string };
    xpEarned?: number;
    attempts?: number;
    onTryAgain?: () => void;
    onNextTask?: () => void;
  };
  initialTab?: 'task' | 'trace' | 'stage';
}

export function Split3ZoneWorkspace({
  locale = 'th',
  traceCode,
  activeLine,
  variables = {},
  previousVariables = {},
  onLineClick,
  task,
  hintsUsed = 0,
  onUseHint,
  answerRevealed = false,
  onRevealAnswer,
  stageContent,
  telemetry,
  playbackControls,
  verdict,
  initialTab = 'task',
}: Split3ZoneWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<'task' | 'trace' | 'stage'>(initialTab);
  const [hintOpen, setHintOpen] = useState(false);
  const activeLineRef = useRef<HTMLDivElement>(null);
  const traceContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll trace container smoothly to keep active line centered
  useEffect(() => {
    if (activeLineRef.current && traceContainerRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'nearest',
      });
    }
  }, [activeLine]);

  const t = {
    zone1Title: locale === 'th' ? 'การไล่โค้ดทีละบรรทัด' : 'Line-by-Line Code Trace',
    zone2Title: locale === 'th' ? 'ภารกิจของบทเรียน' : 'Mission Tasks',
    zone3Title: locale === 'th' ? 'ผลลัพธ์บนผืนผ้าใบ' : 'Stage Simulation',
    variables: locale === 'th' ? 'ตัวแปรปัจจุบัน' : 'Live Variables',
    noVars: locale === 'th' ? 'ยังไม่มีตัวแปร' : 'No active variables',
    doLabel: locale === 'th' ? 'สิ่งที่ต้องทำ (Do)' : 'Do (Action)',
    haveLabel: locale === 'th' ? 'สิ่งที่ต้องมี (Have)' : 'Have (Context)',
    doneWhenLabel: locale === 'th' ? 'เสร็จเมื่อ (Done When)' : 'Done When (Goal)',
    checkLabel: locale === 'th' ? 'การตรวจสอบ (Check)' : 'Check (Assertion)',
    learnLabel: locale === 'th' ? 'สิ่งที่ได้เรียนรู้ (Learn)' : 'Learn (Concept)',
    hintsTitle: locale === 'th' ? 'คำใบ้ช่วยเหลือ' : 'Hints & Guidance',
    hintBtn: locale === 'th' ? 'เปิดคำใบ้' : 'Need a hint?',
    hintLocked: locale === 'th' ? 'คำใบ้ถัดไป' : 'Next hint',
    revealAnswer: locale === 'th' ? 'เฉลยคำตอบ (ลดคะแนน)' : 'Show Answer (Reduced XP)',
    rewind: locale === 'th' ? 'ย้อนกลับจุดเริ่มต้น' : 'Rewind to start',
    prevStep: locale === 'th' ? 'ก้าวถอยหลัง' : 'Step backward',
    nextStep: locale === 'th' ? 'ก้าวไปข้างหน้า' : 'Step forward',
    play: locale === 'th' ? 'เล่นอัตโนมัติ' : 'Play trace',
    pause: locale === 'th' ? 'หยุดชั่วคราว' : 'Pause trace',
    tryAgain: locale === 'th' ? 'ลองใหม่อีกครั้ง' : 'Try Again',
    nextTask: locale === 'th' ? 'ภารกิจถัดไป' : 'Next Task',
    tabTask: locale === 'th' ? 'ภารกิจ' : 'Mission',
    tabTrace: locale === 'th' ? 'โค้ด' : 'Trace',
    tabStage: locale === 'th' ? 'เวที' : 'Stage',
    posLabel: locale === 'th' ? 'ตำแหน่ง' : 'Pos',
    dirLabel: locale === 'th' ? 'ทิศทาง' : 'Dir',
  };

  const varEntries = Object.entries(variables);

  return (
    <main
      className="split-3zone-workspace"
      role="main"
      data-active-tab={activeTab}
      data-locale={locale}
    >
      {/* MOBILE / TABLET RESPONSIVE TAB STRIP */}
      <nav className="mobile-zone-tabs" aria-label="Workspace View">
        <button
          type="button"
          className={`zone-tab-btn ${activeTab === 'task' ? 'active' : ''}`}
          onClick={() => setActiveTab('task')}
          aria-pressed={activeTab === 'task'}
        >
          <HelpCircle size={18} aria-hidden="true" />
          <span>{t.tabTask}</span>
        </button>
        <button
          type="button"
          className={`zone-tab-btn ${activeTab === 'trace' ? 'active' : ''}`}
          onClick={() => setActiveTab('trace')}
          aria-pressed={activeTab === 'trace'}
        >
          <Code size={18} aria-hidden="true" />
          <span>{t.tabTrace}</span>
        </button>
        <button
          type="button"
          className={`zone-tab-btn ${activeTab === 'stage' ? 'active' : ''}`}
          onClick={() => setActiveTab('stage')}
          aria-pressed={activeTab === 'stage'}
        >
          <Compass size={18} aria-hidden="true" />
          <span>{t.tabStage}</span>
        </button>
      </nav>

      {/* ========================================================= */}
      {/* ZONE 1 (LEFT): Independent Code Trace Rail & Variable Box */}
      {/* ========================================================= */}
      <section
        className={`workspace-zone zone-trace ${activeTab === 'trace' ? 'tab-visible' : ''}`}
        aria-label={t.zone1Title}
      >
        <div className="zone-header">
          <div className="zone-header-title">
            <Code size={18} aria-hidden="true" />
            <h2>{t.zone1Title}</h2>
          </div>
          {activeLine !== undefined && (
            <span className="active-line-pill">
              Line {activeLine}
            </span>
          )}
        </div>

        {/* Dedicated Independent Scroll Container */}
        <div className="trace-scroll-rail" ref={traceContainerRef} tabIndex={0}>
          <div className="trace-lines-list" role="list">
            {traceCode.map(item => {
              const isActive = item.lineNum === activeLine;
              return (
                <div
                  key={item.lineNum}
                  ref={isActive ? activeLineRef : undefined}
                  className={`trace-line-row ${isActive ? 'line-active' : ''}`}
                  data-line={item.lineNum}
                  onClick={() => onLineClick?.(item.lineNum)}
                  role="listitem"
                >
                  <span className="trace-gutter-num">{item.lineNum}</span>
                  <span className="trace-pointer-indicator" aria-hidden="true">
                    {isActive ? '→' : ''}
                  </span>
                  <code
                    className="trace-code-content"
                    style={{ paddingLeft: `${(item.indent ?? 0) * 16}px` }}
                  >
                    {item.code}
                    {item.comment && (
                      <span className="trace-code-comment"> # {item.comment}</span>
                    )}
                  </code>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Variable Inspection Drawer */}
        <div className="trace-variables-panel">
          <div className="var-panel-header">
            <Activity size={16} aria-hidden="true" />
            <h3>{t.variables}</h3>
          </div>
          <div className="var-items-grid">
            {varEntries.length === 0 ? (
              <p className="no-vars-msg">{t.noVars}</p>
            ) : (
              varEntries.map(([k, val]) => {
                const prev = previousVariables[k];
                const changed = prev !== undefined && prev !== val;
                return (
                  <div
                    key={k}
                    className={`var-badge ${changed ? 'var-changed' : ''}`}
                  >
                    <span className="var-key">{k}:</span>
                    <span className="var-val">{String(val)}</span>
                    {changed && (
                      <span className="var-delta-tag" title={`Changed from ${String(prev)}`}>
                        Δ
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* ZONE 2 (CENTER): Structured Mission Cards (Do/Have/Done)   */}
      {/* ========================================================= */}
      <section
        className={`workspace-zone zone-mission ${activeTab === 'task' ? 'tab-visible' : ''}`}
        aria-label={t.zone2Title}
      >
        <div className="zone-header">
          <div className="zone-header-title">
            <HelpCircle size={18} aria-hidden="true" />
            <h2>{task.title?.[locale] ?? t.zone2Title}</h2>
          </div>
        </div>

        <div className="mission-scroll-body">
          {/* 5-Item Structured Task Contract */}
          <div className="mission-card-deck">
            {/* 1. DO */}
            <article className="task-part part-do">
              <span className="part-tag tag-do">{t.doLabel}</span>
              <p className="part-text">{task.do[locale]}</p>
            </article>

            {/* 2. HAVE */}
            <article className="task-part part-have">
              <span className="part-tag tag-have">{t.haveLabel}</span>
              <p className="part-text">{task.have[locale]}</p>
            </article>

            {/* 3. DONE-WHEN */}
            <article className="task-part part-done-when">
              <span className="part-tag tag-done-when">{t.doneWhenLabel}</span>
              <p className="part-text">{task.doneWhen[locale]}</p>
            </article>

            {/* 4. CHECK */}
            <article className="task-part part-check">
              <span className="part-tag tag-check">{t.checkLabel}</span>
              <p className="part-text">{task.check[locale]}</p>
            </article>

            {/* 5. LEARN */}
            <article className="task-part part-learn">
              <span className="part-tag tag-learn">{t.learnLabel}</span>
              <p className="part-text">{task.learn[locale]}</p>
            </article>
          </div>

          {/* HINTS & GUIDANCE ACCORDION */}
          {task.hints && task.hints.length > 0 && (
            <div className="mission-hints-drawer">
              <button
                type="button"
                className="hints-toggle-btn"
                onClick={() => setHintOpen(!hintOpen)}
                aria-expanded={hintOpen}
              >
                <Lightbulb size={18} aria-hidden="true" />
                <span>{t.hintsTitle} ({hintsUsed}/{task.hints.length})</span>
              </button>

              {hintOpen && (
                <div className="hints-content-panel">
                  {task.hints.map((hint, idx) => {
                    const isRevealed = idx < hintsUsed;
                    return (
                      <div
                        key={idx}
                        className={`hint-tier-item ${isRevealed ? 'hint-revealed' : 'hint-locked'}`}
                      >
                        <div className="hint-header">
                          <span className="hint-num">Hint {idx + 1}</span>
                          {!isRevealed && idx === hintsUsed && (
                            <button
                              type="button"
                              className="reveal-hint-btn"
                              onClick={() => onUseHint?.(idx)}
                            >
                              {t.hintLocked}
                            </button>
                          )}
                        </div>
                        {isRevealed && (
                          <p className="hint-text">{hint[locale]}</p>
                        )}
                      </div>
                    );
                  })}

                  {onRevealAnswer && !answerRevealed && (
                    <button
                      type="button"
                      className="reveal-answer-btn"
                      onClick={onRevealAnswer}
                    >
                      <Eye size={16} aria-hidden="true" />
                      <span>{t.revealAnswer}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ========================================================= */}
      {/* ZONE 3 (RIGHT): Stage Simulation Canvas & Playback HUD    */}
      {/* ========================================================= */}
      <section
        className={`workspace-zone zone-stage ${activeTab === 'stage' ? 'tab-visible' : ''}`}
        aria-label={t.zone3Title}
      >
        {/* Stage Container */}
        <div className="stage-viewport-shell">
          <div className="stage-canvas-wrapper">{stageContent}</div>

          {/* TELEMETRY HUD BAR */}
          {telemetry && (
            <div className="stage-telemetry-hud" aria-label="Stage Telemetry">
              {telemetry.x !== undefined && telemetry.y !== undefined && (
                <div className="hud-metric">
                  <span className="hud-label">{t.posLabel}:</span>
                  <span className="hud-value">({telemetry.x}, {telemetry.y})</span>
                </div>
              )}
              {telemetry.direction !== undefined && (
                <div className="hud-metric">
                  <span className="hud-label">{t.dirLabel}:</span>
                  <span className="hud-value">{telemetry.direction}°</span>
                </div>
              )}
              {telemetry.fuel !== undefined && (
                <div className="hud-metric hud-metric-fuel">
                  <span className="hud-label">{locale === 'th' ? 'พลังงาน' : 'Fuel'}:</span>
                  <span className={`hud-value ${telemetry.fuel < 30 ? 'fuel-low' : ''}`}>
                    {telemetry.fuel}%
                  </span>
                </div>
              )}
              {telemetry.step !== undefined && (
                <div className="hud-metric">
                  <span className="hud-label">Step:</span>
                  <span className="hud-value">
                    {telemetry.step}{telemetry.totalSteps ? ` / ${telemetry.totalSteps}` : ''}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* STEPPER PLAYBACK CONTROLS */}
        {playbackControls && (
          <div className="stage-playback-bar">
            <button
              type="button"
              className="playback-btn"
              onClick={playbackControls.onRewind}
              aria-label={t.rewind}
              title={t.rewind}
            >
              <RotateCcw size={18} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="playback-btn"
              onClick={playbackControls.onPrev}
              disabled={playbackControls.canPrev === false}
              aria-label={t.prevStep}
              title={t.prevStep}
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>

            {playbackControls.onTogglePlay && (
              <button
                type="button"
                className="playback-btn btn-play"
                onClick={playbackControls.onTogglePlay}
                aria-label={playbackControls.isPlaying ? t.pause : t.play}
                title={playbackControls.isPlaying ? t.pause : t.play}
              >
                {playbackControls.isPlaying ? (
                  <Pause size={18} aria-hidden="true" />
                ) : (
                  <Play size={18} aria-hidden="true" />
                )}
              </button>
            )}

            <button
              type="button"
              className="playback-btn"
              onClick={playbackControls.onNext}
              disabled={playbackControls.canNext === false}
              aria-label={t.nextStep}
              title={t.nextStep}
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* RETRACTABLE VERDICT TRAY */}
        {verdict && (
          <div className={`stage-verdict-tray tone-${verdict.status}`} role="alert">
            <div className="verdict-banner">
              <div className="verdict-icon">
                {verdict.status === 'pass' ? (
                  <CheckCircle2 size={24} aria-hidden="true" />
                ) : (
                  <AlertCircle size={24} aria-hidden="true" />
                )}
              </div>
              <div className="verdict-text-group">
                <h3 className="verdict-title">{verdict.title[locale]}</h3>
                <p className="verdict-msg">{verdict.message[locale]}</p>
                {verdict.xpEarned !== undefined && (
                  <span className="verdict-xp-badge">
                    <Sparkles size={14} aria-hidden="true" />
                    +{verdict.xpEarned} XP
                  </span>
                )}
              </div>
            </div>

            <div className="verdict-actions">
              {verdict.status !== 'pass' && verdict.onTryAgain && (
                <button
                  type="button"
                  className="verdict-action-btn btn-try-again"
                  onClick={verdict.onTryAgain}
                >
                  {t.tryAgain}
                </button>
              )}
              {verdict.status === 'pass' && verdict.onNextTask && (
                <button
                  type="button"
                  className="verdict-action-btn btn-next-task"
                  onClick={verdict.onNextTask}
                >
                  <span>{t.nextTask}</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
