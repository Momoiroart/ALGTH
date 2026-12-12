import { FeatureIntro } from '../../intro/FeatureIntro';
import idle from './art/kit-idle.webp';
import flag from './art/flag.webp';
import crate from './art/crate.webp';
import pit from './art/pit.webp';

const plan = {
  title: { en: 'Plan the whole trip', th: 'วางแผนให้ครบก่อนเดิน' },
  shots: [
    { art: idle, caption: { en: 'Kit waits while you line up the arrows.', th: 'คิทจะรอให้เธอเรียงลูกศรก่อน' } },
    { art: flag, fit: 'contain', caption: { en: 'Press Play once. Kit follows the arrows in order.', th: 'กดเล่นครั้งเดียว คิทจะเดินตามลูกศรทีละคำสั่ง' } },
  ],
  say: { en: 'Drag arrows to the plan, or tap them. Count the steps to the flag.', th: 'นับก้าวไปถึงธง แล้วลากลูกศรลงแถบแผน หรือแตะลูกศร' },
} as const;
const push = {
  title: { en: 'Build a bridge', th: 'สร้างสะพาน' },
  shots: [
    { art: pit, fit: 'contain', caption: { en: 'A hole breaks the path to the flag.', th: 'มีช่องว่างขวางทางไปธง' } },
    { art: crate, fit: 'contain', caption: { en: 'Stop beside the crate. Push it into the hole to make a bridge.', th: 'หยุดข้างลัง แล้วผลักลังลงช่องว่างให้เป็นสะพาน' } },
  ],
  say: { en: 'Plan the walk up to the crate. Drag Push next, or tap it. Add steps to cross.', th: 'วางแผนเดินไปชิดลัง ลากหรือแตะผลัก แล้วเพิ่มก้าวเดินข้าม' },
} as const;

export function CourtyardIntro({ locale, bridge, queued, done }: {
  locale: 'th' | 'en'; bridge: boolean; queued: boolean; done: boolean;
}) {
  // The coach needs a real DOM target. The plan itself also runs in non-browser hosts.
  if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return null;
  const feature = bridge ? 'ck.push-bridge' : 'ck.play-all';
  const lesson = bridge ? push : plan;
  return <FeatureIntro key={feature} featureId={feature} locale={locale}
    title={lesson.title} cutscene={lesson.shots} tutorial={{
      target: queued ? '.ck .kit-program-play' : bridge ? '.ck .kit-move-key[data-key="push"]' : '.ck .kit-program',
      say: queued ? { en: 'Press Play to run the plan. Watch each step light up.', th: 'กดเล่นเมื่อวางแผนครบแล้ว ดูคำสั่งสว่างทีละขั้น' } : lesson.say,
      done, side: !queued && !bridge ? 'above' : undefined,
    }} />;
}
