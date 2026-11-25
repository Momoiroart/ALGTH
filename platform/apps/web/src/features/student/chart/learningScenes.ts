/** Presentation metadata follows the shipped lesson scenarios, never access or completion.
 * POSN assignments match scenes/index.ts and are checked against every actual lesson.
 * Unknown content deliberately has no invented host or topic illustration.
 */
export type LearningScene = 'bridge' | 'meadow' | 'garden' | 'train' | 'knight' | 'unknown';
const knights = new Set(['ck-l1', 'ck-l2', 'ck-l3', 'ck-l4', 'ck-l5']);
const loops = new Set(['posn-2560-q1','posn-2560-q2','posn-2560-q3','posn-2562-q2','posn-2567m-q1','posn-2560-q9','posn-2566m-q3','posn-2566m-q7','posn-2564-q6','posn-2566e-q6','posn-2566m-q4','posn-2566m-q6','posn-2567m-q4','posn-2567m-q6','posn-2564-q7','posn-2567m-q3']);
const nested = new Set(['posn-2564-q1','posn-2564-q3','posn-2565-q9','posn-2561-q5','posn-2562-q3','posn-2562-q8','posn-2563-q2','posn-2564-q4','posn-2565-q1','posn-2566m-q2','posn-2566m-q5','posn-2567m-q5','posn-2567m-q7','posn-2567m-q9','posn-2560-q4','posn-2563-q3','posn-2565-q2','posn-2565-q3','posn-2566m-q1','posn-2567m-q8']);
const bridges = new Set(['find-the-platform','use-a-variable','make-it-solid','call-a-function','build-the-route','if-solid','loop-bridge','color-table','touch-gate','kill-brick','teleport-pad','return-value','module-tools','reward-module','leaderstats-coins','load-score','save-score','independent-world']);
export function learningScene(slug: string): LearningScene {
  if (knights.has(slug) || slug.startsWith('ck-')) return 'knight';
  if (loops.has(slug)) return 'meadow';
  if (nested.has(slug)) return 'garden';
  if (slug === 'posn-2564-q2') return 'train';
  if (bridges.has(slug)) return 'bridge';
  return 'unknown';
}
export function learningGuide(scene: LearningScene) {
  return scene === 'meadow' ? 'wun' : scene === 'garden' ? 'tumtum' : scene === 'train' ? 'tao' : undefined;
}
export function moduleScene(slugs: readonly string[]): LearningScene {
  const scenes = [...new Set(slugs.map(learningScene))];
  return scenes.length === 1 ? scenes[0]! : 'unknown';
}
