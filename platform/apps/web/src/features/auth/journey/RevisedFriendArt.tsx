import type { Friend, Pose } from '@algorithmics/lantern-art';
import { FriendArt } from '@algorithmics/lantern-art';
import wun from './assets/revised-stills/wun.png';
import tumtum from './assets/revised-stills/tumtum.png';
import tao from './assets/revised-stills/tao.png';
import mok from './assets/revised-stills/mok.png';

import './revisedFriendArt.css';

const stills = { wun, tumtum, tao, mok };
/** A still of the runtime model: no second, incompatible illustration identity. */
export function RevisedFriendArt({ friend, className = '', label, pose }: { friend: Friend; className?: string; label?: string; pose?: Pose }) {
  if (friend === 'young') return <FriendArt friend={friend} className={className} label={label} pose={pose}/>;
  return <img className={`friend-art revised-friend-art ${className}`} src={stills[friend]} alt={label ?? ''} width={384} height={384} draggable={false}/>;
}
