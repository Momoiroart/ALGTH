import { FeatureIntro } from '../../intro/FeatureIntro';
import idle from './art/kit-idle.webp';
import iceBlock from './art/prop-ice-block.webp';
import flag from './art/flag.webp';

const repeat = {
  title: { en: 'One arrow, many steps', th: 'ลูกศรเดียว เดินหลายก้าว' },
  shots: [
    { art: idle, caption: { en: 'Kit has a long walk across the snow.', th: 'คิทต้องเดินบนหิมะอีกหลายก้าว' } },
    { art: flag, fit: 'contain', caption: { en: 'Repeat gives one arrow a number. That’s how many steps Kit takes.', th: 'ใส่จำนวนครั้งบนลูกศร คิทจะเดินซ้ำตามจำนวนนั้น' } },
  ],
  say: {
    en: 'Drag an arrow to the plan and hold. Release at 2 or more, or use + then tap an arrow.',
    th: 'ลากลูกศรไปค้างบนแถบแผน ปล่อยเมื่อเลขถึง 2 ขึ้นไป หรือกด + แล้วแตะลูกศร',
  },
} as const;
const ice = {
  title: { en: 'Open the icy trail', th: 'เปิดทางบนหิมะ' },
  shots: [
    { art: iceBlock, fit: 'contain', caption: { en: 'Ice blocks the path. Count the steps to the square beside it.', th: 'น้ำแข็งขวางทาง นับก้าวไปถึงช่องข้างก้อนน้ำแข็ง' } },
    { art: flag, fit: 'contain', caption: { en: 'Add Sword once. When the ice cracks, Kit can walk through.', th: 'ใส่คำสั่งดาบหนึ่งครั้ง เมื่อน้ำแข็งแตก คิทก็เดินผ่านได้' } },
  ],
  say: { en: 'Plan the walk up to the ice. Drag Sword into the plan next, or tap it.', th: 'วางแผนเดินชิดน้ำแข็ง แล้วลากดาบลงแถบแผน หรือแตะดาบ' },
} as const;

export function FrostIntro({ locale, wall, repeated, queued, cleared, retry }: {
  locale: 'th' | 'en'; wall: boolean; repeated: boolean; queued: boolean; cleared: boolean; retry: boolean;
}) {
  const feature = wall ? 'ck.frost-ice' : 'ck.frost-repeat';
  const lesson = wall ? ice : repeat;
  return <FeatureIntro key={feature} locale={locale} featureId={feature} title={lesson.title} cutscene={lesson.shots}
    tutorial={{
      done: wall ? cleared : repeated,
      target: !wall ? '.ck .kit-move-dock' : retry ? '.ck .kit-program' : queued ? '.ck .kit-program-play' : '.ck .kit-move-key[data-key="sword"]',
      say: wall && retry ? { en: 'Check the number before Sword. Stop next to the ice.', th: 'ดูจำนวนก้าวก่อนใช้ดาบ ต้องหยุดข้างน้ำแข็งนะ' }
        : wall && queued ? { en: 'Add steps to the flag, then press Play.', th: 'เติมก้าวไปถึงธง แล้วกดเล่น' } : lesson.say,
      side: wall && retry ? 'above' : undefined,
    }}/>;
}
