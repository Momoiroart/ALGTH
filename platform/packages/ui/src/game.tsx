// Game kit (P2 stage zone): "Logbook first", the lookup game. Owner 14 Nov 07:20: "game need to be real".
// One verb: tap the card Python reads a name from. Pong walks the real lookup (the object's own logbook first, then
// the class's shared board), the row lights where the name is found, and Pong cheers on a right pick or looks again
// on a wrong one. Rounds, coins (game-only, never XP) and a lock so a round that is an exam answer opens only after the
// exam step is done. Every word comes in as a prop; the kit holds no copy and no lesson data.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import { prefersCalm } from './motion';
import './game.css';

export interface LookupRow { name: string; value: string }
export interface LookupCard {
  /** "dune's logbook", "Boat's board". */
  title: string;
  rows: LookupRow[];
}
export interface LookupRound {
  id: string;
  /** The name asked for, e.g. "sail" in dune.sail. */
  name: string;
  /** The object's own attributes (the logbook), looked at first. */
  own: LookupCard;
  /** The class attributes (the shared board), looked at only when the logbook has no such name. */
  shared: LookupCard;
  /** Pong's question before the pick. */
  ask: ReactNode;
  /** Pong's line after a right pick and after a wrong one; both say where the value came from. */
  right: ReactNode;
  wrong: ReactNode;
  /** A short result chip once the round is played ("dune.sail is 'red'"). */
  result?: ReactNode;
  /** True while this round would give an exam answer away; the cards stay hidden and `lockLine` shows instead. */
  locked?: boolean;
  lockLine?: ReactNode;
}
export type LookupSide = 'own' | 'shared';
export type SpriteClip = 'idle' | 'walk' | 'cheer' | 'look-again' | 'plant' | 'torch';
export interface SpriteSheet {
  /** One strip per clip, frames side by side. */
  urls: Partial<Record<SpriteClip, string>> & Record<'idle' | 'walk' | 'cheer' | 'look-again', string>;
  /** pong-sprites.json: frame size, frames per clip, frames per second. */
  meta: {
    fps: number;
    width: number;
    height: number;
    clips: Partial<Record<SpriteClip, { frames: number }>> & Record<'idle' | 'walk' | 'cheer' | 'look-again', { frames: number }>;
  };
}
export interface LookupCopy {
  /** The game's name for a screen reader and its title chip ("Logbook first"). */
  title: string;
  roundOf: (n: number, total: number) => string;
  /** Pong's line while walking ("Logbook first…"). */
  looking: ReactNode;
  /** The ghost row in the logbook when the name is not in it. */
  notHere: string;
  /** Marks the card the child tapped. */
  yourPick: string;
  next: string;
  again: string;
  /** Next and Play again on a phone-wide canvas, where the long label, the result and Pong cannot share the yard
   *  ("Next", "Again"); the long label stays the button's name for a screen reader. Falls back to the long label. */
  nextShort?: string;
  againShort?: string;
  /** The coin pop on a right pick ("+5") and what a screen reader hears ("5 game coins"). */
  coin: string;
  coinName: string;
  /** The coins chip once a round is won ("10 coins"); the game's own count, never XP. */
  coins: (n: number) => string;
  /** A card's button name: "dune's logbook, sail". */
  cardName: (card: string, name: string) => string;
  /** The look order marks on the cards, for a screen reader ("looked at first" / "looked at second"). */
  first: string;
  second: string;
}
export interface LookupGameProps {
  rounds: LookupRound[];
  copy: LookupCopy;
  /** Pong. Without it the game still plays, with no runner. */
  sprite?: SpriteSheet;
  /** Called once per played round. Coins are the game's own; XP is never written here. */
  onRound?: (round: { id: string; right: boolean }) => void;
  /** For tests and calm pages: no walk, the end state shows at once. Defaults to the device's choice. */
  calm?: boolean;
  /** The lesson's own Check, played by Pong in the game (RULES digest: the character reacts to right and wrong answers):
   *  he cheers or looks again and says `line` for `lookupReactHold` ms or until the child's next tap, then the round's own
   *  line comes back. `key` is a new value for every Check; mood 'shown' (the answer was shown) keeps him calm. */
  react?: LookupReact;
  /** Every line a Check can make Pong say (right, look again, shown), in the page's language. Pong's line keeps room for
   *  the tallest of them and the round's own line, so a Check never moves the chips, cards or yard (Relief P2 round 4 #1).
   *  Without it the room is kept for the current Check's line only. */
  reactLines?: ReactNode[];
  /** Kept mounted but out of view (a code step): the rounds and coins wait for the child to come back. */
  hidden?: boolean;
}
export interface LookupReact { key: unknown; mood: 'right' | 'look' | 'shown'; line: ReactNode }
/** How long Pong's Check line stays before the round's own line (the ask, the lock line) comes back: the reaction first,
 *  the round text after it, so a child who checks on a locked round still reads why it is locked (Relief 14 Nov P2 r2 #3). */
export const lookupReactHold = 5000;
/** A tap this soon after Next round / Play again swapped the buttons is the second half of a double tap or a repeated
 *  Enter, never a pick (Relief 14 Nov P2 #5 and r2 #9). */
export const lookupSwapGuard = 400;

/** Where Python finds `round.name`: the object's own logbook when it has the name, else the shared board. */
export function lookupSide(round: Pick<LookupRound, 'name' | 'own'>): LookupSide {
  return round.own.rows.some((row) => row.name === round.name) ? 'own' : 'shared';
}
/** The value Python reads, from the side it finds it on. */
export function lookupValue(round: Pick<LookupRound, 'name' | 'own' | 'shared'>): string | undefined {
  return round[lookupSide(round)].rows.find((row) => row.name === round.name)?.value;
}

/** ask → walk to the logbook → look there → (walk to the board → look there) → done. */
export type LookupPhase = 'ask' | 'leg1' | 'own' | 'leg2' | 'shared' | 'done';
/** One leg of Pong's walk, and how long a row stays lit before he goes on (P2 plan: 600 ms a leg, 240 ms a light). */
export const lookupTiming = { leg: 600, light: 240 } as const;
/** The phases a pick plays through, with the time each one starts after the tap. */
export function lookupTimeline(side: LookupSide): { phase: LookupPhase; at: number }[] {
  const { leg, light } = lookupTiming;
  const out: { phase: LookupPhase; at: number }[] = [{ phase: 'leg1', at: 0 }, { phase: 'own', at: leg }];
  if (side === 'shared') out.push({ phase: 'leg2', at: leg + light }, { phase: 'shared', at: 2 * leg + light });
  out.push({ phase: 'done', at: out[out.length - 1].at + light });
  return out;
}

/** Has Pong looked in this card yet? The logbook once he gets there; the board only when the logbook had no such name. */
export function lookedIn(card: LookupSide, phase: LookupPhase, side: LookupSide): boolean {
  if (card === 'own') return phase !== 'ask' && phase !== 'leg1';
  return side === 'shared' && (phase === 'shared' || phase === 'done');
}

/** Pong's sprite strip, one clip at a time (also the knight on the Coding Knight board). */
export function Pong({ sprite, clip, face }: { sprite: SpriteSheet; clip: SpriteClip; face: 'left' | 'right' }) {
  const activeClip = sprite.urls[clip] && sprite.meta.clips[clip] ? clip : 'idle';
  const frames = sprite.meta.clips[activeClip]?.frames ?? 1;
  const url = sprite.urls[activeClip] ?? sprite.urls.idle;
  const style = {
    backgroundImage: `url(${url})`,
    // The same strip as a property, so Lite (which strips decorative backgrounds) can keep the character (BUG-002).
    '--kit-sprite': `url(${url})`,
    aspectRatio: `${sprite.meta.width} / ${sprite.meta.height}`,
    '--aspect': sprite.meta.width / sprite.meta.height,
    '--frames': frames,
    '--clip-time': `${Math.round((frames / sprite.meta.fps) * 1000)}ms`,
  } as CSSProperties;
  return <span className="kit-game-pong" data-clip={activeClip} data-face={face} data-still={frames < 2 ? '' : undefined} style={style} />;
}

/** The lookup game. It sits in the stage canvas (240-340 px high) and fills it. */
/** A tap within lookupSwapGuard ms of the last Next round / Play again is the second half of a double tap: held. */
export function lookupTapHeld(now: number, swapAt: number): boolean {
  return now - swapAt < lookupSwapGuard;
}

/** Pong plays a Check (`key`) for lookupReactHold ms, then `heard(key)` gives the line back to the round. Returns the cancel. */
export function lookupHold(key: unknown, heard: (key: unknown) => void): () => void {
  const hold = setTimeout(() => heard(key), lookupReactHold);
  return () => clearTimeout(hold);
}

/** Where Pong stands when the round ends, as px from the middle of the yard (0 = the middle). `yard` is the yard's width,
 *  `pong` Pong's, `end` where the result chip ends and `start` where Next begins (px from the yard's left). He keeps 4 px
 *  clear of each; if the middle is clear he stays there, otherwise he stands in the middle of the gap between them. The
 *  yard keeps a Pong-wide room between them (.kit-game-room), so the gap fits him; if it ever does not, he stands just
 *  past the result (the answer stays readable; Next is drawn over him) and never past the yard's edges (Relief r3 #4). */
export function lookupStand(yard: number, pong: number, end: number, start: number): number {
  const mid = yard / 2;
  if (mid - pong / 2 >= end + 4 && mid + pong / 2 <= start - 4) return 0;
  const at = start - end >= pong + 8 ? (end + start) / 2 : end + 4 + pong / 2;
  return Math.round(Math.min(Math.max(at, pong / 2), yard - pong / 2) - mid);
}

/** The long label, plus a short one the phone-wide canvas shows instead (the long one stays the button's name). */
export function nextLabel(long: string, short?: string): ReactNode {
  if (!short) return long;
  return <><span className="kit-game-next-long">{long}</span><span className="kit-game-next-short" aria-hidden="true">{short}</span></>;
}

export function LookupGame({ rounds, copy, sprite, onRound, calm, react, reactLines, hidden }: LookupGameProps) {
  const [index, setIndex] = useState(0);
  const [pick, setPick] = useState<LookupSide | undefined>();
  const [phase, setPhase] = useState<LookupPhase>('ask');
  const [coins, setCoins] = useState(0);
  // The Check Pong last played and the child has since moved on from (a tap or a new round).
  const [heard, setHeard] = useState<unknown>();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const rootRef = useRef<HTMLElement>(null);
  const yardRef = useRef<HTMLDivElement>(null);
  // How far (px) Pong steps from the middle of the yard when the round ends, so the result chip and Next never cover him.
  const [stand, setStand] = useState(0);
  const nextRef = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);
  const swapAt = useRef(-Infinity);
  const uid = useId();
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clear, []);
  // A Check's line holds, then gives the line back to the round (see lookupReactHold).
  const reactKey = react?.key;
  const hasReact = !!react;
  useEffect(() => (hasReact ? lookupHold(reactKey, setHeard) : undefined), [hasReact, reactKey]);

  const round = rounds[Math.min(index, rounds.length - 1)];
  const side = lookupSide(round);
  const right = pick === side;
  const done = phase === 'done';
  const last = index >= rounds.length - 1;
  const walkingNow = phase !== 'ask' && phase !== 'done';
  const reacting = !!react && !Object.is(react.key, heard) && !walkingNow;
  // A new Check restarts Pong's clip (a new element), even when it is the same clip as the last one.
  const reactSeq = useRef({ key: undefined as unknown, n: 0 });
  if (react && !Object.is(react.key, reactSeq.current.key)) reactSeq.current = { key: react.key, n: reactSeq.current.n + 1 };
  // Each card keeps room for every row this round can show (its rows and the "not here" ghost), so the cards, the yard
  // and Pong keep one size through ask, walk, right and wrong (Relief 14 Nov P2 #12-13).
  // A locked round shows two blank bars only, so it keeps room for two (Relief r3 #3: the third row's room pushed the line
  // out of the 340 px canvas at 375 TH).
  const slots = round.locked ? 2 : Math.max(...[round.own, round.shared].map((card) => card.rows.length + (card.rows.some((row) => row.name === round.name) ? 0 : 1)));

  const play = (tapped: LookupSide) => {
    if (pick || round.locked || lookupTapHeld(performance.now(), swapAt.current)) return;
    setHeard(react?.key);
    setPick(tapped);
    const finish = () => {
      setPhase('done');
      if (tapped === side) setCoins((c) => c + 5);
      onRound?.({ id: round.id, right: tapped === side });
    };
    if (calm ?? prefersCalm()) { finish(); return; }
    clear();
    for (const step of lookupTimeline(side)) {
      timers.current.push(setTimeout(() => (step.phase === 'done' ? finish() : setPhase(step.phase)), step.at));
    }
  };
  const go = (to: number) => {
    clear(); setIndex(to); setPick(undefined); setPhase('ask'); setHeard(react?.key);
    if (to === 0) setCoins(0);
    moved.current = true;
    swapAt.current = performance.now();
  };
  // "Play again" can take the slot "Next round" just left (round 3 is locked until the Challenge): a second tap of a
  // double tap lands on it, so it waits 400 ms after the swap (Relief 14 Nov P2 #5).
  const again = () => { if (!lookupTapHeld(performance.now(), swapAt.current)) go(0); };
  // When the round ends, the result chip (left) and Next (right) come into the yard. If Pong in the middle would touch
  // either, he steps into the middle of the clear gap between them (Relief 14 Nov P2 r2: on a phone the chip covered him).
  // Measured, not guessed: the chip's width depends on the round and the language, the yard's on the screen.
  useLayoutEffect(() => {
    const yard = yardRef.current;
    if (!done || !yard) { setStand(0); return undefined; }
    const place = () => {
      const box = yard.getBoundingClientRect();
      const width = yard.querySelector<HTMLElement>('.kit-game-runner')?.offsetWidth ?? 0;
      const end = yard.querySelector('.kit-game-result')?.getBoundingClientRect().right;
      const start = yard.querySelector('.kit-game-next')?.getBoundingClientRect().left;
      setStand(lookupStand(box.width, width, end === undefined ? 0 : end - box.left, start === undefined ? box.width : start - box.left));
    };
    place();
    // A language or font change while the round is done resizes the result and Next, not the yard: watch all three, and
    // measure again once the web fonts have landed (Relief r3 #4: --stand went stale).
    let live = true;
    document.fonts?.ready.then(() => { if (live) place(); });
    if (typeof ResizeObserver === 'undefined') return () => { live = false; };
    const watch = new ResizeObserver(place);
    for (const box of [yard, yard.querySelector('.kit-game-result'), yard.querySelector('.kit-game-next')]) if (box) watch.observe(box);
    return () => { live = false; watch.disconnect(); };
  }, [done, index, round.result]);
  // The Next button appears when the round ends; keyboard users land on it, so the game goes on with Enter.
  useEffect(() => { if (done && pick) nextRef.current?.focus({ preventScroll: true }); }, [done, pick]);
  // After Next round / Play again the button that had focus is gone: focus goes to the new round's first card, or to
  // Play again on a locked round, never to the page (WCAG 2.4.3; Relief 14 Nov P2 #4).
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    rootRef.current?.querySelector<HTMLElement>('button.kit-game-card, .kit-game-next')?.focus({ preventScroll: true });
  }, [index, pick, phase]);

  // Pong leans toward the card he is reading, and is back in the middle to cheer or look again when the round ends.
  const at: LookupSide | undefined = phase === 'ask' || phase === 'done' ? undefined
    : phase === 'leg1' || phase === 'own' ? 'own' : 'shared';
  const walking = phase === 'leg1' || phase === 'leg2';
  const clip: SpriteClip = walking ? 'walk' : reacting ? (react?.mood === 'right' ? 'cheer' : react?.mood === 'look' ? 'look-again' : 'idle')
    : done ? (right ? 'cheer' : 'look-again') : 'idle';
  const face = phase === 'leg1' ? 'left' : 'right';
  // The round's own line (the ask, the lock line, the result). A Check's line takes its place while Pong plays it, then
  // the round's line comes back (the reaction first, the round text after it: Relief 14 Nov P2 r2 #3). Both keep one
  // height (`holds`, unseen), so the swap never moves the chips, cards or yard (Relief P2 round 4 #1). The holds are
  // every line this round can show in any phase (ask, walk, right, wrong, lock) plus every Check line, so the line keeps
  // one height from the ask to the end of the round too (Relief P2 round 5 #1).
  const roundLine = round.locked ? round.lockLine : done ? (right ? round.right : round.wrong) : pick ? copy.looking : round.ask;
  const line = reacting ? react?.line : roundLine;
  const roundLines = [round.ask, copy.looking, round.right, round.wrong, round.lockLine].filter((text) => text != null && text !== false && text !== '');
  const holds = [...roundLines, ...(reactLines ?? (react ? [react.line] : []))];
  const lineKey = reacting ? `react-${reactSeq.current.n}` : `${round.id}-${round.locked ? 'lock' : done ? 'done' : pick ? 'walk' : 'ask'}`;

  const card = (which: LookupSide) => {
    const data = round[which];
    const looked = lookedIn(which, phase, side);
    const found = looked && side === which;
    const has = data.rows.some((row) => row.name === round.name);
    const rows = looked && !has ? [...data.rows, { name: round.name, value: '' }] : data.rows;
    const verdict = done && pick === which ? (right ? 'right' : 'wrong') : undefined;
    const id = `${uid}-${which}`;
    // The button's name is the card and the look order; its rows, the "not here" ghost and "Your pick" are its
    // description, so a screen reader hears them too (an aria-label alone hid them; Relief 14 Nov P2 #3).
    return <button
      type="button"
      className="kit-game-card"
      data-side={which}
      data-found={found ? '' : undefined}
      data-picked={pick === which ? '' : undefined}
      data-verdict={verdict}
      aria-disabled={pick ? true : undefined}
      aria-labelledby={`${id}-name`}
      aria-describedby={pick === which ? `${id}-pick ${id}-rows` : `${id}-rows`}
      onClick={() => play(which)}
    >
      <span id={`${id}-name`} className="kit-sr">{`${copy.cardName(data.title, round.name)}, ${which === 'own' ? copy.first : copy.second}`}</span>
      <span className="kit-game-mark" aria-hidden="true">{which === 'own' ? 1 : 2}</span>
      {pick === which && <span id={`${id}-pick`} className="kit-game-pick">{copy.yourPick}</span>}
      <span className="kit-game-card-head" aria-hidden="true">
        <span className="kit-game-card-title">{data.title}</span>
      </span>
      <span id={`${id}-rows`} className="kit-game-rows">
        {rows.map((row) => {
          const asked = row.name === round.name;
          const state = !looked || !asked ? undefined : has ? 'found' : 'miss';
          return <span key={row.name} className="kit-game-row" data-state={state}>
            <span className="kit-game-key">{row.name}</span>
            <span className="kit-sr">: </span>
            <span className="kit-game-val">{state === 'miss' ? copy.notHere : row.value}</span>
            <span className="kit-sr">; </span>
          </span>;
        })}
      </span>
    </button>;
  };

  // A locked round shows the two cards by name only: no rows, no values, nothing to tap.
  const closed = (which: LookupSide) => <div className="kit-game-card" data-side={which} data-closed="">
    <span className="kit-game-mark" aria-hidden="true">{which === 'own' ? 1 : 2}</span>
    <span className="kit-game-card-head"><span className="kit-game-card-title">{round[which].title}</span></span>
    <span className="kit-game-rows" aria-hidden="true"><span className="kit-game-blank" /><span className="kit-game-blank" /></span>
  </div>;
  const nextButton = done
    ? <button key={last ? 'again-done' : 'next'} ref={nextRef} type="button" className="kit-game-next" onClick={() => (last ? again() : go(index + 1))}>{nextLabel(last ? copy.again : copy.next, last ? copy.againShort : copy.nextShort)}</button>
    : round.locked && index > 0 ? <button key="again-locked" type="button" className="kit-game-next" onClick={again}>{nextLabel(copy.again, copy.againShort)}</button> : null;

  // Logbook | board on top; under them the yard: the result (left), Pong on his walk (middle), Next (right). Pong's
  // line runs the full width at the foot, so it stays short enough to read in one look.
  // A held Enter or Space repeats: after Next round the repeat would land on the new round's first card and pick it.
  // Only a fresh press counts (Relief r3 #5; the 400 ms guard alone is shorter than the ~500 ms first repeat).
  const held = (event: KeyboardEvent) => { if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault(); };
  return <section ref={rootRef} className="kit-game" aria-label={copy.title} hidden={hidden} data-phase={phase} data-at={at} data-locked={round.locked ? '' : undefined}
    data-react={reacting ? react?.mood : undefined} onKeyDown={held}
    style={{ '--slots': slots, ...(sprite ? { '--aspect': sprite.meta.width / sprite.meta.height } : {}) } as CSSProperties}>
    {/* The section is the size container; the play grid sits inside it so the canvas-size rules can set its gap and padding. */}
    <div className="kit-game-play">
    <div className="kit-game-chips">
      <span className="kit-game-chip" data-kind="title">{copy.title}</span>
      <span className="kit-game-chip">{copy.roundOf(index + 1, rounds.length)}</span>
      {coins > 0 && <span className="kit-game-chip" data-kind="coins">{copy.coins(coins)}</span>}
    </div>
    <div className="kit-game-field">
      {round.locked ? closed('own') : card('own')}
      {round.locked ? closed('shared') : card('shared')}
      <div ref={yardRef} className="kit-game-yard">
        <div className="kit-game-lane" aria-hidden="true" style={stand ? { '--stand': `${stand}px` } as CSSProperties : undefined}>
          {!round.locked && <svg className="kit-game-path" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
            <path className="kit-game-leg" data-leg="1" data-on={phase !== 'ask' ? '' : undefined} d="M50 70 Q34 40 22 0" pathLength={1} />
            <path className="kit-game-leg" data-leg="2" data-on={phase === 'leg2' || lookedIn('shared', phase, side) ? '' : undefined} d="M22 0 Q50 64 78 0" pathLength={1} />
          </svg>}
          {sprite && <span className="kit-game-runner"><Pong key={reacting ? `react-${reactSeq.current.n}` : 'play'} sprite={sprite} clip={clip} face={face} /></span>}
          {done && right && <span className="kit-game-coin">{copy.coin}</span>}
        </div>
        {done && round.result && <span className="kit-game-result">{round.result}</span>}
        {done && sprite && <span className="kit-game-room" aria-hidden="true" />}
        {nextButton}
      </div>
    </div>
    <p className="kit-game-line" role="status">
      <span key={lineKey} className="kit-game-line-say">{line}</span>
      {holds.map((text, i) => <span key={i} className="kit-game-line-hold" aria-hidden="true">{text}</span>)}
      {done && right && <span className="kit-sr"> {copy.coinName}</span>}
    </p>
    </div>
  </section>;
}
