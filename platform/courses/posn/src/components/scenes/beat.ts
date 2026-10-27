// The scene's beat (Lantern Isles brief R3 and 3.6; checks 37, 38, 54): each committed mark plays one short beat,
// highlight -> act -> react -> idle, at most 900 ms, with its sound at its start. React owns every final state: a beat
// only sets a phase the CSS animates, so a cut or unmounted beat leaves the page as the static render. A commit during a
// beat cuts it to its end and starts the new one; a burst (commits closer than BURST_MS, a paste) plays only its first
// beat, so 20 commits in a second give one animation and one sound. Calm devices skip the phases; the sound still plays.
import { useEffect, useRef, useState } from 'react';
import { cue, isCalm, type Cue, type CueOptions } from '@algorithmics/course-sdk';

export type BeatPhase = 'idle' | 'highlight' | 'act' | 'react';

/** Lite A (PLAN item 4, the Owner 25 Oct): Graphics Lite keeps its flat 2D scenes moving; reduced motion or Motion off (html[data-reduced]) stops them. */
export function liteMoves(): boolean {
  if (typeof document === 'undefined') return false;
  const root = document.documentElement;
  return root.hasAttribute('data-lite') && !root.hasAttribute('data-reduced');
}
/** The beats' calm: the app's calm (isCalm) minus a Lite that moves. */
export const calmNow = (): boolean => isCalm() && !liteMoves();
/** Still or moving: calm devices and reduced motion get end states only, with no motion at all (brief 3.6; v2 plan 10.2). A Lite that moves (liteMoves) is not still, and still never draws 3D (islandGate). */
export function still(): boolean {
  // No window, or a page without media queries (a server render, a test's fake page): nothing can move there.
  if (typeof window === 'undefined' || typeof document === 'undefined' || typeof window.matchMedia !== 'function') return true;
  const root = document.documentElement;
  return (!liteMoves() && (root.hasAttribute('data-lite') || root.getAttribute('data-motion') === 'calm')) || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
/** Phase lengths in ms (highlight 120, act 360-500, react 240): 780 ms in all, under the 900 ms cap. */
export const BEAT_MS = { highlight: 120, act: 420, react: 240 } as const;
/** Commits closer together than this are one burst (no hand types and settles two boxes this fast). */
export const BURST_MS = 300;

interface Clock { now: () => number; set: (run: () => void, ms: number) => unknown; clear: (handle: unknown) => void }
const realClock: Clock = { now: () => Date.now(), set: (run, ms) => setTimeout(run, ms), clear: handle => clearTimeout(handle as ReturnType<typeof setTimeout>) };

export class BeatDriver {
  private timers: unknown[] = [];
  private last = -Infinity;
  constructor(private readonly show: (phase: BeatPhase) => void, private readonly sound: (name: Cue) => void,
    private readonly calm: () => boolean = calmNow, private readonly clock: Clock = realClock) {}

  /** A committed mark: plays its beat and its sound, unless it is part of a burst. `silent` (the pinned copy) keeps the beat, drops the sound. */
  commit(name: Cue | null, silent = false): void {
    const now = this.clock.now(); const burst = now - this.last < BURST_MS; this.last = now;
    this.cut();
    if (burst) return;
    if (name && !silent) this.sound(name);
    if (this.calm()) return;
    this.show('highlight');
    this.timers.push(this.clock.set(() => this.show('act'), BEAT_MS.highlight));
    this.timers.push(this.clock.set(() => this.show('react'), BEAT_MS.highlight + BEAT_MS.act));
    this.timers.push(this.clock.set(() => this.cut(), BEAT_MS.highlight + BEAT_MS.act + BEAT_MS.react));
  }
  /** Ends the running beat at its final state (also on unmount). */
  cut(): void {
    const running = this.timers.length > 0;
    for (const handle of this.timers) this.clock.clear(handle);
    this.timers = [];
    if (running) this.show('idle');
  }
  /** Unmount: drop the timers without touching state. */
  stop(): void { for (const handle of this.timers) this.clock.clear(handle); this.timers = []; }
}

/**
 * The Director's beat (v2 plan 3.0 on brief R3; Tumtum clip contract, GPT/Relief 22:12-22:18): highlight, then the neutral
 * act (its length set by the act's kind, never the value: dig + plant 260 + 220 for a step or a new outer round, one
 * drip for any other line), then the verdict's react, then idle. 840 ms or 720 ms in all, under the 900 ms cap.
 */
export const ACT_MS = { highlight: 120, act: { step: 480, outer: 480, work: 360 } as Record<string, number>, react: 240 } as const;
/**
 * The act's own sound waits this long (one tick) so a verdict sound that plays at once (calm, or the act already over) can
 * replace it; otherwise it plays with the act's first frame (plan 5.4: <= 50 ms; Relief 00:28 P3 measured 70-80 ms at 40).
 */
export const CUE_MERGE_MS = 0;
export interface DirectorStage {
  phase: BeatPhase; act: string | null; verdict: string | null;
  /** The box the beat belongs to (useDirector: "row-col"), null when idle: focus may move on while it plays. */
  box?: string | null;
}
const actLength = (act: string) => ACT_MS.act[act] ?? ACT_MS.act.work!;

/**
 * The scene's director (v2 plan 3.0): a commit plays its neutral act at once (the world does the physical thing with the
 * child's text: identical for any value, so it says nothing about right or wrong), then the verdict's react from the mark.
 * Like BeatDriver: a burst (commits under BURST_MS apart) plays only its first commit and one sound, a new commit cuts the
 * running beat to idle, calm devices skip the phases (the sounds still play), and React owns every final state.
 */
export class Director {
  private timers: unknown[] = [];
  private cue: { timer: unknown; name: Cue } | null = null;
  private last = -Infinity;
  private live = false;
  private inAct = false;
  private sounded = false;
  private act: string | null = null;
  private waiting: { mark: string; cue: Cue | null; silent: boolean } | null = null;
  constructor(private readonly show: (stage: DirectorStage) => void, private readonly sound: (name: Cue) => void,
    private readonly calm: () => boolean = calmNow, private readonly clock: Clock = realClock) {}

  /** The child settled a cell: its act (chosen by the column, never the value) and its sound. `silent` drops the sound only. */
  commit(act: string, cue: Cue | null, silent = false): void {
    const now = this.clock.now(); const burst = now - this.last < BURST_MS; this.last = now;
    if (burst) {
      // The burst's one sound: whatever its first commit still owed (its verdict's, else its own), played now, once.
      const owed = this.waiting?.silent === false ? this.waiting.cue : this.cue?.name ?? null;
      this.cut();
      if (owed && !this.sounded) { this.sounded = true; this.sound(owed); }
      return;
    }
    this.cut();
    this.live = true; this.sounded = false; this.act = act;
    if (cue && !silent) this.cue = { name: cue, timer: this.clock.set(() => { this.cue = null; this.sounded = true; this.sound(cue); }, CUE_MERGE_MS) };
    if (this.calm()) return;
    this.inAct = true;
    this.show({ phase: 'highlight', act, verdict: null });
    this.timers.push(this.clock.set(() => this.show({ phase: 'act', act, verdict: null }), ACT_MS.highlight));
    this.timers.push(this.clock.set(() => {
      this.inAct = false; const next = this.waiting; this.waiting = null;
      if (next) this.react(next); else this.show({ phase: 'idle', act, verdict: null });
    }, ACT_MS.highlight + actLength(act)));
  }
  /** The commit's mark: its react follows the neutral act (at once when the act is over). Nothing after a burst commit. */
  verdict(mark: string, cue: Cue | null, silent = false): void {
    if (!this.live) return;
    // Only a verdict sound that plays now (calm, or the act already over) replaces the act's own, still queued sound; one
    // that waits for the act's end leaves it, so every action keeps its own sound (plan 5.4).
    if (cue && !silent && this.cue && (this.calm() || !this.inAct)) { this.clock.clear(this.cue.timer); this.cue = null; }
    if (this.calm()) { this.live = false; if (cue && !silent) { this.sounded = true; this.sound(cue); } return; }
    if (this.inAct) this.waiting = { mark, cue, silent }; else this.react({ mark, cue, silent });
  }
  private react({ mark, cue, silent }: { mark: string; cue: Cue | null; silent: boolean }): void {
    this.live = false;
    if (cue && !silent) { this.sounded = true; this.sound(cue); }
    this.show({ phase: 'react', act: this.act, verdict: mark });
    this.timers.push(this.clock.set(() => this.cut(), ACT_MS.react));
  }
  /** Ends the running beat at idle (also before a new commit); a verdict still owed by it is dropped. */
  cut(): void {
    const running = this.timers.length > 0;
    for (const handle of this.timers) this.clock.clear(handle);
    if (this.cue) this.clock.clear(this.cue.timer);
    this.timers = []; this.cue = null; this.waiting = null; this.inAct = false; this.live = false;
    if (running) this.show({ phase: 'idle', act: null, verdict: null });
  }
  /** Unmount: drop the timers without touching state. */
  stop(): void { for (const handle of this.timers) this.clock.clear(handle); if (this.cue) this.clock.clear(this.cue.timer); this.timers = []; this.cue = null; }
}

/**
 * The chosen box's Director (v2 plan 3.0): when its mark settles on the same box (never on a move to another box), the
 * commit plays `act` (from the column, never the value) with `actCue`, then the verdict's react with `cueOf(mark)`.
 * `quiet` (the phone's pinned copy) keeps the phases and plays no sound, so a sound never plays twice. `left`: the box
 * chosen last render, now; its mark settling in the same moment the focus moved still plays its beat, aimed at that box.
 */
export function useDirector(box: string, mark: string | null, act: string, actCue: Cue | null, cueOf: (mark: string) => Cue | null, quiet = false, texture?: CueOptions['texture'], left?: { mark: string | null; act: string; actCue: Cue | null }): DirectorStage {
  const [stage, setStage] = useState<DirectorStage>({ phase: 'idle', act: null, verdict: null, box: null });
  const director = useRef<Director | null>(null);
  const sound = useRef({ box, texture }); sound.current = { box, texture };
  // The box whose commit is playing: Tab or Enter moves the focus at once, so the scene aims its act at this box, not the chosen one.
  const playing = useRef<string | null>(null);
  director.current ??= new Director(next => setStage({ ...next, box: next.phase === 'idle' ? null : playing.current }), name => cue(name, { box: sound.current.box, texture: name === 'fits' ? sound.current.texture : undefined }));
  const was = useRef({ box, mark });
  // The render that brings the new mark is already the commit's first frame: it reads as highlight, so a scene never draws
  // the verdict before the beat starts (the Director's own phases only begin in the effect below).
  const moved = (before: { box: string; mark: string | null }) => before.box !== box && !!left?.mark && left.mark !== before.mark;
  const pending = was.current.box === box ? was.current.mark !== mark && !!mark : moved(was.current);
  useEffect(() => {
    const before = was.current; was.current = { box, mark };
    const beat = before.box !== box ? (moved(before) ? { at: before.box, mark: left!.mark!, act: left!.act, actCue: left!.actCue } : null)
      : before.mark !== mark && mark ? { at: box, mark, act, actCue } : null;
    if (!beat) return;
    playing.current = beat.at;
    director.current?.commit(beat.act, beat.actCue, quiet);
    director.current?.verdict(beat.mark, cueOf(beat.mark), quiet);
    // A burst or a still device plays no phases: render once more so the pending highlight never lingers.
    setStage(current => ({ ...current }));
  }, [box, mark, quiet]);
  useEffect(() => () => director.current?.stop(), []);
  if (!pending || stage.phase !== 'idle') return stage;
  return was.current.box === box ? { phase: 'highlight', act, verdict: null, box } : { phase: 'highlight', act: left!.act, verdict: null, box: was.current.box };
}

/** A polite live line at most once every `gap` ms (brief 3.13, check 56): a newer line waits and replaces an older waiting one. */
export class LiveLine {
  private last = -Infinity; private timer: unknown = null;
  constructor(private readonly say: (text: string) => void, private readonly gap = 2000, private readonly clock: Clock = realClock) {}
  push(text: string): void {
    if (this.timer !== null) this.clock.clear(this.timer);
    this.timer = null;
    const wait = this.last + this.gap - this.clock.now();
    const speak = () => { this.timer = null; this.last = this.clock.now(); this.say(text); };
    if (wait <= 0) speak(); else this.timer = this.clock.set(speak, wait);
  }
  stop(): void { if (this.timer !== null) this.clock.clear(this.timer); this.timer = null; }
}

/** The live line's current text: changes reach it at most once every 2 s. */
export function useLiveLine(text: string): string {
  const [shown, setShown] = useState(text);
  const line = useRef<LiveLine | null>(null);
  line.current ??= new LiveLine(setShown);
  useEffect(() => { if (text !== shown) line.current?.push(text); }, [text]);
  useEffect(() => () => line.current?.stop(), []);
  return shown;
}
