// Kit page (KIT_GATE "Gallery page"): every S + P1 + P1·B + P2 piece from @algorithmics/ui, working, beside the study pictures
// it learned from. Local dev server only: kit.html is not a build input, so the page and the study pictures never ship.
import { useEffect, useId, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@algorithmics/ui/tokens.css';
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/sarabun/thai-400.css';
import '@fontsource/sarabun/thai-700.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import { ArrowRight, Eye, EyeOff, GraduationCap, Lightbulb, MapPin, Play, RotateCcw, StepBack, StepForward, Users } from 'lucide-react';
import {
  ActionDock, CodeLines, DockButton, DoorChoice, FaceCard, IslandBadge, IslandSceneFrame, LessonSkeleton, LessonStepper,
  LessonTopBar, LookupGame, OrbitalLoader, PauseMotionButton, SaveState, ShowPasswordButton, SideTray, SignInField, StageFrame,
  SandBoatScene, StageLoading, TaskCard, VariableWatch, formatElapsed, useGuideReaction,
} from '@algorithmics/ui';
import type { FaceMood, LessonStep, LookupReact, SaveStatus, StepState, TaskPartKind } from '@algorithmics/ui';
import { FriendArt, IslandBackdrop } from '@algorithmics/lantern-art';
import type { Pose } from '@algorithmics/lantern-art';
import { logbookCopy, logbookRounds, pongSprite } from '../../../../courses/posn/src/pysteps/games/logbookFirst';
import { pyCopy } from '../../../../courses/posn/src/pysteps/copy';
import { kitEn, type KitCopy } from '../i18n/kit.en';
import { kitTh } from '../i18n/kit.th';
import './kit-page.css';

// Relief's picks (docs/design-library/notes/picks-S-P1, from relief/kit-notes): study pictures, never product art.
const pictures = import.meta.glob<string>('../../../../../docs/design-library/notes/picks-S-P1/*.png', { eager: true, query: '?url', import: 'default' });
const pictureUrl = (name: string) => Object.entries(pictures).find(([path]) => path.endsWith(`/${name}.png`))?.[1];

type PieceId = keyof KitCopy['pieces'];
const learnedFrom: Record<PieceId, readonly string[]> = {
  s1: ['S-scene-login-old', 'supahero-3d-hero', 'cta-form-over-scene', 'rb-noise'],
  s2: ['ds-rubber-duck', 'S-scene-login-old'],
  s3: ['rb-magic-rings', 'rb-lattice-loader'],
  s4: ['S-scene-login-old', 'ds-switch-toggled', 'rb-spotlight-card'],
  s5: ['S-scene-login-old', 'ds-switch-toggled', 'cta-form-over-scene'],
  s6: ['rb-squish-switch', 'ds-switch-toggled'],
  p1a: ['rb-stepper-sheet', 'rb-stepper-still', 'ds-progress-indicator', 'getlayers-numeral-steps', 'navbar-breadcrumbs', 'rb-status-mark'],
  p1b: ['rb-animated-list', 'typewolf-mono', 'P1-mock-t1-lesson'],
  p1c: ['wonderlist-checklist', 'rb-spring-check'],
  p1d: ['ds-skeuomorphic-toolbar'],
  p1e: ['P1-mock-t1-lesson', 'ds-rubber-duck'],
  p1f: ['ds-achievement-unlocked'],
  p1ba: ['P1-mock-t1-lesson', 'ds-agent-at-work'],
  p1bb: ['rb-lattice-loader', 'rb-noise'],
  p1bc: ['P1-mock-t1-lesson'],
  p2a: ['P1-mock-t1-lesson', 'ds-rubber-duck'],
};
const groups: { id: keyof KitCopy['groups']; pieces: readonly PieceId[] }[] = [
  { id: 's', pieces: ['s1', 's2', 's3', 's4', 's5', 's6'] },
  { id: 'p1', pieces: ['p1a', 'p1b', 'p1c', 'p1d', 'p1e', 'p1f'] },
  { id: 'p1b', pieces: ['p1ba', 'p1bb', 'p1bc'] },
  { id: 'p2', pieces: ['p2a'] },
];
const moodPose: Record<FaceMood, Pose> = { idle: 'idle', look: 'look', right: 'fits', wrong: 'retreat' };
// Pieces that need the full row (they are page-wide in the app); their pictures sit underneath.
const wide: ReadonlySet<PieceId> = new Set(['s1', 'p1a', 'p1b', 'p1e', 'p1ba', 'p1bb', 'p1bc', 'p2a']);
const iconSize = 20;
const stroke = 2.25;

/** Seconds since mount (or since the key changed), for the elapsed line. */
function useSeconds(): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds(value => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return seconds;
}

function Piece({ id, t, children }: { id: PieceId; t: KitCopy; children: ReactNode }) {
  const piece = t.pieces[id];
  return <article className="kp-piece" id={id} aria-labelledby={`${id}-name`}>
    <header className="kp-piece-head"><h3 id={`${id}-name`}>{piece.name}</h3><p>{piece.what}</p></header>
    <div className="kp-piece-body" data-wide={wide.has(id) ? '' : undefined}>
      <section className="kp-ours" aria-label={t.ours}><p className="kp-tag">{t.ours}</p>{children}</section>
      <section className="kp-refs" aria-label={t.learnedFrom}><p className="kp-tag kp-tag-ref">{t.learnedFrom}</p>
        <ul>{learnedFrom[id].map(name => {
          const url = pictureUrl(name);
          return <li key={name}><figure>
            {url && <img src={url} alt="" decoding="async" />}
            <figcaption><code>{name}</code><span>{t.studyNote}</span></figcaption>
          </figure></li>;
        })}</ul>
      </section>
    </div>
  </article>;
}

function GuideDemo({ t }: { t: KitCopy }) {
  const { mood, react } = useGuideReaction();
  const line = { idle: t.demo.idle, look: t.demo.look, right: t.demo.right, wrong: t.demo.wrong }[mood];
  return <div className="kp-stack">
    <FaceCard face={<FriendArt friend="mok" pose={moodPose[mood]} />} name={t.demo.guide} line={line} lineKey={mood} mood={mood} />
    <div className="kp-controls">
      <DockButton onClick={() => react('look')}>{t.demo.lookButton}</DockButton>
      <DockButton onClick={() => react('right')}>{t.demo.rightButton}</DockButton>
      <DockButton onClick={() => react('wrong')}>{t.demo.wrongButton}</DockButton>
    </div>
  </div>;
}

function LoaderDemo({ t }: { t: KitCopy }) {
  const seconds = useSeconds();
  return <OrbitalLoader label={t.demo.preparing} elapsed={formatElapsed(seconds)} size={56} />;
}

function DoorDemo({ t }: { t: KitCopy }) {
  const [door, setDoor] = useState('student');
  return <DoorChoice legend={t.demo.doorLegend} current={door} onSelect={setDoor}
    note={door === 'student' ? t.demo.studentNote : t.demo.adultNote}
    doors={[
      { id: 'student', title: t.demo.student, hint: t.demo.studentHint, icon: <GraduationCap size={28} strokeWidth={stroke} aria-hidden /> },
      { id: 'adult', title: t.demo.adult, hint: t.demo.adultHint, icon: <Users size={28} strokeWidth={stroke} aria-hidden /> },
    ]} />;
}

function FieldDemo({ t }: { t: KitCopy }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const [error, setError] = useState(false);
  return <div className="kp-stack">
    <SignInField id={`${id}-user`} label={t.demo.username} hint={t.demo.usernameHint} autoComplete="off" />
    <SignInField id={`${id}-pass`} label={t.demo.password} type={shown ? 'text' : 'password'} autoComplete="off"
      error={error ? t.demo.wrongPassword : undefined}
      end={<ShowPasswordButton shown={shown} label={t.demo.show} onToggle={() => setShown(value => !value)}
        icon={shown ? <EyeOff size={iconSize} strokeWidth={stroke} aria-hidden /> : <Eye size={iconSize} strokeWidth={stroke} aria-hidden />} />} />
    <div className="kp-controls"><DockButton onClick={() => setError(value => !value)}>{error ? t.demo.hideError : t.demo.showError}</DockButton></div>
  </div>;
}

function TopBarDemo({ t }: { t: KitCopy }) {
  const [now, setNow] = useState(1);
  const [save, setSave] = useState<SaveStatus>('saved');
  useEffect(() => {
    if (save !== 'saving') return;
    const timer = setTimeout(() => setSave('saved'), 900);
    return () => clearTimeout(timer);
  }, [save]);
  const steps: LessonStep[] = t.demo.steps.map((label, index) => ({ id: `step-${index}`, label, state: (index < now ? 'done' : index === now ? 'now' : 'next') as StepState }));
  const counter = t.demo.counter.replace('2', String(now + 1));
  return <div className="kp-stack">
    <LessonTopBar label={t.demo.topBar}
      start={<IslandBadge island="meadow" icon={<MapPin size={18} strokeWidth={stroke} aria-hidden />}>{t.demo.island} · {t.demo.lesson}</IslandBadge>}
      steps={<LessonStepper label={t.demo.stepper} steps={steps} stateWords={t.demo.stateWords} counter={counter} onSelect={id => setNow(Number(id.split('-')[1]))} />}
      end={<><SaveState status={save}>{save === 'saving' ? t.demo.saving : t.demo.saved}</SaveState>
        <DockButton main iconEnd={<ArrowRight size={iconSize} strokeWidth={stroke} aria-hidden />}>{t.demo.nextLesson}</DockButton></>} />
    <div className="kp-controls"><DockButton onClick={() => setSave('saving')}>{t.demo.saveButton}</DockButton></div>
  </div>;
}

// A tiny trace of the task's program: each step is the line that runs and the variables after it.
const program = ['total = 0', 'for i in range(3):', '    total = total + i', 'print(total)'];
const trace: { line: number; total?: number; i?: number; changed?: 'total' | 'i' }[] = [
  { line: 1, total: 0, changed: 'total' }, { line: 2, total: 0, i: 0, changed: 'i' }, { line: 3, total: 0, i: 0, changed: 'total' },
  { line: 2, total: 0, i: 1, changed: 'i' }, { line: 3, total: 1, i: 1, changed: 'total' }, { line: 2, total: 1, i: 2, changed: 'i' },
  { line: 3, total: 3, i: 2, changed: 'total' }, { line: 4, total: 3, i: 2 },
];
function TraceDemo({ t }: { t: KitCopy }) {
  // Opens part-way through (line 3 just ran, total changed) so the page shows every state at once.
  const [step, setStep] = useState(2);
  const at = step >= 0 ? trace[step] : undefined;
  const vars = at ? [
    ...(at.total !== undefined ? [{ name: 'total', value: at.total, changed: at.changed === 'total' }] : []),
    ...(at.i !== undefined ? [{ name: 'i', value: at.i, changed: at.changed === 'i' }] : []),
  ] : [];
  const atEnd = step >= trace.length - 1;
  return <div className="kp-stack">
    <CodeLines label={t.demo.program} lines={program} current={at?.line} currentWord={t.demo.runsNow} />
    <VariableWatch title={t.demo.variables} vars={vars} empty={t.demo.noVariables} changedWord={t.demo.changed} />
    <ActionDock label={t.demo.dock}>
      <DockButton disabled={step < 0} onClick={() => setStep(value => value - 1)} icon={<StepBack size={iconSize} strokeWidth={stroke} aria-hidden />}>{t.demo.back}</DockButton>
      <DockButton main disabled={atEnd} onClick={() => setStep(value => value + 1)} icon={<StepForward size={iconSize} strokeWidth={stroke} aria-hidden />}>{t.demo.step}</DockButton>
      <DockButton onClick={() => setStep(-1)} icon={<RotateCcw size={iconSize} strokeWidth={stroke} aria-hidden />}>{t.demo.reset}</DockButton>
    </ActionDock>
  </div>;
}

const partKinds: readonly TaskPartKind[] = ['do', 'have', 'done', 'check', 'learn'];
function TaskDemo({ t }: { t: KitCopy }) {
  const id = useId();
  const [met, setMet] = useState(false);
  return <div className="kp-stack">
    <TaskCard id={`${id}-task`} pill={t.demo.taskPill} title={t.demo.taskTitle} intro={t.demo.taskIntro} met={met} metWord={t.demo.met}
      parts={partKinds.map(kind => ({ kind, label: t.demo.parts[kind][0], text: t.demo.parts[kind][1] }))} />
    <div className="kp-controls"><DockButton onClick={() => setMet(value => !value)}>{met ? t.demo.clearMet : t.demo.markMet}</DockButton></div>
  </div>;
}

function DockDemo({ t }: { t: KitCopy }) {
  return <ActionDock label={t.demo.dock} status={t.demo.dockStatus}>
    <DockButton main icon={<Play size={iconSize} strokeWidth={stroke} aria-hidden />}>{t.demo.run}</DockButton>
    <DockButton icon={<Lightbulb size={iconSize} strokeWidth={stroke} aria-hidden />}>{t.demo.hint}</DockButton>
    <DockButton iconEnd={<ArrowRight size={iconSize} strokeWidth={stroke} aria-hidden />}>{t.demo.next}</DockButton>
  </ActionDock>;
}

function StageDemo({ t }: { t: KitCopy }) {
  const [loading, setLoading] = useState(false);
  const { mood, react } = useGuideReaction();
  const line = { idle: t.demo.idle, look: t.demo.look, right: t.demo.right, wrong: t.demo.wrong }[mood];
  return <div className="kp-stack">
    <div className="kp-stage-pair">
      <StageFrame label={t.demo.stage} title={t.demo.stageTitle} status={loading ? undefined : t.demo.ready} loading={loading}
        loader={<OrbitalLoader label={t.demo.loadingStage} />}>
        <IslandBackdrop island="meadow" label={t.demo.stageTitle} />
      </StageFrame>
      <FaceCard face={<FriendArt friend="mok" pose={moodPose[mood]} />} name={t.demo.guide} line={line} lineKey={mood} mood={mood} />
    </div>
    <div className="kp-controls">
      <DockButton onClick={() => setLoading(value => !value)}>{loading ? t.demo.stopLoading : t.demo.loadStage}</DockButton>
      <DockButton onClick={() => react('right')}>{t.demo.rightButton}</DockButton>
      <DockButton onClick={() => react('wrong')}>{t.demo.wrongButton}</DockButton>
    </div>
  </div>;
}

function TrayDemo({ t }: { t: KitCopy }) {
  const [open, setOpen] = useState(false);
  return <div className="kp-tray-room">
    <div className="kp-controls"><DockButton onClick={() => setOpen(value => !value)}>{open ? t.demo.closeTray : t.demo.openTray}</DockButton></div>
    <SideTray title={t.demo.tray} open={open} action={<DockButton main onClick={() => setOpen(false)}>{t.demo.trayAction}</DockButton>}>
      <p>{t.demo.trayBody}</p>
    </SideTray>
  </div>;
}

function StageLoadingDemo({ t }: { t: KitCopy }) {
  const [round, setRound] = useState(0);
  return <div className="kp-stack">
    <div className="kp-stage-box"><StageLoadingRun key={round} t={t} /></div>
    <div className="kp-controls"><DockButton onClick={() => setRound(value => value + 1)}>{t.demo.restart}</DockButton></div>
  </div>;
}
function StageLoadingRun({ t }: { t: KitCopy }) {
  const seconds = useSeconds();
  return <StageLoading scene={<IslandBackdrop island="meadow" label={t.demo.sceneLabel} />} label={t.demo.preparing} elapsed={formatElapsed(seconds)}
    toy={<FriendArt friend="tumtum" pose="fits" />} tips={t.demo.tips} nextTip={t.demo.nextTip} />;
}

/** P1·B c: the desert's stage loading as the lesson shows it (TrailStage), with Pong's own still riding the boat. */
const PONG = new URL('../../../../courses/posn/src/pysteps/pong-trail.webp', import.meta.url).href;
function SandBoatDemo({ t }: { t: KitCopy }) {
  const [round, setRound] = useState(0);
  return <div className="kp-stack">
    <div className="kp-stage-box"><SandBoatRun key={round} t={t} /></div>
    <div className="kp-controls"><DockButton onClick={() => setRound(value => value + 1)}>{t.demo.restart}</DockButton></div>
  </div>;
}
function SandBoatRun({ t }: { t: KitCopy }) {
  const seconds = useSeconds();
  return <StageLoading scene={<SandBoatScene rider={PONG} />} label={t.demo.desertPreparing} elapsed={formatElapsed(seconds)} tips={t.demo.tips.slice(0, 1)} />;
}

/** P2-a: the lesson's game, as HKICO Py5 L3's stage shows it, at the stage's height and at two phone widths. The Check
 *  buttons send what the lesson's Check sends (stageReact): a new key each time, Pong's mood and the lesson's own line. */
const gameBoxes = [['stage', 'stageBox'], ['phone', 'phoneBox'], ['small', 'smallPhoneBox']] as const;
function GameDemo({ t, lang }: { t: KitCopy; lang: 'en' | 'th' }) {
  const [open, setOpen] = useState(false);
  // The Check is kept as its key and mood only; its line is read from the page's language at each render, so a switch
  // to Thai mid-Check shows the Thai line (Relief P2 round 4 #3: the stored English text stayed).
  const [checked, setChecked] = useState<{ key: number; mood: LookupReact['mood'] }>();
  const say = pyCopy[lang];
  const sayFor = (mood: LookupReact['mood']) => (mood === 'right' ? say.sayRight : mood === 'look' ? say.sayWrong : say.sayShown);
  const react: LookupReact | undefined = checked && { ...checked, line: sayFor(checked.mood) };
  const reactLines = [say.sayRight, say.sayWrong, say.sayShown];
  const check = (mood: LookupReact['mood']) => setChecked(was => ({ key: (was?.key ?? 0) + 1, mood }));
  return <div className="kp-stack">
    <div className="kp-game-row">{gameBoxes.map(([size, label]) => <figure key={size} className="kp-game-figure">
      <div className="kp-game-box" data-size={size}>
        <LookupGame key={String(open)} rounds={logbookRounds(lang, open)} copy={logbookCopy(lang)} sprite={pongSprite} react={react} reactLines={reactLines} />
      </div>
      <figcaption>{t.demo[label]}</figcaption>
    </figure>)}</div>
    <div className="kp-controls">
      <DockButton onClick={() => check('right')}>{t.demo.checkRight}</DockButton>
      <DockButton onClick={() => check('look')}>{t.demo.checkWrong}</DockButton>
      <DockButton onClick={() => check('shown')}>{t.demo.showAnswer}</DockButton>
      <DockButton onClick={() => { setChecked(undefined); setOpen(value => !value); }}>{open ? t.demo.lockRound : t.demo.openRound}</DockButton>
    </div>
  </div>;
}

function demoFor(id: PieceId, t: KitCopy, lang: 'en' | 'th', paused: boolean, setPaused: (next: boolean) => void): ReactNode {
  switch (id) {
    case 's1': return <div className="kp-scene-box"><IslandSceneFrame label={t.demo.sceneLabel} state={paused ? 'paused' : 'live'}
      still={<IslandBackdrop island="meadow" label={t.demo.sceneLabel} />} scene={<IslandBackdrop island="meadow" label={t.demo.sceneLabel} />}
      controls={<PauseMotionButton paused={paused} label={t.pause} onToggle={() => setPaused(!paused)} />}>
      <div className="kp-scene-card"><DoorDemo t={t} /></div>
    </IslandSceneFrame></div>;
    case 's2': return <GuideDemo t={t} />;
    case 's3': return <LoaderDemo t={t} />;
    case 's4': return <DoorDemo t={t} />;
    case 's5': return <FieldDemo t={t} />;
    case 's6': return <PauseMotionButton paused={paused} label={t.pause} onToggle={() => setPaused(!paused)} />;
    case 'p1a': return <TopBarDemo t={t} />;
    case 'p1b': return <TraceDemo t={t} />;
    case 'p1c': return <TaskDemo t={t} />;
    case 'p1d': return <DockDemo t={t} />;
    case 'p1e': return <StageDemo t={t} />;
    case 'p1f': return <TrayDemo t={t} />;
    case 'p1ba': return <div className="kp-skeleton-box"><LessonSkeleton label={t.demo.workspace}
      titles={{ trace: t.demo.code, task: t.demo.task, stage: t.demo.stage }}
      loading={{ trace: t.demo.loadingCode, task: t.demo.loadingTask, stage: t.demo.loadingStage }} /></div>;
    case 'p1bb': return <StageLoadingDemo t={t} />;
    case 'p1bc': return <SandBoatDemo t={t} />;
    case 'p2a': return <GameDemo t={t} lang={lang} />;
  }
}

function KitPage() {
  const [lang, setLang] = useState<'en' | 'th'>(() => new URLSearchParams(location.search).get('lang') === 'th' ? 'th' : 'en');
  const [paused, setPaused] = useState(false);
  const t = lang === 'th' ? kitTh : kitEn;
  useEffect(() => { document.documentElement.lang = lang; document.title = t.pageTitle; }, [lang, t]);
  useEffect(() => {
    const root = document.documentElement;
    const before = root.dataset.motion;
    if (paused) root.dataset.motion = 'calm';
    else if (before === 'calm') delete root.dataset.motion;
    return () => { if (before === undefined) delete root.dataset.motion; else root.dataset.motion = before; };
  }, [paused]);
  return <>
    <header className="kp-header">
      <div className="kp-title"><h1>{t.title}</h1><p>{t.intro}</p></div>
      <div className="kp-header-controls">
        <PauseMotionButton paused={paused} label={t.pause} onToggle={() => setPaused(!paused)} />
        <fieldset className="kp-language"><legend>{t.language}</legend>
          {(['en', 'th'] as const).map(code => <button key={code} type="button" className="kp-lang" lang={code} aria-pressed={lang === code} onClick={() => setLang(code)}>{code === 'en' ? t.english : t.thai}</button>)}
        </fieldset>
      </div>
      <nav className="kp-jump" aria-label={t.pageTitle}>{groups.flatMap(group => group.pieces).map(id => <a key={id} href={`#${id}`}>{t.pieces[id].name.split(' · ')[0]}</a>)}</nav>
    </header>
    <main className="kp-main">
      {groups.map(group => <section className="kp-group" key={group.id} aria-labelledby={`group-${group.id}`}>
        <h2 id={`group-${group.id}`}>{t.groups[group.id]}</h2>
        {group.pieces.map(id => <Piece key={id} id={id} t={t}>{demoFor(id, t, lang, paused, setPaused)}</Piece>)}
      </section>)}
    </main>
  </>;
}

createRoot(document.getElementById('root')!).render(<KitPage />);
