// Kit the Knight, the Coding Knight hero (C1 sheet, Owner 20 Nov: "New knight + Pong sidekick"). Board sprite strips
// rendered from the Meshy 7.1 model with its Meshy rig and clips (art/knight/hero/meshy-sprites, branch
// claude/c3-ck-design-hero): idle, walk, cheer and look-again face the player; strips face right like Pong's.
// The four face portraits react in the stage card: ready, idle, happy, oops.
import type { SpriteSheet } from '@algorithmics/ui';
import idle from './art/kit-idle.webp';
import walk from './art/kit-walk.webp';
import cheer from './art/kit-cheer.webp';
import lookAgain from './art/kit-look-again.webp';
import plant from './art/kit-plant.webp';
import torch from './art/kit-torch.webp';
import faceIdle from './art/kit-face-idle.webp';
import faceHappy from './art/kit-face-happy.webp';
import faceOops from './art/kit-face-oops.webp';
import faceReady from './art/kit-face-ready.webp';

/** Frame table from pack_kit_sprites.py (kitSprite.test.ts checks it against each strip's real width). */
export const kitSpriteMeta: SpriteSheet['meta'] = {
  fps: 12, width: 222, height: 312,
  clips: {
    idle: { frames: 24 },
    walk: { frames: 12 },
    cheer: { frames: 24 },
    'look-again': { frames: 24 },
    plant: { frames: 24 },
    torch: { frames: 24 },
  },
};
export const kitSprite: SpriteSheet = {
  urls: { idle, walk, cheer, 'look-again': lookAgain, plant, torch },
  meta: kitSpriteMeta,
};

export type KitMood = 'idle' | 'happy' | 'oops' | 'ready';
export const kitFaces: Record<KitMood, string> = { idle: faceIdle, happy: faceHappy, oops: faceOops, ready: faceReady };

/** Kit's face for the moment: ready before the first tap, happy on a win or a lit lantern, oops on a bump. */
export function kitMood(s: { won: boolean; taps: number; bump: boolean; cheered: boolean }): KitMood {
  if (s.won || s.cheered) return 'happy';
  if (s.bump) return 'oops';
  return s.taps === 0 ? 'ready' : 'idle';
}
