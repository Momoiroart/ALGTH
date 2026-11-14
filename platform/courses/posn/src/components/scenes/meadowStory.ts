import type { StageCell } from '../../stage/model.ts';
import type { Locale } from '../../types.ts';
import type { FriendState } from '@algorithmics/lantern-art/friendState';

// Scene copy lives here so the same story survives the flat, Lite and 3D presentations.
export const meadowCopy = {
  en: {
    title: 'Help Wun guide the little slimes',
    mission: 'Help Wun guide the little slimes along the round stones. Each slime carries a variable; your entries update its tag.',
    update: (name: string) => `Update ${name}’s tag using this code line.`,
    copy: (name: string, from: string) => `Carry a copy of ${from}’s value to ${name}’s tag.`,
    remember: (name: string) => `Record ${name}’s value at this point in the round.`,
    output: 'Record what this code line prints on Wun’s message tag.',
    // Lite's mood lines (card 1 LA1): proposals until Relief's wording check (Owner 16:22). The look line is the slime's
    // own feeling; what to do next stays in the Look again box (Relief 21:58: no repeat).
    fits: 'That tag fits. Well done!',
    look: 'Hmm, this slime’s tag is not right yet.',
    win: 'Every round is done. The gate lights up and the slimes cross!',
  },
  th: {
    title: 'ช่วยวุ้นพาน้องสไลม์เดินผ่านแต่ละรอบ',
    mission: 'ช่วยวุ้นพาน้องสไลม์เดินตามหินแต่ละรอบ น้องแต่ละตัวดูแลตัวแปรหนึ่งตัว ค่าที่เราใส่จะอยู่บนป้ายของน้อง',
    update: (name: string) => `อัปเดตป้าย ${name} ตามโค้ดบรรทัดนี้`,
    copy: (name: string, from: string) => `คัดลอกค่าของ ${from} ไปที่ป้าย ${name}`,
    remember: (name: string) => `บันทึกค่าของ ${name} ณ จุดนี้ของรอบ`,
    output: 'บันทึกสิ่งที่โค้ดบรรทัดนี้พิมพ์ลงบนป้ายข้อความของวุ้น',
    fits: 'ป้ายนี้ถูกแล้ว เก่งมาก!',
    look: 'อืม ป้ายของน้องสไลม์ตัวนี้ยังไม่ถูกนะ',
    win: 'ครบทุกรอบแล้ว ประตูสว่างขึ้น น้องสไลม์เดินข้ามไปได้แล้ว!',
  },
} as const;

/** A slime's Lite face (card 1 LA1): a checked fit or the real win cheers, a look is puzzled, the acting slime watches. */
export function meadowLiteState(mood: 'idle' | 'fits' | 'look', actor: boolean, holding: boolean, won = false): FriendState {
  if (won || mood === 'fits') return 'cheering';
  if (mood === 'look') return 'puzzled';
  return actor && holding ? 'watching' : 'idle';
}

/** Lite's line under the action: the win, else the verdict a slime is showing; nothing while no verdict shows. */
export function meadowMoodLine(locale: Locale, moods: readonly string[], won: boolean) {
  const t = meadowCopy[locale];
  return won ? t.win : moods.includes('look') ? t.look : moods.includes('fits') ? t.fits : null;
}

/** The printed operation, never an evaluated expression or an answer. Only a one-name recipe is a copy. */
export function meadowOperation(cell: StageCell, names: readonly string[]) {
  const input = cell.recipe?.inputs.length === 1 && cell.recipe.expression.trim() === cell.recipe.inputs[0]!.name
    ? cell.recipe.inputs[0]!.name : null;
  return {
    kind: cell.kind === 'out' ? 'output' : cell.kind !== 'line' ? 'remember' : input ? 'copy' : 'update',
    source: input ? names.indexOf(input) : -1,
    from: input,
  } as const;
}

/** `mark` wraps each variable name (the scene shows names as code, never as prose: Thai is Thai outside code). */
export function meadowAction(locale: Locale, cell: StageCell, names: readonly string[], mark: (name: string) => string = name => name) {
  const t = meadowCopy[locale]; const op = meadowOperation(cell, names);
  if (op.kind === 'output') return t.output;
  if (op.kind === 'remember') return t.remember(mark(cell.target));
  if (op.kind === 'copy') return t.copy(mark(cell.target), mark(op.from!));
  return t.update(mark(cell.target));
}
