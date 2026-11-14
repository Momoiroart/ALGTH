// The progress kit (P2 and P10, the Owner's 13 Nov GO): a route of stops and a badge tile. A learner sees how far they
// have come and what is next in words, with a picture beside the words; colour is never the only sign. Every word and
// every picture comes in as a prop; the kit holds no copy and no icon set.
import type { ReactNode } from 'react';
import './progress.css';

/** behind: passed but not finished (its word shows under the name, so it never reads as a stop not reached yet). */
export type StopState = 'done' | 'now' | 'behind' | 'ahead';
export interface RouteStop {
  key: string;
  /** The stop's name, in words ("Camp"). */
  name: string;
  state: StopState;
  /** The state in words ("Done", "You are here", "Ahead"), read with the name. */
  stateLabel: string;
  /** A picture for the state (a tick, a pin, a circle): the shape says it too, not only the fill. */
  icon: ReactNode;
}
export interface ProgressRouteProps {
  /** The route's name for a screen reader ("Your expedition"). */
  label: string;
  stops: readonly RouteStop[];
}
/** A row of stops, one bar each: done bars filled, the current one ringed, one passed but not finished a solid empty
 * edge with its word shown, the ones ahead dashed. */
export function ProgressRoute({ label, stops }: ProgressRouteProps) {
  return <ol className="pg-route" aria-label={label}>
    {stops.map(stop => <li className="pg-stop" key={stop.key} data-state={stop.state} aria-current={stop.state === 'now' ? 'step' : undefined}>
      <span className="pg-stop-bar" aria-hidden="true"/>
      <span className="pg-stop-text">
        <span className="pg-stop-icon" aria-hidden="true">{stop.icon}</span>
        <span className="pg-stop-name">{stop.name}</span>
        <span className={stop.state === 'behind' ? 'pg-stop-word' : 'pg-sr'}>{stop.stateLabel}</span>
      </span>
    </li>)}
  </ol>;
}

export interface BadgeTileProps {
  /** The badge's own picture. */
  icon: ReactNode;
  /** The badge's name, in words. */
  name: string;
  earned: boolean;
  /** "Earned" or "Not yet", in words, with its own picture (a tick or a lock). */
  stateLabel: string;
  stateIcon: ReactNode;
  /** How to earn it, in words; kept on an earned badge too, so the learner knows what it was for. */
  how: string;
}
export function BadgeTile({ icon, name, earned, stateLabel, stateIcon, how }: BadgeTileProps) {
  return <li className="pg-badge" data-earned={earned || undefined}>
    <span className="pg-badge-icon" aria-hidden="true">{icon}</span>
    <span className="pg-badge-name">{name}</span>
    <span className="pg-badge-state"><span className="pg-badge-state-icon" aria-hidden="true">{stateIcon}</span>{stateLabel}</span>
    <span className="pg-badge-how">{how}</span>
  </li>;
}
