import { frostTasks } from './tasks-frost';
import { castleTasks } from './tasks-castle';
import { dragonTasks } from './tasks-dragon';
import { readBoard, startState, tap } from './rules';

function verifySuite(name: string, tasks: readonly any[]) {
  console.log(`=== Verifying ${name} (${tasks.length} stages) ===`);
  let passed = 0;
  for (const t of tasks) {
    const board = readBoard(t);
    let s = startState(board);
    let step = 0;
    for (const action of t.solution) {
      step++;
      const res = tap(board, s, action);
      if (res.outcome.kind !== 'moved' && res.outcome.kind !== 'scared-crab' && res.outcome.kind !== 'guardian-cleared') {
        console.error(`FAIL: ${t.id} step ${step} '${action}' gave outcome '${res.outcome.kind}' at (${s.at.x}, ${s.at.y})`);
        break;
      }
      s = res.state;
    }
    if (s.won && s.at.x === board.flag.x && s.at.y === board.flag.y) {
      passed++;
    } else {
      console.error(`FAIL: ${t.id} ended at (${s.at.x}, ${s.at.y}) vs flag (${board.flag.x}, ${board.flag.y}), won=${s.won}`);
    }
  }
  console.log(`${passed}/${tasks.length} stages passed.`);
}

verifySuite('Frost Tasks', frostTasks);
verifySuite('Castle Tasks', castleTasks);
verifySuite('Dragon Tasks', dragonTasks);
