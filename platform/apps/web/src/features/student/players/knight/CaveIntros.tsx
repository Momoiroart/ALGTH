import pit from './art/pit.webp';
import lantern from './art/lantern.webp';
import type { Board, State } from './rules';
import { FeatureIntro, useFirstTime } from '../../intro/FeatureIntro';

type Locale = 'th' | 'en';
export const TORCH_FEATURE = 'ck.torch';

export const CRAB_STILLS = { idle: import.meta.env.BASE_URL + 'ck8-kit/cave/crab-idle.webp', torch: import.meta.env.BASE_URL + 'ck8-kit/cave/crab-torch.webp' };

const COPY = {
  title: { en: 'New: the torch', th: 'ใหม่: คบเพลิง' },
  shots: [
    { art: CRAB_STILLS.idle, fit: 'contain' as const, caption: { en: 'A cave crab blocks the path. Kit cannot walk past it.', th: 'ปูถ้ำขวางทางอยู่ คิทเดินผ่านไม่ได้' } },
    { art: CRAB_STILLS.torch, fit: 'contain' as const, caption: { en: 'Crabs do not like the light. Raise the torch next to it and it backs away.', th: 'ปูไม่ชอบแสงไฟ ยกคบเพลิงข้าง ๆ แล้วมันจะถอยออกไป' } },
  ],
  strip: {
    en: 'Stand next to the crab. Drag Torch to the program strip, tap it or press Space.',
    th: 'ยืนข้างปู แล้วลากคบเพลิงลงแถบคำสั่ง แตะคบเพลิงหรือกด Space ก็ได้',
  },
  board: {
    en: 'Stand next to the crab. Drag Torch onto the board, tap it or press Space.',
    th: 'ยืนข้างปู แล้วลากคบเพลิงลงกระดาน แตะคบเพลิงหรือกด Space ก็ได้',
  },
} as const;


const pitShots = [{ art: pit, fit: 'contain', caption: {
  en: 'Step into a pit and Kit returns to the start. You can try a new route.',
  th: 'ถ้าเดินลงหลุม คิทจะกลับจุดเริ่มต้น ลองหาทางใหม่ได้เลย',
} }] as const;
const bridgeShots = [{ art: lantern, fit: 'contain', caption: {
  en: 'Two kinds of light! A lantern reveals the trail. A torch makes space to walk.',
  th: 'แสงสองแบบช่วยกันได้ ตะเกียงเปิดทางที่ซ่อนอยู่ ส่วนคบเพลิงช่วยให้ปูหลบทาง',
} }] as const;

export function CaveIntros({ locale, board, shown, ribbon }: {
  locale: Locale; board: Board; shown: State; ribbon: boolean;
}) {
  const torch = useFirstTime(TORCH_FEATURE);
  if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return null;
  const lit = shown.lit.length > 0;
  const scared = shown.scared.length > 0;
  const bridge = board.lanterns.length > 0;
  // On the first pit trail, reach the safe tile alongside the hole before the crab.
  const detoured = board.pits.some(pit => pit.x === shown.at.x && Math.abs(pit.y - shown.at.y) === 1);
  return <>
    <FeatureIntro featureId={TORCH_FEATURE} locale={locale} title={COPY.title} cutscene={COPY.shots} onFinish={torch.markSeen}
      tutorial={{ target: ribbon ? '.stage-ribbon' : '.kit-move-key[data-key=torch]',
        say: ribbon ? COPY.strip : COPY.board, done: scared, side: ribbon ? 'above' : undefined }}/>
    {torch.seen && !bridge && board.pits.length > 0 && <FeatureIntro featureId="ck.pit" locale={locale}
      title={{ en: 'Find a safe detour', th: 'หาเส้นทางปลอดภัย' }} cutscene={pitShots}
      tutorial={{ target: '.ck .kit-move-dock', done: detoured, say: {
        en: 'Go around the dark pit. Find a safe tile just above or below it.',
        th: 'เดินอ้อมหลุมมืด ลองหาช่องปลอดภัยด้านบนหรือด้านล่างของหลุม',
      } }}/>}
    {torch.seen && bridge && <FeatureIntro featureId="ck.cave-lights" locale={locale}
      title={{ en: 'Light the way', th: 'สองแสงส่องทาง' }} cutscene={bridgeShots}
      tutorial={{ target: '.ck .kit-move-dock', done: lit && scared, say: {
        en: 'Use Light on a lantern and Torch beside a crab. Space always means Torch here.',
        th: 'ยืนบนตะเกียงแล้วกดจุดไฟ ยืนข้างปูแล้วกดคบเพลิง ที่นี่ Space ใช้คบเพลิงเท่านั้น',
      } }}/>}
  </>;
}
