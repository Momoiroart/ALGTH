import { useId, useState } from 'react';
import { Map as MapIcon } from 'lucide-react';
import { Link } from 'react-router';
import type { StudentCopy } from '../../../i18n/student.en';
import { usePhone } from '../harbor/usePhone';
import { QUEST_BANNER_LAYER_SETS } from './bannerLayerSets';
import { QuestBannerLayers } from './QuestBannerLayers';
import './quest-picker.css';

// Official papers use the expedition screen, not the lesson picker. Keep its existing map URL.
export function ScholarBanner({ to, locale, t, calm }: {
  to: string; locale: string; t: StudentCopy; calm: boolean;
}) {
  const id = useId();
  const compact = usePhone();
  const [lit, setLit] = useState(false);
  const th = locale === 'th';
  const art = QUEST_BANNER_LAYER_SETS.hkico;
  const line = lit ? (th ? 'หอสอบเปิดไฟแล้ว' : 'The hall lights up.')
    : (th ? 'ข้ามสะพานไปยังหอสอบ' : 'Cross the bridge to the exam hall.');
  return <div className="quest" data-world="hkico" data-calm={calm || undefined}>
    <div className="quest-stage">
      <section className="quest-banner" aria-labelledby={id} data-wallpaper="hkico" data-motion-pack=""
        data-layers="true" data-scene="layers" data-beat={lit ? 'result' : 'place'}>
        <QuestBannerLayers art={art} alt={art.alt} locale={locale} calm={calm}
          trigger={{ label: th ? 'สำรวจหอสอบ' : 'Explore the exam hall', onTalk: () => setLit(value => !value) }}/>
        <div className="quest-banner-copy">
          <h2 id={id}>{compact ? (th ? 'เส้นทางสอบหลวง' : "Scholar's Road") : t.questScholarRoad}</h2>
          <p className="quest-banner-line" aria-live="polite">{line}</p>
          <span className="quest-banner-progress">{compact ? 'HKICO' : 'Scratch · Blockly · Python'}</span>
          <Link className="quest-map" to={to} data-cue="select">
            <MapIcon size={18} aria-hidden="true"/>{compact ? t.questMapShort : t.questMap}
          </Link>
        </div>
      </section>
    </div>
  </div>;
}
