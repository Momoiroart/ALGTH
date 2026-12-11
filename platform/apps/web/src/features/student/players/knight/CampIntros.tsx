// Lesson 1's story and first-time intros on the shared intro system (Owner #11777):
// - the opening scene of the lesson (one picture, CK 2ก), then the drag tutorial (CK 1ก: drag an icon into the strip,
//   the strip blinks in the first lesson, tapping still works);
// - the first lantern: a short cutscene, then "stand on it and light it";
// - the lesson end (CK 6ก): the camp lanterns burn and XP flies up, about 3 s, skippable.
// The pictures are renders of the same camp scene (ART-014/ART-007 renders already in the app, see harbor/provenance.json).
import { useEffect, useRef } from 'react';
import { cue, isCalm } from '@algorithmics/course-sdk';
import { FeatureIntro, useFirstTime } from '../../intro/FeatureIntro';
import campDusk from '../../harbor/assets/camp-wide-0.webp';
import campOneLit from '../../harbor/assets/camp-wide-1.webp';
import campAllLit from '../../harbor/assets/camp-wide-4.webp';
import './camp-intros.css';

type Locale = 'th' | 'en';
export const DRAG_FEATURE = 'ck.drag-program';
export const LANTERN_FEATURE = 'ck.lantern';
export const OPENING_FEATURE = 'ck.l1-opening';

// keysMoveOnly: Camp stages with no lantern (1-5, 8, 10) have no Space action, so the line never offers it (AppSheet ac909c8d).
export const campRibbonCopy: Record<Locale, { label: string; empty: string; count: (n: number) => string; keys: string; keysMoveOnly: string }> = {
  en: { label: "Kit's program", empty: 'Drag a step here', count: n => `${n} ${n === 1 ? 'step' : 'steps'}`, keys: 'Drag or tap a step · arrows and Space work too', keysMoveOnly: 'Drag or tap a step · arrow keys work too' },
  th: { label: 'โปรแกรมของคิท', empty: 'ลากคำสั่งมาวางที่นี่', count: n => `${n} คำสั่ง`, keys: 'ลากหรือแตะคำสั่ง · ใช้ปุ่มลูกศรและ Space ได้', keysMoveOnly: 'ลากหรือแตะคำสั่ง · ใช้ปุ่มลูกศรได้' },
};
/**
 * The stage keyboard line names Space only on a stage whose board has a Space action: Light (Camp), Plant (Oasis) or
 * Torch (Cave), the same keys the player maps Space to.
 */
export const campKeysLine = (locale: Locale, keys: readonly string[]) =>
  keys.some(key => key === 'light' || key === 'plant' || key === 'torch') ? campRibbonCopy[locale].keys : campRibbonCopy[locale].keysMoveOnly;

const COPY = {
  opening: {
    title: { en: 'Lesson 1 · Light the camp', th: 'บทที่ 1 · จุดไฟให้แคมป์' },
    shots: [
      { art: campDusk, caption: { en: 'Night is falling on the desert camp. The paths are lost in the dark.', th: 'ค่ำแล้วที่แคมป์กลางทะเลทราย ทางเดินหายไปในความมืด' } },
      { art: campOneLit, caption: { en: 'Kit can bring the light back, one step at a time. You tell him every step.', th: 'คิทจุดไฟคืนให้แคมป์ได้ทีละก้าว และเธอคือคนบอกทุกก้าว' } },
    ],
  },
  drag: {
    title: { en: 'New: build a program', th: 'ใหม่: สร้างโปรแกรม' },
    say: { en: 'Drag an arrow into the strip under the scene. Kit walks that step. (Tapping works too.)', th: 'ลากลูกศรไปวางในแถบใต้ฉาก แล้วคิทจะเดินตามนั้น (แตะก็ได้นะ)' },
  },
  lantern: {
    title: { en: 'New: the lantern', th: 'ใหม่: ตะเกียง' },
    shots: [
      { art: campOneLit, caption: { en: 'A lantern lights a hidden path through the fog.', th: 'ตะเกียงส่องให้เห็นทางที่ซ่อนอยู่ในหมอก' } },
    ],
    say: { en: 'Walk Kit onto the lantern, then press Light (or Space).', th: 'พาคิทไปยืนบนตะเกียง แล้วกดจุดไฟ (หรือ Space)' },
  },
  end: {
    title: { en: 'The camp is lit!', th: 'แคมป์สว่างแล้ว!' },
    line: { en: 'Your lantern on the island is lit.', th: 'ตะเกียงบนเกาะของเธอสว่างแล้ว' },
    skip: { en: 'Continue', th: 'ไปต่อ' },
  },
} as const;

/** The intros of Lesson 1, in order: the opening scene, the drag tutorial, and the first lantern from its stage on. */
export function CampIntros({ locale, stageIndex, lit, hasLantern, dragged, onDragSeen }: {
  locale: Locale; stageIndex: number; lit: boolean; hasLantern: boolean; dragged: boolean; onDragSeen: () => void;
}) {
  const opening = useFirstTime(OPENING_FEATURE);
  const drag = useFirstTime(DRAG_FEATURE);
  const openingPending = stageIndex === 0 && !opening.seen;
  return <>
    <FeatureIntro featureId={OPENING_FEATURE} locale={locale} title={COPY.opening.title} cutscene={COPY.opening.shots.slice(0, 1)} hold={stageIndex !== 0} onFinish={opening.markSeen}/>
    <FeatureIntro featureId={DRAG_FEATURE} locale={locale} title={COPY.drag.title} cutscene={COPY.opening.shots.slice(1)} hold={openingPending} onFinish={() => { drag.markSeen(); onDragSeen(); }}
      tutorial={{ target: '.stage-ribbon', say: COPY.drag.say, done: dragged, side: 'above' }}/>
    <FeatureIntro featureId={LANTERN_FEATURE} locale={locale} title={COPY.lantern.title} cutscene={COPY.lantern.shots} hold={!hasLantern || !drag.seen}
      tutorial={{ target: '.kit-move-key[data-key=light]', say: COPY.lantern.say, done: lit, side: 'above' }}/>
  </>;
}

/** The lesson-end scene: the lit camp, XP flying to the top bar, then the page as it was. About 3 s; calm shows it still. */
export function CampLessonEnd({ locale, points, onDone }: { locale: Locale; points?: number; onDone: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const done = useRef(onDone); done.current = onDone;
  useEffect(() => {
    cue('levelUp');
    button.current?.focus({ preventScroll: true });
    const calm = isCalm();
    const timer = calm ? undefined : setTimeout(() => done.current(), 3200);
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') done.current(); };
    window.addEventListener('keydown', onKey);
    return () => { clearTimeout(timer); window.removeEventListener('keydown', onKey); };
  }, []);
  return <div className="ck-lesson-end" role="dialog" aria-modal="true" aria-labelledby="ck-lesson-end-title" data-calm={isCalm() ? '' : undefined}>
    <img src={campAllLit} alt="" className="ck-lesson-end-art" draggable={false}/>
    <div className="ck-lesson-end-card">
      <h2 id="ck-lesson-end-title">{COPY.end.title[locale]}</h2>
      <p>{COPY.end.line[locale]}</p>
      {points ? <p className="ck-lesson-end-xp" aria-label={`+${points} XP`}><span aria-hidden="true">+{points} XP</span></p> : null}
      <button ref={button} type="button" className="ck-btn ck-btn-big" onClick={() => done.current()}>{COPY.end.skip[locale]}</button>
    </div>
  </div>;
}
