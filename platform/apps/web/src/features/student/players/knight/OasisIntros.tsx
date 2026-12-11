// Lesson 2's first-time intro for its new mechanic (Owner #11777: a new mechanic gets a short scene, then a hands-on
// try): the first Oasis stage on the stage kit shows the dry board turning green, then asks the learner to stand on a
// bed and press Plant (or Space). Seen once per learner per device, skippable, calm under reduced motion and Lite.
// The two stills are the ART-015 Oasis tiles from the stage camera (candidate-20261210, oasis-lite-before/grown).
import { FeatureIntro } from '../../intro/FeatureIntro';

type Locale = 'th' | 'en';
export const PLANT_FEATURE = 'ck.plant';

const COPY = {
  title: { en: 'New: plant the oasis', th: 'ใหม่: ปลูกโอเอซิส' },
  shots: [
    { art: '/ck8-kit/oasis/oasis-intro-dry.webp', caption: { en: 'The oasis has dried out. Only sand is left.', th: 'โอเอซิสแห้งไปหมดแล้ว เหลือแต่ทราย' } },
    { art: '/ck8-kit/oasis/oasis-intro-grown.webp', caption: { en: 'Plant a seed bed and the grass grows back around it.', th: 'ปลูกแปลงเมล็ดแล้ว หญ้าจะงอกกลับมารอบ ๆ' } },
  ],
  say: { en: 'Walk Kit onto a seed bed, then press Plant (or Space).', th: 'พาคิทไปยืนบนแปลงเมล็ด แล้วกดปลูก (หรือ Space)' },
} as const;

/** The planting intro: on the first Oasis stage-kit stage, until the learner really plants once. */
export function OasisIntros({ locale, planted, hold }: { locale: Locale; planted: boolean; hold?: boolean }) {
  return <FeatureIntro featureId={PLANT_FEATURE} locale={locale} title={COPY.title} cutscene={COPY.shots} hold={hold}
    tutorial={{ target: '.kit-move-key[data-key=plant]', say: COPY.say, done: planted, side: 'above' }}/>;
}
