// The revised stills (stills of the runtime models), shared by the app and the courses: one picture of each friend everywhere.
import type { HTMLAttributes, ReactNode } from 'react';
import type { Friend as FriendId, Pose } from './index.tsx';
import type { FriendState } from './friendState.ts';
import { LiteFriend2D, useLite } from './liteFace.tsx';
export { LiteFriend2D, useLite };
import wun from '../assets/revised-stills/wun.webp';
import tumtum from '../assets/revised-stills/tumtum.webp';
import tao from '../assets/revised-stills/tao.webp';
import mok from '../assets/revised-stills/mok.webp';

import './revisedFriendArt.css';
import './friend.css';

import young from '../assets/revised-stills/young.webp';

const stills = { wun, tumtum, tao, mok, young };
/** A still of the runtime model: no second, incompatible illustration identity. `src` swaps in a per-state cutout. */
export function RevisedFriendArt({ friend, className = '', label, pose, src }: { friend: FriendId; className?: string; label?: string; pose?: Pose; src?: string }) {
  return <img className={`friend-art revised-friend-art ${className}`} data-friend={friend} data-pose={pose} src={src ?? stills[friend]} alt={label ?? ''} width={384} height={384} draggable={false}/>;
}

/** Per-state cutouts (GPT's stills drop in here and in approved-masters.json); empty until they are approved. */
export const stateStill: Partial<Record<FriendId, Partial<Record<FriendState, string>>>> = {};

type FriendProps = { id: FriendId; state: FriendState; pose?: Pose; win?: boolean; fx?: boolean; children?: ReactNode } & Omit<HTMLAttributes<HTMLSpanElement>, 'id'>;
/**
 * A friend in one of the five states (friendState.ts): the still in a decorative wrapper that friend.css poses by
 * data-state. No text of its own (children carry any mark a player adds). A per-state cutout, when there is one, replaces
 * the base still and the CSS pose (data-cutout). Under Graphics Lite the friend is the 2D look (liteFace.tsx, card 1 A0):
 * a blank body with the mood's face and move; win turns a cheer proud, fx adds the mood's own marks.
 */
export function Friend({ id, state, pose, win, fx, className, children, ...rest }: FriendProps) {
  const lite = useLite();
  const cutout = lite ? undefined : stateStill[id]?.[state];
  return (
    <span {...rest} className={className ? `friend ${className}` : 'friend'} data-state={state} data-cutout={cutout ? '' : undefined} aria-hidden="true">
      {lite
        ? <LiteFriend2D friend={id} state={state} win={win} fx={fx}/>
        : <RevisedFriendArt friend={id} pose={pose ?? (state === 'puzzled' ? 'look' : 'idle')} src={cutout}/>}
      {children}
    </span>
  );
}
