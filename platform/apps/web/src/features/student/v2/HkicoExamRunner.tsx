import { useState, useCallback, useMemo } from 'react';
import {
  ContextualStepperTopbar,
  type StepNode,
} from './ContextualStepperTopbar';
import {
  Split3ZoneWorkspace,
  type MissionTask,
  type TraceLine,
} from './Split3ZoneWorkspace';
import './hkicoExamRunner.css';

export interface ExamQuestion {
  id: string;
  questionNumber: number;
  title: { en: string; th: string };
  category: 'coordinates' | 'heading' | 'loops' | 'variables' | 'logic';
  task: MissionTask;
  traceCode: readonly TraceLine[];
  executionTrace: readonly {
    lineNum: number;
    variables: Record<string, string | number | boolean>;
    seal: { x: number; y: number; heading: number; fuel: number };
  }[];
  expectedOutcome: {
    finalVariables: Record<string, string | number | boolean>;
    passCondition: (vars: Record<string, string | number | boolean>) => boolean;
    failMessage: { en: string; th: string };
    passMessage: { en: string; th: string };
  };
  xpReward: number;
}

export interface HkicoExamPaper {
  id: string;
  year: number;
  season: { en: string; th: string };
  title: { en: string; th: string };
  storyCompanion: {
    name: { en: string; th: string };
    species: { en: string; th: string };
    role: { en: string; th: string };
  };
  questions: readonly ExamQuestion[];
}

export interface HkicoExamRunnerProps {
  paper: HkicoExamPaper;
  locale?: 'en' | 'th';
  onLocaleChange?: (locale: 'en' | 'th') => void;
  onExit?: () => void;
  onCompletePaper?: (results: { totalXp: number; passedQuestions: number }) => void;
  initialQuestionIndex?: number;
}

export function HkicoExamRunner({
  paper,
  locale = 'th',
  onLocaleChange,
  onExit,
  onCompletePaper,
  initialQuestionIndex = 0,
}: HkicoExamRunnerProps) {
  const [currentQIndex, setCurrentQIndex] = useState(initialQuestionIndex);
  const [stepInTrace, setStepInTrace] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoPlaySpeed, setAutoPlaySpeed] = useState<0.5 | 1 | 2>(1);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hintsUsed, setHintsUsed] = useState<Record<string, number>>({});
  const [answerRevealed, setAnswerRevealed] = useState<Record<string, boolean>>({});
  const [verdictState, setVerdictState] = useState<Record<string, 'pass' | 'fail' | undefined>>({});

  const question = paper.questions[currentQIndex] ?? paper.questions[0];
  const qId = question.id;
  const trace = question.executionTrace;
  const currentTraceFrame = trace[stepInTrace] ?? trace[0];
  const prevTraceFrame = stepInTrace > 0 ? trace[stepInTrace - 1] : undefined;

  const currentHintsUsed = hintsUsed[qId] ?? 0;
  const isRevealed = answerRevealed[qId] ?? false;
  const verdict = verdictState[qId];

  // Steps mapped for contextual top bar
  const topBarSteps: readonly StepNode[] = useMemo(() => {
    return paper.questions.map((q, idx) => {
      const qVerdict = verdictState[q.id];
      const status: StepNode['status'] =
        qVerdict === 'pass'
          ? 'completed'
          : idx === currentQIndex
            ? 'active'
            : 'upcoming';

      return {
        id: q.id,
        label: {
          en: `Q${q.questionNumber}: ${q.title.en}`,
          th: `ข้อ ${q.questionNumber}: ${q.title.th}`,
        },
        status,
      };
    });
  }, [paper.questions, verdictState, currentQIndex]);

  const handleNextStep = useCallback(() => {
    if (stepInTrace < trace.length - 1) {
      setStepInTrace(s => s + 1);
    }
  }, [stepInTrace, trace.length]);

  const handlePrevStep = useCallback(() => {
    if (stepInTrace > 0) {
      setStepInTrace(s => s - 1);
    }
  }, [stepInTrace]);

  const handleRewind = useCallback(() => {
    setStepInTrace(0);
    setIsPlaying(false);
  }, []);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying(p => !p);
  }, []);

  const handleUseHint = useCallback((hintIdx: number) => {
    setHintsUsed(prev => ({
      ...prev,
      [qId]: Math.max(prev[qId] ?? 0, hintIdx + 1),
    }));
  }, [qId]);

  const handleRevealAnswer = useCallback(() => {
    setAnswerRevealed(prev => ({ ...prev, [qId]: true }));
    // Step to the end of the trace
    setStepInTrace(trace.length - 1);
  }, [qId, trace.length]);

  const handleVerifyAnswer = useCallback(() => {
    const finalVars = trace[trace.length - 1]?.variables ?? {};
    const passed = question.expectedOutcome.passCondition(finalVars);
    const newVerdict = passed ? 'pass' : 'fail';

    setVerdictState(prev => ({ ...prev, [qId]: newVerdict }));
    setStepInTrace(trace.length - 1);

    if (passed && currentQIndex === paper.questions.length - 1) {
      onCompletePaper?.({
        totalXp: paper.questions.reduce((sum, q) => sum + q.xpReward, 0),
        passedQuestions: paper.questions.length,
      });
    }
  }, [trace, question, qId, currentQIndex, paper.questions, onCompletePaper]);

  const handleNextQuestion = useCallback(() => {
    if (currentQIndex < paper.questions.length - 1) {
      setCurrentQIndex(i => i + 1);
      setStepInTrace(0);
      setIsPlaying(false);
    }
  }, [currentQIndex, paper.questions.length]);

  const handleTryAgain = useCallback(() => {
    setVerdictState(prev => ({ ...prev, [qId]: undefined }));
    setStepInTrace(0);
    setIsPlaying(false);
  }, [qId]);

  const isAllCompleted = paper.questions.every(q => verdictState[q.id] === 'pass');

  // Stage Simulation Visuals (Sand Seal Stage)
  const sealState = currentTraceFrame.seal;
  const stageVisual = (
    <div
      className="sand-seal-stage-canvas"
      role="region"
      aria-label={
        locale === 'th'
          ? 'เวทีจำลองการเดินทางของแมวน้ำทราย'
          : 'Sand Seal Desert Simulation Canvas'
      }
    >
      <svg
        className="desert-svg-map"
        viewBox="-20 -20 240 140"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Desert Dunes Gradient Background */}
        <defs>
          <linearGradient id="duneGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef3c7" />
            <stop offset="50%" stopColor="#fde68a" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.8" />
          </linearGradient>
          <filter id="sealGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#663bc4" floodOpacity="0.4" />
          </filter>
        </defs>

        {/* Dunes Terrain Path */}
        <rect x="-20" y="-20" width="240" height="140" fill="url(#duneGradient)" />
        <path
          d="M-20 40 Q 40 20, 90 50 T 200 40 L 220 120 L -20 120 Z"
          fill="#fcd34d"
          opacity="0.6"
        />
        <path
          d="M-20 70 Q 50 50, 110 80 T 220 70 L 220 120 L -20 120 Z"
          fill="#fbbf24"
          opacity="0.4"
        />

        {/* Waypoints */}
        <g className="waypoints-layer">
          {/* Camp (Start) */}
          <circle cx="10" cy="50" r="7" fill="#663bc4" />
          <text x="10" y="65" textAnchor="middle" fontSize="6" fontWeight="bold" fill="#1b2440">
            Camp
          </text>

          {/* Oasis Waypoint */}
          <circle cx="100" cy="40" r="7" fill="#0284c7" />
          <text x="100" y="55" textAnchor="middle" fontSize="6" fontWeight="bold" fill="#1b2440">
            Oasis
          </text>

          {/* Workshop / Destination */}
          <circle cx="190" cy="50" r="7" fill="#166534" />
          <text x="190" y="65" textAnchor="middle" fontSize="6" fontWeight="bold" fill="#1b2440">
            Yard
          </text>

          {/* Quicksand Hazard */}
          <circle cx="60" cy="70" r="8" fill="#9c263d" opacity="0.35" />
          <circle cx="60" cy="70" r="4" fill="#9c263d" opacity="0.7" />
          <text x="60" y="84" textAnchor="middle" fontSize="5" fontWeight="bold" fill="#9c263d">
            Sand Trap
          </text>
        </g>

        {/* Sand Seal Trail */}
        <polyline
          points={trace.slice(0, stepInTrace + 1).map(f => `${f.seal.x},${f.seal.y}`).join(' ')}
          fill="none"
          stroke="#663bc4"
          strokeWidth="2.5"
          strokeDasharray="4 2"
          strokeLinecap="round"
        />

        {/* Animated Sand Seal Sprite */}
        <g
          className="sand-seal-sprite"
          transform={`translate(${sealState.x}, ${sealState.y}) rotate(${sealState.heading})`}
          filter="url(#sealGlow)"
        >
          {/* Seal Body & Whiskers */}
          <ellipse cx="0" cy="0" rx="9" ry="6" fill="#663bc4" />
          <circle cx="6" cy="0" r="4.5" fill="#8b5cf6" />
          {/* Cute Eyes */}
          <circle cx="8" cy="-1.5" r="1" fill="#ffffff" />
          <circle cx="8.3" cy="-1.5" r="0.5" fill="#1b2440" />
          {/* Flipper Fins */}
          <ellipse cx="-2" cy="-6" rx="4" ry="2" fill="#7c3aed" transform="rotate(-20 -2 -6)" />
          <ellipse cx="-2" cy="6" rx="4" ry="2" fill="#7c3aed" transform="rotate(20 -2 6)" />
          {/* Tail */}
          <polygon points="-9,0 -14,-4 -12,0 -14,4" fill="#7c3aed" />
        </g>
      </svg>
    </div>
  );

  return (
    <div className="hkico-exam-runner" data-locale={locale}>
      {/* 1. Contextual Stepper Top Bar */}
      <ContextualStepperTopbar
        curriculum="HKICO 2024"
        lessonTitle={paper.title}
        onBack={onExit}
        steps={topBarSteps}
        currentStepIndex={currentQIndex}
        onSelectStep={idx => {
          setCurrentQIndex(idx);
          setStepInTrace(0);
          setIsPlaying(false);
        }}
        onPrevStep={() => {
          if (currentQIndex > 0) {
            setCurrentQIndex(i => i - 1);
            setStepInTrace(0);
            setIsPlaying(false);
          }
        }}
        onNextStep={() => {
          if (currentQIndex < paper.questions.length - 1) {
            setCurrentQIndex(i => i + 1);
            setStepInTrace(0);
            setIsPlaying(false);
          }
        }}
        locale={locale}
        onLocaleChange={onLocaleChange}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled(s => !s)}
        autoPlay={isPlaying}
        autoPlaySpeed={autoPlaySpeed}
        onToggleAutoPlay={handleTogglePlay}
        onChangeSpeed={setAutoPlaySpeed}
        primaryAction={{
          label: { en: 'Verify Output', th: 'ตรวจผลลัพธ์' },
          onClick: handleVerifyAnswer,
          variant: 'check',
          icon: 'check',
        }}
        isCompleted={isAllCompleted}
        nextLesson={
          isAllCompleted
            ? {
                label: { en: 'Complete Exam', th: 'ส่งข้อสอบฉบับนี้' },
                onClick: () =>
                  onCompletePaper?.({
                    totalXp: paper.questions.reduce((sum, q) => sum + q.xpReward, 0),
                    passedQuestions: paper.questions.length,
                  }),
              }
            : undefined
        }
      />

      {/* 2. Split 3-Zone Workspace */}
      <Split3ZoneWorkspace
        locale={locale}
        traceCode={question.traceCode}
        activeLine={currentTraceFrame.lineNum}
        variables={currentTraceFrame.variables}
        previousVariables={prevTraceFrame?.variables}
        task={question.task}
        hintsUsed={currentHintsUsed}
        onUseHint={handleUseHint}
        answerRevealed={isRevealed}
        onRevealAnswer={handleRevealAnswer}
        stageContent={stageVisual}
        telemetry={{
          x: sealState.x,
          y: sealState.y,
          direction: sealState.heading,
          step: stepInTrace + 1,
          totalSteps: trace.length,
        }}
        playbackControls={{
          canPrev: stepInTrace > 0,
          canNext: stepInTrace < trace.length - 1,
          isPlaying,
          onPrev: handlePrevStep,
          onNext: handleNextStep,
          onRewind: handleRewind,
          onTogglePlay: handleTogglePlay,
        }}
        verdict={
          verdict
            ? {
                status: verdict,
                title:
                  verdict === 'pass'
                    ? { en: 'Question Solved!', th: 'ตอบถูกต้อง!' }
                    : { en: 'Output Mismatch', th: 'ผลลัพธ์ยังไม่ตรง' },
                message:
                  verdict === 'pass'
                    ? question.expectedOutcome.passMessage
                    : question.expectedOutcome.failMessage,
                xpEarned: verdict === 'pass' ? question.xpReward : undefined,
                onTryAgain: handleTryAgain,
                onNextTask:
                  currentQIndex < paper.questions.length - 1
                    ? handleNextQuestion
                    : undefined,
              }
            : undefined
        }
      />
    </div>
  );
}
