import type { Tap, Task } from './rules';

export const PLAN_VERSION = 'coding-knight-plan-v1';
export type PlanTask = Task & { idea: { en: string; th: string }; fewest: number; solution: readonly Tap[] };

const keys = ['left', 'right', 'up', 'down', 'push'] as const;
const task = (id: number, rows: string, fewest: number, solution: readonly Tap[], en: string, th: string): PlanTask => ({
  id: `ck4-t${id}`, keys, rows: [rows], fewest, solution, idea: { en, th },
});

/**
 * L4 is authored in four groups from the approved mechanics note: short programs (1-3), crate bridges (4-6),
 * longer routes (7-9), and two-crate bridges (10-12). Every solution is checked below against the same tap engine
 * the player uses. `fewest` is then checked independently with BFS, so a plan cannot ship with a guessed score.
 */
export const planTasks: readonly PlanTask[] = [
  task(1, 'P..F', 3, ['right', 'right', 'right'], 'Queue three steps to the gate, then press Play.', 'เข้าคิวเดินสามขั้นไปที่ประตู แล้วกดเล่นนะ'),
  task(2, 'P...F', 4, ['right', 'right', 'right', 'right'], 'Count four steps to the gate before pressing Play.', 'นับสี่ขั้นไปที่ประตูก่อนกดเล่นนะ'),
  task(3, 'P....F', 5, ['right', 'right', 'right', 'right', 'right'], 'Plan five steps across the path.', 'วางแผนเดินห้าขั้นข้ามทางนะ'),
  task(4, 'P.M#F', 5, ['right', 'push', 'right', 'right', 'right'], 'Push the crate into the gap, then cross to the gate.', 'ผลักลังลงช่องว่าง แล้วข้ามไปที่ประตูนะ'),
  task(5, 'P..M#F', 6, ['right', 'right', 'push', 'right', 'right', 'right'], 'Walk up beside the crate, push it into the gap, then cross.', 'เดินไปข้างลัง ผลักลงช่องว่าง แล้วข้ามไปนะ'),
  task(6, 'P.MO.F', 6, ['right', 'push', 'right', 'right', 'right', 'right'], 'Push the crate into the pit to make a safe bridge.', 'ผลักลังลงหลุมเพื่อทำสะพานที่ปลอดภัยนะ'),
  task(7, 'P.......F', 8, ['right', 'right', 'right', 'right', 'right', 'right', 'right', 'right'], 'Plan all eight steps across the long trail.', 'วางแผนเดินทั้งแปดขั้นบนทางยาวนะ'),
  task(8, 'P........F', 9, ['right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right'], 'Count nine steps to the mountain gate.', 'นับเก้าขั้นไปที่ประตูภูเขานะ'),
  task(9, 'P.........F', 10, ['right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right'], 'Build a ten-step route before running it.', 'วางแผนสิบขั้นก่อนเริ่มโปรแกรมนะ'),
  task(10, 'P.M#M#F', 8, ['right', 'push', 'right', 'right', 'push', 'right', 'right', 'right'], 'Push both crates into the gaps, then reach the gate.', 'ผลักลังทั้งสองลงช่อง แล้วเดินไปที่ประตูนะ'),
  task(11, 'P..M#M#F', 9, ['right', 'right', 'push', 'right', 'right', 'push', 'right', 'right', 'right'], 'Plan the longer route to fill both gaps in order.', 'วางแผนทางยาวเพื่อถมช่องว่างทั้งสองตามลำดับนะ'),
  task(12, 'P.M#..M#F', 10, ['right', 'push', 'right', 'right', 'right', 'right', 'push', 'right', 'right', 'right'], 'Push two crates into their gaps on the way to the mountain gate.', 'ผลักลังสองใบลงช่องระหว่างทางไปประตูภูเขานะ'),
];
