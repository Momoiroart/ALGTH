// The timing of Kit's own action strips (kitSprite.ts: 12 frames a second).
// plant: "Kneel on one knee and stand" reaches the ground at frame 8 of 24 (the contact sheet).
// torch: "Torch look around" thrusts the torch forward at frame 10 of 24.
// A clip cut short of that frame shows the wind-up but never the action, so the world must wait for the contact frame
// and the strip must be allowed to finish. Calm motion skips the wait: the world changes at once.
import type { SpriteClip } from '@algorithmics/ui';

export const ACTION_FPS = 12;
export const ACTION_CONTACT: Partial<Record<SpriteClip, number>> = { plant: 8, torch: 10 };
export const ACTION_FRAMES: Partial<Record<SpriteClip, number>> = { plant: 24, torch: 24, cheer: 24, 'look-again': 24 };

const ms = (frames: number) => Math.round((frames / ACTION_FPS) * 1000);

/** When the world changes for a clip: the contact frame, or at once when motion is calm. */
export function actionCommitAt(clip: SpriteClip, calm: boolean): number {
  return calm ? 0 : ms(ACTION_CONTACT[clip] ?? 0);
}
/** How long the strip plays before Kit returns to idle. Calm pages show the end pose at once. */
export function actionHoldFor(clip: SpriteClip, calm: boolean): number {
  return calm ? 0 : ms(ACTION_FRAMES[clip] ?? 0);
}
