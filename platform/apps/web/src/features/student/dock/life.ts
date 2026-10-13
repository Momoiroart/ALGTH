/** Neutral life only. Never receives answers, progress, XP or a verdict. */
export function lifePose(seconds: number) {
  return { breath: Math.sin(seconds * 1.6) * .012, glance: Math.sin(seconds * .35) * .08, bob: Math.sin(seconds * 1.2) * .045 };
}
export const pointerDrift = (position: number, extent: number) => extent > 0 ? Math.max(-1, Math.min(1, position / extent * 2 - 1)) : 0;
