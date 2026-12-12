import { FeatureIntro } from '../../intro/FeatureIntro';
import guardian from './art/prop-guardian.webp';
import flag from './art/flag.webp';

const shots = [
  { art: guardian, fit: 'contain', caption: {
    en: 'A stone guardian blocks the path. Kit needs to stand beside it.',
    th: 'ผู้พิทักษ์หินขวางทางอยู่ พาคิทไปยืนข้าง ๆ ก่อน',
  } },
  { art: flag, fit: 'contain', caption: {
    en: 'Sword turns the guardian into stepping stones. Clear them all to open the pass.',
    th: 'คำสั่งดาบเปลี่ยนผู้พิทักษ์เป็นก้อนหินให้เดินข้าม ทำให้ครบทุกตัวเพื่อเปิดทางไปธง',
  } },
] as const;

export function GuardianIntro({ locale, queued, done, retry }: { locale: 'th' | 'en'; queued: boolean; done: boolean; retry: boolean }) {
  return <FeatureIntro locale={locale} featureId="ck.stone-guardian"
    title={{ en: 'Open the mountain pass', th: 'เปิดทางผ่านภูเขา' }} cutscene={shots}
    tutorial={{
      target: retry ? '.ck .kit-program' : queued ? '.ck .kit-program-play' : '.ck .kit-move-key[data-key="sword"]',
      say: retry ? {
        en: 'Edit the marked step. Place Sword just after Kit reaches a guardian.',
        th: 'แก้คำสั่งที่ทำเครื่องหมายไว้ วางดาบต่อจากก้าวที่คิทเดินถึงข้างผู้พิทักษ์',
      } : queued ? {
        en: 'Add the steps to the flag. Press Play and watch the stone change.',
        th: 'เติมก้าวเดินไปธง แล้วกดเล่น ดูว่าหินเปลี่ยนอย่างไร',
      } : {
        en: 'Plan a walk to the tile beside the guardian. Drag Sword into the plan next, or tap it.',
        th: 'วางแผนเดินไปชิดผู้พิทักษ์ แล้วลากดาบลงแถบคำสั่ง หรือแตะดาบ',
      },
      side: retry ? 'above' : undefined, done,
    }} />;
}
