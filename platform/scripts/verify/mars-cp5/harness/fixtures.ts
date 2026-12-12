type Answer = string | { repeat: number; body: Answer[] } | { touch: Answer[] };
const G = 'rover_flag', F = 'rover_forward', L = 'rover_left', R = 'rover_right', D = 'rover_drop';
const rep = (repeat: number, body: Answer[]): Answer => ({ repeat, body });
const touch = (body: Answer[]): Answer => ({ touch: body });

/** The known answer per lesson and mission id (same answers the unit tests prove). */
export const answers: Record<string, Record<string, Answer[]>> = {
  'mars-m1l1': {
    straight: [G, F, F, F, F, D], turn: [G, F, F, F, L, F, F, D], zigzag: [G, F, L, F, R, F, L, F, R, F, D],
    fix: [G, F, F, L, F, F, D], build: [G, F, F, L, F, R, F, L, F, D],
  },
  'mars-m1l2': {
    'repeat-straight': [G, rep(5, [F]), D], 'repeat-turn': [G, rep(4, [F]), L, rep(2, [F]), D],
    'repeat-count': [G, rep(3, [F]), R, rep(2, [F]), D], 'repeat-fix': [G, rep(4, [F]), D],
    'build-loops': [G, rep(2, [F]), R, F, L, rep(2, [F]), D],
  },
  'mars-m1l3': {
    'arrange-north': [G, F, F, R, F, F, F, D], 'plan-two-turns': [G, F, L, F, R, F, D],
    'plan-long': [G, F, F, F, F, L, F, F, L, F, D], 'plan-fix': [G, F, L, F, F, D],
    'build-plan': [G, F, F, L, F, R, F, L, F, D],
  },
  'mars-m1l4': {
    'signal-drop': [G, F, F, touch([D])], 'signal-twice': [G, F, F, F, D, touch([L, R])],
    'signal-turn': [G, F, F, F, D, touch([R])], 'signal-fix': [G, F, F, touch([D])],
    'build-events': [G, F, F, R, F, L, F, F, D, touch([L, R])],
  },
};

type Saved = { type: string; x?: number; y?: number; fields?: Record<string, unknown>; inputs?: Record<string, unknown>; next?: { block: Saved } };
/** Blockly saved-JSON form of an answer (strings, repeat with its body, touch with its DO stack). */
function saved(steps: readonly Answer[]): Saved | undefined {
  if (!steps.length) return undefined;
  const [first, ...rest] = steps;
  const next = rest.length ? { next: { block: saved(rest)! } } : {};
  if (typeof first === 'string') return { type: first, ...next };
  if ('repeat' in first) return { type: 'rover_repeat', fields: { TIMES: first.repeat }, inputs: { STACK: saved(first.body) ? { block: saved(first.body)! } : undefined }, ...next };
  return { type: 'rover_touch', inputs: { DO: saved(first.touch) ? { block: saved(first.touch)! } : undefined }, ...next };
}
export const program = (steps: Answer[]) => ({ blocks: { languageVersion: 0, blocks: [{ ...saved(steps)!, x: 24, y: 24 }] } });
