/** Fixed toy programs. No lesson, account, correctness, persistence or network. */
export type DemoFrame = { station: number; count: number; completed: number; running: boolean; run: number };
export const demoTotal = (station: number, count: number) => station === 2 ? count * 2 : count;
export const demoCount = (count: number) => Math.max(1, Math.min(5, Math.round(count) || 1));
export function demoLines(station: number, count: number) {
  const n = demoCount(count);
  if (station === 2) return ['for (row = 1; row <= 2; row++)', `  for (seed = 1; seed <= ${n}; seed++)`, '    plant();'];
  if (station === 3) return [`cars = [${Array.from({ length: n }, (_, i) => i).join(', ')}];`, 'for (car of cars)', '  checkAndPass(car);'];
  return [`for (i = 1; i <= ${n}; i++) {`, '  hop();', '}'];
}

/** Travel, then one unhurried planting stroke; other toys retain their rhythm. */
export const GARDEN_TRAVEL_SECONDS = .8;
export const GARDEN_PLANT_SECONDS = 2.4;
export const GARDEN_CELEBRATE_SECONDS = 1.7;
export const demoStepMs = (station: number) => station === 2 ? (GARDEN_TRAVEL_SECONDS + GARDEN_PLANT_SECONDS) * 1000 : station === 3 ? 2800 : 500;
