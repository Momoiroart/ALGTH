import { FeatureIntro } from '../../intro/FeatureIntro';
import keyArt from './art/prop-gold-key.webp';
import gateArt from './art/prop-castle-gate.webp';

const shots = [
  { art: keyArt, fit: 'contain', caption: {
    en: 'Walk onto a key. Kit picks it up automatically.',
    th: 'เดินไปที่ช่องกุญแจ คิทจะเก็บให้เอง',
  } },
  { art: gateArt, fit: 'contain', caption: {
    en: 'Walk into a locked door. One key opens it for the rest of this run.',
    th: 'เดินเข้าประตูที่ล็อกอยู่ ใช้กุญแจหนึ่งดอก ประตูจะเปิดตลอดรอบนี้',
  } },
] as const;

export function CastleIntro({ locale, queued, picked, opened, retry }: {
  locale: 'th' | 'en'; queued: boolean; picked: boolean; opened: boolean; retry: boolean;
}) {
  return <FeatureIntro featureId="ck.castle-keys" locale={locale}
    title={{ en: 'The castle of keys', th: 'ปราสาทแห่งกุญแจ' }} cutscene={shots}
    tutorial={{
      target: retry ? '.ck .kit-program' : picked ? '.ck-key-count' : queued ? '.ck .kit-program-play' : '.ck .kit-move-dock',
      say: retry ? {
        en: 'Adjust the steps so Kit reaches the key before the door.',
        th: 'ปรับจำนวนก้าวให้คิทเก็บกุญแจก่อนถึงประตู',
      } : picked ? {
        en: 'You have a key! Keep going to the door.',
        th: 'ได้กุญแจแล้ว ไปต่อถึงประตูเลย',
      } : queued ? {
        en: 'Finish the route through the key and door, then press Play. Watch the key count.',
        th: 'วางทางให้ผ่านกุญแจก่อนถึงประตู แล้วกดเล่น ดูจำนวนกุญแจที่เปลี่ยนไป',
      } : {
        en: 'Drag an arrow to the plan and hold, or tap. Route Kit past the key and through the door.',
        th: 'ลากลูกศรไปค้างบนแถบแผนหรือแตะ ให้คิทเดินเก็บกุญแจแล้วผ่านประตู',
      },
      side: retry ? 'above' : undefined, done: opened,
    }}/>;
}
