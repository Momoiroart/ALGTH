import { lazy, Suspense, useRef, useState } from 'react';
import { BatteryCharging, Blocks, Box, Check, Circle, Flag, ScanLine, Sun, Trophy, X } from 'lucide-react';
import { cue, isCalm } from '@algorithmics/course-sdk';
import { MARS_M1_VERSION, marsLessons } from '@algorithmics/posn/mars';
import { RoverWorkspace, useNarrowPalette, type RoverWorkspaceHandle } from '@algorithmics/posn/mars-workspace';
import { activateSign, assessShow, defineExhibits, exhibitionPalette, lines, openProject, runShow, stories,
  type Message, type ProjectDraft, type SignState, type Spot, type Story } from '@algorithmics/posn/mars-showpiece';
import { FeatureIntro } from '../../intro/FeatureIntro';
import type { Evidence, PlayerProps } from '../../players';
import type { StageProps } from './MarsStage3D';
import type { MarsFallback } from './marsScene';
import { useMarsCamera } from './MarsCamera';
import { MarsBoard } from './MarsBoard';
import { marsCopy } from './copy';
import { introduction, showWords } from './showpieceCopy';
import cadet from './art/cadet.svg';
import './showpiece.css';

const Stage = lazy(() => import('./MarsStage3D'));
const mission = marsLessons['mars-m1l5'].missions[0];
const symbols = { solar: Sun, light: BatteryCharging, case: Box, scan: ScanLine };
const encode = (draft: ProjectDraft) => JSON.stringify({ v: 2, ...draft });

export function ShowpiecePlayer(props: PlayerProps) {
  const { locale, initialCompleted, onProgress, onRun, onComplete } = props;
  const w = showWords[locale], t = marsCopy[locale];
  const [draft, setDraft] = useState(() => openProject(props.initialCode));
  const { story } = draft;
  const [show, setShow] = useState<ReturnType<typeof runShow> | null>(null);
  const [signs, setSigns] = useState<SignState>({});
  const [active, setActive] = useState<Message>();
  const [notice, setNotice] = useState<keyof typeof w | null>(null);
  const [playing, setPlaying] = useState(false);
  const [hint, setHint] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const narrow = useNarrowPalette();
  const { cameraView, button: cameraButton } = useMarsCamera(locale);
  const [fallback, setFallback] = useState<MarsFallback | null>(() => isCalm() && typeof WebGL2RenderingContext === 'undefined' ? 'calm' : null);
  const [status, setStatus] = useState<'idle' | 'busy' | 'failed' | 'saved'>(initialCompleted ? 'saved' : 'idle');
  const attempts = useRef(props.initialAttempts ?? 0);
  const hints = useRef(props.initialHints ?? 0);
  const stage = useRef<StageProps['api']['current']>(null);
  const workspace = useRef<RoverWorkspaceHandle>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const lastRun = useRef<string | null>(null);
  const generation = useRef(0);
  const [sceneKey, setSceneKey] = useState(0);
  const dispatching = useRef(false);
  const recorded = useRef<Evidence | null>(null);
  const saved = initialCompleted || status === 'saved';
  const busy = status === 'busy';
  const checks = assessShow(story, show, signs);
  const passed = checks.every(c => c.passed);
  const canTry = !!show?.run.passed && show.loop && !playing && !busy;
  const prompt = story === 'rocks' ? 'rocksHint' : 'powerHint';

  function palette(open: boolean) {
    workspace.current?.setPalette(open);
    if (!open) toggle.current?.focus();
  }
  function clearScene() {
    generation.current++;
    if (playing) setSceneKey(k => k + 1); // unmount the running loop before a fresh attempt
    stage.current?.reset();
    setShow(null); setSigns({}); setActive(undefined); setHint(false); setNotice(null); setPlaying(false);
    if (status === 'failed') setStatus('idle');
  }
  function update(next: ProjectDraft) {
    // Blockly can deliver the last edit after Run. Keep the live result
    // if the queued event describes exactly the program we just ran.
    if (dispatching.current || lastRun.current === encode(next)) return;
    lastRun.current = null;
    clearScene();
    if (next.story && next.story === story) setNotice('again');
    setDraft(next);
    onProgress({ code: encode(next), attempts: attempts.current });
  }
  async function run() {
    if (!workspace.current || !story || playing || busy) return;
    clearScene();
    const ticket = generation.current;
    const next = { story, program: workspace.current.save() };
    lastRun.current = encode(next);
    const result = runShow(next.program);
    setDraft(next); setShow(result); setPlaying(true);
    onProgress({ code: encode(next), attempts: ++attempts.current });
    cue('tap');
    await stage.current?.play(result.run);
    if (ticket !== generation.current) return;
    setPlaying(false);
    cue(result.run.passed && result.loop ? 'pass' : 'look');
  }
  function activate(spot: Spot) {
    if (!canTry || !story) return;
    const message = activateSign(draft.program, spot);
    setHint(false);
    if (!message) { setActive(undefined); setNotice('empty'); return; }
    const next = { ...signs, [spot]: message };
    setSigns(next); setActive(message);
    const other = next[spot === 'A' ? 'B' : 'A'];
    const matches = stories[story].includes(message) && (!other || stories[story].includes(other));
    setNotice(!matches || message === other ? prompt : other ? null : 'next');
    cue('tap');
  }
  async function finish() {
    if (!passed || !canTry || saved || dispatching.current) return;
    const current = workspace.current?.save();
    if (!current || JSON.stringify(current) !== JSON.stringify(draft.program)) {
      clearScene(); setNotice('again'); return;
    }
    dispatching.current = true;
    setStatus('busy'); setHint(false);
    const evidence: Evidence = { result: { error: null }, checks, passed, contentVersion: MARS_M1_VERSION,
      lessonId: 'mars-m1l5', code: encode(draft), attempts: attempts.current, hintsUsed: hints.current,
      answerRevealed: false, prediction: props.initialPrediction ?? null };
    try {
      // Retry a failed completion with the same run. Only the host can confirm the award.
      if (recorded.current?.code !== evidence.code || recorded.current.attempts !== evidence.attempts) {
        await onRun(evidence);
        recorded.current = evidence;
      }
      await onComplete(recorded.current);
      setStatus('saved'); cue('win');
    } catch { setStatus('failed'); }
    finally { dispatching.current = false; }
  }

  const miss = show && (!show.run.passed ? (show.run.miss === 'no-flag' ? w.flag : w.fix) : !show.loop ? w.loop : null);
  const guidance = hint ? (canTry ? w[prompt] : mission.copy[locale].coach) :
    busy ? w.saving : status === 'failed' ? w.failed : playing ? w.playing :
    !story ? w.choose : miss ?? (notice ? w[notice] : passed ? (saved ? w.done : w.present) : show ? w.test : w.ready);
  const picture = <MarsBoard cameraView={cameraView} mission={mission} run={show?.run ?? null} locale={locale}/>;
  const Symbol = active ? symbols[active] : null;
  return <div className="mars-player mars-showpiece" data-lesson="mars-m1l5" data-mission="showpiece"
    data-celebrate={saved && passed || undefined}>
    <div className="show-top">
      <h2>{mission.copy[locale].title}</h2>
      <select className="show-story" aria-label={w.story} value={story ?? ''} disabled={busy || playing}
        onChange={e => update({ story: e.target.value as Story, program: workspace.current?.save() ?? draft.program })}>
        <option disabled value="">{w.story}</option>
        <option value="power">{w.power}</option><option value="rocks">{w.rocks}</option>
      </select>
      <ul aria-label={w.goals}>{checks.map(c => <li key={c.id} data-check={c.id} data-met={c.passed}>
        {c.passed ? <Check aria-hidden size={18}/> : <Circle aria-hidden size={16}/>}
        <span className="sr-only">{c.passed ? w.complete : w.todo} </span>{c.label[locale]}
      </li>)}</ul>
    </div>
    <div className="show-body">
      <section className="show-exhibit" aria-label={t.stage}>
        <div className="mars-stage" data-camera-view={cameraView} data-fallback={fallback ?? undefined}>
          {fallback ? picture : <Suspense fallback={picture}>
            <Stage cameraView={cameraView} key={sceneKey} mission={mission} locale={locale} api={stage} run={show?.run ?? null} lap={null}
              onLost={reason => { setFallback(reason); setPlaying(false); }}/>
          </Suspense>}
          {cameraButton}
          <div className="show-sign" role="status" data-effect={active}>
            {saved && passed && <Trophy aria-hidden/>}
            {Symbol ? <Symbol aria-hidden/> : <img src={cadet} alt=""/>}
            {active ? lines[active][locale] : story ? w[story] : w.story}
          </div>
        </div>
        <div className="show-targets">{(['A','B'] as const).map(spot => {
          const message = signs[spot];
          const Icon = message && symbols[message];
          return <button key={spot} data-spot={spot} data-effect={message} disabled={!canTry} onClick={() => activate(spot)}>
            {Icon && <Icon size={18} aria-hidden/>}{spot} · {message ? lines[message][locale] : w.sign}
          </button>;
        })}</div>
        <p className="show-instruction" role="status">{guidance}</p>
      </section>
      <section className="mars-code" aria-label={t.program} inert={busy || playing}
        onKeyDownCapture={e => { if (e.key === 'Escape' && drawer) { e.stopPropagation(); palette(false); } }}>
        <header><h2>{t.program}</h2>
          <button ref={toggle} className="mars-palette-toggle" aria-controls="show-blocks" aria-expanded={drawer}
            onClick={() => palette(!drawer)}><Blocks size={18}/>{t.blocks}</button>
        </header>
        <div className="mars-code-body">
          <RoverWorkspace ref={workspace} id="show-blocks" locale={locale} palette={exhibitionPalette}
            configureProject={defineExhibits} starter={mission.starter} program={draft.program}
            onEdit={program => update({ story, program })} onPalette={setDrawer}/>
          {drawer && <button className="mars-palette-close" aria-label={t.closeBlocks} onClick={() => palette(false)}><X/></button>}
        </div>
      </section>
    </div>
    <footer className="mars-dock">
      <button className="mars-btn ghost" disabled={busy} onClick={clearScene}>{w.reset}</button>
      <button className="mars-btn ghost" disabled={busy || playing} aria-pressed={hint} onClick={() => {
        if (!hint && !hints.current && !saved) props.onHint({ count: ++hints.current, answerRevealed: false });
        setHint(!hint);
      }}>{t.hint}</button>
      <button className="mars-btn mars-run" disabled={!story || playing || busy} onClick={run}><Flag size={18}/>{w.run}</button>
      <button className="mars-btn show-finish" disabled={!canTry || !passed || !!saved} onClick={finish}>
        {saved ? w.saved : busy ? w.saving : w.finish}
      </button>
    </footer>
    <FeatureIntro featureId="mars.showpiece" locale={locale} title={introduction.title} cutscene={introduction.cutscene}
      tutorial={{ target: !story ? '.show-story' : narrow ? '.mars-showpiece .mars-code' : '.mars-showpiece .mars-run',
        side: narrow && story ? 'above' : undefined,
        say: story ? introduction.edit : introduction.choose, done: !!show?.loop && show.run.passed }}/>
  </div>;
}
