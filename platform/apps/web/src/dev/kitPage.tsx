// Kit page (KIT_GATE "Gallery page"): every S + P1 + P1·B + P2 piece from @algorithmics/ui, working, beside the study pictures
// it learned from. Local dev server only: kit.html is not a build input, so the page and the study pictures never ship.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@algorithmics/ui/tokens.css';
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/sarabun/thai-400.css';
import '@fontsource/sarabun/thai-700.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import {
  ArrowDown, ArrowUp, Zap, ArrowLeft, ArrowRight, CalendarDays, Check, CircleAlert, CircleCheck, Copy, Eye, EyeOff, Flame, GraduationCap, Hourglass, Lightbulb, Lock, MapPin, Maximize2, X,
  Minus, Pencil, Play, Plus, RotateCcw, Save, StepBack, StepForward, Sun, TriangleAlert, UserPlus, UserRound, Users, Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  CourseCard, DetailRow, PupilRow, SectionCard, StatusBand,
  ActionDock, ChoiceCard, ChoiceChip, ChoiceGroup, ClashWarning, CodeField, CodeLines, Confirmation, DateField, DockButton, DoorChoice, FaceCard, FocusToggle, GameZone,
  IslandBadge, IslandSceneFrame, LessonSkeleton, LessonStepper, LessonTopBar, LookupGame, MapFrame, MapStop, MapTrail, MeetingList, ModeCard, NumberField,
  OrbitalLoader, PauseMotionButton, PayPreview, PlaceCard, PlaceCardRow, PlayGame, SaveState, SelectField, SetOffBar, ShowPasswordButton, SideTray,
  GridBoard, MoveDock, Pong, SignInField, StageFrame, SandBoatScene, StageLoading, StepRail, SummaryPanel, TaskCard, TextField, TimeField, VariableWatch, WizardButton,
  WizardFrame, WizardNav, YouAreHere, ZoomViewer, formatElapsed, formatKitTime, stopAlign, useGuideReaction, useShortStops,
} from '@algorithmics/ui';
import type { GridCell, MoveKey, FaceMood, KickerTone, LessonStep, LookupReact, MapPoint, MapStopState, SaveStatus, ScheduleMode, StepState, TaskPartKind, WizardStep } from '@algorithmics/ui';
import { PONG_PORTRAIT } from '@algorithmics/posn/expedition';
import { FriendArt, IslandBackdrop } from '@algorithmics/lantern-art';
import type { Pose } from '@algorithmics/lantern-art';
import { logbookCopy, logbookRounds, pongSprite } from '../../../../courses/posn/src/pysteps/games/logbookFirst';
import { campCopy, campGames, campPicture, campRounds } from '../../../../courses/posn/src/pysteps/games/camp';
import type { CampGame } from '../../../../courses/posn/src/pysteps/games/camp';
import { pyCopy } from '../../../../courses/posn/src/pysteps/copy';
import { kitSprite as knightSprite } from '../features/student/players/knight/kitSprite';
import { player as gridPlayer } from '../features/student/players/grid';
import lanternArt from '../features/student/players/knight/art/lantern.webp';
import flagArt from '../features/student/players/knight/art/flag.webp';
import rockArt from '../features/student/players/knight/art/rock.webp';
import { kitEn, type KitCopy } from '../i18n/kit.en';
import { kitTh } from '../i18n/kit.th';
import './kit-page.css';
import './kit-c4-trail.css';

// Relief's picks (docs/design-library/notes/picks-S-P1, from relief/kit-notes): study pictures, never product art. A name
// starting "mock:" is the approved mock itself (docs/plan/pictures/mock), the target the piece was built to.
const pictures = import.meta.glob<string>('../../../../../docs/design-library/notes/picks-S-P1/*.png', { eager: true, query: '?url', import: 'default' });
const mocks = import.meta.glob<string>(['../../../../../docs/plan/pictures/mock/hk-map.png', '../../../../../docs/plan/pictures/mock/t1-wizard.png', '../../../../../docs/plan/pictures/mock/w11-wizard.png'], { eager: true, query: '?url', import: 'default' });
const pictureUrl = (name: string) => Object.entries(name.startsWith('mock:') ? mocks : pictures).find(([path]) => path.endsWith(`/${name.replace(/^mock:/, '')}.png`))?.[1];
// The desert map's own place pictures (the HKICO course map's islands), for the MAP pieces' demos.
const places = import.meta.glob<string>('../features/student/chart/assets/desert-map-r1/place-*.webp', { eager: true, query: '?url', import: 'default' });
const placeOrder = ['camp', 'tent', 'oasis', 'workshop', 'yard'] as const;
const placeUrl = (index: number) => places[`../features/student/chart/assets/desert-map-r1/place-${placeOrder[index]}.webp`];

type PieceId = Exclude<keyof KitCopy['pieces'], 'trailPrevious' | 'trailNext'> | 'c4l1';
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
  p1g: ['plan:20nov'],
  p1ba: ['P1-mock-t1-lesson', 'ds-agent-at-work'],
  p1bb: ['rb-lattice-loader', 'rb-noise'],
  p1bc: ['P1-mock-t1-lesson'],
  p2a: ['P1-mock-t1-lesson', 'ds-rubber-duck'],
  p2b: ['P1-mock-t1-lesson', 'ds-rubber-duck', 'rb-animated-list'],
  // MAP: no study picks were made for it; each piece was built to the approved desert map mock.
  mapa: ['mock:hk-map'], mapb: ['mock:hk-map'], mapc: ['mock:hk-map'], mapd: ['mock:hk-map'], mape: ['mock:hk-map'], mapf: ['mock:hk-map'],
  // P4: built to the two approved wizard mocks (w11: the rail as the card's header, chips, course cards, the footer;
  // t1: the mode cards and weekday pills). Relief's gate notes on GPT's cw-* screen named the defects to avoid.
  p4a: ['mock:w11-wizard', 'mock:t1-wizard'], p4b: ['mock:w11-wizard', 'mock:t1-wizard'], p4c: ['mock:t1-wizard'],
  p4d: ['mock:w11-wizard', 'mock:t1-wizard'], p4e: ['mock:w11-wizard'], p4f: ['mock:w11-wizard'], p4g: ['mock:t1-wizard'], p4h: ['mock:w11-wizard'],
  // w11: "Class Display Name" and "Generated Code"; t1: "Start date".
  p4i: ['mock:w11-wizard', 'mock:t1-wizard'], p4j: ['mock:t1-wizard', 'mock:w11-wizard'],
  // P4·C: built to GPT's AUTO-APPROVED target picture (gpt/t1-seed-course-1120 @ f0a4a327, .impeccable/critique/P4C-target).
  p4k: ['target:p4c'], p4l: ['target:p4c'], p4m: ['target:p4c'], p4n: ['target:p4c'], p4o: ['target:p4c'], c3a: ['plan:20nov'], c4l1: ['plan:20nov'], c4a: ['plan:20nov'], c4b: ['plan:20nov'], c4c: ['plan:20nov'], c4d: ['plan:20nov'],
};
const groups: { id: keyof KitCopy['groups']; pieces: readonly PieceId[] }[] = [
  { id: 's', pieces: ['s1', 's2', 's3', 's4', 's5', 's6'] },
  { id: 'p1', pieces: ['p1a', 'p1b', 'p1c', 'p1d', 'p1e', 'p1f', 'p1g'] },
  { id: 'p1b', pieces: ['p1ba', 'p1bb', 'p1bc'] },
  { id: 'p2', pieces: ['p2a', 'p2b'] },
  { id: 'map', pieces: ['mapa', 'mapb', 'mapc', 'mapd', 'mape', 'mapf'] },
  { id: 'p4', pieces: ['p4a', 'p4b', 'p4c', 'p4d', 'p4e', 'p4f', 'p4g', 'p4h', 'p4i', 'p4j', 'p4k', 'p4l', 'p4m', 'p4n', 'p4o'] },
  { id: 'c3', pieces: ['c3a', 'c4l1', 'c4a', 'c4b', 'c4c', 'c4d'] },
];
// Staff groups wear the pine look (design.md "Forest Scholar Pine"): every kit piece inside reads the .kit-staff tokens.
const staffGroups: ReadonlySet<keyof KitCopy['groups']> = new Set(['p4']);
const moodPose: Record<FaceMood, Pose> = { idle: 'idle', look: 'look', right: 'fits', wrong: 'retreat' };
// Pieces that need the full row (they are page-wide in the app); their pictures sit underneath.
const wide: ReadonlySet<PieceId> = new Set(['s1', 'p1a', 'p1b', 'p1e', 'p1g', 'p1ba', 'p1bb', 'p1bc', 'p2a', 'p2b', 'mapa', 'mapb', 'mapc', 'mapd', 'mape', 'mapf', 'p4a', 'p4b', 'p4c', 'p4d', 'p4g', 'p4i', 'p4j', 'p4k', 'p4l', 'p4m', 'p4o', 'c3a', 'c4a', 'c4b']);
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
            <figcaption><code>{name.replace(/^mock:/, '')}</code><span>{name.startsWith('mock:') ? t.mockNote : t.studyNote}</span></figcaption>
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

/** C3-a: a small playable stage on the real kit pieces (GameZone + GridBoard + MoveDock). Demo rules only: walk on sand,
 *  rocks and gaps block, Light lights a lantern you stand on, the flag wins once the lantern is lit. */
const GZ_MAP = ['..r..F', '.r..#.', 'S.L...'];
const GZ_ART = { lantern: lanternArt, flag: flagArt, rock: rockArt };
const GZ_START = { x: 0, y: 2 };
function GameZoneDemo({ t }: { t: KitCopy }) {
  const g = t.demo.gameZone;
  const [at, setAt] = useState(GZ_START);
  const [lit, setLit] = useState(false);
  const [won, setWon] = useState(false);
  const [beat, setBeat] = useState(0);
  const [bump, setBump] = useState(false);
  const cell = (x: number, y: number) => GZ_MAP[y]?.[x];
  const cells: GridCell[][] = GZ_MAP.map(row => [...row].map(ch => ch === 'r' ? { kind: 'rock' } : ch === '#' ? { kind: 'gap' } : ch === 'F' ? { kind: 'flag' } : ch === 'L' ? { kind: 'lantern', lit } : { kind: 'sand' }));
  const tap = (k: MoveKey) => {
    if (won) return;
    if (k === 'light') { if (cell(at.x, at.y) === 'L' && !lit) { setLit(true); setBump(false); } else { setBump(true); setBeat(b => b + 1); } return; }
    const next = { x: at.x + (k === 'right' ? 1 : k === 'left' ? -1 : 0), y: at.y + (k === 'down' ? 1 : k === 'up' ? -1 : 0) };
    const c = cell(next.x, next.y);
    if (!c || c === 'r' || c === '#') { setBump(true); setBeat(b => b + 1); return; }
    setBump(false); setAt(next);
    if (c === 'F' && lit) setWon(true);
  };
  const restart = () => { setAt(GZ_START); setLit(false); setWon(false); setBump(false); };
  const icon = (Icon: LucideIcon) => <Icon aria-hidden strokeWidth={2.25} />;
  const keys = { left: { name: g.keys.left, icon: icon(ArrowLeft) }, right: { name: g.keys.right, icon: icon(ArrowRight) }, up: { name: g.keys.up, icon: icon(ArrowUp) }, down: { name: g.keys.down, icon: icon(ArrowDown) }, light: { name: g.keys.light, icon: icon(Zap) } };
  const width = GZ_MAP[0].length - 1, height = GZ_MAP.length - 1;
  return <div className="kp-gz">
    <p className="kp-gz-hint">{g.hint}</p>
    <GameZone label={g.label} theme="desert" position={{ x: at.x / width, y: at.y / height }}
      dock={<MoveDock keys={keys} onTap={tap} disabled={won} />}
      overlay={won ? <div className="kp-gz-win" role="group" aria-label={g.won}>
        <p>{g.won}</p>
        <button type="button" className="kp-gz-again" autoFocus onClick={restart}>{icon(RotateCcw)}{g.again}</button>
      </div> : undefined}>
      <GridBoard cells={cells} at={at} art={GZ_ART} label={g.label} reading={g.reading(at.y + 1, at.x + 1, lit ? 1 : 0, 1)}
        mood={won ? 'win' : bump ? 'bump' : undefined} beat={beat} knight={<Pong sprite={knightSprite} clip={won ? 'cheer' : 'idle'} face="right" />} />
    </GameZone>
  </div>;
}

/** C4: a whole Coding Knight level, as the lesson page shows it. Nothing is saved: the kit page has no server. */
const noop = () => {};
const noSave = async () => ({}) as never;
function KnightLevelDemo({ slug, lang }: { slug: string; lang: 'en' | 'th' }) {
  return <div className="kp-gz">
    <gridPlayer.Player slug={slug} locale={lang} initialCode="" note=""
      onNoteChange={noop} onPredict={noop} onHint={noop} onProgress={noop} onRun={noSave} onComplete={noSave} />
  </div>;
}

const ZOOM_DEMO_CODE = Array.from({ length: 14 }, (_, i) => `total = total + numbers[${i}]  # add item ${i + 1} to the running total`).join('\n');
function FocusZoomDemo({ t }: { t: KitCopy }) {
  const [focused, setFocused] = useState(false);
  const d = t.demo;
  const codeBox = (tall: boolean) => <pre tabIndex={tall ? 0 : undefined} aria-label={d.zoomCodeTitle} translate="no" lang="en" dir="ltr"
    style={{ margin: 0, maxHeight: tall ? 132 : undefined, overflow: tall ? 'auto' : 'visible', width: tall ? undefined : 'max-content', minWidth: '100%', boxSizing: 'border-box', padding: '8px 12px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-background)', fontFamily: 'var(--font-code)', fontSize: 15, lineHeight: 1.6 }}>{ZOOM_DEMO_CODE}</pre>;
  return <div style={{ display: 'grid', gap: 16 }}>
    <div>
      <FocusToggle focused={focused} onToggle={() => setFocused(f => !f)} focusLabel={d.focus} showGameLabel={d.showGame}
        focusIcon={<EyeOff size={18} strokeWidth={2.25} />} showGameIcon={<Eye size={18} strokeWidth={2.25} />} />
      <span style={{ marginInlineStart: 12, fontSize: 16, color: 'var(--color-muted)' }}>{focused ? d.stageHidden : d.stageShown}</span>
    </div>
    <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', alignItems: 'start' }}>
      <ZoomViewer zoomLabel={d.zoom} closeLabel={d.zoomClose} title={d.zoomPictureTitle}
        zoomIcon={<Maximize2 size={16} strokeWidth={2.25} />} closeIcon={<X size={20} strokeWidth={2.25} />}>
        <div style={{ height: 160, background: 'var(--island-desert-soft)', borderRadius: 'var(--radius-control)', display: 'grid', placeItems: 'center', color: 'var(--color-ink)' }}>
          <p style={{ margin: 0, fontWeight: 700 }}>{d.zoomPictureText}</p>
        </div>
      </ZoomViewer>
      {/* trigger="button": the long code box keeps its own keyboard scroll stop; Zoom is a separate button. */}
      <ZoomViewer trigger="button" zoomLabel={d.zoom} closeLabel={d.zoomClose} title={d.zoomCodeTitle}
        zoomIcon={<Maximize2 size={20} strokeWidth={2.25} />} closeIcon={<X size={20} strokeWidth={2.25} />} zoomed={codeBox(false)}>
        {codeBox(true)}
      </ZoomViewer>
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

// MAP: the HKICO desert's five places, as the course map shows them in its 2D form (the same pieces stand on the 3D desert).
const mapStates: readonly MapStopState[] = ['done', 'done', 'now', 'ahead', 'locked'];
const mapDone = [6, 6, 2, 0, 0];
const mapTotal = 6;
const mapNow = 2;
type MapCopy = KitCopy['demo']['map'];
const mapMark = (state: MapStopState) => state === 'done' ? <Check strokeWidth={3} aria-hidden /> : state === 'locked' ? <Lock aria-hidden /> : undefined;
const mapStateLabel = (m: MapCopy, index: number) => m.states[mapStates[index]!];
const placePic = (index: number, size = 48) => <img src={placeUrl(index)} alt="" width={size} height={size} />;
const pongPic = <img src={PONG_PORTRAIT} alt="" width={40} height={40} />;

/** The box's size in px, kept current. */
function useBox<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const node = ref.current; if (!node) return;
    const read = () => setBox(was => (was.width === node.clientWidth && was.height === node.clientHeight ? was : { width: node.clientWidth, height: node.clientHeight }));
    read();
    if (typeof ResizeObserver !== 'function') return;
    const watch = new ResizeObserver(read); watch.observe(node);
    return () => watch.disconnect();
  }, []);
  return [ref, box] as const;
}

/** The places' points in % of the stage: left to right, low and high in turn on a wide box; a zigzag down a narrow one. */
function mapPoints(aspect: number): MapPoint[] {
  if (aspect >= 1.3) return mapStates.map((_, index) => ({ x: 12 + 19 * index, y: index % 2 ? 50 : 72 }));
  return mapStates.map((_, index) => ({ x: index % 2 ? 70 : 30, y: 26 + 16 * index }));
}
/** Pong stands on the trail just before the stop where the learner is; on a narrow map, on that island under its sign. */
function pongAt(points: readonly MapPoint[], at: number, aspect: number, island: number, height: number): MapPoint {
  const to = points[at]!, from = points[at - 1] ?? points[at + 1] ?? to;
  if (aspect < 1.3 && height > 0) return { x: to.x, y: Math.min(96, to.y + (island * .32 / height) * 100) };
  return { x: from.x + (to.x - from.x) * .55, y: from.y + (to.y - from.y) * .55 + 6 };
}

/** The sand, islands, trail and Pong: the 2D map the pieces stand on. */
function MapSand({ points, walked, island, aspect, here, children }: { points: readonly MapPoint[]; walked: number; island: number; aspect: number; here?: ReactNode; children?: ReactNode }) {
  return <>
    <div className="kp-map-flat" aria-hidden="true">
      <MapTrail points={points} walked={walked} aspect={aspect} />
      {points.map((point, index) => <img key={placeOrder[index]} className="kp-map-island" data-state={mapStates[index]} src={placeUrl(index)} alt=""
        width={256} height={256} draggable={false} style={{ left: `${point.x}%`, top: `${point.y}%`, width: `${island}px` }} />)}
      {here}
    </div>
    {children}
  </>;
}

/** MAP-a and MAP-f: the whole map. Tap a sign or a card to circle it; Set off says where Pong went. */
function MapDemo({ t, narrow = false }: { t: KitCopy; narrow?: boolean }) {
  const m = t.demo.map;
  const [circled, setCircled] = useState(mapNow);
  const [went, setWent] = useState('');
  const [stage, box] = useBox<HTMLDivElement>();
  const aspect = box.height > 0 ? box.width / box.height : 1.6;
  const points = mapPoints(aspect);
  const island = Math.min(200, Math.max(96, box.width * (aspect >= 1.3 ? .17 : .3)));
  const compact = box.width > 0 && (box.width < 640 || box.width / points.length < 200);
  const headroom = box.height ? ((compact ? 66 : 100) / box.height) * 100 : 20;
  const signs = points.map(point => ({ x: point.x, y: Math.max(headroom, box.height ? point.y - (island * .36 / box.height) * 100 : point.y - 12) }));
  const ids = mapStates.map((_, index) => `kp-stop-${index}`);
  const keep = points.map((point, index) => {
    const dx = box.width ? island * .36 / box.width * 100 : 0, dy = box.height ? island * .36 / box.height * 100 : 0;
    return { id: ids[index]!, box: { left: point.x - dx, right: point.x + dx, top: point.y - dy, bottom: point.y + dy } };
  });
  const key = JSON.stringify([box, circled, compact, m, signs, keep]);
  const short = useShortStops(stage, key, [ids[circled]!, ids[mapNow]!], box.width > 0, keep);
  const here = pongAt(points, mapNow, aspect, island, box.height);
  const circle = (index: number) => { setCircled(index); setWent(''); };
  const place = m.places[circled]!;
  const map = <MapFrame size="flow" title={m.title} hint={m.hint} toolbar={<span className="kp-map-pill">{m.overview}</span>}
    stage={<div className="kp-map-stage" ref={stage}>
      <MapSand points={points} walked={mapNow} island={island} aspect={aspect}
        here={<YouAreHere x={here.x} y={here.y} label={m.pongHere} picture={pongPic} compact={compact} keep={keep} />}>
        {box.width > 0 && signs.map((at, index) => {
          const state = mapStates[index]!;
          return <MapStop key={ids[index]} stopId={ids[index]} x={at.x} y={at.y} align={short?.get(ids[index]!)?.align ?? stopAlign(at.x)} lift={short?.get(ids[index]!)?.lift} shiftX={short?.get(ids[index]!)?.shiftX} number={index + 1}
            place={m.places[index]![0]} topic={m.places[index]![1]} count={m.doneOf(mapDone[index]!, mapTotal)} state={state}
            stateLabel={mapStateLabel(m, index)} mark={mapMark(state)} pressed={index === circled}
            compact={compact || short?.has(ids[index]!)} onSelect={() => circle(index)} />;
        })}
      </MapSand>
    </div>}
    bar={<SetOffBar picture={placePic(circled)} place={m.stopName(circled + 1, place[0])}
      detail={went || `${place[1]} · ${m.doneOf(mapDone[circled]!, mapTotal)}`}
      action={m.setOff} actionIcon={<ArrowRight aria-hidden />} onAction={() => setWent(m.went(place[0]))}
      extra={<DockButton iconEnd={<ArrowRight size={iconSize} strokeWidth={stroke} aria-hidden />}>{m.nextLesson}</DockButton>} />}
    cards={<MapCards t={t} circled={circled} onCircle={circle} />} />;
  return narrow ? <div className="kp-map-narrow">{map}</div> : map;
}

function MapCards({ t, circled, onCircle }: { t: KitCopy; circled: number; onCircle: (index: number) => void }) {
  const m = t.demo.map;
  return <PlaceCardRow label={m.route}>{mapStates.map((state, index) => <PlaceCard key={placeOrder[index]} picture={placePic(index)}
    title={`${index + 1} · ${m.places[index]![0]} · ${m.places[index]![1]}`} count={m.doneOf(mapDone[index]!, mapTotal)} state={state}
    stateLabel={m.states[state]} pressed={index === circled} onSelect={() => onCircle(index)} />)}</PlaceCardRow>;
}

/** MAP-b: one sign in each state. Full, short and crowded all keep the place name; crowded shows a raised named sign. */
const signForms = ['full', 'short', 'crowded'] as const;
function MapSignDemo({ t }: { t: KitCopy }) {
  const m = t.demo.map;
  const [form, setForm] = useState<(typeof signForms)[number]>('full');
  const [circled, setCircled] = useState(mapNow);
  const [row, box] = useBox<HTMLDivElement>();
  // Side by side on a wide box; one under another on a phone, where four full signs cannot share a row.
  const stacked = box.width > 0 && box.width < 640;
  const shown = [1, 2, 3, 4];
  const crowded = form === 'crowded';
  const next = signForms[(signForms.indexOf(form) + 1) % signForms.length]!;
  return <div className="kp-stack">
    <div className="kp-map-signs" ref={row} data-stacked={stacked || undefined}>
      {box.width > 0 && shown.map((index, at) => <MapStop key={index} x={stacked ? 12 : 14 + 24 * at} y={stacked ? 26 + 23 * at : 78} align={stacked ? 12 : 50} number={index + 1} place={m.places[index]![0]}
        topic={m.places[index]![1]} count={m.doneOf(mapDone[index]!, mapTotal)} state={mapStates[index]!} stateLabel={mapStateLabel(m, index)}
        mark={mapMark(mapStates[index]!)} pressed={index === circled} compact={form !== 'full'}
        lift={crowded && at === 0 ? 58 : undefined} onSelect={() => setCircled(index)} />)}
    </div>
    <div className="kp-controls"><DockButton onClick={() => setForm(next)}>{next === 'full' ? m.showFull : next === 'short' ? m.showShort : m.showCrowded}</DockButton></div>
  </div>;
}

/** MAP-c: the trail and "you are here"; walk Pong on a stop at a time. */
function MapTrailDemo({ t }: { t: KitCopy }) {
  const m = t.demo.map;
  const [walked, setWalked] = useState(mapNow);
  const [stage, box] = useBox<HTMLDivElement>();
  const aspect = box.height > 0 ? box.width / box.height : 1.6;
  const points = mapPoints(aspect);
  const island = Math.min(160, Math.max(80, box.width * (aspect >= 1.3 ? .14 : .26)));
  const here = pongAt(points, walked, aspect, island, box.height);
  const keep = points.map((point, index) => {
    const dx = box.width ? island * .36 / box.width * 100 : 0, dy = box.height ? island * .36 / box.height * 100 : 0;
    return { id: `trail-${index}`, box: { left: point.x - dx, right: point.x + dx, top: point.y - dy, bottom: point.y + dy } };
  });
  const last = walked >= points.length - 1;
  return <div className="kp-stack">
    <div className="kp-map-sand" ref={stage}>
      <MapSand points={points} walked={walked} island={island} aspect={aspect}
        here={<YouAreHere x={here.x} y={here.y} label={m.pongHere} picture={pongPic} keep={keep} />} />
    </div>
    <div className="kp-controls"><DockButton onClick={() => setWalked(value => last ? 0 : value + 1)}>{last ? m.walkAgain : m.walkOn}</DockButton></div>
  </div>;
}

/** MAP-d: the Set off bar on its own; Set off says where Pong went in the polite line. */
function MapBarDemo({ t }: { t: KitCopy }) {
  const m = t.demo.map;
  const [went, setWent] = useState('');
  const place = m.places[mapNow]!;
  return <SetOffBar picture={placePic(mapNow)} place={m.stopName(mapNow + 1, place[0])} detail={went || `${place[1]} · ${m.doneOf(mapDone[mapNow]!, mapTotal)}`}
    action={m.setOff} actionIcon={<ArrowRight aria-hidden />} onAction={() => setWent(m.went(place[0]))}
    extra={<DockButton iconEnd={<ArrowRight size={iconSize} strokeWidth={stroke} aria-hidden />}>{m.nextLesson}</DockButton>} />;
}

/** MAP-e: the place cards; tap one to circle it. */
function MapCardsDemo({ t }: { t: KitCopy }) {
  const [circled, setCircled] = useState(mapNow);
  return <MapCards t={t} circled={circled} onCircle={setCircled} />;
}

// P4: a made-up class (synthetic campuses, courses and teachers). The pay numbers are written samples; the kit never works
// out a rate. Staff look: lucide stroke 1.75, the pieces size the pictures themselves.
type WizardCopy = KitCopy['demo']['wizard'];
const staffStroke = 1.75;
const wzIcon = (Icon: LucideIcon) => <Icon size={iconSize} strokeWidth={staffStroke} aria-hidden />;
const modeOrder: readonly ScheduleMode[] = ['weekly', 'oneDay', 'intensive', 'flexible'];
const modeIcon: Record<ScheduleMode, LucideIcon> = { weekly: CalendarDays, oneDay: Sun, intensive: Flame, flexible: UserRound };
const modeTone: Record<ScheduleMode, KickerTone> = { weekly: 'primary', oneDay: 'saved', intensive: 'look', flexible: 'fits' };
const courseTone: readonly KickerTone[] = ['primary', 'fits', 'look'];
const lengths = [60, 90, 120, 180] as const;
const busyTeacher = 1;
interface ClassDraft { campus: number; course: number; mode: ScheduleMode; days: readonly number[]; length: number; teacher: number }
// The defaults the plan asks for: this campus, Weekly, 90 min, and the first teacher of the course.
const freshDraft: ClassDraft = { campus: 0, course: 0, mode: 'weekly', days: [0], length: 90, teacher: 0 };
const needsDay = (draft: ClassDraft) => draft.mode === 'weekly' && draft.days.length === 0;
/** The first class: the first picked day of the start week (Weekly), else the start date itself (next Monday). */
const firstDate = (w: WizardCopy, draft: ClassDraft) => w.dayDate[draft.mode === 'weekly' && draft.days.length ? draft.days[0]! : 0]!;
const endTime = (min: number) => { const end = 10 * 60 + min; return `${Math.floor(end / 60)}:${String(end % 60).padStart(2, '0')}`; };
type SetDraft = (change: Partial<ClassDraft>) => void;

function CampusCourse({ w, draft, set }: { w: WizardCopy; draft: ClassDraft; set: SetDraft }) {
  const name = useId();
  return <>
    <ChoiceGroup legend={w.campus} name={`${name}-campus`} layout="chips" tick={wzIcon(Check)}>
      {w.campuses.map((campus, index) => <ChoiceChip key={campus} label={campus} value={String(index)} checked={draft.campus === index}
        onChange={() => set({ campus: index })} />)}
    </ChoiceGroup>
    <ChoiceGroup legend={w.course} name={`${name}-course`} layout="cards" tick={wzIcon(Check)}>
      {w.courses.map(([kicker, title, line], index) => <ChoiceCard key={title} kicker={kicker} kickerTone={courseTone[index]} title={title} line={line}
        value={String(index)} checked={draft.course === index} onChange={() => set({ course: index })} />)}
    </ChoiceGroup>
  </>;
}

function ModeChoice({ w, draft, set }: { w: WizardCopy; draft: ClassDraft; set: SetDraft }) {
  const name = useId();
  return <ChoiceGroup legend={w.mode} name={`${name}-mode`} layout="modes" tick={wzIcon(Check)}>
    {modeOrder.map(mode => {
      const [kicker, title, line, example] = w.modes[mode];
      return <ModeCard key={mode} mode={mode} icon={wzIcon(modeIcon[mode])} kicker={kicker} kickerTone={modeTone[mode]} title={title} line={line}
        example={example} checked={draft.mode === mode} onChange={() => set({ mode })} />;
    })}
  </ChoiceGroup>;
}

function DayChoice({ w, draft, set }: { w: WizardCopy; draft: ClassDraft; set: SetDraft }) {
  const name = useId();
  return <ChoiceGroup legend={w.days} hint={w.daysHint} name={`${name}-days`} multiple layout="chips" tick={wzIcon(Check)}
    invalid={needsDay(draft)} problem={<>{wzIcon(CircleAlert)}{w.needDay}</>}>
    {w.dayShort.map((day, index) => <ChoiceChip key={day} label={day} fullLabel={w.dayFull[index]} value={String(index)} checked={draft.days.includes(index)}
      onChange={(_, on) => set({ days: on ? [...draft.days, index].sort((a, b) => a - b) : draft.days.filter(picked => picked !== index) })} />)}
  </ChoiceGroup>;
}

function Schedule({ w, draft, set }: { w: WizardCopy; draft: ClassDraft; set: SetDraft }) {
  const name = useId();
  return <>
    <ModeChoice w={w} draft={draft} set={set} />
    {draft.mode === 'weekly' && <DayChoice w={w} draft={draft} set={set} />}
    <ChoiceGroup legend={w.length} name={`${name}-length`} layout="chips" tick={wzIcon(Check)}>
      {lengths.map(min => <ChoiceChip key={min} label={w.minutes(min)} value={String(min)} checked={draft.length === min} onChange={() => set({ length: min })} />)}
    </ChoiceGroup>
  </>;
}

function TeacherChoice({ w, draft, set }: { w: WizardCopy; draft: ClassDraft; set: SetDraft }) {
  const name = useId();
  const clashId = `${name}-clash`;
  const clash = draft.teacher === busyTeacher;
  // Said aloud only when the person's own pick made the clash; a clash already there on arrival is read with the group.
  const [picked, setPicked] = useState(false);
  return <div>
    <ChoiceGroup legend={w.teacher} hint={w.teacherHint} name={`${name}-teacher`} layout="chips" tick={wzIcon(Check)} invalid={clash} problemId={clashId}>
      {w.teachers.map((teacher, index) => <ChoiceChip key={teacher} label={teacher} value={String(index)} checked={draft.teacher === index}
        onChange={() => { setPicked(true); set({ teacher: index }); }} />)}
    </ChoiceGroup>
    {clash && <ClashWarning id={clashId} announce={picked} icon={wzIcon(TriangleAlert)} title={w.clashTitle} meeting={w.clashWhen(firstDate(w, draft), endTime(draft.length))} cause={w.clashWith}
      fix={<WizardButton variant="quiet" icon={wzIcon(UserRound)} onClick={() => set({ teacher: 0 })}>{w.clashFix}</WizardButton>} />}
  </div>;
}

function ClassSummary({ w, draft, onEdit }: { w: WizardCopy; draft: ClassDraft; onEdit?: (step: number) => void }) {
  const edit = (label: string, step: number) => onEdit ? { editLabel: w.change, editName: w.changeName(label), onEdit: () => onEdit(step) } : {};
  const [kicker, title] = w.courses[draft.course]!;
  const off = draft.mode === 'weekly' ? w.holidays.filter(([day]) => draft.days.includes(day)).map(([, date]) => date) : [];
  return <SummaryPanel title={w.summary} editIcon={wzIcon(Pencil)} rows={[
    { key: 'course', label: w.rows.course, value: `${kicker} · ${title}`, ...edit(w.rows.course, 0) },
    { key: 'campus', label: w.rows.campus, value: w.campuses[draft.campus]!, ...edit(w.rows.campus, 0) },
    { key: 'schedule', label: w.rows.schedule, value: w.schedule(w.modes[draft.mode][1], firstDate(w, draft), draft.length), note: off.length ? w.daysOff(off) : undefined, ...edit(w.rows.schedule, 1) },
    ...draft.mode === 'weekly' ? [{ key: 'days', label: w.rows.days, value: draft.days.map(day => w.dayShort[day]!), ...edit(w.rows.days, 1) }] : [],
    { key: 'teacher', label: w.rows.teacher, value: w.teachers[draft.teacher]!, ...edit(w.rows.teacher, 2) },
  ]} />;
}

function ClassPay({ w, draft, missing = false }: { w: WizardCopy; draft: ClassDraft; missing?: boolean }) {
  return <PayPreview title={w.pay} icon={wzIcon(Wallet)} source={w.paySource} missing={missing ? <>{wzIcon(CircleAlert)}<span>{w.payMissing}</span></> : undefined}
    lines={[{ key: 'one', label: w.payOne(draft.length), amount: w.payOneAmount, note: w.sample }]}
    total={{ label: w.payAll, amount: w.payAllAmount }} />;
}

function useDraft(): [ClassDraft, SetDraft, () => void] {
  const [draft, setDraft] = useState<ClassDraft>(freshDraft);
  return [draft, change => setDraft(before => ({ ...before, ...change })), () => setDraft(freshDraft)];
}

/** Clears its timer when the demo goes, so a late "made" never lands on a gone screen. */
function useLater() {
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (run: () => void, ms: number) => { window.clearTimeout(timer.current); timer.current = window.setTimeout(run, ms); };
}

/** P4-a: the whole flow in the one card: rail, the step, the footer; ends on the done screen. */
function WizardDemo({ t }: { t: KitCopy }) {
  const w = t.demo.wizard;
  const [draft, set, reset] = useDraft();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState(false);
  const [note, setNote] = useState('');
  const later = useLater();
  const total = w.steps.length;
  const last = step === total - 1;
  const missing = step === 1 && needsDay(draft) ? w.needDay : step === 2 && draft.teacher === busyTeacher ? w.needFreeTeacher : '';
  const go = (next: number) => { setStep(next); setNote(''); };
  const change: SetDraft = value => { set(value); setNote(''); };
  if (made) {
    const [, title] = w.courses[draft.course]!;
    return <Confirmation icon={wzIcon(Check)} title={w.done} line={w.doneLine(title, w.campuses[draft.campus]!, firstDate(w, draft))}
      details={<p className="kit-wz-done-line">{w.doneNext}</p>}
      actions={<>
        <WizardButton variant="primary" big icon={wzIcon(UserPlus)}>{w.addPupils}</WizardButton>
        <WizardButton variant="outline">{w.openClass}</WizardButton>
        <WizardButton variant="quiet" icon={wzIcon(RotateCcw)} onClick={() => { reset(); go(0); setMade(false); }}>{w.another}</WizardButton>
      </>} />;
  }
  const steps: WizardStep[] = w.steps.map(([name, sub], index) => {
    const state = index < step ? 'done' : index === step ? 'now' : 'ahead';
    return { key: String(index), name, sub, state, stateLabel: w.stateWords[state] };
  });
  // While the class is being made, everything waits: the rail, Save, Back and the step itself (kit gate P4 fix 1).
  const status = busy ? <>{wzIcon(Hourglass)}{w.making}</> : missing ? <>{wzIcon(CircleAlert)}{missing}</> : note ? <>{wzIcon(CircleCheck)}{note}</>
    : <>{wzIcon(CircleCheck)}{last ? w.allSet : w.filled(step + 1)}</>;
  const next = last
    ? <WizardButton variant="primary" big busy={busy} disabled={Boolean(missing)} iconAfter={busy ? undefined : wzIcon(Check)}
      onClick={() => { setBusy(true); later(() => { setBusy(false); setMade(true); }, 900); }}>{busy ? w.making : w.make}</WizardButton>
    : <WizardButton variant="primary" big iconAfter={wzIcon(ArrowRight)} onClick={() => { if (!missing) go(step + 1); }}>{w.next(w.steps[step + 1]![0])}</WizardButton>;
  return <WizardFrame busy={busy}
    rail={<StepRail label={w.rail} steps={steps} count={w.count(step + 1, total)} doneIcon={wzIcon(Check)} disabled={busy} onGo={key => go(Number(key))} />}
    nav={<WizardNav statusTone={busy ? 'busy' : missing ? 'missing' : 'ok'} status={status}
      save={<WizardButton variant="quiet" icon={wzIcon(Save)} disabled={busy} onClick={() => setNote(w.draftSaved)}>{w.save}</WizardButton>}
      back={step > 0 ? <WizardButton variant="outline" icon={wzIcon(ArrowLeft)} disabled={busy} onClick={() => go(step - 1)}>{w.back(w.steps[step - 1]![0])}</WizardButton> : undefined}
      next={next} />}>
    {step === 0 && <CampusCourse w={w} draft={draft} set={change} />}
    {step === 1 && <Schedule w={w} draft={draft} set={change} />}
    {step === 2 && <TeacherChoice w={w} draft={draft} set={change} />}
    {step === 3 && <><ClassSummary w={w} draft={draft} onEdit={go} /><ClassPay w={w} draft={draft} /></>}
  </WizardFrame>;
}

/** P4-b: chips (one pick, and days with more than one) and the course cards. Clear every day to see the problem line. */
function ChoicesDemo({ t }: { t: KitCopy }) {
  const w = t.demo.wizard;
  const [draft, set] = useDraft();
  return <div className="kp-stack kp-wz-stack">
    <CampusCourse w={w} draft={draft} set={set} />
    <DayChoice w={w} draft={draft} set={set} />
  </div>;
}

/** P4-c: the four schedule modes on their own. */
function ModesDemo({ t }: { t: KitCopy }) {
  const [draft, set] = useDraft();
  return <ModeChoice w={t.demo.wizard} draft={draft} set={set} />;
}

/** P4-d: the three buttons, one working, and the footer saying what is done or missing. */
function ButtonsDemo({ t }: { t: KitCopy }) {
  const w = t.demo.wizard;
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState(false);
  return <WizardFrame rail={null}
    nav={<WizardNav statusTone={missing ? 'missing' : 'ok'}
      status={missing ? <>{wzIcon(CircleAlert)}{w.needDay}</> : <>{wzIcon(CircleCheck)}{w.filled(2)}</>}
      save={<WizardButton variant="quiet" icon={wzIcon(Save)}>{w.save}</WizardButton>}
      back={<WizardButton variant="outline" icon={wzIcon(ArrowLeft)}>{w.back(w.steps[0]![0])}</WizardButton>}
      next={<WizardButton variant="primary" big busy={busy} iconAfter={busy ? undefined : wzIcon(ArrowRight)}>{busy ? w.making : w.next(w.steps[2]![0])}</WizardButton>} />}>
    <div className="kp-controls">
      <WizardButton variant="outline" onClick={() => setMissing(!missing)}>{missing ? w.showFilled : w.showNeedDay}</WizardButton>
      <WizardButton variant="outline" onClick={() => setBusy(!busy)}>{busy ? w.stopBusy : w.showBusy}</WizardButton>
    </div>
  </WizardFrame>;
}

/** P4-e: the summary; each Change says where it would go. */
function SummaryDemo({ t }: { t: KitCopy }) {
  const w = t.demo.wizard;
  const [went, setWent] = useState('');
  return <div className="kp-stack">
    <ClassSummary w={w} draft={{ ...freshDraft, days: [3, 5] }} onEdit={step => setWent(w.wentBack(w.steps[step]![0]))} />
    <p className="kp-wz-said" role="status">{went}</p>
  </div>;
}

/** P4-f: the pay preview with the written sample numbers, and with no pay rule (no number at all). */
function PayDemo({ t }: { t: KitCopy }) {
  const w = t.demo.wizard;
  const [missing, setMissing] = useState(false);
  return <div className="kp-stack">
    <ClassPay w={w} draft={freshDraft} missing={missing} />
    <div className="kp-controls"><WizardButton variant="outline" onClick={() => setMissing(!missing)}>{missing ? w.showSample : w.showMissing}</WizardButton></div>
  </div>;
}

/** P4-g: the clash under the teacher choice that causes it; it opens on the clash. */
function ClashDemo({ t }: { t: KitCopy }) {
  const [draft, set] = useState<ClassDraft>({ ...freshDraft, teacher: busyTeacher });
  return <TeacherChoice w={t.demo.wizard} draft={draft} set={change => set(before => ({ ...before, ...change }))} />;
}

/** P4-h: the done screen; the badge lands again on replay. Focus stays put here (the page is a gallery). */
function DoneDemo({ t }: { t: KitCopy }) {
  const w = t.demo.wizard;
  const [round, setRound] = useState(0);
  return <div className="kp-stack">
    <Confirmation key={round} focusOnShow={false} icon={wzIcon(Check)} title={w.done} line={w.doneLine(w.courses[0]![1], w.campuses[0]!, firstDate(w, freshDraft))}
      details={<p className="kit-wz-done-line">{w.doneNext}</p>}
      actions={<>
        <WizardButton variant="primary" big icon={wzIcon(UserPlus)}>{w.addPupils}</WizardButton>
        <WizardButton variant="outline">{w.openClass}</WizardButton>
      </>} />
    <div className="kp-controls"><WizardButton variant="outline" icon={wzIcon(RotateCcw)} onClick={() => setRound(round + 1)}>{w.replay}</WizardButton></div>
  </div>;
}

/** P4-i: the boxes GPT's P4·B screens fill (kit gate P4 fix 8). The class length is not a box: it stays ChoiceGroup chips
 * (P4-b), so a length is picked, never typed. The name says what is wrong only after the person leaves it empty. */
function FieldsDemo({ t }: { t: KitCopy }) {
  const f = t.demo.wizard.fields;
  const [name, setName] = useState(f.nameSample);
  const [left, setLeft] = useState(false);
  const [start, setStart] = useState('2026-11-15');
  const empty = name.trim() === '';
  return <div className="kp-stack">
    <div className="kp-wz-fields">
      <TextField label={f.name} requiredLabel={f.needed} value={name} onChange={setName} onBlur={() => setLeft(true)} help={f.nameHelp}
        placeholder={f.namePlaceholder} maxLength={60} error={left && empty ? f.nameError : undefined} errorIcon={wzIcon(CircleAlert)} />
      <DateField label={f.start} value={start} onChange={setStart} locale={f.locale} pickLabel={f.startPick} icon={wzIcon(CalendarDays)}
        placeholder={f.startPlaceholder} help={f.startHelp} min="2026-11-01" max="2027-12-31" />
      <CodeField label={f.code} value={f.codeValue} help={f.codeHelp} copyLabel={f.copy} copyName={f.copyName} copiedText={f.copied}
        failedText={f.failed} icon={wzIcon(Copy)} copiedIcon={wzIcon(CircleCheck)} />
    </div>
    <div className="kp-controls">
      <WizardButton variant="outline" onClick={() => { if (empty) { setName(f.nameSample); setLeft(false); } else { setName(''); setLeft(true); } }}>
        {empty ? f.showFilled : f.showEmpty}</WizardButton>
    </div>
  </div>;
}

/** P4-k..o (P4·C, GPT's REQUEST 20 Nov 12:24): the class page after Create, as the target picture shows it. */
function ClassPageDemo({ t, piece }: { t: KitCopy; piece: 'p4k' | 'p4l' | 'p4m' | 'p4n' | 'p4o' }) {
  const c = t.demo.classPage;
  const [course, setCourse] = useState('c0');
  const steps = c.steps.map(([key, name, sub]) => ({ key, name, sub, state: key === 'parents' ? 'todo' as const : 'done' as const, stateLabel: key === 'parents' ? c.todo : c.done }));
  const band = <StatusBand label={c.band} steps={steps} left={c.left} doneIcon={wzIcon(Check)} todoIcon={wzIcon(CircleAlert)}
    next={<WizardButton variant="primary" big iconAfter={wzIcon(ArrowRight)}>{c.next}</WizardButton>} />;
  const pupils = <>
    <PupilRow initial="A" name="Demo Pupil A" usernameLabel={c.usernameLabel} username="demo.pupil.a" state={{ label: c.signedIn, tone: 'fits' }}
      parent={{ label: c.parentLabel, linked: { name: 'Demo Parent A', email: 'parent.a@example.test', chipLabel: c.linked }, button: <WizardButton variant="outline">{c.changeParent}</WizardButton> }} />
    <PupilRow initial="B" name="Demo Pupil B" usernameLabel={c.usernameLabel} username="demo.pupil.b" state={{ label: c.notUsed, tone: 'todo' }} highlight
      action={<WizardButton variant="outline">{c.showPassword}</WizardButton>}
      parent={{ label: c.parentLabel, missing: { text: c.missing, hint: c.missingHint }, button: <WizardButton variant="outline" iconAfter={wzIcon(ArrowRight)}>{c.linkParent}</WizardButton> }} />
  </>;
  const details = c.details.map(([label, value, change]) => <DetailRow key={label} label={label} value={value} button={<WizardButton variant="outline">{change}</WizardButton>} />);
  if (piece === 'p4k') return band;
  if (piece === 'p4l') return <SectionCard title={c.pupilsTitle} sub={c.pupilsSub} actions={<>
    <WizardButton variant="outline" icon={wzIcon(Plus)}>{c.addPupil}</WizardButton><WizardButton variant="outline" icon={wzIcon(UserPlus)}>{c.newPupil}</WizardButton></>}>{pupils}</SectionCard>;
  if (piece === 'p4m') return <div className="kp-stack">{pupils}</div>;
  if (piece === 'p4n') return <SectionCard title={c.detailsTitle}>{details}</SectionCard>;
  return <ChoiceGroup legend={c.courseLegend} name="kp-course-card" layout="cards" tick={wzIcon(Check)}>
    {c.courses.map(([title, count, pay], i) => <CourseCard key={title} value={`c${i}`} checked={course === `c${i}`} onChange={() => setCourse(`c${i}`)} title={title} count={count}
      ready={pay ? { text: pay, icon: wzIcon(Check) } : undefined}
      missing={pay ? undefined : { text: c.notSetUp, button: <WizardButton variant="outline">{c.setUp}</WizardButton> }} />)}
  </ChoiceGroup>;
}

/** P4-j: lists and numbers for GPT's P4·B schedule (REQUEST 19 Nov 21:04): a start time from the device list, a count with
 * − / +, a flexible-time row with a day and a length side by side, and the meeting plan. */
function ListsDemo({ t }: { t: KitCopy }) {
  const l = t.demo.wizard.lists;
  const [time, setTime] = useState('10:00');
  const [count, setCount] = useState<number | null>(12);
  const [day, setDay] = useState('');
  const [length, setLength] = useState('90');
  // The plan keeps the last good count while the box holds a problem, so it never says "0 classes".
  const [planned, setPlanned] = useState(12);
  const pick = (next: number | null) => { setCount(next); if (next !== null && next >= 1 && next <= 40) setPlanned(next); };
  const bad = count === null || count < 1 || count > 40;
  const rows = Array.from({ length: planned }, (_, i) => ({ key: `m${i}`, day: l.meetDay(i), time: formatKitTime(time, l.locale), length: l.lengths.find(([value]) => value === length)?.[1] ?? '' }));
  return <div className="kp-stack">
    <div className="kp-wz-fields">
      <TimeField label={l.time} value={time} onChange={setTime} locale={l.locale} placeholder={l.timePlaceholder} help={l.timeHelp} />
      <NumberField label={l.count} value={count} onChange={pick} min={1} max={40} unit={l.countUnit} help={l.countHelp}
        error={bad ? l.countError : undefined} errorIcon={wzIcon(CircleAlert)} less={{ label: l.fewer, icon: wzIcon(Minus) }} more={{ label: l.more, icon: wzIcon(Plus) }} />
      <fieldset className="kp-wz-row"><legend className="kit-wz-label">{l.row}</legend>
        <SelectField label={l.day} value={day} onChange={setDay} compact placeholder={l.dayPlaceholder} options={l.days.map(([value, label]) => ({ value, label }))} />
        <SelectField label={l.length} value={length} onChange={setLength} compact options={l.lengths.map(([value, label]) => ({ value, label }))} />
      </fieldset>
    </div>
    <MeetingList title={l.plan} line={l.planLine(rows.length)} columns={l.columns} rows={rows} more={l.meetMore} />
  </div>;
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

/**
 * P2-b: the play game frame with the five camp games of HKICO Python module 1.
 */
function PlayDemo({ t, lang }: { t: KitCopy; lang: 'en' | 'th' }) {
  const [game, setGame] = useState<CampGame>('jugs');
  const [open, setOpen] = useState(false);
  const [checked, setChecked] = useState<{ key: number; mood: LookupReact['mood'] }>();
  const say = pyCopy[lang];
  const sayFor = (mood: LookupReact['mood']) => (mood === 'right' ? say.sayRight : mood === 'look' ? say.sayWrong : say.sayShown);
  const react: LookupReact | undefined = checked && { ...checked, line: sayFor(checked.mood) };
  const check = (mood: LookupReact['mood']) => setChecked(was => ({ key: (was?.key ?? 0) + 1, mood }));
  return <div className="kp-stack">
    <div className="kp-controls">{campGames.map(each => <DockButton key={each} aria-pressed={each === game} onClick={() => { setChecked(undefined); setGame(each); }}>{campCopy(each, lang).title}</DockButton>)}</div>
    <div className="kp-game-row">{gameBoxes.map(([size, label]) => <figure key={size} className="kp-game-figure">
      <div className="kp-game-box" data-size={size}>
        <PlayGame key={game + '-' + String(open)} game={game} rounds={campRounds(game, lang, open)} copy={campCopy(game, lang)} sprite={pongSprite} picture={campPicture(game)}
          react={react} reactLines={[say.sayRight, say.sayWrong, say.sayShown]} />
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
    case 'p1g': return <FocusZoomDemo t={t} />;
    case 'c3a': return <GameZoneDemo t={t} />;
    case 'c4l1': return <KnightLevelDemo slug="ck-l1" lang={lang} />;
    case 'c4a': return <KnightLevelDemo slug="ck-l2" lang={lang} />;
    case 'c4b': return <KnightLevelDemo slug="ck-l3" lang={lang} />;
    case 'c4c': return <KnightLevelDemo slug="ck-l4" lang={lang} />;
    case 'c4d': return <KnightLevelDemo slug="ck-l5" lang={lang} />;
    case 'p1ba': return <div className="kp-skeleton-box"><LessonSkeleton label={t.demo.workspace}
      titles={{ trace: t.demo.code, task: t.demo.task, stage: t.demo.stage }}
      loading={{ trace: t.demo.loadingCode, task: t.demo.loadingTask, stage: t.demo.loadingStage }} /></div>;
    case 'p1bb': return <StageLoadingDemo t={t} />;
    case 'p1bc': return <SandBoatDemo t={t} />;
    case 'p2a': return <GameDemo t={t} lang={lang} />;
    case 'p2b': return <PlayDemo t={t} lang={lang} />;
    case 'mapa': return <MapDemo t={t} />;
    case 'mapb': return <MapSignDemo t={t} />;
    case 'mapc': return <MapTrailDemo t={t} />;
    case 'mapd': return <MapBarDemo t={t} />;
    case 'mape': return <MapCardsDemo t={t} />;
    case 'mapf': return <MapDemo t={t} narrow />;
    case 'p4a': return <WizardDemo t={t} />;
    case 'p4b': return <ChoicesDemo t={t} />;
    case 'p4c': return <ModesDemo t={t} />;
    case 'p4d': return <ButtonsDemo t={t} />;
    case 'p4e': return <SummaryDemo t={t} />;
    case 'p4f': return <PayDemo t={t} />;
    case 'p4g': return <ClashDemo t={t} />;
    case 'p4h': return <DoneDemo t={t} />;
    case 'p4i': return <FieldsDemo key={t.demo.wizard.fields.locale} t={t} />;
    case 'p4j': return <ListsDemo key={t.demo.wizard.lists.locale} t={t} />;
    case 'p4k': case 'p4l': case 'p4m': case 'p4n': case 'p4o': return <ClassPageDemo t={t} piece={id} />;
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
      {groups.map(group => <section className={staffGroups.has(group.id) ? 'kp-group kit-staff' : 'kp-group'} key={group.id} aria-labelledby={`group-${group.id}`}>
        <h2 id={`group-${group.id}`}>{t.groups[group.id]}</h2>
        {group.pieces.map(id => <Piece key={id} id={id} t={t}>{demoFor(id, t, lang, paused, setPaused)}</Piece>)}
      </section>)}
    </main>
  </>;
}

createRoot(document.getElementById('root')!).render(<KitPage />);
