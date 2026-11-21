// Game kit (P2): PlayGame, the frame every HKICO lesson game after "Logbook first" plays in (Owner 19 Nov 21:12: each
// lesson its own game, real play, Pong reacts to right and wrong, rounds). A round is a board the child plays in one of
// four ways: tap one tile, switch a set of tiles on, build a row by tapping tiles in order, or sort each item into a bin.
// Then Go: the board shows the work, Pong cheers or looks again, and his line says why. Rounds, game coins (never XP),
// the exam round's lock and the lesson's own Check played by Pong follow LookupGame's rules (game.tsx). Every word and
// every picture comes in as a prop; the kit holds no copy and no lesson data.
import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import { prefersCalm } from './motion';
import { Pong, lookupHold, lookupTapHeld, nextLabel } from './game';
import type { LookupReact, SpriteClip, SpriteSheet } from './game';
import './game.css';
import './playGame.css';

/** one: tap a tile (that is the pick). set: switch tiles on or off, then Go. order: tap tiles to build a row, then Go.
 *  sort: put every item in a bin, then Go. */
export type PlayMode = 'one' | 'set' | 'order' | 'sort';
export interface PlayTile {
  id: string;
  /** What the tile shows (a value, a letter, a line of code). */
  label: ReactNode;
  /** The tile's name for a screen reader. */
  name: string;
  /** A small picture on the tile (a lamp, a flag). */
  art?: string;
  /** set: the tile starts switched on. */
  on?: boolean;
  /** Shown on the tile once the round is played (what Python made of it). */
  after?: ReactNode;
  /** A smaller second line on the tile (a flag's index). */
  note?: ReactNode;
}
export interface PlayBin { id: string; label: string; art?: string }
export interface PlayRound {
  id: string;
  mode: PlayMode;
  tiles: PlayTile[];
  /** one: [tile id]. set: the tile ids that end switched on. order: the row, tile ids in order. sort: one bin id per
   *  tile, in tile order. */
  answer: string[];
  /** sort: the bins, drawn as a choice on every item and as a key in the scene. */
  bins?: PlayBin[];
  /** What the round is about (the line of code), over the board. */
  scene?: ReactNode;
  /** Takes the scene's place once the round is played ("s[2:5] → 'SER'"). */
  result?: ReactNode;
  ask: ReactNode;
  right: ReactNode;
  wrong: ReactNode;
  locked?: boolean;
  lockLine?: ReactNode;
  /** order: the row is built on the tiles themselves (each tile once, a number on it for its place; tap it again to take
   *  it back), not in a separate row. For a pick of distinct tiles (flags), where a row would not fit a phone's stage. */
  numbered?: boolean;
}
export interface PlayCopy {
  title: string;
  roundOf: (n: number, total: number) => string;
  /** The button that plays the board (set, order, sort): "Light it", "Paint". */
  go: string;
  next: string;
  again: string;
  nextShort?: string;
  againShort?: string;
  /** Pong's line while the board shows the work. */
  looking: ReactNode;
  coin: string;
  coinName: string;
  coins: (n: number) => string;
  /** order: takes the last tile off the row; and the row's name for a screen reader. */
  undo?: string;
  built?: string;
  /** set: what a switched-on tile is ("on", "in the lantern"), for a screen reader. */
  onName?: string;
  /** order on the tiles (numbered): a picked tile's place, for a screen reader ("picked 2nd"). */
  placeName?: (n: number) => string;
}
export interface PlayGameProps {
  /** The game's own name for its look (data-game), e.g. "lamps". */
  game: string;
  rounds: PlayRound[];
  copy: PlayCopy;
  sprite?: SpriteSheet;
  onRound?: (round: { id: string; right: boolean }) => void;
  calm?: boolean;
  react?: LookupReact;
  reactLines?: ReactNode[];
  hidden?: boolean;
  /** The game's prop beside the tiles (the lantern, the paint pot); it glows when a round is won. Decorative. */
  picture?: string;
}

/** The pick a round starts from: set mode starts from its switched-on tiles, sort from no bin at all. */
export function playStart(round: Pick<PlayRound, 'mode' | 'tiles'>): string[] {
  if (round.mode === 'set') return round.tiles.filter((tile) => tile.on).map((tile) => tile.id);
  if (round.mode === 'sort') return round.tiles.map(() => '');
  return [];
}
/** Is the child's pick the round's answer? */
export function playRight(round: Pick<PlayRound, 'mode' | 'answer' | 'tiles'>, picks: string[]): boolean {
  if (round.mode === 'set') {
    const want = new Set(round.answer);
    const have = new Set(picks);
    return want.size === have.size && [...want].every((id) => have.has(id));
  }
  return picks.length === round.answer.length && picks.every((id, i) => id === round.answer[i]);
}
/** Can Go play the board yet? A set may be empty; a row needs one tile; every item needs a bin. */
export function playReady(round: Pick<PlayRound, 'mode'>, picks: string[]): boolean {
  if (round.mode === 'order') return picks.length > 0;
  if (round.mode === 'sort') return picks.every(Boolean);
  return true;
}
export type PlayMark = 'right' | 'wrong' | 'missed';
/** How a tile reads once the round is played: right / wrong where the child acted, missed where the answer was and
 *  the child was not (so the board shows the work, not only a verdict). */
export function playMark(round: Pick<PlayRound, 'mode' | 'answer' | 'tiles' | 'numbered'>, picks: string[], index: number): PlayMark | undefined {
  const tile = round.tiles[index];
  if (round.mode === 'sort') return picks[index] === round.answer[index] ? 'right' : 'wrong';
  if (round.mode === 'order' && round.numbered) {
    const at = picks.indexOf(tile.id);
    if (at >= 0) return round.answer[at] === tile.id ? 'right' : 'wrong';
    return round.answer.includes(tile.id) ? 'missed' : undefined;
  }
  if (round.mode === 'order') return undefined;
  const want = round.answer.includes(tile.id);
  const have = picks.includes(tile.id);
  if (have) return want ? 'right' : 'wrong';
  return want ? 'missed' : undefined;
}
/** How long the board shows the work before Pong's verdict: a beat per item, never past 1.4 s. */
export function playShowTime(items: number): number {
  return Math.min(1400, 360 + 140 * Math.max(1, items));
}

export function PlayGame({ game, rounds, copy, sprite, onRound, calm, react, reactLines, hidden, picture }: PlayGameProps) {
  const [index, setIndex] = useState(0);
  const round = rounds[Math.min(index, rounds.length - 1)];
  const [picks, setPicks] = useState<string[]>(() => playStart(round));
  const [phase, setPhase] = useState<'ask' | 'show' | 'done'>('ask');
  const [coins, setCoins] = useState(0);
  const [heard, setHeard] = useState<unknown>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const rootRef = useRef<HTMLElement>(null);
  const actRef = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);
  const swapAt = useRef(-Infinity);
  const uid = useId();
  useEffect(() => () => clearTimeout(timer.current), []);
  const reactKey = react?.key;
  const hasReact = !!react;
  useEffect(() => (hasReact ? lookupHold(reactKey, setHeard) : undefined), [hasReact, reactKey]);

  const last = index >= rounds.length - 1;
  const done = phase === 'done';
  const busy = phase !== 'ask';
  const right = done && playRight(round, picks);
  const reacting = !!react && !Object.is(react.key, heard) && phase !== 'show';
  const reactSeq = useRef({ key: undefined as unknown, n: 0 });
  if (react && !Object.is(react.key, reactSeq.current.key)) reactSeq.current = { key: react.key, n: reactSeq.current.n + 1 };

  const play = (pick: string[]) => {
    if (busy || round.locked || lookupTapHeld(performance.now(), swapAt.current)) return;
    setHeard(react?.key);
    setPicks(pick);
    const finish = () => {
      setPhase('done');
      const won = playRight(round, pick);
      if (won) setCoins((c) => c + 5);
      onRound?.({ id: round.id, right: won });
    };
    if (calm ?? prefersCalm()) { finish(); return; }
    setPhase('show');
    clearTimeout(timer.current);
    timer.current = setTimeout(finish, playShowTime(round.mode === 'order' ? Math.max(pick.length, round.answer.length) : round.tiles.length));
  };
  const tap = (tile: PlayTile) => {
    if (busy || round.locked || lookupTapHeld(performance.now(), swapAt.current)) return;
    setHeard(react?.key);
    if (round.mode === 'one') { play([tile.id]); return; }
    if (round.mode === 'set') setPicks((was) => (was.includes(tile.id) ? was.filter((id) => id !== tile.id) : round.tiles.filter((t) => t.id === tile.id || was.includes(t.id)).map((t) => t.id)));
    if (round.mode === 'order' && round.numbered) setPicks((was) => (was.includes(tile.id) ? was.filter((id) => id !== tile.id) : [...was, tile.id]));
    else if (round.mode === 'order') setPicks((was) => (was.length >= 12 ? was : [...was, tile.id]));
  };
  const sortInto = (i: number, bin: string) => {
    if (busy || round.locked || lookupTapHeld(performance.now(), swapAt.current)) return;
    setHeard(react?.key);
    setPicks((was) => was.map((id, j) => (j === i ? bin : id)));
  };
  const go = (to: number) => {
    clearTimeout(timer.current);
    const next = rounds[Math.min(to, rounds.length - 1)];
    setIndex(to); setPicks(playStart(next)); setPhase('ask'); setHeard(react?.key);
    if (to === 0) setCoins(0);
    moved.current = true;
    swapAt.current = performance.now();
  };
  const again = () => { if (!lookupTapHeld(performance.now(), swapAt.current)) go(0); };
  useEffect(() => { if (done) actRef.current?.focus({ preventScroll: true }); }, [done]);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    rootRef.current?.querySelector<HTMLElement>('.kit-play-tile:not([disabled]), .kit-play-bin, .kit-game-next')?.focus({ preventScroll: true });
  }, [index, phase]);

  const clip: SpriteClip = phase === 'show' ? 'walk'
    : reacting ? (react?.mood === 'right' ? 'cheer' : react?.mood === 'look' ? 'look-again' : 'idle')
    : done ? (right ? 'cheer' : 'look-again') : 'idle';
  const roundLine = round.locked ? round.lockLine : done ? (right ? round.right : round.wrong) : phase === 'show' ? copy.looking : round.ask;
  const line = reacting ? react?.line : roundLine;
  const roundLines = [round.ask, copy.looking, round.right, round.wrong, round.lockLine].filter((text) => text != null && text !== false && text !== '');
  const holds = [...roundLines, ...(reactLines ?? (react ? [react.line] : []))];
  const lineKey = reacting ? `react-${reactSeq.current.n}` : `${round.id}-${round.locked ? 'lock' : phase}`;

  const tileButton = (tile: PlayTile, i: number) => {
    const on = picks.includes(tile.id);
    const mark = done ? playMark(round, picks, i) : undefined;
    const order = round.mode === 'order';
    const place = order && round.numbered && on ? picks.indexOf(tile.id) + 1 : undefined;
    return <button
      key={tile.id}
      type="button"
      className="kit-play-tile"
      data-on={(round.mode === 'set' || place) && on ? '' : undefined}
      data-mark={mark}
      aria-pressed={round.mode === 'set' || (order && round.numbered) ? on : undefined}
      aria-disabled={busy ? true : undefined}
      aria-label={place && copy.placeName ? `${tile.name}, ${copy.placeName(place)}` : round.mode === 'set' && on && copy.onName ? `${tile.name}, ${copy.onName}` : tile.name}
      style={{ '--i': i } as CSSProperties}
      onClick={() => tap(tile)}
    >
      {tile.art && <img className="kit-play-art" src={tile.art} alt="" draggable={false} />}
      {/* The tile keeps its label; what Python made of it is a tag on its top edge once the round is played, so the
          child still sees which check it was and the board never changes size (P2 batch 1 self-score, 1440). */}
      <span className="kit-play-label">{tile.label}</span>
      {done && tile.after != null && !order && <span className="kit-play-after">{tile.after}</span>}
      {tile.note != null && <span className="kit-play-note" aria-hidden="true">{tile.note}</span>}
      {place && <span className="kit-play-place" aria-hidden="true">{place}</span>}
    </button>;
  };
  const sortItem = (tile: PlayTile, i: number) => {
    const mark = done ? playMark(round, picks, i) : undefined;
    return <div key={tile.id} className="kit-play-item" role="group" aria-label={tile.name} data-mark={mark} style={{ '--i': i } as CSSProperties}>
      <span className="kit-play-expr">{tile.label}</span>
      {done && tile.after != null && <span className="kit-play-after">{tile.after}</span>}
      <span className="kit-play-bins">
        {(round.bins ?? []).map((bin) => {
          const on = picks[i] === bin.id;
          const answer = done && round.answer[i] === bin.id;
          return <button key={bin.id} type="button" className="kit-play-bin" aria-pressed={on} aria-label={bin.label}
            aria-disabled={busy ? true : undefined} data-answer={answer && !on ? '' : undefined} onClick={() => sortInto(i, bin.id)}>
            {bin.art ? <img src={bin.art} alt="" draggable={false} /> : bin.label}
          </button>;
        })}
      </span>
    </div>;
  };
  const tileName = (id: string) => round.tiles.find((tile) => tile.id === id);
  const builtRow = round.mode === 'order' && !round.numbered && <div className="kit-play-built" aria-label={copy.built} role="group">
    <span className="kit-play-row" aria-live="polite">
      {picks.map((id, i) => {
        const tile = tileName(id);
        const mark = done ? (round.answer[i] === id ? 'right' : 'wrong') : undefined;
        return <span key={`${id}-${i}`} className="kit-play-piece" data-mark={mark} style={{ '--i': i } as CSSProperties}>{tile?.label}</span>;
      })}
    </span>
    {copy.undo && <button type="button" className="kit-play-undo" disabled={busy || picks.length === 0}
      onClick={() => { if (!busy) setPicks((was) => was.slice(0, -1)); }}>{copy.undo}</button>}
  </div>;

  const ready = playReady(round, picks);
  const act = done
    ? <button key={last ? 'again' : 'next'} ref={actRef} type="button" className="kit-game-next kit-play-act" onClick={() => (last ? again() : go(index + 1))}>{nextLabel(last ? copy.again : copy.next, last ? copy.againShort : copy.nextShort)}</button>
    : round.locked ? (index > 0 ? <button key="again-locked" type="button" className="kit-game-next kit-play-act" onClick={again}>{nextLabel(copy.again, copy.againShort)}</button> : <span className="kit-play-act" aria-hidden="true" />)
    : round.mode === 'one' ? <span className="kit-play-act" aria-hidden="true" />
    : <button key="go" type="button" className="kit-game-next kit-play-act" data-go="" aria-disabled={busy || !ready ? true : undefined} onClick={() => { if (ready) play(picks); }}>{copy.go}</button>;

  const held = (event: KeyboardEvent) => { if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault(); };
  return <section ref={rootRef} className="kit-play" aria-label={copy.title} hidden={hidden} data-game={game} data-mode={round.mode} data-phase={phase}
    data-locked={round.locked ? '' : undefined} data-right={done ? (right ? 'yes' : 'no') : undefined} data-react={reacting ? react?.mood : undefined} onKeyDown={held}>
    <div className="kit-play-grid">
      <div className="kit-game-chips">
        <span className="kit-game-chip" data-kind="title">{copy.title}</span>
        <span className="kit-game-chip">{copy.roundOf(index + 1, rounds.length)}</span>
        {coins > 0 && <span className="kit-game-chip" data-kind="coins">{copy.coins(coins)}</span>}
      </div>
      <div className="kit-play-board" id={`${uid}-board`}>
        {round.locked
          ? <div className="kit-play-closed" aria-hidden="true"><span /><span /><span /></div>
          : <>
            {(round.scene != null || round.result != null) && <div className="kit-play-scene">
              <span className="kit-play-scene-say" data-show={done && round.result != null ? undefined : ''}>{round.scene}</span>
              {round.result != null && <span className="kit-play-scene-say" data-show={done ? '' : undefined} aria-hidden={done ? undefined : true}>{round.result}</span>}
            </div>}
            {builtRow}
            {round.mode === 'sort' && round.bins && <p className="kit-play-key">{round.bins.map((bin) => <span key={bin.id} className="kit-play-key-item">
              {bin.art && <img src={bin.art} alt="" draggable={false} />}{bin.label}</span>)}</p>}
            <div className="kit-play-tiles">{picture && <img className="kit-play-picture" src={picture} alt="" draggable={false} />}{round.tiles.map((tile, i) => (round.mode === 'sort' ? sortItem(tile, i) : tileButton(tile, i)))}</div>
          </>}
      </div>
      <div className="kit-play-foot">
        {sprite && <span className="kit-play-pong" style={{ '--aspect': sprite.meta.width / sprite.meta.height } as CSSProperties}>
          <Pong key={reacting ? `react-${reactSeq.current.n}` : 'play'} sprite={sprite} clip={clip} face="right" />
          {done && right && <span className="kit-play-coin" aria-hidden="true">{copy.coin}</span>}
        </span>}
        <p className="kit-game-line kit-play-line" role="status">
          <span key={lineKey} className="kit-game-line-say">{line}</span>
          {holds.map((text, i) => <span key={i} className="kit-game-line-hold" aria-hidden="true">{text}</span>)}
          {done && right && <span className="kit-sr"> {copy.coinName}</span>}
        </p>
        {act}
      </div>
    </div>
  </section>;
}
