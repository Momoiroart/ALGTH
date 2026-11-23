import type { Tap, Task } from './rules';

export const GUARDIAN_VERSION = 'coding-knight-guardians-v1';
export type GuardianTask = Task & { idea: { en: string; th: string }; fewest: number; solution: readonly Tap[] };
const base = ['left', 'right', 'up', 'down', 'sword'] as const;
const two = ['left', 'right', 'up', 'down', 'sword', 'push'] as const;
const three = ['left', 'right', 'up', 'down', 'sword', 'push'] as const;
const stage = (n: number, rows: string | readonly string[], keys: readonly Tap[], solution: readonly Tap[], en: string, th: string): GuardianTask => ({

  id: `ck5-t${n}`, rows: typeof rows === 'string' ? [rows] : rows, keys, solution, fewest: solution.length, idea: { en, th },
});

/** Lesson 5, aligned with the approved groups in coding-knight-mechanics.md. */
export const guardianTasks: readonly GuardianTask[] = [
  // 1-3: first guardian
  stage(1, ['P.GF'], base, ['right', 'sword', 'right', 'right'], 'Stand beside the guardian, use Sword, then reach the flag.', 'ยืนข้างผู้พิทักษ์ ใช้ดาบ แล้วเดินไปที่ธงนะ'),
  stage(2, ['P..G.F'], base, ['right', 'right', 'sword', 'right', 'right', 'right'], 'Count the steps before using Sword.', 'นับขั้นก่อนใช้ดาบนะ'),
  stage(3, ['P.G..F'], base, ['right', 'sword', 'right', 'right', 'right', 'right'], 'The guardian is not beside the flag. Plan your full route.', 'ผู้พิทักษ์ไม่ได้อยู่ติดธง วางแผนเส้นทางทั้งหมดนะ'),
  // 4-6: two guardians and rocks. Guardians are cleared in route order.
  stage(4, ['P.G.R.G.F', '.........'], base, ['right', 'down', 'right', 'sword', 'right', 'right', 'right', 'right', 'right', 'up', 'sword', 'right'], 'Clear both guardians and route under the rock.', 'จัดการผู้พิทักษ์ทั้งสอง แล้วเดินอ้อมใต้ก้อนหินนะ'),
  stage(5, ['P..G.R.G.F', '..........'], base, ['right', 'right', 'down', 'right', 'sword', 'right', 'right', 'right', 'right', 'right', 'up', 'sword', 'right'], 'Plan the longer detour around the rock before clearing both guardians.', 'วางแผนทางอ้อมที่ยาวขึ้นก่อนจัดการผู้พิทักษ์ทั้งสองนะ'),
  stage(6, ['P.G.R..G.F', '..........'], base, ['right', 'down', 'right', 'sword', 'right', 'right', 'right', 'right', 'right', 'right', 'up', 'sword', 'right'], 'Clear both guardians and take the lower trail around the rock.', 'จัดการผู้พิทักษ์ทั้งสอง แล้วใช้ทางด้านล่างอ้อมก้อนหินนะ'),
  // 7-9: chained move + sword + move + crate push.
  stage(7, ['P.G..M#F'], two, ['right', 'sword', 'right', 'right', 'right', 'push', 'right', 'right', 'right'], 'Queue move, Sword, move, then push the crate into the gap.', 'เข้าคิวเดิน ใช้ดาบ เดิน แล้วผลักลังลงช่องนะ'),
  stage(8, ['P..G.M#F'], two, ['right', 'right', 'sword', 'right', 'right', 'push', 'right', 'right', 'right'], 'Count the approach to the guardian and crate.', 'นับขั้นเข้าใกล้ผู้พิทักษ์และลังนะ'),
  stage(9, ['P.G...M#F'], two, ['right', 'sword', 'right', 'right', 'right', 'right', 'push', 'right', 'right', 'right'], 'Plan the longer chain: clear, approach, push, cross.', 'วางแผนชุดคำสั่งยาว: จัดการ เดินเข้าใกล้ ผลัก แล้วข้ามนะ'),
  // 10-12: three guardians in order; the program proves the ordered pass.
  stage(10, ['P.G.G.G.F'], three, ['right', 'sword', 'right', 'right', 'sword', 'right', 'right', 'sword', 'right', 'right', 'right'], 'Wake each guardian in order to open the mountain pass.', 'ปลุกผู้พิทักษ์ตามลำดับเพื่อเปิดทางผ่านภูเขานะ'),
  stage(11, ['P..G.G.G.F'], three, ['right', 'right', 'sword', 'right', 'right', 'sword', 'right', 'right', 'sword', 'right', 'right', 'right'], 'Plan the longer mountain pass route and clear all three.', 'วางแผนทางผ่านภูเขาที่ยาวขึ้น แล้วจัดการทั้งสามตัวนะ'),
  stage(12, ['P.G..G..G.F'], three, ['right', 'sword', 'right', 'right', 'right', 'sword', 'right', 'right', 'right', 'sword', 'right', 'right', 'right'], 'Clear all three guardians in order. The pass opens only when all are friendly rubble.', 'จัดการผู้พิทักษ์ทั้งสามตามลำดับ ทางผ่านจะเปิดเมื่อทุกตัวกลายเป็นเศษหินมิตรภาพนะ'),
];
