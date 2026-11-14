// P1-B (PLAN_NOW sec 8, the Owner 13 Nov GO): the lesson's loading states, built from the kit only.
// - Opening a lesson (its row not read yet), and the code runner getting ready: the kit's orbital rings with the words and
//   the time waited. Nothing shows for the first 200 ms, so a quick load never flashes.
// - An HKICO lesson whose row is read but whose player is still coming (frame): the real 3-zone workspace with the same zone
//   icons and titles the lesson shows (zone 1 says "Your code" or "Line-by-line trace" by step, which is not known yet, so
//   its title is a shimmer bar, never a guess), shimmer bars in the trace and task zones, and the stage zone already showing the desert
//   sand-boat scene with Pong riding it, so the stage does not change picture when the 3D desert takes over.
// After 15 s every state says so in words, with what the learner can do. A loader is a view of a wait the page already
// has: it never drives it, never shows a made-up percentage and never claims anything was saved.
import { useEffect, useState } from 'react';
import { ClipboardList, CodeXml } from 'lucide-react';
import { LessonSkeleton, OrbitalLoader, SandBoatScene, StageLoading, formatElapsed } from '@algorithmics/ui';
import type { Locale } from '../types.ts';
import { lessonLoadingCopy } from './lessonLoadingCopy.ts';
import './lessonLoading.css';

/** Pong's own still (the real seal from desert-assets/pong.glb), the same picture the trail uses. */
const PONG = new URL('../pysteps/pong-trail.webp', import.meta.url).href;
/** No loader before this (ms): a quick load shows nothing. */
export const LOADING_DELAY = 200;
/** From this (ms) the loader says the wait is long and what to do. */
export const LOADING_SLOW = 15000;

/** Seconds since the loader mounted, ticking once a second. */
function useSeconds() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const tick = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(tick);
  }, []);
  return seconds;
}

export function LessonLoading({ locale, phase = 'lesson', frame = false }: {
  locale: Locale;
  /** What is being waited for: the lesson itself, or the code runner. */
  phase?: 'lesson' | 'runtime';
  /** An HKICO lesson whose row is known: show the 3-zone workspace frame instead of the rings alone. */
  frame?: boolean;
}) {
  const t = lessonLoadingCopy[locale];
  const seconds = useSeconds();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const delay = setTimeout(() => setVisible(true), LOADING_DELAY);
    return () => clearTimeout(delay);
  }, []);
  const slow = seconds * 1000 >= LOADING_SLOW;
  const elapsed = formatElapsed(seconds);
  if (frame) {
    // The frame shows at once: it holds the lesson's own place, so the page does not jump when the lesson lands.
    return <div className="lesson-load" data-frame="" lang={locale}>
      <LessonSkeleton label={t.workspace} titles={{ trace: null, task: t.taskZone, stage: t.stageZone }}
        icons={{ trace: <CodeXml size={20} strokeWidth={2.25}/>, task: <ClipboardList size={20} strokeWidth={2.25}/> }}
        loading={{ trace: t.loadingTrace, task: t.loadingTask, stage: t.loadingStage }}
        stage={<div className="lesson-load-stage"><StageLoading scene={<SandBoatScene rider={PONG}/>} label={slow ? t.slow : t.stage} elapsed={elapsed} tips={[t.tips[2]]}/></div>}/>
    </div>;
  }
  return <div className="lesson-load" data-pending={!visible || undefined} lang={locale}>
    {visible && <OrbitalLoader label={slow ? t.slow : t[phase]} elapsed={elapsed} size={64}/>}
  </div>;
}
