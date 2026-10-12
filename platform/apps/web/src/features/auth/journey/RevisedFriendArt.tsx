import type { Friend, Pose } from '@algorithmics/lantern-art';
import wun from './assets/revised-stills/wun.webp';
import tumtum from './assets/revised-stills/tumtum.webp';
import tao from './assets/revised-stills/tao.webp';
import mok from './assets/revised-stills/mok.webp';

import './revisedFriendArt.css';

import young from './assets/revised-stills/young.webp';

const stills = { wun, tumtum, tao, mok, young };
/** A still of the runtime model: no second, incompatible illustration identity. */
export function RevisedFriendArt({ friend, className = '', label }: { friend: Friend; className?: string; label?: string; pose?: Pose }) {
  return <img className={`friend-art revised-friend-art ${className}`} src={stills[friend]} alt={label ?? ''} width={384} height={384} draggable={false}/>;
}
