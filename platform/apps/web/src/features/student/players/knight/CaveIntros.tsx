import { FeatureIntro } from '../../intro/FeatureIntro';

type Locale = 'th' | 'en';
export const TORCH_FEATURE = 'ck.torch';

export const CRAB_STILLS = { idle: import.meta.env.BASE_URL + 'ck8-kit/cave/crab-idle.webp', torch: import.meta.env.BASE_URL + 'ck8-kit/cave/crab-torch.webp' };

const COPY = {
  title: { en: 'New: the torch', th: 'ใหม่: คบเพลิง' },
  shots: [
    { art: CRAB_STILLS.idle, fit: 'contain' as const, caption: { en: 'A cave crab blocks the path. Kit cannot walk past it.', th: 'ปูถ้ำขวางทางอยู่ คิทเดินผ่านไม่ได้' } },
    { art: CRAB_STILLS.torch, fit: 'contain' as const, caption: { en: 'Crabs do not like the light. Raise the torch next to it and it backs away.', th: 'ปูไม่ชอบแสงไฟ ยกคบเพลิงข้าง ๆ แล้วมันจะถอยออกไป' } },
  ],
  strip: {
    en: 'Stand next to the crab. Drag Torch to the program strip, tap it or press Space.',
    th: 'ยืนข้างปู แล้วลากคบเพลิงลงแถบคำสั่ง แตะคบเพลิงหรือกด Space ก็ได้',
  },
  board: {
    en: 'Stand next to the crab. Drag Torch onto the board, tap it or press Space.',
    th: 'ยืนข้างปู แล้วลากคบเพลิงลงกระดาน แตะคบเพลิงหรือกด Space ก็ได้',
  },
} as const;

/** Teach at first encounter, including a resumed game. Keep the drop strip clear of the coach. */
export function CaveIntros({ locale, scared, ribbon }: { locale: Locale; scared: boolean; ribbon: boolean }) {
  if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return null;
  return <FeatureIntro featureId={TORCH_FEATURE} locale={locale} title={COPY.title} cutscene={COPY.shots}
    tutorial={{ target: ribbon ? '.stage-ribbon' : '.kit-move-key[data-key=torch]',
      say: ribbon ? COPY.strip : COPY.board, done: scared, side: 'above' }}/>;
}
