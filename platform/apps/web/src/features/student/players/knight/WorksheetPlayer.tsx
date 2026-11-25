import { useState, useCallback, useRef } from 'react';
import type { PlayerProps, Evidence } from '../../players';
import { worksheetLessons, isWorksheetComplete, type WorksheetLesson } from './tasks-worksheets';
import pongIdle from './art/pong-face-idle.webp';
import pongHappy from './art/pong-face-happy.webp';
import pongOops from './art/pong-face-oops.webp';
import pongLook from './art/pong-face-look.webp';
import { kitFaces } from './kitSprite';
import workshop from '../../chart/assets/story-r12/module-knight-3.webp';
import sceneCurtain from './art/ws-scene-curtain.webp';
import sceneBridge from './art/ws-scene-bridge.webp';
import sceneBell from './art/ws-scene-bell.webp';
import sceneSpotlight from './art/ws-scene-spotlight.webp';
import { FaceCard } from '@algorithmics/ui';
import { Check, ArrowRight, Lightbulb, CheckCircle2 } from 'lucide-react';
import { studentEn } from '../../../../i18n/student.en';
import { studentTh } from '../../../../i18n/student.th';
import './worksheet.css';

// L10's four story scenes each carry their own illustration (Meshy, 2026-11-25) instead of a shared placeholder.
const sceneArt: Record<string, string> = { curtain: sceneCurtain, bridge: sceneBridge, bell: sceneBell, spotlight: sceneSpotlight };

function ProgramExample({ hop, locale }: { hop: boolean; locale: 'en' | 'th' }) {
  const [beat, setBeat] = useState(-1);
  const th = locale === 'th';
  const frames = hop ? (th ? ['กระโดด', 'กระโดด', 'กระโดด'] : ['Hop', 'Hop', 'Hop'])
    : (th ? ['เดินขวา', 'เดินขวา', 'รอ'] : ['Move right', 'Move right', 'Wait']);
  return <div className="ws-program-example">
    <div className="ws-example-track" data-action={hop ? 'hop' : 'walk'} aria-hidden="true">
      {[0, 1, 2].map(position => <span className="ws-example-cell" key={position}>
        {position === (hop ? 1 : Math.min(2, beat + 1)) && <img key={hop ? beat : 0} className={hop && beat >= 0 ? 'ws-example-hop' : undefined} src={hop && beat >= 0 ? kitFaces.happy : kitFaces.ready} alt="" width={64} height={64} />}
      </span>)}
    </div>
    <p role="status">{beat < 0 ? (th ? 'ดูตัวอย่างทีละจังหวะ' : 'Watch the example one beat at a time.') : `${beat + 1} / ${frames.length}: ${frames[beat]}`}</p>
    <button type="button" className="ws-btn-hint" onClick={() => setBeat((beat + 1) % frames.length)}>
      {beat === frames.length - 1 ? (th ? 'ดูอีกครั้ง' : 'Replay example') : (th ? 'จังหวะถัดไป' : 'Next beat')}
    </button>
  </div>;
}

export const WORKSHEET_VERSION = 'ck-ws-2026-11-v1';

export function WorksheetPlayer({
  slug,
  locale = 'th',
  initialCode,
  initialAttempts = 0,
  initialCompleted = false,
  initialHints = 0,
  initialAnswerRevealed = false,
  initialPrediction = null,
  onProgress,
  onRun,
  onComplete
}: PlayerProps) {
  const lessonKey = slug as keyof typeof worksheetLessons;
  const lesson: WorksheetLesson | undefined = worksheetLessons[lessonKey];

  // Saved responses: Record<stepId, selectedOptionId[]>
  const [responses, setResponses] = useState<Record<string, string[]>>(() => {
    try {
      if (initialCode) {
        const parsed = JSON.parse(initialCode);
        const saved: unknown = parsed?.responses;
        if (saved && typeof saved === 'object' && !Array.isArray(saved) && lesson) {
          const entries = saved as Record<string, unknown>;
          return Object.fromEntries(lesson.steps.flatMap(step => {
            const response = entries[step.id];
            if (!Array.isArray(response) || response.length > step.answer.length || new Set(response).size !== response.length ||
              !response.every(id => typeof id === 'string' && step.options.some(option => option.id === id))) return [];
            return [[step.id, response]];
          }));
        }
      }
    } catch {
      // fallback on fresh
    }
    return {};
  });

  const [stepIndex, setStepIndex] = useState(() => {
    const firstUnsolved = lesson?.steps.findIndex(step => {
      const selected = responses[step.id];
      return selected?.length !== step.answer.length || !step.answer.every((id, i) => selected[i] === id);
    });
    return Math.max(0, firstUnsolved ?? 0);
  });
  const [showHint, setShowHint] = useState(false);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [attempts, setAttempts] = useState(initialAttempts);
  const [finished, setFinished] = useState(initialCompleted);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const submitting = useRef(false);
  const runRecorded = useRef(false);

  const step = lesson?.steps[stepIndex];
  const totalSteps = lesson?.steps.length ?? 0;

  const currentSelection = step ? (responses[step.id] ?? []) : [];

  const sequence = step?.kind === 'sequence';
  const copy = locale === 'th' ? studentTh : studentEn;
  const handleSelectOption = (optionId: string) => {
    if (!step || status === 'correct' || finished || submitting.current || saveFailed) return;
    const selection = !sequence ? [optionId]
      : currentSelection.includes(optionId) ? currentSelection.filter(id => id !== optionId)
        : [...currentSelection, optionId];
    const next = { ...responses, [step.id]: selection };
    setStatus('idle');
    setResponses(next);
    onProgress({ code: JSON.stringify({ responses: next }), attempts });
  };

  const handleCheck = async () => {
    if (!step || currentSelection.length === 0 || !lesson || finished || submitting.current) return;
    const isRight = currentSelection.length === step.answer.length &&
      step.answer.every((ans, i) => ans === currentSelection[i]);
    const code = JSON.stringify({ responses });
    const checkedAttempts = saveFailed ? attempts : attempts + 1;
    const allDone = isRight && isWorksheetComplete(lesson, responses);
    setAttempts(checkedAttempts);
    if (!allDone) {
      setStatus(isRight ? 'correct' : 'wrong');
      onProgress({ code, attempts: checkedAttempts });
      return;
    }

    const evidence: Evidence = {
      result: { error: null },
      checks: lesson.steps.map(s => ({ id: s.id, label: s.prompt, passed: true })),
      passed: true,
      contentVersion: WORKSHEET_VERSION,
      lessonId: slug,
      code,
      attempts: checkedAttempts,
      hintsUsed: initialHints,
      answerRevealed: initialAnswerRevealed,
      prediction: initialPrediction,
    };
    submitting.current = true;
    setSaving(true);
    setSaveFailed(false);
    try {
      if (!runRecorded.current) {
        await onRun(evidence);
        runRecorded.current = true;
      }
      await onComplete(evidence);
      setStatus('correct');
      setFinished(true);
    } catch {
      setSaveFailed(true);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  const handleNextStep = useCallback(() => {
    if (stepIndex < totalSteps - 1) {
      setStepIndex(i => i + 1);
      setStatus('idle');
      setShowHint(false);
    }
  }, [stepIndex, totalSteps]);

  const title = lesson?.title[locale] ?? 'Worksheet';
  const promptText = step?.prompt[locale] ?? '';
  const hintText = step?.hint[locale] ?? '';

  if (!lesson) {
    return (
      <div className="ws-container">
        <p>Lesson not found: {slug}</p>
      </div>
    );
  }

  return (
    <section className="ws-container" lang={locale}>
      {/* Top Header */}
      <header className="ws-header">
        <h1 className="ws-title">{title}</h1>
        <div className="ws-stepper" role="group" aria-label={locale === 'th' ? 'ขั้นตอนใบงาน' : 'Worksheet steps'}>
          {lesson.steps.map((s, idx) => {
            const answer = responses[s.id];
            const isAnswered = answer?.length === s.answer.length && s.answer.every((id, index) => answer[index] === id);
            const isCurrent = idx === stepIndex;
            return (
              <button
                key={s.id}
                type="button"
                className={`ws-step-dot ${isCurrent ? 'current' : ''} ${isAnswered ? 'done' : ''}`}
                disabled={saving || saveFailed}
                onClick={() => { setStepIndex(idx); setStatus('idle'); setShowHint(false); }}
                aria-label={locale === 'th' ? `ข้อที่ ${idx + 1}` : `Step ${idx + 1}`}
                aria-current={isCurrent ? 'step' : undefined}
              >
                {isAnswered ? <Check size={14} strokeWidth={3} /> : idx + 1}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Mission Card */}
      <div className="ws-card">
        <div className="ws-prompt-box">
          <span className="ws-step-badge">
            {locale === 'th' ? `ข้อที่ ${stepIndex + 1} จาก ${totalSteps}` : `Question ${stepIndex + 1} of ${totalSteps}`}
          </span>
          <h2 className="ws-prompt-text">{promptText}</h2>
          {step?.kind === 'match-scene' && <img className="ws-scene-art" src={sceneArt[step.id] ?? workshop} alt="" />}
          {step?.kind === 'find-program' && <ProgramExample key={step.id} hop={step.id === 'hop-loop'} locale={locale} />}
        </div>

        {/* Option Choices */}
        <div className="ws-options-grid" role="group" aria-label={promptText}>
          {step?.options.map(opt => {
            const isSelected = currentSelection.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                className={`ws-option-card ${isSelected ? 'selected' : ''}`}
                onClick={() => handleSelectOption(opt.id)}
                disabled={finished || saving || saveFailed || status === 'correct'}
                aria-pressed={isSelected}
              >
                <span className="ws-radio-check">
                  {isSelected && (sequence ? currentSelection.indexOf(opt.id) + 1 : <Check size={16} strokeWidth={3} />)}
                </span>
                <span className="ws-option-label">{opt.label[locale]}</span>
              </button>
            );
          })}
        </div>

        {/* Action Controls */}
        <div className="ws-actions">
          {!finished && status !== 'correct' && (
            <button
              type="button"
              className="ws-btn ws-btn-primary"
              disabled={saving || currentSelection.length === 0}
              onClick={handleCheck}
            >
              <CheckCircle2 size={18} />
              <span>{saving ? copy.saving : saveFailed ? copy.tryAgain : locale === 'th' ? 'ตรวจคำตอบ' : 'Check Answer'}</span>
            </button>
          )}

          {status === 'correct' && !finished && stepIndex < totalSteps - 1 && (
            <button
              type="button"
              className="ws-btn ws-btn-next"
              onClick={handleNextStep}
              autoFocus
            >
              <span>{locale === 'th' ? 'ข้อถัดไป' : 'Next Question'}</span>
              <ArrowRight size={18} />
            </button>
          )}

          {saveFailed && <p role="alert">{copy.saveFailed}</p>}

          {finished && (
            <div className="ws-finished-banner">
              <CheckCircle2 size={24} className="ws-success-icon" />
              <span>{locale === 'th' ? 'เก่งมาก! ทำใบงานชุดนี้สำเร็จแล้ว!' : 'Great job! Worksheet completed!'}</span>
            </div>
          )}

          <button
            type="button"
            className="ws-btn-hint"
            onClick={() => setShowHint(h => !h)}
          >
            <Lightbulb size={16} />
            <span>{locale === 'th' ? 'ขอคำใบ้' : 'Need a hint?'}</span>
          </button>
        </div>
      </div>

      {/* Pong Sidekick Feedback */}
      <aside className="ws-guide">
        <FaceCard
          face={<img src={status === 'correct' ? pongHappy : status === 'wrong' ? pongOops : showHint ? pongLook : pongIdle} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
          name={locale === 'th' ? 'ป๋อง' : 'Pong'}
          line={
            status === 'correct'
              ? (locale === 'th' ? 'ยอดเยี่ยมเลย! ตอบถูกแล้วจ้า!' : 'Fantastic! That is the right answer!')
              : status === 'wrong'
                ? (locale === 'th' ? 'ยังไม่ถูกต้องนะ ลองคิดอีกรอบจ้า' : 'Not quite right yet. Give it another thought!')
                : showHint
                  ? hintText
                  : (locale === 'th' ? 'เลือกบล็อกที่ถูกต้องแล้วกดตรวจคำตอบนะ' : 'Pick the best block, then tap Check Answer.')
          }
          lineKey={`${stepIndex}-${status}-${showHint}`}
          mood={status === 'correct' ? 'right' : status === 'wrong' ? 'wrong' : showHint ? 'look' : 'idle'}
        />
      </aside>
    </section>
  );
}
