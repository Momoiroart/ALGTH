import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import island from '../../chart/assets/sea-map-r1/island-knight.webp';
import { celebrationCalm } from './WinCelebration';
import './camp-intros.css';

const stories: Record<string, { th: string; en: string }> = {
  'ck-l1': { th: 'เธอพาคิทเปิดทางลับในแคมป์ได้แล้ว', en: 'You helped Kit light the hidden trails.' },
  'ck-l2': { th: 'เมล็ดที่เธอปลูกทำให้โอเอซิสเขียวอีกครั้ง', en: 'Your seeds brought the oasis back to life.' },
  'ck-l3': { th: 'คิทออกจากถ้ำได้ด้วยแสงของเธอ', en: 'Your light guided Kit out of the cave.' },
  'ck-l4': { th: 'เธอเรียงคำสั่งให้คิทสร้างสะพานได้แล้ว', en: 'Your plan turned crates into bridges.' },
  'ck-l5': { th: 'เธอเปิดทางผ่านภูเขาให้คิทได้แล้ว', en: 'You opened the mountain pass for Kit.' },
  'ck-l6': { th: 'เธอพาคิทข้ามเส้นทางน้ำแข็งได้แล้ว', en: 'You found a way across the ice.' },
  'ck-l7': { th: 'เธอเก็บกุญแจเปิดประตูปราสาทได้แล้ว', en: 'You found the keys and opened the castle gates.' },
  'ck-l8': { th: 'เตาผิงของมังกรน้อยอุ่นแล้ว ฝีมือเธอเลย', en: 'You lit the little dragon’s hearth!' },
};

// PlayerProps returns only cleanRetry. Mirror the confirmed level meter from this lesson, never
// the catalogue reward. No meter (practice, stale completion or repeat) means no XP effect.
function awardedMeter(page: Element) {
  const fill = page.querySelector<HTMLElement>('.lesson-celebration[data-kind="award"] .lesson-celebration-bar > span');
  if (!fill) return;
  const from = fill.style.getPropertyValue('--from');
  const to = fill.style.getPropertyValue('--to');
  if (!from || !to) return;
  return { style: { '--from': from, '--to': to } as CSSProperties, levelUp: fill.hasAttribute('data-level-up') };
}

export function KnightLessonEnd({ slug, locale, onDone }: {
  slug: string; locale: 'th' | 'en'; onDone: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [calm] = useState(celebrationCalm);
  const [meter, setMeter] = useState<ReturnType<typeof awardedMeter>>();
  const done = useRef(onDone);
  done.current = onDone;

  useLayoutEffect(() => {
    const scene = dialog.current!;
    const page = scene.closest('.lesson-page');
    const award = page && awardedMeter(page);
    if (page && !award) { done.current(); return; }
    if (award) setMeter(award);
    if (typeof scene.showModal === 'function') scene.showModal();
    else scene.setAttribute('open', '');
    const timer = window.setTimeout(() => done.current(), 2700);
    return () => {
      window.clearTimeout(timer);
      scene.close?.();
      const next = page?.querySelector<HTMLElement>('.v2-module h2') ??
        page?.querySelector<HTMLElement>('.lesson-celebration-actions a, a.kit-next') ??
        scene.previousElementSibling?.querySelector<HTMLElement>('.ck-after button:enabled');
      next?.focus();
    };
  }, []);

  return <dialog ref={dialog} className="ck-lesson-end" lang={locale} aria-labelledby="ck-lesson-end-title"
    data-calm={calm || undefined} onCancel={onDone}>
    {meter && <div className="ck-isle-meter" style={meter.style} aria-hidden="true">
      <b>XP</b><span><i data-level-up={meter.levelUp || undefined} /></span>
    </div>}
    <div className="ck-isle" aria-hidden="true">
      <img src={island} width="512" height="512" alt="" draggable={false} />
      <span className="ck-beacon" />
    </div>
    {meter && !calm && <div className="ck-xp-flight" aria-hidden="true">
      {[-1, .65, -.5, 1, 0].map((arc, i) =>
        <i key={arc} style={{ '--arc': arc, '--i': i } as CSSProperties}/>)}
    </div>}
    <div className="ck-isle-caption">
      <h2 id="ck-lesson-end-title">{locale === 'th' ? 'ตะเกียงบนเกาะสว่างแล้ว!' : 'Your island lantern is lit!'}</h2>
      <p>{stories[slug][locale]}</p>
      <button type="button" className="ck-btn ck-btn-big" onClick={onDone}>{locale === 'th' ? 'ข้าม' : 'Skip'}</button>
    </div>
  </dialog>;
}
