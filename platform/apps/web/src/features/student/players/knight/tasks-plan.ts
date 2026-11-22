import type { Task } from './rules';

export const PLAN_VERSION = 'coding-knight-plan-v1';
export type PlanTask = Task & { idea: { en: string; th: string }; fewest: number };

/** Stage 1 proof route: stand left of crate M, push it on open floor, then reach flag. */
export const planTasks: readonly PlanTask[] = [
  { id: 'ck4-t1', keys: ['left', 'right', 'up', 'down', 'push'], rows: ['P.M#F'], fewest: 5,
    idea: { en: 'Queue a step, push the crate into the gap, then cross to the gate.', th: 'เข้าคิวเดินหนึ่งขั้น ผลักลังลงช่องว่าง แล้วข้ามไปที่ประตู' } },
];
