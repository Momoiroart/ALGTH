import { worksheetLessons } from './tasks-worksheets';

export type TheaterCommand = 'start' | 'show' | 'hop' | 'left' | 'right' | 'grow' | 'shrink' | 'wait' | 'speed' | 'route-wing';
export type TheaterState = { started: boolean; visible: boolean; x: number; scale: number; hops: number; waits: number; speed: number; wing: string | null };
export type TheaterBeat = { action: TheaterCommand; before: TheaterState; after: TheaterState; matchesGoal: boolean };
export type TheaterExecution = { trace: TheaterBeat[]; initial: TheaterState; final: TheaterState; passed: boolean; response: string[] };
const programs: Record<string, TheaterCommand[]> = {
  'hop-twice': ['hop', 'hop'], 'hop-thrice': ['hop', 'hop', 'hop'], 'walk-thrice': ['right', 'right', 'right'],
  'pause-each-time': ['right', 'wait', 'right', 'wait'], 'pause-first': ['wait', 'right', 'right'], 'right-twice-then-wait': ['right', 'right', 'wait'],
};
const commands = new Set<string>(['start', 'show', 'hop', 'left', 'right', 'grow', 'shrink', 'wait', 'speed']);
/** Deterministic execution. Rendering/timing/persistence do not participate in correctness. */
export function executeTheater(lessonId: string, stepId: string, selected: readonly string[]): TheaterExecution {
  const lesson = worksheetLessons[lessonId as keyof typeof worksheetLessons];
  const step = lesson?.steps.find(s => s.id === stepId);
  const initial: TheaterState = { started: lessonId !== 'ck-l12', visible: lessonId !== 'ck-l12' && stepId !== 'curtain', x: 0, scale: stepId === 'spotlight' ? .65 : 1, hops: 0, waits: 0, speed: 1, wing: null };
  let state = { ...initial };
  const trace: TheaterBeat[] = [];
  if (!step) return { trace, initial, final: state, passed: false, response: [...selected] };
  if (lessonId === 'ck-l9') {
    state = { ...state, wing: selected[0] ?? null };
    const passed = selected.length === 1 && selected[0] === step.answer[0];
    trace.push({ action: 'route-wing', before: initial, after: state, matchesGoal: passed });
    return { trace, initial, final: state, passed, response: [...selected] };
  }
  const expand = (ids: readonly string[]) => ids.flatMap(id => programs[id] ?? (commands.has(id) ? [id as TheaterCommand] : []));
  const actual = expand(selected), expected = expand(step.answer);
  for (let i = 0; i < actual.length; i++) {
    const action = actual[i], before = { ...state };
    switch (action) {
      case 'start': state.started = true; break;
      case 'show': state.visible = true; break;
      case 'hop': state.hops++; break;
      case 'left': state.x--; break;
      case 'right': state.x++; break;
      case 'grow': state.scale = 1.3; break;
      case 'shrink': state.scale = .65; break;
      case 'wait': state.waits++; break;
      case 'speed': state.speed = 2; break;
    }
    const matchesGoal = action === expected[i];
    trace.push({ action, before, after: { ...state }, matchesGoal });
    if (!matchesGoal) break;
  }
  const validInput = selected.every(id => commands.has(id) || Object.hasOwn(programs, id));
  const passed = validInput && actual.length === expected.length && actual.length > 0 && trace.length === actual.length && trace.every(b => b.matchesGoal);
  return { trace, initial, final: { ...state }, passed, response: passed ? [...step.answer] : [...selected] };
}
