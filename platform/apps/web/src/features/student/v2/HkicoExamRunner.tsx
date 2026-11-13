import { useState, useCallback, useMemo, useEffect } from 'react';
import {
  ContextualStepperTopbar,
  type StepNode,
} from './ContextualStepperTopbar';
import {
  Split3ZoneWorkspace,
  type MissionTask,
  type TraceLine,
} from './Split3ZoneWorkspace';
import { ExpeditionMapModal } from './ExpeditionMapModal';
import {
  hkico2024FinalPaper,
  HKICO_AVAILABLE_PAPERS,
  evaluateStageStars,
  loadExpeditionProgress,
  saveExpeditionProgress,
  isStageUnlocked,
  type ExpeditionProgress,
  type IslandPlaceKey,
} from './hkicoExamData';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import './hkicoExamRunner.css';

export type { IslandPlaceKey };

export interface ExamQuestion {
  id: string;
  questionNumber: number;
  title: { en: string; th: string };
  category:
    | 'coordinates'
    | 'heading'
    | 'loops'
    | 'variables'
    | 'logic'
    | 'arrays'
    | 'nested-loops'
    | 'strings'
    | 'search'
    | 'math-functions'
    | 'orchestration';
  islandPlace?: IslandPlaceKey;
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
  paper?: HkicoExamPaper;
  availablePapers?: readonly HkicoExamPaper[];
  onSelectPaper?: (paperId: string) => void;
  locale?: 'en' | 'th';
  onLocaleChange?: (locale: 'en' | 'th') => void;
  onExit?: () => void;
  onCompletePaper?: (results: { totalXp: number; passedQuestions: number }) => void;
  initialQuestionIndex?: number;
  /** Authenticated student identity; device-only rehearsal state is never platform progress. */
  studentId?: string;
  /** Use the containing lesson width and document flow instead of owning the viewport. */
  embedded?: boolean;
}

export function HkicoExamRunner(props: HkicoExamRunnerProps) {
  const [internalPaperId, setInternalPaperId] = useState<string>(
    props.paper?.id ?? hkico2024FinalPaper.id
  );
  const activePaperId = props.paper ? props.paper.id : internalPaperId;
  const availablePapers = props.availablePapers ?? HKICO_AVAILABLE_PAPERS;
  const currentPaper =
    availablePapers.find(p => p.id === activePaperId) ??
    props.paper ??
    hkico2024FinalPaper;

  const handleSelectPaper = (newPaperId: string) => {
    setInternalPaperId(newPaperId);
    props.onSelectPaper?.(newPaperId);
  };

  return (
    <PracticeRunner
      key={JSON.stringify([props.studentId ?? null, activePaperId])}
      {...props}
      paper={currentPaper}
      availablePapers={availablePapers}
      onSelectPaper={handleSelectPaper}
    />
  );
}

function PracticeRunner({
  paper = hkico2024FinalPaper,
  availablePapers,
  onSelectPaper,
  locale = 'th',
  onLocaleChange,
  onExit,
  onCompletePaper,
  initialQuestionIndex = 0,
  studentId,
  embedded = false,
}: HkicoExamRunnerProps) {
  const [expeditionProgress, setExpeditionProgress] = useState<ExpeditionProgress>(() =>
    loadExpeditionProgress(paper.id, studentId, paper)
  );
  const [currentQIndex, setCurrentQIndex] = useState(() =>
    isStageUnlocked(initialQuestionIndex, expeditionProgress.completedStages, paper) ? initialQuestionIndex : 0
  );
  const [stepInTrace, setStepInTrace] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoPlaySpeed, setAutoPlaySpeed] = useState<0.5 | 1 | 2>(1);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hintsUsed, setHintsUsed] = useState<Record<string, number>>({});
  const [answerRevealed, setAnswerRevealed] = useState<Record<string, boolean>>({});
  const [verdictState, setVerdictState] = useState<Record<string, 'pass' | 'fail' | undefined>>({});
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const t = (locale === 'en' ? studentEn : studentTh).v2.runner;
  const enRunner = studentEn.v2.runner;
  const thRunner = studentTh.v2.runner;
  useEffect(() => {
    saveExpeditionProgress(expeditionProgress, studentId);
  }, [expeditionProgress, studentId]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setStepInTrace(step => Math.min(step + 1, paper.questions[currentQIndex].executionTrace.length - 1));
    }, 1000 / autoPlaySpeed);
    return () => window.clearInterval(timer);
  }, [isPlaying, autoPlaySpeed, paper, currentQIndex]);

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
      const isStoredCompleted = expeditionProgress.completedStages.includes(q.id);
      const isCompleted = qVerdict === 'pass' || isStoredCompleted;
      const status: StepNode['status'] =
        isCompleted
          ? 'completed'
          : idx === currentQIndex
            ? 'active'
            : 'upcoming';

      return {
        id: q.id,
        label: {
          en: enRunner.question(q.questionNumber, q.title.en),
          th: thRunner.question(q.questionNumber, q.title.th),
        },
        status,
      };
    });
  }, [paper.questions, verdictState, expeditionProgress.completedStages, currentQIndex]);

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
    setStepInTrace(trace.length - 1);
  }, [qId, trace.length]);

  const handleVerifyAnswer = useCallback(() => {
    const finalVars = trace[trace.length - 1]?.variables ?? {};
    const passed = question.expectedOutcome.passCondition(finalVars);
    const newVerdict = passed ? 'pass' : 'fail';

    setVerdictState(prev => ({ ...prev, [qId]: newVerdict }));
    setStepInTrace(trace.length - 1);

    if (passed) {
      const stars = evaluateStageStars(true, currentHintsUsed, isRevealed);
      setExpeditionProgress(prev => {
        const completed = Array.from(new Set([...prev.completedStages, qId]));
        const updatedStars = {
          ...prev.stageStars,
          [qId]: Math.max(prev.stageStars[qId] || 0, stars),
        };
        const totalXp = 0; // Reference walkthroughs are not assessed learner work.

        const nextProgress: ExpeditionProgress = {
          paperId: paper.id,
          completedStages: completed,
          stageStars: updatedStars,
          hintsUsed: { ...prev.hintsUsed, [qId]: currentHintsUsed },
          totalXp,
          lastActiveStageIndex: currentQIndex,
        };
        return nextProgress;
      });
    }

  }, [
    trace,
    question,
    qId,
    currentHintsUsed,
    isRevealed,
    paper.id,
    paper.questions,
    currentQIndex,
    onCompletePaper,
  ]);

  const selectQuestion = (index: number) => {
    if (!isStageUnlocked(index, expeditionProgress.completedStages, paper)) return;
    setCurrentQIndex(index);
    setStepInTrace(0);
    setIsPlaying(false);
  };

  const handleNextQuestion = useCallback(() => {
    if (currentQIndex < paper.questions.length - 1 && isStageUnlocked(currentQIndex + 1, expeditionProgress.completedStages, paper)) {
      setCurrentQIndex(i => i + 1);
      setStepInTrace(0);
      setIsPlaying(false);
    }
  }, [currentQIndex, paper, expeditionProgress.completedStages]);

  const handleTryAgain = useCallback(() => {
    setVerdictState(prev => ({ ...prev, [qId]: undefined }));
    setStepInTrace(0);
    setIsPlaying(false);
  }, [qId]);

  const isAllCompleted = paper.questions.every(q => expeditionProgress.completedStages.includes(q.id));

  // Stage Simulation Visuals (Sand Seal 2.5D/3D Stage)
  const sealState = currentTraceFrame.seal;
  const stageVisual = (
    <div
      className="sand-seal-stage-canvas"
      role="region"
      aria-label={t.stageLabel}
    >
      <svg
        className="desert-svg-map"
        viewBox="-20 -20 240 140"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Atmospheric Dusk Gradient */}
          <linearGradient id="skyAtmosphere" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef3c7" />
            <stop offset="40%" stopColor="#fde68a" />
            <stop offset="80%" stopColor="#f59e0b" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>

          {/* Oasis Spring Water Radial Gradient */}
          <radialGradient id="oasisWater" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="65%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#0369a1" />
          </radialGradient>

          {/* Quicksand Trap Gradient */}
          <radialGradient id="quicksandVortex" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#450a0a" />
            <stop offset="50%" stopColor="#991b1b" />
            <stop offset="100%" stopColor="#b45309" stopOpacity="0.3" />
          </radialGradient>

          {/* Sand Seal Energy Aura */}
          <filter id="sealGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="2" stdDeviation="3.5" floodColor="#8b5cf6" floodOpacity="0.5" />
          </filter>

          {/* Beacon Halo */}
          <filter id="beaconGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#eab308" floodOpacity="0.7" />
          </filter>
        </defs>

        {/* 1. Base Sky & Horizon */}
        <rect x="-20" y="-20" width="240" height="140" fill="url(#skyAtmosphere)" />

        {/* Distant Sun Disc & Radiant Flare */}
        <circle cx="180" cy="5" r="14" fill="#fffbeb" opacity="0.6" />
        <circle cx="180" cy="5" r="8" fill="#fef08a" />

        {/* 2. Parallax Layer: Distant Mountain Ridges */}
        <path
          d="M-20 28 Q 20 18, 60 25 T 140 18 T 220 24 L 220 120 L -20 120 Z"
          fill="#d97706"
          opacity="0.25"
        />

        {/* 3. Parallax Layer: Mid Dunes */}
        <path
          d="M-20 45 Q 40 25, 95 55 T 200 42 L 220 120 L -20 120 Z"
          fill="#fcd34d"
          opacity="0.75"
        />

        {/* 4. Foreground Plateau & Dune Ridge */}
        <path
          d="M-20 72 Q 50 52, 115 82 T 220 72 L 220 120 L -20 120 Z"
          fill="#fbbf24"
          opacity="0.5"
        />

        {/* Sand Ripple Lines for 2.5D Texture */}
        <path d="M-10 65 Q 15 62, 35 66" stroke="#f59e0b" strokeWidth="0.8" fill="none" opacity="0.4" />
        <path d="M70 85 Q 95 82, 125 86" stroke="#f59e0b" strokeWidth="0.8" fill="none" opacity="0.4" />
        <path d="M140 70 Q 165 67, 185 71" stroke="#f59e0b" strokeWidth="0.8" fill="none" opacity="0.4" />

        {/* 5. Waypoints with 2.5D Elevation & Status */}
        <g className="waypoints-layer">
          {/* Camp (Start at 10, 50) */}
          <ellipse cx="10" cy="54" rx="9" ry="4" fill="rgba(0, 0, 0, 0.15)" />
          <circle cx="10" cy="50" r="10" className="waypoint-pulse-ring" fill="none" stroke="#663bc4" strokeWidth="1" />
          <circle cx="10" cy="50" r="7" fill="#663bc4" />
          {/* Camp Tent Geometry */}
          <polygon points="10,45 6,52 14,52" fill="#ffffff" opacity="0.9" />
          <text x="10" y="66" textAnchor="middle" fontSize="5.5" fontWeight="bold" fill="#1b2440">
            {t.places.camp}
          </text>

          {/* Oasis Waypoint (100, 38) */}
          <ellipse cx="100" cy="40" rx="15" ry="8" fill="url(#oasisWater)" />
          <ellipse cx="100" cy="40" rx="18" ry="10" className="oasis-ripple" fill="none" stroke="#38bdf8" strokeWidth="1" />
          {/* Palm Fronds */}
          <path d="M96 38 Q 92 30, 87 31 M98 37 Q 99 28, 105 27" stroke="#15803d" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <circle cx="100" cy="38" r="6" fill="#0284c7" />
          <text x="100" y="54" textAnchor="middle" fontSize="5.5" fontWeight="bold" fill="#1b2440">
            {t.places.oasis}
          </text>

          {/* Quicksand Hazard (130, 65) */}
          <ellipse cx="130" cy="65" rx="12" ry="7" fill="url(#quicksandVortex)" />
          <circle cx="130" cy="65" r="9" className="quicksand-vortex-ring" fill="none" stroke="#ef4444" strokeWidth="1" strokeDasharray="3 3" opacity="0.7" />
          <circle cx="130" cy="65" r="4" fill="#991b1b" />
          <polygon points="130,60 133,66 127,66" fill="#fef08a" />
          <text x="130" y="77" textAnchor="middle" fontSize="5" fontWeight="bold" fill="#991b1b">
            {t.places.sandTrap}
          </text>

          {/* Sand-Boat Yard / Goal (190, 50) */}
          <ellipse cx="190" cy="54" rx="11" ry="5" fill="rgba(0, 0, 0, 0.2)" />
          <circle cx="190" cy="50" r="11" className="waypoint-pulse-ring" fill="none" stroke="#eab308" strokeWidth="1.2" filter="url(#beaconGlow)" />
          <circle cx="190" cy="50" r="8" fill="#166534" />
          {/* Sand-Boat Sail Icon */}
          <polygon points="190,44 195,51 190,51" fill="#facc15" />
          <text x="190" y="66" textAnchor="middle" fontSize="5.5" fontWeight="bold" fill="#1b2440">
            {t.places.yard}
          </text>

          {/* Cargo Depot (Stage 5) */}
          <ellipse cx="45" cy="84" rx="10" ry="4" fill="rgba(0, 0, 0, 0.15)" />
          <rect x="39" y="74" width="12" height="9" rx="1.5" fill="#b45309" stroke="#f59e0b" strokeWidth="0.8" />
          <line x1="39" y1="78.5" x2="51" y2="78.5" stroke="#fef3c7" strokeWidth="0.5" />
          <line x1="45" y1="74" x2="45" y2="83" stroke="#fef3c7" strokeWidth="0.5" />
          <circle cx="45" cy="78" r="6" className="waypoint-pulse-ring" fill="none" stroke="#f59e0b" strokeWidth="0.8" opacity="0.6" />
          <text x="45" y="93" textAnchor="middle" fontSize="5" fontWeight="bold" fill="#1b2440">
            {t.places.cargo}
          </text>

          {/* Solar Array Grid (Stage 6) */}
          <ellipse cx="70" cy="22" rx="12" ry="4" fill="rgba(0, 0, 0, 0.15)" />
          <polygon points="63,14 77,14 75,20 61,20" fill="#0284c7" stroke="#38bdf8" strokeWidth="0.8" />
          <line x1="68" y1="14" x2="66" y2="20" stroke="#bae6fd" strokeWidth="0.5" />
          <line x1="72" y1="14" x2="70" y2="20" stroke="#bae6fd" strokeWidth="0.5" />
          <circle cx="69" cy="17" r="8" className="waypoint-pulse-ring" fill="none" stroke="#0284c7" strokeWidth="0.8" opacity="0.6" />
          <text x="69" y="27" textAnchor="middle" fontSize="5" fontWeight="bold" fill="#0369a1">
            {t.places.solarGrid}
          </text>

          {/* Ancient Rune Obelisk (Stage 7) */}
          <ellipse cx="115" cy="88" rx="8" ry="3.5" fill="rgba(0, 0, 0, 0.18)" />
          <polygon points="115,70 112,85 118,85" fill="#475569" stroke="#94a3b8" strokeWidth="0.8" />
          <polygon points="115,67 113,70 117,70" fill="#38bdf8" />
          <circle cx="115" cy="78" r="7" className="waypoint-pulse-ring" fill="none" stroke="#818cf8" strokeWidth="0.8" opacity="0.6" />
          <text x="115" y="95" textAnchor="middle" fontSize="5" fontWeight="bold" fill="#334155">
            {t.places.runes}
          </text>

          {/* Dust Storm Pass Hazard (Stage 8) */}
          <ellipse cx="155" cy="24" rx="13" ry="6" fill="rgba(245, 158, 11, 0.25)" />
          <circle cx="155" cy="24" r="9" className="quicksand-vortex-ring" fill="none" stroke="#d97706" strokeWidth="1" strokeDasharray="3 2" />
          <circle cx="155" cy="24" r="3.5" fill="#b45309" />
          <text x="155" y="36" textAnchor="middle" fontSize="5" fontWeight="bold" fill="#b45309">
            {t.places.stormPass}
          </text>

          {/* Canyon Sluice Gate (Stage 9) */}
          <ellipse cx="175" cy="83" rx="10" ry="4" fill="rgba(0, 0, 0, 0.2)" />
          <rect x="169" y="72" width="4" height="10" fill="#334155" rx="1" />
          <rect x="177" y="72" width="4" height="10" fill="#334155" rx="1" />
          <line x1="171" y1="74" x2="179" y2="74" stroke="#e2e8f0" strokeWidth="1.5" />
          <line x1="171" y1="78" x2="179" y2="78" stroke="#e2e8f0" strokeWidth="1.5" />
          <circle cx="175" cy="76" r="7" className="waypoint-pulse-ring" fill="none" stroke="#ef4444" strokeWidth="0.8" opacity="0.6" />
          <text x="175" y="91" textAnchor="middle" fontSize="5" fontWeight="bold" fill="#1e293b">
            {t.places.sluiceGate}
          </text>

          {/* Grand Citadel Terminal Port (Stage 10) */}
          <ellipse cx="212" cy="54" rx="14" ry="5.5" fill="rgba(0, 0, 0, 0.25)" />
          <circle cx="212" cy="48" r="13" className="waypoint-pulse-ring" fill="none" stroke="#fbbf24" strokeWidth="1.5" filter="url(#beaconGlow)" />
          <circle cx="212" cy="48" r="8.5" fill="#f59e0b" />
          {/* Citadel Spires & Golden Dome */}
          <polygon points="212,38 208,47 216,47" fill="#fbbf24" />
          <circle cx="212" cy="38" r="2.2" fill="#fef08a" />
          <text x="212" y="64" textAnchor="middle" fontSize="5.5" fontWeight="bold" fill="#78350f">
            {t.places.citadel}
          </text>
        </g>

        {/* Expedition Journey Trail Guide */}
        <path
          d="M 10,50 Q 55,44 100,38 T 130,65 T 190,50 T 45,80 T 70,20 T 115,82 T 155,24 T 175,78 T 212,48"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="1"
          strokeDasharray="2 3"
          opacity="0.35"
        />

        {/* 6. Sand Seal Trail with Motion Wake */}
        <polyline
          points={trace.slice(0, stepInTrace + 1).map(f => `${f.seal.x},${f.seal.y}`).join(' ')}
          fill="none"
          stroke="#663bc4"
          strokeWidth="2.5"
          strokeDasharray="4 2"
          strokeLinecap="round"
        />

        {/* 7. Animated Sand Seal Sprite with 2.5D Motion */}
        <g
          className="sand-seal-sprite"
          transform={`translate(${sealState.x}, ${sealState.y}) rotate(${sealState.heading})`}
          filter="url(#sealGlow)"
        >
          {/* Sand wake ripples trailing behind flippers */}
          <path
            className="sand-wake-arc"
            d="M-8 -7 Q -14 -10, -18 -8"
            stroke="#f59e0b"
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />
          <path
            className="sand-wake-arc"
            d="M-8 7 Q -14 10, -18 8"
            stroke="#f59e0b"
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />

          {/* Seal Body & Whiskers */}
          <ellipse cx="0" cy="0" rx="9.5" ry="6.2" fill="#663bc4" />
          <circle cx="6.5" cy="0" r="4.8" fill="#8b5cf6" />
          {/* Eyes with catchlight */}
          <circle cx="8.5" cy="-1.8" r="1.2" fill="#ffffff" />
          <circle cx="8.8" cy="-1.8" r="0.6" fill="#1b2440" />
          {/* Cute Whisker Lines */}
          <line x1="10" y1="0.5" x2="13" y2="0" stroke="#ede9fe" strokeWidth="0.6" />
          <line x1="10" y1="1.5" x2="13" y2="2.5" stroke="#ede9fe" strokeWidth="0.6" />
          {/* Flipper Fins with slither rotation */}
          <ellipse cx="-1.5" cy="-6.5" rx="4.2" ry="2.2" fill="#7c3aed" transform="rotate(-18 -1.5 -6.5)" />
          <ellipse cx="-1.5" cy="6.5" rx="4.2" ry="2.2" fill="#7c3aed" transform="rotate(18 -1.5 6.5)" />
          {/* Scarf / Explorer Band */}
          <path d="M3 -3.5 Q 4 0, 3 3.5" stroke="#f59e0b" strokeWidth="1.5" fill="none" />
          {/* Tail */}
          <polygon points="-9,0 -14,-4.5 -12,0 -14,4.5" fill="#7c3aed" />
        </g>

        {/* 8. Mini Compass Rose HUD (Top-Right) */}
        <g className="compass-widget" transform="translate(210, 10)">
          <circle cx="0" cy="0" r="8" fill="rgba(15, 23, 42, 0.75)" stroke="rgba(255, 255, 255, 0.25)" strokeWidth="0.8" />
          <text x="0" y="-4" textAnchor="middle" fontSize="3.5" fontWeight="bold" fill="#f87171">N</text>
          {/* Directional Needle */}
          <g className="compass-needle" transform={`rotate(${sealState.heading})`}>
            <polygon points="0,-6 2,0 -2,0" fill="#f87171" />
            <polygon points="0,6 2,0 -2,0" fill="#cbd5e1" />
          </g>
        </g>
      </svg>
    </div>
  );

  return (
    <div className={`hkico-exam-runner${embedded ? ' hkico-exam-runner-embedded' : ''}`} data-locale={locale}>
      {/* 1. Contextual Stepper Top Bar */}
      <ContextualStepperTopbar
        curriculum={t.curriculum}
        lessonTitle={paper.title}
        onBack={onExit}
        steps={topBarSteps}
        currentStepIndex={currentQIndex}
        onSelectStep={selectQuestion}
        onPrevStep={() => {
          if (currentQIndex > 0) {
            setCurrentQIndex(i => i - 1);
            setStepInTrace(0);
            setIsPlaying(false);
          }
        }}
        onNextStep={handleNextQuestion}
        locale={locale}
        onLocaleChange={onLocaleChange}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled(s => !s)}
        onOpenExpeditionMap={() => setIsMapModalOpen(true)}
        autoPlay={isPlaying}
        autoPlaySpeed={autoPlaySpeed}
        onToggleAutoPlay={handleTogglePlay}
        onChangeSpeed={setAutoPlaySpeed}
        primaryAction={{
          label: { en: enRunner.reviewTrace, th: thRunner.reviewTrace },
          onClick: handleVerifyAnswer,
          variant: 'check',
          icon: 'check',
        }}
        isCompleted={isAllCompleted}
        nextLesson={
          isAllCompleted
            ? {
                label: { en: enRunner.finish, th: thRunner.finish },
                onClick: () =>
                  onCompletePaper?.({
                    totalXp: 0,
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
          fuel: sealState.fuel,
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
                    ? { en: enRunner.reviewed, th: thRunner.reviewed }
                    : { en: enRunner.mismatch, th: thRunner.mismatch },
                message:
                  verdict === 'pass'
                    ? question.expectedOutcome.passMessage
                    : question.expectedOutcome.failMessage,
                xpEarned: undefined,
                onTryAgain: handleTryAgain,
                onNextTask:
                  currentQIndex < paper.questions.length - 1
                    ? handleNextQuestion
                    : undefined,
              }
            : undefined
        }
      />

      {/* 3. Desert Expedition Map & Milestones Modal */}
      <ExpeditionMapModal
        isOpen={isMapModalOpen}
        onClose={() => setIsMapModalOpen(false)}
        locale={locale}
        paper={paper}
        availablePapers={availablePapers}
        onSelectPaper={onSelectPaper}
        currentStageIndex={currentQIndex}
        completedStages={expeditionProgress.completedStages}
        stageStars={expeditionProgress.stageStars}
        onSelectStage={selectQuestion}
      />
    </div>
  );
}
