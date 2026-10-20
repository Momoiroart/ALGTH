// The friends' five shared states (Student v2 P2 "Friends"): every player maps its moments onto these, so Wun, Tumtum, Tao
// and the young slime react the same way in every lesson. Plain TypeScript: no React, no DOM.
export type FriendState = 'idle' | 'watching' | 'cheering' | 'puzzled' | 'encouraging';

/** Highest first: a right answer outranks a puzzle, a puzzle outranks a nudge, and so on. */
export const FRIEND_PRIORITY: readonly FriendState[] = ['cheering', 'puzzled', 'encouraging', 'watching', 'idle'];

/** The highest-priority state among those that apply (falsy entries are skipped), or idle. */
export function pickFriendState(...on: (FriendState | false | null | undefined)[]): FriendState {
  return FRIEND_PRIORITY.find(state => on.includes(state)) ?? 'idle';
}

/** Wun's finer poses in the step players (the Owner 20 Oct P1), kept so the old look stays exactly as it was; encouraging
 * is the new look's. Each pose is one of the five states. */
export type WunMood = 'idle' | 'lean' | 'glow' | 'watch' | 'cheer' | 'puzzled' | 'speak' | 'encouraging';

/** speak is watching with the print bubble beside her, not a sixth state. */
export const MOOD_STATE: Record<WunMood, FriendState> = {
  idle: 'idle', lean: 'watching', watch: 'watching', speak: 'watching', glow: 'cheering', cheer: 'cheering', puzzled: 'puzzled', encouraging: 'encouraging',
};
