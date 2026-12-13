// Start on the first playable bed, including the flat board. The well uses Plant in a new order.
import { FeatureIntro, useFirstTime } from '../../intro/FeatureIntro';
import well from './art/well.webp';
import { pointKey, type Board, type State } from './rules';

type Locale = 'th' | 'en';
export const PLANT_FEATURE = 'ck.plant';

const COPY = {
  title: { en: 'New: plant the oasis', th: 'ใหม่: ปลูกโอเอซิส' },
  shots: [
    { art: import.meta.env.BASE_URL + 'ck8-kit/oasis/oasis-intro-dry.webp', caption: { en: 'The oasis has dried out. Only sand is left.', th: 'โอเอซิสแห้งไปหมดแล้ว เหลือแต่ทราย' } },
    { art: import.meta.env.BASE_URL + 'ck8-kit/oasis/oasis-intro-grown.webp', caption: { en: 'Plant a seed bed and the grass grows back around it.', th: 'ปลูกแปลงเมล็ดแล้ว หญ้าจะงอกกลับมารอบ ๆ' } },
  ],
  say: { en: 'Drag or tap arrows to reach a bed, then add Plant and press Play.', th: 'ลากหรือแตะลูกศรไปถึงแปลง เพิ่มคำสั่งปลูก แล้วกดเล่น' },
} as const;


const wellShots = [{
  art: well, fit: 'contain',
  caption: { en: 'Water returns to the well when every bed is green.', th: 'เมื่อทุกแปลงเขียวขจี น้ำก็พร้อมกลับสู่บ่อ' },
}] as const;

export function OasisIntros({ locale, board, shown, queued }: {
  locale: Locale; board: Board; shown: State; queued: boolean;
}) {
  const plant = useFirstTime(PLANT_FEATURE);
  const spring = board.beds.find(bed => board.bedKind(bed) === 'well');
  const ready = shown.planted.length === board.beds.length - 1;
  const target = '.ck .ck-source [data-key=plant]';
  return <>
    <FeatureIntro featureId={PLANT_FEATURE} locale={locale} title={COPY.title} cutscene={COPY.shots} onFinish={plant.markSeen}
      tutorial={{ target: queued ? '.ck .ck-go' : target, say: queued ? {
        en: 'Press Play to watch Kit plant the seed.', th: 'กดเล่นเพื่อดูคิทปลูกเมล็ดกัน',
      } : COPY.say, done: shown.planted.length > 0 }}/>
    {spring && plant.seen && <FeatureIntro featureId="ck.well" locale={locale}
      title={{ en: 'Wake the well', th: 'ปลุกบ่อน้ำ' }} cutscene={wellShots}
      tutorial={{ target, done: shown.planted.includes(pointKey(spring)), say: ready ? {
        en: 'All green! Stand on the well and use Plant to bring back the water.',
        th: 'ปลูกครบแล้ว! ไปยืนที่บ่อแล้วใช้ปุ่มปลูกเพื่อเติมน้ำ',
      } : {
        en: 'Plant every other bed first. Then use Plant on the well.',
        th: 'ปลูกแปลงอื่นให้ครบก่อน แล้วไปยืนที่บ่อและกดปลูกอีกครั้ง',
      } }}/>}
  </>;
}
