// Mars Academy lesson player (lessons.kind = 'mars'; Owner #10114/#10118, #11811 "ก": replaces the e8bffe4a SET 6-7 page).
// A game page: the Rover's program on the left (a real Blockly workspace, Scratch look, our own Rover blocks on the shared
// engine), the Mars stage on the right (A Basecamp look, #10986). Missions 1-4 then "build your own" (form C). Each run
// plays on the stage; a pass unlocks the next mission. Progress: the draft is the passed missions and the current program
// as JSON. When every mission has passed, one run with one check per mission is recorded, then complete_lesson (XP once).
// First-time blocks get the shared intro (cutscene + hands-on tutorial, Owner #11777).
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Blockly from 'blockly/core';
import * as BlocklyTh from 'blockly/msg/th';
import * as BlocklyEn from 'blockly/msg/en';
import { Flag, Lightbulb, RotateCcw } from 'lucide-react';
import { cue, isCalm } from '@algorithmics/course-sdk';
import { defineRoverBlocks, flagStacks, runRover, type RoverBlock, type RoverRun } from '@algorithmics/posn/rover';
import { MARS_M1_VERSION, isMarsSlug, marsLessons, type MarsMission, type MarsSlug } from '@algorithmics/posn/mars';
import { FeatureIntro, useIntroLearner } from '../../intro/FeatureIntro';
import { intros as introMemoryStore } from '../../intro/introMemory';
import type { Evidence, PlayerModule, PlayerProps } from '../../players';
import { marsCopy, missLine } from './copy';
import { MarsBoard } from './MarsBoard';
import roverStill from './art/rover-hero.webp';
import './mars.css';

const MarsStage3D = lazy(() => import('./MarsStage3D'));
const BLOCKLY_MEDIA = '/blockly-media/';

type Program = Blockly.serialization.blocks.State[];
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

const starterState = (types: readonly RoverBlock[]): Program => {
  const chain = (rest: readonly RoverBlock[]): Blockly.serialization.blocks.State | undefined =>
    rest.length ? { type: rest[0]!, ...(rest.length > 1 ? { next: { block: chain(rest.slice(1))! } } : {}) } : undefined;
  return types.length ? [{ ...chain(types)!, x: 24, y: 24 }] : [];
};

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
  const [stage3d, setStage3d] = useState<'3d' | '2d'>(() => (isCalm() ? '2d' : '3d'));
  const [hintOpen, setHintOpen] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const workspace = useRef<Blockly.WorkspaceSvg | null>(null);
  const stageApi = useRef<{ play(run: RoverRun): Promise<void>; reset(): void } | null>(null);
  const [dragged, setDragged] = useState(false);
  const [flagRun, setFlagRun] = useState(false);

  // The Blockly workspace: one per mission (its own palette and starter program).
  useEffect(() => {
    if (!host.current) return;
    Blockly.setLocale((locale === 'th' ? BlocklyTh : BlocklyEn) as unknown as Record<string, string>);
    defineRoverBlocks(locale);
    const theme = Blockly.Theme.defineTheme('mars-' + locale, {
      name: 'mars-' + locale, base: Blockly.Themes.Zelos,
      fontStyle: { family: 'var(--font-display), Nunito, Sarabun, sans-serif', weight: '800', size: 13 },
      componentStyles: { workspaceBackgroundColour: '#fbf6ef', toolboxBackgroundColour: '#f3e9dd', flyoutBackgroundColour: '#f3e9dd', flyoutOpacity: .97, scrollbarColour: '#d9c6b4' },
    });
    const ws = Blockly.inject(host.current, {
      renderer: 'zelos', theme, media: BLOCKLY_MEDIA, trashcan: false, sounds: false,
      move: { scrollbars: true, drag: true, wheel: false }, zoom: { controls: false, startScale: window.innerWidth < 720 ? .78 : .92 },
      toolbox: { kind: 'flyoutToolbox', contents: mission.palette.map(type => ({ kind: 'block', type })) },
    });
    workspace.current = ws;
    const saved = draft.programs[mission.id] as { blocks?: { blocks?: Program } } | undefined;
    const program = saved?.blocks?.blocks ?? starterState(mission.starter);
    Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: program } }, ws);
    const count = () => setBlocks(flagStacks(Blockly.serialization.workspaces.save(ws) as never).blocks);
    count();
    const listener = (event: Blockly.Events.Abstract) => {
      if (event.type === Blockly.Events.BLOCK_CREATE && !(event as Blockly.Events.BlockCreate).isUiEvent) setDragged(true);
      if ([Blockly.Events.BLOCK_CREATE, Blockly.Events.BLOCK_DELETE, Blockly.Events.BLOCK_MOVE, Blockly.Events.BLOCK_CHANGE].includes(event.type as never)) count();
    };
    ws.addChangeListener(listener);
    const observer = new ResizeObserver(() => Blockly.svgResize(ws)); observer.observe(host.current);
    setRun(null); stageApi.current?.reset();
    setLine({ text: mission.copy[locale].coach, mood: 'coach' });
    return () => { observer.disconnect(); ws.dispose(); workspace.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new workspace per mission and language only
  }, [index, locale]);

  const save = useCallback((next: Draft, runs: number) => { setDraft(next); onProgress({ code: JSON.stringify(next), attempts: runs }); }, [onProgress]);

  const go = async () => {
    const ws = workspace.current; if (!ws || playing) return;
    const program = Blockly.serialization.workspaces.save(ws);
    const result = runRover(program as never, mission.map, mission.maxBlocks);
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
  const reset = () => { if (playing) return; setRun(null); stageApi.current?.reset(); setLine({ text: mission.copy[locale].coach, mood: 'coach' }); };
  const nextMission = () => { if (index < missions.length - 1 && openMission(draft, missions, index + 1)) setIndex(index + 1); };
  const passedHere = draft.passed.includes(mission.id);

  // The shared first-time intro, one feature at a time (hold the rest).
  // A feature already seen on this device renders nothing and never calls onFinish, so it leaves the queue here.
  const learner = useIntroLearner();
  const intros = useMemo(() => mission.firstTime.filter(id => !introMemoryStore.seen(learner, id)), [mission, learner]);
  type IntroKey = keyof typeof marsCopy.en.intro;
  const introSpec: Record<string, { key: IntroKey; target: string; done: boolean }> = {
    'mars.drag-block': { key: 'drag', target: '.mars-code .blocklyFlyout', done: dragged },
    'mars.green-flag': { key: 'flag', target: '.mars-run', done: flagRun },
    'mars.drop-battery': { key: 'drop', target: '.mars-stage', done: !!run?.dropped },
    'mars.turn': { key: 'turn', target: '.mars-code .blocklyFlyout', done: !!run?.steps.some(s => s.did === 'left' || s.did === 'right') },
    'mars.fix-bug': { key: 'fix', target: '.mars-run', done: !!run },
  };
  const words = (key: IntroKey, part: 'title' | 'caption' | 'say') => ({ en: marsCopy.en.intro[key][part], th: marsCopy.th.intro[key][part] });
  const introFor = (id: string) => {
    const spec = introSpec[id]; if (!spec) return null;
    return { title: words(spec.key, 'title'), shots: [{ art: roverStill, caption: words(spec.key, 'caption') }], target: spec.target, say: words(spec.key, 'say'), done: spec.done };
  };
  const [introAt, setIntroAt] = useState(0);
  useEffect(() => setIntroAt(0), [index]);
  const current = intros[introAt];
  const intro = current ? introFor(current) : null;

  return <div className="mars-player" data-mission={mission.id} data-playing={playing || undefined}>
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
    <div className="mars-play">
      <section className="mars-code" aria-label={t.program}>
        <header><h2>{t.program}</h2><span className="mars-chip" data-over={blocks > mission.maxBlocks || undefined}>{t.blocksUsed(blocks, mission.maxBlocks)}</span></header>
        <div ref={host} className="mars-blockly"/>
      </section>
      <section className="mars-stage" aria-label={t.stage}>
        {stage3d === '3d'
          ? <Suspense fallback={<MarsBoard mission={mission} run={run} locale={locale} api={stageApi}/>}>
              <MarsStage3D mission={mission} run={run} locale={locale} api={stageApi} onLost={() => setStage3d('2d')}/>
            </Suspense>
          : <MarsBoard mission={mission} run={run} locale={locale} api={stageApi}/>}
        <div className="mars-mission">
          <span className="mars-cadet" aria-hidden="true"/>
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

export const player: PlayerModule = {
  find: slug => isMarsSlug(slug) ? { title: marsLessons[slug].title, starter: JSON.stringify(emptyDraft()) } : undefined,
  Player: MarsPlayer,
};
