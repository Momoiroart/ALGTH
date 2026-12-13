// Mars Academy lesson player (lessons.kind = 'mars'; Owner #10114/#10118, #11811 "ก": replaces the e8bffe4a SET 6-7 page).
// A game page: the Rover's program on the left (a real Blockly workspace, Scratch look, our own Rover blocks on the shared
// engine), the Mars stage on the right (A Basecamp look, #10986). Missions 1-4 then "build your own" (form C). Each run
// plays on the stage; a pass unlocks the next mission. Progress: the draft is the passed missions and the current program
// as JSON. When every mission has passed, one run with one check per mission is recorded, then complete_lesson (XP once).
// First-time blocks get the shared intro (cutscene + hands-on tutorial, Owner #11777).
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Blocks, Flag, Lightbulb, Radio, RotateCcw, X } from 'lucide-react';
import { cue, isCalm } from '@algorithmics/course-sdk';
import { runRover, planTurns, type RoverRun } from '@algorithmics/posn/rover';
import { MARS_M1_VERSION, isMarsSlug, marsLessons, type MarsMission, type MarsSlug } from '@algorithmics/posn/mars';
import { RoverWorkspace, useNarrowPalette, type RoverWorkspaceHandle } from '@algorithmics/posn/mars-workspace';
import { FeatureIntro, useIntroLearner } from '../../intro/FeatureIntro';
import { intros as introMemoryStore } from '../../intro/introMemory';
import type { Evidence, PlayerModule, PlayerProps } from '../../players';
import { marsCopy, missLine } from './copy';
import type { MarsFallback } from './marsScene';
import { useMarsCamera } from './MarsCamera';
import { MarsBoard } from './MarsBoard';
import roverStill from './art/rover-hero.webp';
import cadetArt from './art/cadet.svg';
import './mars.css';
import { ShowpiecePlayer } from './ShowpiecePlayer';
import { starterProject } from '@algorithmics/posn/mars-showpiece';

const MarsStage3D = lazy(() => import('./MarsStage3D'));

interface Draft { v: 2; passed: string[]; at: number; programs: Record<string, unknown> }
const emptyDraft = (): Draft => ({ v: 2, passed: [], at: 0, programs: {} });
export function readDraft(code: string, missions: readonly MarsMission[]): Draft {
  try {
    const d = JSON.parse(code) as Partial<Draft>;
    if (d?.v !== 2 || !Array.isArray(d.passed)) return emptyDraft();
    const ids = new Set(missions.map(m => m.id));
    const passed = d.passed.filter(id => ids.has(id));
    const at = Math.min(Math.max(0, Number(d.at) || 0), missions.length - 1);
    return { v: 2, passed, at, programs: d.programs && typeof d.programs === 'object' ? d.programs : {} };
  } catch { return emptyDraft(); }
}
/** A mission is open once every mission before it has passed (the first is always open). */
export const openMission = (draft: Draft, missions: readonly MarsMission[], i: number) => missions.slice(0, i).every(m => draft.passed.includes(m.id));

export function lessonEvidence(draft: Draft, missions: readonly MarsMission[], slug: MarsSlug, attempts: number, prediction: Evidence['prediction']): Evidence {
  const checks = missions.map((m, i) => ({ id: m.id, label: { en: `Mission ${i + 1}`, th: `ภารกิจ ${i + 1}` }, passed: draft.passed.includes(m.id) }));
  return { result: { error: null }, checks, passed: checks.every(c => c.passed), contentVersion: MARS_M1_VERSION, lessonId: slug,
    code: JSON.stringify(draft), attempts, hintsUsed: 0, answerRevealed: false, prediction };
}

function MarsPlayer({ slug, locale, initialCode, initialAttempts = 0, initialCompleted, initialPrediction, onProgress, onRun, onComplete }: PlayerProps) {
  const lesson = marsLessons[slug as MarsSlug];
  const missions = lesson.missions;
  const t = marsCopy[locale];
  const [draft, setDraft] = useState(() => readDraft(initialCode, missions));
  const [index, setIndex] = useState(() => draft.at);
  const mission = missions[index]!;
  const [attempts, setAttempts] = useState(initialAttempts);
  const [run, setRun] = useState<RoverRun | null>(null);
  const [playing, setPlaying] = useState(false);
  const [line, setLine] = useState<{ text: string; mood: 'coach' | 'right' | 'look' } | null>(null);
  const [saving, setSaving] = useState<'idle' | 'busy' | 'done' | 'failed'>(initialCompleted ? 'done' : 'idle');
  const [blocks, setBlocks] = useState(0);
  const [lap, setLap] = useState<{ lap: number; of: number } | null>(null);
  const [signal, setSignal] = useState(0);
  const { cameraView, button: cameraButton } = useMarsCamera(locale);
  const [fallback, setFallback] = useState<MarsFallback | null>(() => isCalm() && typeof WebGL2RenderingContext === 'undefined' ? 'calm' : null);
  const [hintOpen, setHintOpen] = useState(false);
  const workspace = useRef<RoverWorkspaceHandle>(null);
  const stageApi = useRef<{ play(run: RoverRun): Promise<void>; reset(): void; signal?(): void } | null>(null);
  const [dragged, setDragged] = useState(false);
  const [flagRun, setFlagRun] = useState(false);
  // Narrow screens: the palette drawer (closed by default; RoverWorkspace closes it after a drop or a tap on the canvas,
  // and focus stays where the learner is). The toggle, X and Escape close it and put focus back on the toggle.
  const narrow = useNarrowPalette();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const paletteToggle = useRef<HTMLButtonElement>(null);
  const setPalette = (open: boolean) => {
    workspace.current?.setPalette(open);
    if (open) paletteToggle.current?.closest('.mars-code')?.scrollIntoView?.({ block: 'nearest' });
    else paletteToggle.current?.focus();
  };
  const paletteId = `mars-blocks-${mission.id}`;
  // Capture phase: runs before Blockly's own flyout Escape (which would move focus into the workspace), from the toggle,
  // the X or anywhere in the drawer.
  const paletteKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !paletteOpen) return;
    event.preventDefault(); event.stopPropagation(); setPalette(false);
  };

  // A new mission: clear the run, Rover back to the start, the mission's coach line.
  useEffect(() => {
    setRun(null); setLap(null); setSignal(0); stageApi.current?.reset();
    setLine({ text: mission.copy[locale].coach, mood: 'coach' });
  }, [mission, locale]);

  const save = useCallback((next: Draft, runs: number) => { setDraft(next); onProgress({ code: JSON.stringify(next), attempts: runs }); }, [onProgress]);

  const go = async () => {
    const ws = workspace.current; if (!ws || playing) return;
    const program = ws.save();
    const result = runRover(program, mission.map, mission.maxBlocks, { requireEvent: mission.requiresEvent, minEvents: mission.minEvents });
    const runs = attempts + 1; setAttempts(runs); setFlagRun(true);
    setRun(result); setPlaying(true); setLine(null); cue('tap');
    await stageApi.current?.play(result);
    setPlaying(false);
    const programs = { ...draft.programs, [mission.id]: program };
    if (result.passed) {
      cue('pass');
      const passed = draft.passed.includes(mission.id) ? draft.passed : [...draft.passed, mission.id];
      const next: Draft = { v: 2, passed, at: Math.min(index + 1, missions.length - 1), programs };
      save(next, runs);
      setLine({ text: mission.build ? t.builtIt : t.missionDone, mood: 'right' });
      if (passed.length === missions.length && saving !== 'done') {
        setSaving('busy');
        try { const evidence = lessonEvidence(next, missions, slug as MarsSlug, runs, initialPrediction ?? null); await onRun(evidence); await onComplete(evidence); setSaving('done'); cue('win'); }
        catch { setSaving('failed'); setLine({ text: t.saveFailed, mood: 'look' }); }
      }
    } else {
      cue('look'); save({ ...draft, programs }, runs);
      setLine({ text: missLine(locale, result), mood: 'look' });
    }
  };
  const reset = () => { if (playing) return; setRun(null); setLap(null); setSignal(0); stageApi.current?.reset(); setLine({ text: mission.copy[locale].coach, mood: 'coach' }); };
  const nextMission = () => { if (index < missions.length - 1 && openMission(draft, missions, index + 1)) setIndex(index + 1); };
  const passedHere = draft.passed.includes(mission.id);

  // The shared first-time intro, one feature at a time (hold the rest).
  // A feature already seen on this device renders nothing and never calls onFinish, so it leaves the queue here.
  const learner = useIntroLearner();
  const intros = useMemo(() => mission.firstTime.filter(id => !introMemoryStore.seen(learner, id)), [mission, learner]);
  type IntroKey = keyof typeof marsCopy.en.intro;
  // Phone with the drawer closed: the palette steps point at the "Blocks" toggle and ask to open it first;
  // once open (and on desktop) they point at the palette with the usual drag line.
  const drawerClosed = narrow && !paletteOpen;
  const paletteTarget = drawerClosed ? '.mars-code .mars-palette-toggle' : '.mars-code .blocklyFlyout';
  const introSpec: Record<string, { key: IntroKey; target: string; done: boolean; palette?: true }> = {
    'mars.drag-block': { key: 'drag', target: paletteTarget, done: dragged, palette: true },
    'mars.green-flag': { key: 'flag', target: '.mars-run', done: flagRun },
    'mars.drop-battery': { key: 'drop', target: '.mars-stage', done: !!run?.dropped },
    'mars.turn': { key: 'turn', target: paletteTarget, done: !!run?.steps.some(s => s.did === 'left' || s.did === 'right'), palette: true },
    'mars.fix-bug': { key: 'fix', target: '.mars-run', done: !!run },
    'mars.repeat': { key: 'repeat', target: paletteTarget, done: !!run?.steps.some(s => s.did === 'lap'), palette: true },
    'mars.plan': { key: 'plan', target: '.mars-stage', done: !!run },
    'mars.event': { key: 'event', target: '.mars-signal', done: !!run?.events },
  };
  const words = (key: IntroKey, part: 'title' | 'caption' | 'say') => ({ en: marsCopy.en.intro[key][part], th: marsCopy.th.intro[key][part] });
  const introFor = (id: string) => {
    const spec = introSpec[id]; if (!spec) return null;
    const say = spec.palette && drawerClosed ? { en: marsCopy.en.openBlocks, th: marsCopy.th.openBlocks } : words(spec.key, 'say');
    return { title: words(spec.key, 'title'), shots: [{ art: roverStill, fit: 'contain' as const, caption: words(spec.key, 'caption') }], target: spec.target, say, done: spec.done };
  };
  const [introAt, setIntroAt] = useState(0);
  useEffect(() => setIntroAt(0), [index]);
  const current = intros[introAt];
  const intro = current ? introFor(current) : null;

  return <div className="mars-player" data-lesson={slug} data-mission={mission.id} data-playing={playing || undefined}>
    <div className="mars-progress">
      {mission.map.beacons?.length ? <div className="mars-signal-row">
        <button type="button" className="mars-signal" data-sent={signal || undefined} disabled={playing} onClick={() => { setSignal(n => n + 1); stageApi.current?.signal?.(); }}>
          <Radio size={20} aria-hidden="true"/><span>{t.signal}</span>
        </button>
      </div> : null}
      {mission.route && <div className="mars-plan" data-plan="" role="note">
        <p className="mars-plan-title">{t.planTitle}</p>
        <p className="mars-plan-steps">{t.planSteps(mission.route.length, planTurns(mission.route))}</p>
      </div>}
      <ol className="mars-steps" aria-label={t.missions}>
        {missions.map((m, i) => {
          const state = draft.passed.includes(m.id) ? 'done' : i === index ? 'now' : openMission(draft, missions, i) ? 'open' : 'ahead';
          return <li key={m.id} data-state={state} data-build={m.build || undefined}>
            <button type="button" disabled={state === 'ahead' || playing} aria-current={i === index ? 'step' : undefined} onClick={() => setIndex(i)}>
              <span className="sr-only">{m.copy[locale].title}{state === 'done' ? ` · ${t.passedWord}` : ''}</span>
            </button>
          </li>;
        })}
      </ol>
    </div>
    <div className="mars-play">
      <section className="mars-code" aria-label={t.program} onKeyDownCapture={paletteKey}>
        <header>
          <h2>{t.program}</h2>
          {/* Narrow screens only (mars.css): opens the palette drawer over the canvas. */}
          <button ref={paletteToggle} type="button" className="mars-palette-toggle" aria-expanded={paletteOpen} aria-controls={paletteId}
            onClick={() => setPalette(!paletteOpen)}><Blocks size={20} aria-hidden="true"/><span>{t.blocks}</span></button>
          <span className="mars-chip" data-over={blocks > mission.maxBlocks || undefined}>{t.blocksUsed(blocks, mission.maxBlocks)}</span>
        </header>
        <div className="mars-code-body" data-palette={paletteOpen ? 'open' : undefined}>
          <RoverWorkspace key={mission.id} ref={workspace} id={paletteId} locale={locale} palette={mission.palette} starter={mission.starter}
            program={(draft.programs[mission.id] as never) ?? null} onCount={setBlocks} onDrag={() => setDragged(true)} onPalette={setPaletteOpen}/>
          {paletteOpen && <button type="button" className="mars-palette-close" aria-label={t.closeBlocks} onClick={() => setPalette(false)}><X size={20} aria-hidden="true"/></button>}
        </div>
      </section>
      <section className="mars-stage" data-camera-view={cameraView} data-fallback={fallback ?? undefined} aria-label={t.stage} data-note={line || hintOpen ? true : undefined}>
        {fallback === null
          ? <Suspense fallback={<MarsBoard cameraView={cameraView} mission={mission} run={run} locale={locale}/>}>
              <MarsStage3D cameraView={cameraView} mission={mission} run={run} locale={locale} lap={lap} route={mission.route} api={stageApi} onLap={setLap} onLost={setFallback}/>
            </Suspense>
          : <MarsBoard cameraView={cameraView} mission={mission} run={run} locale={locale}/>}
        {cameraButton}
        <div className="mars-mission">
          {/* An <img>, not a CSS background: Lite drops every background image app-wide (lantern.css html[data-lite]). */}
          <span className="mars-cadet" aria-hidden="true"><img src={cadetArt} alt=""/></span>
          <div><p className="mars-who">{t.cadet}</p><h2>{mission.copy[locale].title}</h2><p className="mars-goal">{mission.copy[locale].goal}</p></div>
        </div>
        {line && <p className="mars-line" data-mood={line.mood} role="status">{line.text}</p>}
        {hintOpen && <p className="mars-hint" role="note">{mission.copy[locale].coach}</p>}
      </section>
    </div>
    <footer className="mars-dock">
      {passedHere && index < missions.length - 1 && !playing && <button type="button" className="mars-btn mars-next" onClick={nextMission}>{t.next}</button>}
      {saving === 'done' && <p className="mars-saved" role="status">{t.lessonDone}</p>}
      <button type="button" className="mars-btn ghost" onClick={reset} disabled={playing} aria-label={t.reset}><RotateCcw size={22} aria-hidden="true"/><span>{t.reset}</span></button>
      <button type="button" className="mars-btn ghost" onClick={() => setHintOpen(open => !open)} aria-pressed={hintOpen} aria-label={t.hint}><Lightbulb size={22} aria-hidden="true"/><span>{t.hint}</span></button>
      <button type="button" className="mars-btn mars-run" onClick={go} disabled={playing}><Flag size={22} aria-hidden="true"/><span>{t.run}</span></button>
    </footer>
    {intro && <FeatureIntro key={current} featureId={current!} locale={locale} title={intro.title}
      cutscene={intro.shots} tutorial={{ target: intro.target, say: intro.say, done: intro.done }}
      onFinish={() => setIntroAt(at => at + 1)}/>}
  </div>;
}

function MarsLesson(props: PlayerProps) {
  return props.slug === 'mars-m1l5' ? <ShowpiecePlayer {...props}/> : <MarsPlayer {...props}/>;
}

export const player: PlayerModule = {
  find: slug => isMarsSlug(slug) ? { title: marsLessons[slug].title,
    starter: JSON.stringify(slug === 'mars-m1l5' ? { v: 2, story: null, program: starterProject() } : emptyDraft()) } : undefined,
  Player: MarsLesson,
};
