import { useEffect, useRef, useState, type ReactNode, type KeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { Anchor, ArrowDown, ChevronLeft, ChevronRight, GraduationCap, Map, Users, Volume2, VolumeX, X } from 'lucide-react';
import type { Friend } from '@algorithmics/lantern-art';
import { IslandSceneFrame, OrbitalLoader, PauseMotionButton } from '@algorithmics/ui';
import { RevisedFriendArt as FriendArt } from './RevisedFriendArt';
import { setDevicePref, useDevicePrefs } from '../../../lib/devicePrefs';
import { playCue, stopCues, unlockCues } from '../../../lib/sound';
import { journeyEn, journeyTh } from './copy';
import { FriendDemo } from './FriendDemo';
import type { DemoFrame } from './demo';
import { JourneyQuality, JourneyRail, STOPS, nearestStop, swipeDirection, wheelPixels } from './rail';
import type { JourneyScene, JourneyView, StopLoading } from './scene';
import './journey.css';
import { overlapsCaption } from './overlayBounds';
import gardenStill from './assets/island-world-r12/garden.webp?url';
import meadowStill from './assets/island-world-r12/meadow.webp?url';
import beaconStill from './assets/island-world-r12/beacon.webp?url';
import fogStill from './assets/island-world-r12/fog.webp?url';

import dockStill from './assets/island-world-r12/dock.webp?url';
import trainStill from './assets/island-world-r12/train.webp?url';
const stationStills = [dockStill, meadowStill, gardenStill, trainStill, fogStill, beaconStill];
const signInPlates = import.meta.glob('./assets/signin-islands/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** Mok is the one fixed sign-in guide (PLAN_NOW S): the adult door always visits Mok's island. */
const SIGN_IN_FRIEND = 4;
/** Thai labels break only at their spaces, never inside a word ("หรือผู้/ดูแล"); the text stays the same. */
const keepWords = (label: string) => label.split(' ').flatMap((word, i) => [i ? ' ' : '', <span key={i} className="journey-word">{word}</span>]);
const friends: (Friend | undefined)[] = [undefined, 'wun', 'tumtum', 'tao', 'mok'];
/** Approved plates and stills of the revised runtime friends need no renderer or decoder. */
function StationStill({ index, fade = false, showFriend = true }: { index: number; fade?: boolean; showFriend?: boolean }) {
  return <div className="journey-still-picture" data-fade={fade || undefined} aria-hidden="true">
    <img src={stationStills[index]} width="768" height="768" alt=""/>
    {showFriend && friends[index] && <FriendArt friend={friends[index]!} className="journey-still-friend"/>}
  </div>;
}

/** Plain DOM shell paints before the optional renderer is even imported. Form remains mounted on failure. */
export function BoatJourney({ locale, kind, onAdult, onStudent, showSignIn = false, children }: { locale: string; kind: 'student' | 'adult'; onAdult: () => void; onStudent: () => void; showSignIn?: boolean; children: ReactNode }) {
  const t = locale === 'th' ? journeyTh : journeyEn, prefs = useDevicePrefs();
  const rail = useRef(new JourneyRail()), scene = useRef<JourneyScene | null>(null);
  const quality = useRef(new JourneyQuality());
  const root = useRef<HTMLElement>(null), host = useRef<HTMLDivElement>(null), sheet = useRef<HTMLElement>(null), signIn = useRef<HTMLButtonElement>(null);
  const mapButtons = useRef<(HTMLButtonElement | null)[]>([]), opener = useRef<HTMLElement | null>(null);
  const [station, setStation] = useState(0), [boarded, setBoarded] = useState(false), [paused, setPaused] = useState(false);
  const [panel, setPanel] = useState<'login' | 'friend' | null>(showSignIn || kind === 'adult' ? 'login' : null), [focus, setFocus] = useState<number | null>(null);
  const signInFriend = SIGN_IN_FRIEND;
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0);
  const [stopLoading, setStopLoading] = useState<StopLoading>({index: 0, status: 'loading', arrived: true});
  const [held, setHeld] = useState(false), [fogClear, setFogClear] = useState(false), [coarse, setCoarse] = useState(false);
  const [sound, setSound] = useState(false), [met, setMet] = useState<number[]>([]);
  const lastArrivalCue = useRef(-1);
  const demo = useRef<DemoFrame | null>(null), taps = useRef([0, 0, 0, 0, 0, 0]);
  const target = useRef<HTMLButtonElement>(null), gesture = useRef<{ x: number; y: number; id: number; panel?: HTMLElement | null } | null>(null);
  const suppressClickUntil = useRef(0);
  const captionMeet = useRef<HTMLButtonElement>(null);
  const still = useRef<HTMLDivElement>(null), top = useRef<HTMLElement>(null);
  const returnFromHiddenMeet = useRef(false);
  const adult = kind === 'adult', lite = prefs.lite || failed, calm = prefs.reducedMotion || lite;
  const suppress3d = prefs.reducedMotion;
  // Both doors sign in beside the same live island; Lite and reduced motion keep the still plate.
  const signingIn = panel === 'login';
  const liveSignIn = signingIn && !lite && !prefs.reducedMotion;
  const beforeSignIn = useRef<number | null>(null);
  const view = useRef<JourneyView>({ calm, paused, sheet: !!panel, focus, held: held || fogClear });
  // The island moves while you wait, before you board (run-now S): only Pause or calm stops it.
  // On sign-in Mok's mist stays (PLAN_NOW S keeps the fog; gate S #5): Mok stands in it beside the form.
  view.current = { calm, paused, sheet: !!panel || adult, signIn: liveSignIn, focus, held: held || fogClear, demo: demo.current, taps: taps.current, met };
  const arrive = (index: number) => {
    if (!t.friends[index] && typeof document !== 'undefined' && document.activeElement && (document.activeElement === target.current || document.activeElement === captionMeet.current)) returnFromHiddenMeet.current = true;
    setStation(index);
  };
  // Mok is the one sign-in guide for both doors (PLAN_NOW S, gate S #5): the form visits Mok's island live, and
  // leaving it any way (Back, browser Back, Escape) puts the learner back where they were, without storage. Switching
  // doors inside the form stays with Mok. Calm turning off mid-form sails to the same island the still plate showed.
  useEffect(() => {
    if (!signingIn) {
      const back = beforeSignIn.current; beforeSignIn.current = null;
      if (back !== null) { rail.current.go(back, true); setStation(back); }
      return;
    }
    rail.current.cancel();
    if (!calm) { if (beforeSignIn.current === null) beforeSignIn.current = station; rail.current.go(signInFriend, true); setStation(signInFriend); }
  }, [signingIn, calm]);
  useEffect(() => { if (adult) { setPanel('login'); setHeld(false); } }, [adult]);
  // The sign-in effect sails to Mok; this one only opens the form.
  useEffect(() => { if (showSignIn) { setPanel('login'); setHeld(false); setFocus(null); demo.current = null; } }, [showSignIn]);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(pointer: coarse)'), update = () => setCoarse(media.matches);
    update(); media.addEventListener?.('change', update); return () => media.removeEventListener?.('change', update);
  }, []);
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const body = document.body, root = document.documentElement;
    if (!body?.style || !root?.style) return;
    const before = [body.style.overflow, root.style.overflow, body.style.overscrollBehaviorY, root.style.overscrollBehaviorY];
    body.style.overflow = 'hidden'; root.style.overflow = 'hidden';
    body.style.overscrollBehaviorY = 'none'; root.style.overscrollBehaviorY = 'none';
    return () => { body.style.overflow = before[0]!; root.style.overflow = before[1]!; body.style.overscrollBehaviorY = before[2]!; root.style.overscrollBehaviorY = before[3]!; };
  }, []);
  useEffect(() => {
    if (suppress3d || lite || !host.current || typeof window.requestAnimationFrame !== 'function') return;
    let canceled = false, first = 0, second = 0; setReady(false); setStopLoading({index: rail.current.destination, status: 'loading', arrived: !rail.current.moving});
    // Two rAF boundaries guarantee a painted, usable DOM shell; skip can cancel before any import.
    first = window.requestAnimationFrame(() => { second = window.requestAnimationFrame(() => {
      if (canceled) return;
      void import('./scene').then(({ mountJourney }) => {
        if (canceled || !host.current) return;
        scene.current = mountJourney(host.current, rail.current, {
          read: () => view.current, station: arrive, ready: () => { if (!canceled) setReady(true); }, failed: () => { if (!canceled) setFailed(true); },
          loading: state => { if (!canceled) setStopLoading(state); },
          layout: point => {
            const button = target.current; if (!button) return;
            button.style.left = `${point.x}px`; button.style.top = `${point.y}px`;
            const caption = captionMeet.current?.closest('.journey-caption')?.getBoundingClientRect();
            const visible = point.visible && !overlapsCaption(button.getBoundingClientRect(), caption);
            button.dataset.onscreen = String(visible);
            if (!visible && document.activeElement === button) (captionMeet.current ?? signIn.current)?.focus({ preventScroll: true });
          },
        }, quality.current);
      }).catch(() => { if (!canceled) setFailed(true); });
    }); });
    return () => { canceled = true; window.cancelAnimationFrame(first); window.cancelAnimationFrame(second); scene.current?.dispose(); scene.current = null; };
  }, [suppress3d, lite, attempt]);
  useEffect(() => { if (adult || panel === 'login' || !sound || !prefs.sound || paused) stopCues(); }, [adult, panel, sound, prefs.sound, paused]);
  useEffect(() => () => stopCues(), []);
  useEffect(() => {
    const arrived = lite || prefs.reducedMotion || stopLoading.index === station && stopLoading.status === 'ready' && stopLoading.arrived;
    if (!arrived) { lastArrivalCue.current = -1; return; }
    if (lastArrivalCue.current === station) return;
    lastArrivalCue.current = station;
    if (boarded && sound && prefs.sound && !adult && !panel && !paused) playCue(station === 3 ? 'clack' : 'step');
  }, [station, stopLoading, lite, prefs.reducedMotion, boarded, sound, prefs.sound, adult, panel, paused]);
  useEffect(() => { scene.current?.wake(); }, [calm, paused, panel, focus, held, fogClear, boarded, ready, station]);
  useEffect(() => {
    const panel = still.current; if (!panel?.style) return;
    // Short stills are swipe surfaces; overflowing panels keep native vertical panning and pinch zoom.
    const update = () => { panel.style.touchAction = panel.scrollHeight > panel.clientHeight + 1 ? 'pan-y pinch-zoom' : 'pinch-zoom'; };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update); observer.observe(panel);
    for (const child of Array.from(panel.children)) observer.observe(child);
    return () => observer.disconnect();
  }, [lite, ready, station, suppress3d]);
  useEffect(() => {
    // The two doors wrap taller in Thai and on phones; the still panel starts below wherever the header ends.
    const header = top.current, frame = root.current; if (!header || !frame?.style) return;
    const update = () => { const end = header.offsetTop + header.offsetHeight; if (Number.isFinite(end)) frame.style.setProperty('--journey-top-end', `${end}px`); };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update); observer.observe(header);
    return () => observer.disconnect();
  }, []);
  // Before boarding, the still island and its loader end above the board card (gate S #9, #10): the space under the board's top edge.
  const board = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const card = board.current, frame = root.current; if (!card || !frame?.style) return;
    const update = () => { const space = frame.clientHeight - card.offsetTop + 12; if (Number.isFinite(space) && space > 0) frame.style.setProperty('--journey-board-space', `${space}px`); };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update); observer.observe(card); observer.observe(frame);
    return () => observer.disconnect();
  }, [boarded, lite]);
  useEffect(() => {
    if (station !== 4 || panel || !boarded || paused) return;
    setFogClear(false); const timer = setTimeout(() => setFogClear(true), 3000); return () => clearTimeout(timer);
  }, [station, panel, boarded, paused]);
  useEffect(() => {
    if (returnFromHiddenMeet.current) { returnFromHiddenMeet.current = false; signIn.current?.focus({ preventScroll: true }); }
  }, [station, t]);
  // A genuine modal: focus enters it, is contained, and returns to the control that opened it.
  useEffect(() => {
    if (!panel) { const previous = opener.current; opener.current = null; if (previous && previous.isConnected !== false) previous.focus({ preventScroll: true }); else if (previous || showSignIn || returnFromHiddenMeet.current) signIn.current?.focus({ preventScroll: true }); return; }
    const element = sheet.current;
    const field = element?.querySelector?.<HTMLElement>(panel === 'login' ? '#login-identifier' : 'button');
    field?.focus();
  }, [panel, kind]);
  const wake = () => { setBoarded(true); scene.current?.wake(); };
  const chooseSound = (on: boolean, event: Pick<Event, 'isTrusted' | 'stopPropagation'>) => {
    event.stopPropagation();
    // Commit scope before unlocking, still inside the explicit user gesture.
    flushSync(() => { setSound(on); setDevicePref('sound', on); });
    if (on) { unlockCues(event); playCue('step'); } else stopCues();
  };
  const go = (index: number, touch = false) => {
    wake(); rail.current.go(index, calm || paused || !scene.current, touch);
    if (calm || paused || !scene.current) arrive(nearestStop(rail.current.target));
  };
  const step = (direction: -1 | 1, touch = false) => {
    wake(); rail.current.step(direction, calm || paused || !scene.current, touch); if (calm || paused || !scene.current) arrive(rail.current.destination);
  };
  const open = (which: 'login' | 'friend', source?: HTMLElement, at = station) => {
    opener.current = source ?? (typeof document === 'undefined' ? null : document.activeElement as HTMLElement | null);
    rail.current.go(at, true); setHeld(false);
    if (which === 'login') { setFocus(null); demo.current = null; }
    if (which === 'friend') { taps.current[at] = (taps.current[at] ?? 0) + 1; setFocus(at); setMet(previous => previous.includes(at) ? previous : [...previous, at]); }
    setPanel(which);
  };
  const close = () => {
    if (adult) onStudent();
    setPanel(null); setHeld(false); setFocus(null); scene.current?.wake(); };
  // Browser Back is "Back to the boat" (gate S #12): an open panel adds one history entry on this same URL, so Back
  // closes the panel instead of leaving the site. Closing it any other way takes that entry off again.
  const closeLatest = useRef(close); closeLatest.current = close;
  const historyEntry = useRef(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.history?.pushState !== 'function') return;
    if (panel && !historyEntry.current) { historyEntry.current = true; window.history.pushState({ ...(window.history.state ?? {}), journeyPanel: true }, ''); }
    else if (!panel && historyEntry.current) { historyEntry.current = false; window.history.back(); }
  }, [panel]);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const back = () => { if (historyEntry.current) { historyEntry.current = false; closeLatest.current(); } };
    window.addEventListener('popstate', back); return () => window.removeEventListener('popstate', back);
  }, []);
  const scrollPanel = (node: EventTarget | null | undefined) => (node as HTMLElement | undefined)?.closest?.<HTMLElement>('.journey-still, .journey-map, .journey-sheet');
  const canScroll = (panel: HTMLElement | null | undefined, delta: number) => !!panel && (delta > 0 ? panel.scrollTop + panel.clientHeight < panel.scrollHeight - 1 : panel.scrollTop > 0);
  const swipeBlocked = (node: EventTarget) => adult || !!view.current.sheet || !!(node as HTMLElement).closest?.('input, textarea, select, a, [contenteditable="true"], .journey-map, .journey-sheet, .journey-top, .journey-bottom');
  useEffect(() => {
    const element = root.current; if (!element || adult) return;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey || view.current.sheet) return;
      const panel = scrollPanel(event.target);
      if (canScroll(panel, event.deltaY)) return;
      event.preventDefault(); setBoarded(true);
      rail.current.wheel(wheelPixels(event.deltaY, event.deltaMode, element.clientHeight), calm || paused || !scene.current);
      if (calm || paused || !scene.current) arrive(rail.current.destination); scene.current?.wake();
    };
    element.addEventListener('wheel', wheel, { passive: false }); return () => element.removeEventListener('wheel', wheel);
  }, [adult, calm, paused]);
  const keys = (event: KeyboardEvent<HTMLElement>) => {
    if (panel) {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      if (event.key === 'Tab') {
        const nodes = Array.from(sheet.current?.querySelectorAll<HTMLElement>('button:not([disabled]), summary, input, a[href], [tabindex="0"]') ?? []);
        const first = nodes[0], last = nodes.at(-1), active = document.activeElement;
        if (event.shiftKey && active === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && active === last) { event.preventDefault(); first?.focus(); }
      }
      return;
    }
    const node = event.target as HTMLElement;
    if (node.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    if (event.key === 'Escape') { setHeld(false); rail.current.cancel(); scene.current?.wake(); return; }
    if (event.key === ' ' && station === 4 && node === target.current) return; // Native hold control below.
    if (['ArrowDown', 'PageDown', 'ArrowUp', 'PageUp', 'Home', 'End'].includes(event.key) || event.key === ' ' && node.tagName !== 'BUTTON') {
      event.preventDefault();
      if (event.repeat) return;
      if (event.key === 'Home') go(0); else if (event.key === 'End') { go(5); open('login', signIn.current ?? undefined); }
      else step(event.key === 'ArrowUp' || event.key === 'PageUp' ? -1 : 1);
    }
  };
  // Calm and Lite: the still plate of Mok in the mist, the same guide for both doors.
  const signInArt = (compact = false) => <figure className={`journey-signin-island${compact ? ' journey-signin-island-compact' : ''}`} data-friend={signInFriend}>
    <img src={signInPlates[`./assets/signin-islands/${friends[signInFriend]}.webp`]} width={1800} height={1600} alt=""/>
    <figcaption><small>{t.signInVisit}</small><strong>{t.friends[signInFriend]}</strong><span>{t.stations[signInFriend]}</span></figcaption>
  </figure>;
  const character = t.friends[station], stageText = `${t.stations[station]} · ${t.concepts[station]}`;
  const stopUnavailable = !lite && !prefs.reducedMotion && (stopLoading.index !== station || stopLoading.status !== 'ready');
  const showStopStill = stopUnavailable && (stopLoading.arrived || !ready);
  const loadingText = stopLoading.status === 'failed' ? t.islandUnavailable : t.islandLoading.replace('{island}', t.stations[stopLoading.index]!);
  return <section ref={root} tabIndex={-1} aria-label={t.name} className="boat-journey" data-learner-sound={boarded && sound && prefs.sound && !adult && panel !== 'login' && !paused ? '' : undefined} data-login-kind={kind} data-live-login={liveSignIn ? '' : undefined} data-calm={calm || paused} data-station={station} data-panel={panel ?? 'none'} onKeyDown={keys}
    onClickCapture={event => { if (event.detail !== 0 && Date.now() < suppressClickUntil.current) { event.preventDefault(); event.stopPropagation(); } }}
    onClick={event => { event.stopPropagation(); if (sound && prefs.sound && !adult && panel !== 'login') playCue('tap'); }}
    onPointerDown={event => { suppressClickUntil.current = 0; if (event.isPrimary === false || swipeBlocked(event.target)) { gesture.current = null; return; } if (event.pointerType === 'touch') { gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId, panel: scrollPanel(event.target) }; } }}
    onPointerUp={event => { const start = gesture.current; gesture.current = null; if (!start || start.id !== event.pointerId || view.current.sheet || adult) return; const direction = swipeDirection(event.clientX - start.x, event.clientY - start.y); if (direction && !canScroll(start.panel, direction)) { suppressClickUntil.current = Date.now() + 800; event.preventDefault?.(); setHeld(false); step(direction, true); } }}
    onPointerCancel={() => { gesture.current = null; }}>
    <div className="journey-backdrop" aria-hidden="true">{panel === 'login' && !liveSignIn && signInArt()}</div>
    {/* Kit IslandSceneFrame (PLAN_NOW S, gate S #3): the live island in its layer, with the 4% film grain over it. */}
    <div className="journey-scene" aria-hidden="true"><IslandSceneFrame layer label={t.name} state={suppress3d || lite ? 'still' : calm || paused ? 'paused' : 'live'} still={null} scene={<div ref={host} className="journey-canvas"/>}/></div>
    {liveSignIn && <div className="journey-login-visual" aria-hidden="true">
      {(!ready || stopUnavailable) && <StationStill index={station}/>}
      {(!ready || stopUnavailable) && stopLoading.status !== 'failed' && <div className="journey-login-loader"><OrbitalLoader label={loadingText}/></div>}
      <div className="journey-login-place">{t.friends[station] && <small>{t.signInVisit}</small>}<strong>{t.friends[station] || t.stations[station]}</strong>{t.friends[station] && <span>{t.stations[station]}</span>}</div>
    </div>}
    <header ref={top} className="journey-top" inert={panel ? true : undefined}>
      <div><Anchor aria-hidden="true" size={22} strokeWidth={2.25}/><strong>{t.name}</strong><small>{t.graybox}</small></div>
      {/* One sign-in route, two doors (PLAN_NOW S): each door opens its own form. */}
      <div className="journey-doors" role="group" aria-labelledby="journey-doors-lead">
        <span id="journey-doors-lead" className="journey-doors-lead">{t.signInAs}</span>
        <button ref={signIn} data-journey-sign-in type="button" className="journey-door journey-primary" onClick={event => open('login', event.currentTarget)}><GraduationCap size={20} strokeWidth={2.25} aria-hidden="true"/>{t.studentDoor}</button>
        <button type="button" className="journey-door" onClick={() => { onAdult(); open('login'); }}><Users size={20} strokeWidth={2.25} aria-hidden="true"/><span className="journey-door-words">{keepWords(t.adult)}</span></button>
      </div>
    </header>
    <div className="journey-world-ui" inert={panel ? true : undefined} hidden={adult || panel === 'login'}>
      {/* Before boarding the first screen is the island, the board card and the two doors; the map waits. */}
      <nav className="journey-map" aria-label={t.map} hidden={!boarded || lite}>
        <span><Map size={18} strokeWidth={2.25} aria-hidden="true"/>{t.map}</span>
        {STOPS.map((_, i) => <button ref={el => { mapButtons.current[i] = el; }} type="button" key={i} aria-current={station === i ? 'step' : undefined}
          onFocus={() => { setFocus(i); if (rail.current.destination !== i) go(i); }} onBlur={() => setFocus(null)} onClick={() => go(i)}>
          <span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><span>{t.stations[i]}</span>
        </button>)}
      </nav>
      {(lite || prefs.reducedMotion || !ready || showStopStill) && <div ref={still} className="journey-still" data-lite={lite || undefined} data-loading={!lite && !prefs.reducedMotion || undefined} aria-busy={stopUnavailable && stopLoading.status === 'loading'}>
        {/* A transparent still over the live sea looks like a floating island. Keep
            the sailing view and loading notice until its full cast is ready. */}
        {lite && (boarded ? <h2 className="journey-lite-title">{t.lite}</h2> : <h1 className="journey-lite-title">{t.lite}</h1>)}
        {(prefs.reducedMotion || !ready) && !lite && <StationStill key={station} index={station} fade={prefs.reducedMotion}/>}
        {!lite && !prefs.reducedMotion && stopLoading.status !== 'failed' && <OrbitalLoader label={loadingText}/>}
        {!lite && !prefs.reducedMotion && stopLoading.status === 'failed' && <p role="status">{loadingText}</p>}
        {stopUnavailable && stopLoading.status === 'failed' && <button type="button" onClick={() => scene.current?.retryStop()}>{t.retryIsland}</button>}
        {lite && <div className="journey-lite-cards">{STOPS.map((_, i) => <article key={i}><button type="button" aria-current={station === i ? 'step' : undefined} onClick={() => go(i)}><StationStill index={i}/><b>{t.stations[i]}</b><small>{t.descriptions[i]}</small></button>{t.friends[i] && <button type="button" onClick={event => { go(i); open('friend', event.currentTarget, i); }}>{t.meet} {t.friends[i]}</button>}</article>)}</div>}
        {failed && <><p role="status">{t.unavailable}</p><button type="button" onClick={() => { setFailed(false); setAttempt(n => n + 1); }}>{t.retry}</button></>}
      </div>}
      {!boarded && !lite && <div ref={board} className="journey-board"><h1>{t.name}</h1><p>{coarse ? t.touchHint : t.hint}</p>{prefs.reducedMotion && <p className="journey-board-calm">{t.calm}</p>}<div className="journey-board-actions"><button type="button" className="journey-primary" onClick={() => { setSound(false); go(0); }}>{t.board}<ArrowDown size={18} strokeWidth={2.25} aria-hidden="true"/></button><button type="button" onClick={event => { go(0); chooseSound(true, event); }}><Volume2 size={18} strokeWidth={2.25} aria-hidden="true"/>{t.boardSound}</button></div></div>}
      {boarded && <section className="journey-caption" aria-labelledby="journey-chapter"><small>{String(station + 1).padStart(2, '0')} / 06 · {t.concepts[station]}</small><h1 id="journey-chapter">{t.stations[station]}</h1><p role={station === 4 ? 'status' : undefined} data-fog-clear={station === 4 && (held || fogClear) || undefined}>{station === 4 && (held || fogClear) ? t.fogClear : calm ? t.calm : t.descriptions[station]}</p>
        <button ref={captionMeet} type="button" hidden={!character} onClick={event => open('friend', event.currentTarget)}>{t.meet} {character}</button>
        {station === 5 && <button type="button" className="journey-primary" onClick={event => open('login', event.currentTarget)}>{t.signIn}</button>}
        {station === 5 && <p className="journey-met">{t.met}: {met.length} / 4</p>}
      </section>}
      {ready && !stopUnavailable && !lite && !prefs.reducedMotion && <button ref={target} hidden={!character} type="button" className="journey-character" data-onscreen="false" aria-label={station === 4 ? t.hold : `${t.meet} ${character}`}
        onFocus={() => setFocus(station)} onBlur={() => { setFocus(null); setHeld(false); }}
        onClick={event => { if (station !== 4) { if (coarse && focus !== station) setFocus(station); else open('friend', event.currentTarget); } }}
        onPointerDown={event => { if (station === 4) { event.currentTarget.setPointerCapture?.(event.pointerId); setHeld(true); } }} onPointerUp={() => setHeld(false)} onPointerCancel={() => setHeld(false)}
        onKeyDown={event => { if (station === 4 && event.key === ' ') { event.preventDefault(); setHeld(true); } }} onKeyUp={event => { if (event.key === ' ') setHeld(false); }}>
        {station === 4 ? t.hold : `${t.meet} ${character}`}
      </button>}
      <footer className="journey-bottom"><button type="button" hidden={!boarded && !lite} disabled={station === 0} onClick={() => step(-1)}><ChevronLeft size={18} strokeWidth={2.25} aria-hidden="true"/>{t.previous}</button>
        <p role="status" aria-live="polite" className="auth-sr-only">{stageText}</p>
        {/* Calm and Lite never loop, so a Pause there would do nothing (run-now S): it is not shown. */}
        {!calm && <PauseMotionButton paused={paused} label={t.pause} onToggle={() => { rail.current.cancel(); setPaused(v => !v); }}/>}
        <button type="button" hidden={!boarded && !lite} disabled={station === 5} onClick={() => step(1)}>{t.next}<ChevronRight size={18} strokeWidth={2.25} aria-hidden="true"/></button>
        {boarded && <button type="button" className="journey-sound" aria-label={sound && prefs.sound ? t.soundOn : t.soundOff} aria-pressed={sound && prefs.sound} onClick={event => chooseSound(!(sound && prefs.sound), event)}>{sound && prefs.sound ? <Volume2 size={18} strokeWidth={2.25} aria-hidden="true"/> : <VolumeX size={18} strokeWidth={2.25} aria-hidden="true"/>}<span>{sound && prefs.sound ? t.soundOn : t.soundOff}</span></button>}
      </footer>
    </div>
    {/* Keep credentials and native form available from first paint, independent of the lazy scene. */}
    <aside ref={sheet} className="journey-sheet" role="dialog" aria-modal="true" aria-label={panel === 'friend' ? character : t.signIn} hidden={!panel}>
      {/* On sign-in, Back and Pause share one row above the form, lined up with it (gate S #7, #8). */}
      {panel === 'login' ? <div className="journey-sheet-bar">
        <button type="button" className="journey-close" onClick={close}><X size={18} strokeWidth={2.25} aria-hidden="true"/>{t.back}</button>
        {liveSignIn && <PauseMotionButton paused={paused} label={t.pause} onToggle={() => setPaused(value => !value)}/>}
      </div> : <button type="button" className="journey-close" onClick={close}><X size={18} strokeWidth={2.25} aria-hidden="true"/>{t.back}</button>}
      {panel === 'login' && !liveSignIn && signInArt(true)}
      {liveSignIn && stopLoading.status === 'failed' && <div className="journey-stop-notice"><p role="status">{t.islandUnavailable}</p><button type="button" onClick={() => scene.current?.retryStop()}>{t.retryIsland}</button></div>}
      {panel === 'friend' ? <>
        {stopUnavailable && <div className="journey-stop-notice"><p role="status">{loadingText}</p>{stopLoading.status === 'failed' && <button type="button" onClick={() => scene.current?.retryStop()}>{t.retryIsland}</button>}</div>}
        <FriendDemo key={station} station={station} t={t} locale={locale} calm={prefs.reducedMotion} unavailable={stopUnavailable} paused={paused} onPause={() => setPaused(v => !v)} onFrame={frame => { demo.current = frame; view.current.demo = frame; scene.current?.wake(); if (frame?.running && frame.completed && sound && prefs.sound && !paused) playCue(station === 2 ? 'seed' : station === 3 ? 'clack' : 'step'); }}/>
      </> : children}
    </aside>
  </section>;
}
