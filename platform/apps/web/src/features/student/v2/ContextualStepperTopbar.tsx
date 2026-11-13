import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Check,
  CloudCheck,
  AlertCircle,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Languages,
  ArrowRight,
  Map,
} from 'lucide-react';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import './contextualStepperTopbar.css';

export interface StepNode {
  id: string | number;
  label: { en: string; th: string };
  phase?: string;
  status: 'completed' | 'active' | 'upcoming';
}

export interface ContextualStepperTopbarProps {
  curriculum?: string;
  lessonTitle: { en: string; th: string };
  backHref?: string;
  onBack?: () => void;
  steps: readonly StepNode[];
  currentStepIndex: number;
  onSelectStep?: (index: number) => void;
  onPrevStep?: () => void;
  onNextStep?: () => void;
  locale: 'en' | 'th';
  onLocaleChange?: (locale: 'en' | 'th') => void;
  saveStatus?: 'saved' | 'saving' | 'error';
  onRetrySave?: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onOpenExpeditionMap?: () => void;
  autoPlay?: boolean;
  autoPlaySpeed?: 0.5 | 1 | 2;
  onToggleAutoPlay?: () => void;
  onChangeSpeed?: (speed: 0.5 | 1 | 2) => void;
  primaryAction?: {
    label: { en: string; th: string };
    onClick: () => void;
    disabled?: boolean;
    variant?: 'check' | 'next' | 'primary';
    icon?: 'check' | 'play' | 'next';
  };
  isCompleted?: boolean;
  nextLesson?: {
    href?: string;
    label: { en: string; th: string };
    onClick?: () => void;
  };
}

export function ContextualStepperTopbar({
  curriculum = 'HKICO',
  lessonTitle,
  backHref,
  onBack,
  steps,
  currentStepIndex,
  onSelectStep,
  onPrevStep,
  onNextStep,
  locale = 'th',
  onLocaleChange,
  saveStatus = 'saved',
  onRetrySave,
  soundEnabled = true,
  onToggleSound,
  onOpenExpeditionMap,
  autoPlay = false,
  autoPlaySpeed = 1,
  onToggleAutoPlay,
  onChangeSpeed,
  primaryAction,
  isCompleted = false,
  nextLesson,
}: ContextualStepperTopbarProps) {
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const totalSteps = steps.length;
  const currentStep = steps[currentStepIndex];
  const progressPercent = totalSteps > 0 ? ((currentStepIndex + 1) / totalSteps) * 100 : 0;

  const t = (locale === 'en' ? studentEn : studentTh).v2.topbar;

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (backHref) {
      window.location.href = backHref;
    }
  };

  const speeds: (0.5 | 1 | 2)[] = [0.5, 1, 2];

  return (
    <header className="contextual-stepper-topbar" role="banner" data-locale={locale}>
      {/* 2px bottom progress line for mobile viewport */}
      <div
        className="topbar-progress-line"
        style={{ width: `${progressPercent}%` }}
        role="progressbar"
        aria-valuenow={currentStepIndex + 1}
        aria-valuemin={1}
        aria-valuemax={totalSteps}
        aria-label={t.stepOf(currentStepIndex + 1, totalSteps)}
      />

      {/* LEFT SLOT: Exit Button, Curriculum Badge, Lesson Title */}
      <div className="topbar-slot topbar-slot-left">
        <button
          type="button"
          className="topbar-btn topbar-btn-back"
          onClick={handleBack}
          aria-label={t.back}
          title={t.back}
        >
          <ChevronLeft size={22} aria-hidden="true" />
        </button>

        <div className="topbar-identity">
          <span className="topbar-curriculum-badge">{curriculum}</span>
          <h1 className="topbar-lesson-title" title={lessonTitle[locale]}>
            {lessonTitle[locale]}
          </h1>
        </div>
      </div>

      {/* CENTER SLOT: Dual Stepper, Milestone Nodes, Auto-Play */}
      <div className="topbar-slot topbar-slot-center">
        {/* Prev Step Button */}
        <button
          type="button"
          className="topbar-btn topbar-btn-step-nav"
          onClick={onPrevStep}
          disabled={currentStepIndex <= 0}
          aria-label={t.prev}
          title={t.prev}
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>

        {/* Desktop & Tablet Segmented Stage Nodes */}
        <nav className="topbar-stepper-nodes" aria-label={t.stepsLabel}>
          {steps.map((step, idx) => {
            const isCurrent = idx === currentStepIndex;
            const isPast = step.status === 'completed';
            const isClickable = isPast || isCurrent;

            return (
              <button
                key={step.id}
                type="button"
                className={`topbar-step-node node-${step.status}`}
                data-status={step.status}
                aria-current={isCurrent ? 'step' : undefined}
                disabled={!isClickable}
                onClick={() => onSelectStep?.(idx)}
                aria-label={t.stepNode(step.label[locale], idx + 1)}
              >
                <span className="step-node-bubble">
                  {isPast ? (
                    <Check size={14} strokeWidth={3} aria-hidden="true" />
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </span>
                <span className="step-node-label">{step.label[locale]}</span>
              </button>
            );
          })}
        </nav>

        {/* Mobile Fractional Text Counter */}
        <div className="topbar-mobile-counter" aria-hidden="true">
          <span className="counter-current">{currentStepIndex + 1}</span>
          <span className="counter-sep">/</span>
          <span className="counter-total">{totalSteps}</span>
          {currentStep && (
            <span className="counter-label"> · {currentStep.label[locale]}</span>
          )}
        </div>

        {/* Next Step Button */}
        <button
          type="button"
          className="topbar-btn topbar-btn-step-nav"
          onClick={onNextStep}
          disabled={currentStepIndex >= totalSteps - 1}
          aria-label={t.next}
          title={t.next}
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>

        {/* Auto-Play Toggle & Speed Controller */}
        {onToggleAutoPlay && (
          <div className="topbar-autoplay-group">
            <button
              type="button"
              className={`topbar-btn topbar-btn-autoplay ${autoPlay ? 'active' : ''}`}
              onClick={onToggleAutoPlay}
              aria-label={autoPlay ? t.pause : t.autoPlay}
              title={autoPlay ? t.pause : t.autoPlay}
            >
              {autoPlay ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              <span className="autoplay-text">{autoPlay ? t.pause : t.autoPlay}</span>
            </button>

            {onChangeSpeed && (
              <div className="topbar-speed-dropdown">
                <button
                  type="button"
                  className="topbar-btn topbar-btn-speed"
                  onClick={() => setSpeedMenuOpen(!speedMenuOpen)}
                  aria-expanded={speedMenuOpen}
                  aria-label={t.speed(autoPlaySpeed)}
                >
                  <span>{autoPlaySpeed}x</span>
                </button>
                {speedMenuOpen && (
                  <div className="topbar-speed-menu" role="menu">
                    {speeds.map(s => (
                      <button
                        key={s}
                        type="button"
                        className={`speed-option ${s === autoPlaySpeed ? 'selected' : ''}`}
                        role="menuitem"
                        onClick={() => {
                          onChangeSpeed(s);
                          setSpeedMenuOpen(false);
                        }}
                      >
                        {s}x
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* RIGHT SLOT: Audio, Language Toggle, Save Status, Primary Action */}
      <div className="topbar-slot topbar-slot-right">
        {/* Expedition Map toggle */}
        {onOpenExpeditionMap && (
          <button
            type="button"
            className="topbar-btn topbar-btn-map"
            onClick={onOpenExpeditionMap}
            aria-label={t.map}
            title={t.map}
          >
            <Map size={18} aria-hidden="true" />
            <span className="topbar-map-label">{t.mapShort}</span>
          </button>
        )}

        {/* Sound toggle */}
        {onToggleSound && (
          <button
            type="button"
            className="topbar-btn topbar-btn-sound"
            onClick={onToggleSound}
            aria-label={soundEnabled ? t.soundOff : t.soundOn}
            title={soundEnabled ? t.soundOff : t.soundOn}
          >
            {soundEnabled ? (
              <Volume2 size={18} aria-hidden="true" />
            ) : (
              <VolumeX size={18} aria-hidden="true" />
            )}
          </button>
        )}

        {/* Bilingual language switcher */}
        {onLocaleChange && (
          <button
            type="button"
            className="topbar-btn topbar-btn-locale"
            onClick={() => onLocaleChange(locale === 'en' ? 'th' : 'en')}
            aria-label={t.langSwitch}
            title={t.langSwitch}
          >
            <Languages size={18} aria-hidden="true" />
            <span className="locale-code">{t.otherLocaleCode}</span>
          </button>
        )}

        {/* Save status notification */}
        <div className="topbar-save-status" data-status={saveStatus}>
          {saveStatus === 'saved' && (
            <span className="save-indicator indicator-saved" title={t.saved}>
              <CloudCheck size={18} aria-hidden="true" />
              <span className="save-label">{t.saved}</span>
            </span>
          )}
          {saveStatus === 'saving' && (
            <span className="save-indicator indicator-saving" title={t.saving}>
              <span className="save-spinner" aria-hidden="true" />
              <span className="save-label">{t.saving}</span>
            </span>
          )}
          {saveStatus === 'error' && (
            <button
              type="button"
              className="save-indicator indicator-error"
              onClick={onRetrySave}
              title={t.saveError}
            >
              <AlertCircle size={18} aria-hidden="true" />
              <span className="save-label">{t.retry}</span>
            </button>
          )}
        </div>

        {/* Primary Action Button or Next Lesson Link */}
        {isCompleted && nextLesson ? (
          <button
            type="button"
            className="topbar-primary-btn btn-next-lesson"
            onClick={() => {
              if (nextLesson.onClick) nextLesson.onClick();
              else if (nextLesson.href) window.location.href = nextLesson.href;
            }}
          >
            <span>{nextLesson.label[locale]}</span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        ) : primaryAction ? (
          <button
            type="button"
            className={`topbar-primary-btn btn-${primaryAction.variant || 'primary'}`}
            disabled={primaryAction.disabled}
            onClick={primaryAction.onClick}
          >
            {primaryAction.icon === 'check' && <Check size={18} aria-hidden="true" />}
            {primaryAction.icon === 'play' && <Play size={18} aria-hidden="true" />}
            {primaryAction.icon === 'next' && <ChevronRight size={18} aria-hidden="true" />}
            <span>{primaryAction.label[locale]}</span>
          </button>
        ) : null}
      </div>
    </header>
  );
}
