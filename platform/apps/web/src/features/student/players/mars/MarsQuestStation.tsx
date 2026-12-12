import { useState } from 'react';
import type { MarsQuestPreview } from './marsQuestPreview';
import './marsQuestStation.css';

/** Insert immediately after QuestBannerLayers. The existing Talk button owns every input. */
export function MarsQuestStation({ preview, locale }: { preview: MarsQuestPreview; locale: string }) {
  const [failed, setFailed] = useState<string>();
  if (failed === preview.image) return null;
  return <div className="mars-quest-station">
    <div key={preview.slug} className="mars-quest-site">
      <img src={preview.image} alt={preview.name[locale === 'th' ? 'th' : 'en']}
        width={240} height={260} draggable={false} onError={() => setFailed(preview.image)}/>
      {preview.lights.map(([x, y], index) =>
        <span key={index} aria-hidden="true" style={{
          left: `${x / 240 * 100}%`, top: `${y / 260 * 100}%`, animationDelay: `${index * 240}ms`,
        }}/>)}
    </div>
  </div>;
}
