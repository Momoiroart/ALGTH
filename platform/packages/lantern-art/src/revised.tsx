// The revised stills (stills of the runtime models), shared by the app and the courses: one picture of each friend everywhere.
import type { Friend, Pose } from './index.tsx';
import wun from '../assets/revised-stills/wun.webp';
import tumtum from '../assets/revised-stills/tumtum.webp';
import tao from '../assets/revised-stills/tao.webp';
import mok from '../assets/revised-stills/mok.webp';

import './revisedFriendArt.css';

import young from '../assets/revised-stills/young.webp';

const stills = { wun, tumtum, tao, mok, young };
/** A still of the runtime model: no second, incompatible illustration identity. */
export function RevisedFriendArt({ friend, className = '', label, pose }: { friend: Friend; className?: string; label?: string; pose?: Pose }) {
  return <img className={`friend-art revised-friend-art ${className}`} data-friend={friend} data-pose={pose} src={stills[friend]} alt={label ?? ''} width={384} height={384} draggable={false}/>;
}
