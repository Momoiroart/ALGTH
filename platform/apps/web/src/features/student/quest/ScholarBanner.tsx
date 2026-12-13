import { useId, useState } from 'react';
import type { StudentCopy } from '../../../i18n/student.en';
import { usePhone } from '../harbor/usePhone';
import { QUEST_BANNER_LAYER_SETS } from './bannerLayerSets';
import { QuestBannerLayers } from './QuestBannerLayers';
import './quest-picker.css';

export function ScholarBanner({ locale, t, calm }: {
  locale: string; t: StudentCopy; calm: boolean;
}) {
  const id = useId();
  const compact = usePhone();
  const [lit, setLit] = useState(false);
  const th = locale === 'th';
  const art = QUEST_BANNER_LAYER_SETS.hkico;
  const line = lit ? (th ? 'หอสอบเปิดไฟแล้ว' : 'The hall lights up.')
    : (th ? 'ข้ามสะพานไปยังหอสอบ' : 'Cross the bridge to the exam hall.');
  return <section className="quest-banner" aria-labelledby={id} data-wallpaper="hkico" data-motion-pack=""
    data-layers="true" data-scene="layers" data-beat={lit ? 'result' : 'place'}>
    <QuestBannerLayers art={art} alt={art.alt} locale={locale} calm={calm}
      trigger={{ label: th ? 'สำรวจหอสอบ' : 'Explore the exam hall', onTalk: () => setLit(value => !value) }}/>
    <div className="quest-banner-copy">
      <h2 id={id}>{compact ? (th ? 'เส้นทางสอบหลวง' : "Scholar's Road") : t.questScholarRoad}</h2>
      <p className="quest-banner-line" aria-live="polite">{line}</p>
      <span className="quest-banner-progress">{compact ? 'HKICO' : 'Scratch · Blockly · Python'}</span>
    </div>
  </section>;
}
