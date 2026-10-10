// The scene's beat (Lantern Isles brief R3 and 3.6; checks 37, 38, 54): each committed mark plays one short beat,
// highlight -> act -> react -> idle, at most 900 ms, with its sound at its start. React owns every final state: a beat
// only sets a phase the CSS animates, so a cut or unmounted beat leaves the page as the static render. A commit during a
// beat cuts it to its end and starts the new one; a burst (commits closer than BURST_MS, a paste) plays only its first
// beat, so 20 commits in a second give one animation and one sound. Calm devices skip the phases; the sound still plays.
import { useEffect, useRef, useState } from 'react';
import { cue, isCalm, type Cue, type CueOptions } from '@algorithmics/course-sdk';

export type BeatPhase = 'idle' | 'highlight' | 'act' | 'react';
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
    private readonly calm: () => boolean = isCalm, private readonly clock: Clock = realClock) {}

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
 * The beat of the chosen box: a beat (and its sound) when that box's mark changes to a settled one, never when the
 * choice moves to another box. `cueOf` names the sound for a mark; `quiet` (the phone's pinned copy) plays the same beat
 * without its sound, so a sound never plays twice and the pinned scene still moves (Relief 20:17 P2 38).
 */
export function useBeat(box: string, mark: string | null, cueOf: (mark: string) => Cue | null, quiet = false, texture?: CueOptions['texture']): BeatPhase {
  const [phase, setPhase] = useState<BeatPhase>('idle');
  const driver = useRef<BeatDriver | null>(null);
  // The sound carries the box (a stable id) and, for fits, the module's texture (seed, clack) for GPT's S2 sound map.
  const sound = useRef({ box, texture }); sound.current = { box, texture };
  driver.current ??= new BeatDriver(setPhase, name => cue(name, { box: sound.current.box, texture: name === 'fits' ? sound.current.texture : undefined }));
  const was = useRef({ box, mark });
  useEffect(() => {
    const before = was.current; was.current = { box, mark };
    if (before.box !== box || before.mark === mark || !mark) return;
    driver.current?.commit(cueOf(mark), quiet);
  }, [box, mark, quiet]);
  useEffect(() => () => driver.current?.stop(), []);
  return phase;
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
