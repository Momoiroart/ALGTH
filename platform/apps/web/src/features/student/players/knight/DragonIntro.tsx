import { FeatureIntro } from '../../intro/FeatureIntro';
import { kitFaces } from './kitSprite';
import idle from './art/kit-idle.webp';
import flag from './art/flag.webp';
import crab from './art/crab.webp';
import baby from './art/prop-baby-dragon.webp';

const intros = {
  repeat: {
    title: { en: 'Climb the tower', th: 'ขึ้นหอคอย' },
    shots: [
      { art: idle, caption: { en: 'Kit wants to meet the little dragon.', th: 'คิทอยากไปพบมังกรน้อย' } },
      { art: flag, fit: 'contain', caption: { en: 'Repeat one arrow to cross the long bridge.', th: 'ใช้ลูกศรเดียวเดินซ้ำข้ามสะพานยาว' } },
    ],
    say: { en: 'Drag an arrow to the plan and hold to count, or use + and tap an arrow.', th: 'ลากลูกศรไปค้างบนแถบแผนเพื่อนับก้าว หรือกด + แล้วแตะลูกศร' },
  },
  crab: {
    title: { en: 'Meet the fire crabs', th: 'รู้จักปูไฟ' },
    shots: [
      { art: crab, fit: 'contain', caption: { en: 'A fire crab blocks the path. Stop on the tile beside it.', th: 'ปูไฟขวางทางอยู่ หยุดที่ช่องข้างปูก่อน' } },
      { art: kitFaces.happy, fit: 'contain', caption: { en: 'Raise the torch. The light sends the crab scurrying away.', th: 'ชูคบเพลิงขึ้น แสงไฟจะทำให้ปูถอยไป' } },
    ],
    say: { en: 'Repeat the steps up to the crab. Drag Torch next, or tap it.', th: 'เดินซ้ำไปชิดปู แล้วลากคบเพลิงต่อท้าย หรือแตะคบเพลิง' },
  },
  hearth: {
    title: { en: 'The Dragon Hearth', th: 'เตาผิงมังกร' },
    shots: [
      { art: baby, fit: 'contain', caption: { en: 'The little dragon is waiting for the hearth to glow.', th: 'มังกรน้อยรอให้เตาผิงสว่างอยู่' } },
      { art: flag, fit: 'contain', caption: { en: 'Use Torch beside the hearth to open the last stretch.', th: 'ใช้คบเพลิงข้างเตาผิงเพื่อเปิดทางช่วงสุดท้าย' } },
    ],
    say: { en: 'Count the steps to the tile beside the hearth. Add Torch there, then plan the last steps to the flag.', th: 'นับก้าวให้หยุดข้างเตาผิง ใส่คบเพลิง แล้ววางแผนเดินต่อให้ถึงธง' },
  },
} as const;

export function DragonIntro({ locale, kind, done, queued, retry }: {
  locale: 'th' | 'en'; kind: keyof typeof intros; done: boolean; queued: boolean; retry: boolean;
}) {
  const lesson = intros[kind];
  return <FeatureIntro key={kind} locale={locale} featureId={`ck.tower-${kind}`} title={lesson.title} cutscene={lesson.shots}
    tutorial={{
      done,
      target: retry ? '.ck .kit-program' : queued ? '.ck .kit-program-play'
        : kind === 'repeat' ? '.ck .kit-move-dock' : '.ck .kit-move-key[data-key="torch"]',
      say: retry ? { en: 'Check the marked step and adjust your plan.', th: 'ดูขั้นที่ทำเครื่องหมาย แล้วปรับแผนใหม่' }
        : queued ? { en: 'Finish the route to the flag, then press Play.', th: 'เติมเส้นทางไปถึงธง แล้วกดเล่น' } : lesson.say,
      side: retry ? 'above' : undefined,
    }} />;
}
