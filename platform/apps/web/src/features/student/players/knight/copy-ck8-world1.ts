import { knightCopy, type KnightCopy } from './copy';
import { circuitTasks } from './tasks-ck8-world1';

/** New-stage presentation only: never mutate accepted Module 1/2 copy or saved engine terminology. */
export function circuitStageCopy(stage: number): Record<'en' | 'th', KnightCopy> {
  const task = circuitTasks[stage - 1];
  if (!task) throw new RangeError('Unknown circuit stage');
  return {
    en: {
      ...knightCopy.en,
      title: `World 1 · Circuit Isle · Stage ${stage}`,
      level: `Circuit Isle · Stage ${stage} of 12`,
      trail: 'Circuit stage progress',
      taskOf: () => `Stage ${stage} of 12`,
      board: `Circuit Isle board, stage ${stage}`,
      keys: { ...knightCopy.en.keys, light: 'Lightning' },
      keysHint: 'Space = Lightning',
      lanterns: (lit, total) => `Power nodes ${lit}/${total} · ${total - lit} inactive`,
      reading: (row, col, lit, total) => `Kit is on row ${row}, column ${col}. ${lit} of ${total} power nodes active.`,
      have: (keys, light) => `${keys.join(', ')}. One tap, one step.${light ? ' Stand on a power node, then press Lightning.' : ''}`,
      partText: { ...knightCopy.en.partText, check: 'Activate a power node to reveal its circuit path.' },
      hint: () => task.idea.en,
      say: { ...knightCopy.en.say, start: task.idea.en, noLantern: 'Stand on a power node first.', already: 'This node is already active.', lit: () => 'Power on! A new path!', allDone: 'Circuit stage complete!' },
    },
    th: {
      ...knightCopy.th,
      title: `โลกที่ 1 · เกาะวงจร · ด่านที่ ${stage}`,
      level: `เกาะวงจร · ด่านที่ ${stage} จาก 12`,
      trail: 'ความคืบหน้าด่านวงจร',
      taskOf: () => `ด่านที่ ${stage} จาก 12`,
      board: `กระดานเกาะวงจร ด่านที่ ${stage}`,
      keys: { ...knightCopy.th.keys, light: 'สายฟ้า' },
      keysHint: 'Space = สายฟ้า',
      lanterns: (lit, total) => `จุดพลังงาน ${lit}/${total} · เหลือ ${total - lit} จุด`,
      reading: (row, col, lit, total) => `อัศวินคิดอยู่แถวที่ ${row} ช่องที่ ${col} เปิดจุดพลังงานแล้ว ${lit} จาก ${total} จุด`,
      have: (keys, light) => `${keys.join(' ')} กดหนึ่งครั้งเดินหนึ่งช่อง${light ? ' ยืนบนจุดพลังงาน แล้วกดสายฟ้า' : ''}`,
      partText: { ...knightCopy.th.partText, check: 'เปิดจุดพลังงานเพื่อให้เส้นทางวงจรปรากฏ' },
      hint: () => task.idea.th,
      say: { ...knightCopy.th.say, start: task.idea.th, noLantern: 'ยืนบนจุดพลังงานก่อนนะ', already: 'จุดนี้เปิดแล้ว', lit: () => 'พลังงานมาแล้ว! มีทางใหม่', allDone: 'ผ่านด่านวงจรแล้ว!' },
    },
  };
}
