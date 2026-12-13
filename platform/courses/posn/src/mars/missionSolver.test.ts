import { describe, expect, it } from 'vitest';
import { marsLessons, type MarsMission } from './m1l1.ts';
import { runRover, starterBlocks, type Cell, type RoverStarter } from '../blocks/rover.ts';
import { activateSign, assessShow, defineExhibits, runShow, starterProject } from './showpiece.ts';

// Independent of the authored waypoints. Search the walkable cells for each
// dock, then translate heading changes into the tools that this learner has.
function solve(m: MarsMission, dock: Cell) {
  const dirs = [[0,1],[1,0],[0,-1],[-1,0]] as const;
  const queue = [{ at: m.map.start, headings: [] as number[] }];
  const seen = new Set<string>();
  const valid = new Set([...m.map.tiles, dock].map(c => c.join()));
  while (queue.length) {
    const { at, headings } = queue.shift()!;
    if (seen.has(at.join())) continue;
    seen.add(at.join());
    if (at.join() === dock.join()) return headings;
    dirs.forEach(([dx, dy], d) => {
      const next: Cell = [at[0] + dx, at[1] + dy];
      if (valid.has(next.join())) queue.push({ at: next, headings: [...headings, d] });
    });
  }
  throw new Error('Unreachable dock in ' + m.id);
}

const F = 'rover_forward', L = 'rover_left', R = 'rover_right', D = 'rover_drop';
function compile(m: MarsMission, dock: Cell) {
  const headings = solve(m, dock);
  const main: RoverStarter[] = ['rover_flag'];
  let handler: RoverStarter[] = [];
  const repeat = (n: number, ...body: RoverStarter[]): RoverStarter => ({ repeat: n, body });
  if (m.id === 'repeat-fix' || m.id === 'showpiece') {
    main.push(repeat(headings.length / 3, F, F, L, F, R), D);
  } else if (m.id === 'signal-turn' || m.id === 'signal-twice') {
    main.push(repeat(headings.length, F), D);
    handler = [m.id === 'signal-turn' ? R : L];
  } else if (m.id === 'build-events') {
    main.push(repeat(headings.filter(h => h === 1).length, F), D);
    handler = [R, F, L];
  } else {
    let facing = 'nesw'.indexOf(m.map.facing);
    for (let i = 0; i < headings.length;) {
      const next = headings[i];
      if (next !== facing) main.push((next - facing + 4) % 4 === 1 ? R : L);
      facing = next;
      let n = 1;
      while (headings[i + n] === next) n++;
      if (n > 1 && m.palette.includes('rover_repeat')) main.push(repeat(n, F));
      else for (let j = 0; j < n; j++) main.push(F);
      i += n;
    }
    if (m.requiresEvent) handler = [D];
    else main.push(D);
  }
  const types = new Set<string>();
  function inspect(steps: readonly RoverStarter[]) {
    for (const step of steps) {
      if (typeof step === 'string') types.add(step);
      else {
        expect(Number.isInteger(step.repeat) && step.repeat >= 1 && step.repeat <= 10).toBe(true);
        types.add('rover_repeat');
        inspect(step.body);
      }
    }
  }
  inspect(m.starter); inspect(main); inspect(handler);
  const data = starterBlocks(main);
  if (handler.length) {
    types.add('rover_touch');
    data.blocks.blocks.push({ type: 'rover_touch', inputs: { DO: { block: starterBlocks(handler).blocks.blocks[0] } } });
  }
  expect([...types].filter(type => !m.palette.some(block => block === type)), m.id).toEqual([]);
  return data;
}

describe('Mars toolbox and route coverage', () => {
  for (const lesson of Object.values(marsLessons)) for (const m of lesson.missions) {
    for (const dock of m.map.docks) it(m.id + ' reaches ' + dock.join(), () => {
      const program = compile(m, dock);
      const run = runRover(program, m.map, m.maxBlocks, { requireEvent: m.requiresEvent, minEvents: m.minEvents });
      expect(run).toMatchObject({ passed: true, end: dock, dropped: dock });
      if (m.id === 'showpiece') {
        defineExhibits('th');
        const [, a] = starterProject().blocks.blocks;
        program.blocks.blocks.push(a, { type: 'rover_exhibit', fields: { SPOT: 'B' },
          next: { block: { type: 'rover_say', fields: { MESSAGE: 'light' } } } });
        const A = activateSign(program, 'A'), B = activateSign(program, 'B');
        expect(assessShow('power', runShow(program), { A, B }).every(check => check.passed)).toBe(true);
      }
    });
  }
});
