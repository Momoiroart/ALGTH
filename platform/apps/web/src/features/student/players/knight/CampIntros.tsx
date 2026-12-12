// Lesson 1's story and first-time intros on the shared intro system (Owner #11777):
// - the opening scene of the lesson (one picture, CK 2ก), then the drag tutorial (CK 1ก: drag an icon into the strip,
//   the strip blinks in the first lesson, tapping still works);
// - the first lantern: a short cutscene, then "stand on it and light it";
// The pictures are renders of the same camp scene (ART-014/ART-007 renders already in the app, see harbor/provenance.json).
import { FeatureIntro, useFirstTime } from '../../intro/FeatureIntro';
import campDusk from '../../harbor/assets/camp-wide-0.webp';
import campOneLit from '../../harbor/assets/camp-wide-1.webp';
import rock from './art/rock.webp';
import flag from './art/flag.webp';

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
    say: { en: 'Stand on the lantern. Drag Light to the strip, tap it or press Space.', th: 'ยืนบนตะเกียง ลากปุ่มจุดไฟลงแถบ แตะปุ่มหรือกด Space ก็ได้' },
  },
  left: {
    title: { en: 'Turn back', th: 'กลับทิศกันเถอะ' },
    shots: [{ art: flag, fit: 'contain', caption: { en: 'The flag is behind Kit this time.', th: 'คราวนี้ธงอยู่ข้างหลังคิท' } }],
    say: { en: 'Drag Left to the strip or tap it. Watch Kit turn.', th: 'ลากลูกศรซ้ายลงแถบหรือแตะ แล้วดูคิทหันกลับ' },
  },
  up: {
    title: { en: 'Climb the trail', th: 'ขึ้นทางลาด' },
    shots: [{ art: flag, fit: 'contain', caption: { en: 'A path leads up to the flag. Where can Kit turn?', th: 'ทางขึ้นไปหาธงอยู่ตรงไหน ลองมองหาจุดเลี้ยวสิ' } }],
    say: { en: 'Walk right to the bend. Drag Up to the strip or tap it.', th: 'ไปทางขวาจนถึงทางเลี้ยว แล้วลากลูกศรขึ้นไปวางในแถบหรือแตะ' },
  },
  down: {
    title: { en: 'A way around', th: 'อ้อมก้อนหิน' },
    shots: [{ art: rock, fit: 'contain', caption: { en: 'Kit can walk around a rock on the row below.', th: 'คิทเดินอ้อมก้อนหินทางแถวล่างได้' } }],
    say: { en: 'Find a free tile below Kit. Drag Down to the strip or tap it.', th: 'มองหาทางเดินใต้เท้าคิท แล้วลากลูกศรลงไปวางในแถบหรือแตะ' },
  },
} as const;

/** The intros of Lesson 1, in order: the opening scene, the drag tutorial, and the first lantern from its stage on. */
export function CampIntros({ locale, stageIndex, lit, hasLantern, dragged, moved, onDragSeen }: {
  locale: Locale; stageIndex: number; lit: boolean; hasLantern: boolean; dragged: boolean; moved?: string; onDragSeen: () => void;
}) {
  const opening = useFirstTime(OPENING_FEATURE);
  const drag = useFirstTime(DRAG_FEATURE);
  const openingPending = stageIndex === 0 && !opening.seen;
  const direction = ([undefined, 'left', 'up', 'down'] as const)[stageIndex];
  return <>
    <FeatureIntro featureId={OPENING_FEATURE} locale={locale} title={COPY.opening.title} cutscene={COPY.opening.shots.slice(0, 1)} hold={stageIndex !== 0} onFinish={opening.markSeen}/>
    <FeatureIntro featureId={DRAG_FEATURE} locale={locale} title={COPY.drag.title} cutscene={COPY.opening.shots.slice(1)} hold={openingPending} onFinish={() => { drag.markSeen(); onDragSeen(); }}
      tutorial={{ target: '.stage-ribbon', say: COPY.drag.say, done: dragged, side: 'above' }}/>
    {direction && drag.seen && <FeatureIntro key={direction} featureId={`ck.move-${direction}`} locale={locale}
      title={COPY[direction].title} cutscene={COPY[direction].shots}
      tutorial={{ target: `.ck .kit-move-key[data-key="${direction}"]`, say: COPY[direction].say, done: moved === direction }}/>}
    <FeatureIntro featureId={LANTERN_FEATURE} locale={locale} title={COPY.lantern.title} cutscene={COPY.lantern.shots} hold={!hasLantern || !drag.seen}
      tutorial={{ target: '.kit-move-key[data-key=light]', say: COPY.lantern.say, done: lit }}/>
  </>;
}
