// The win celebration inside the win card (GridPlayer and PlanPlayer, Worlds 1-2): the stars this run earned pop in one
// by one, a short badge line follows, and a small confetti burst leaves the card and is gone after BURST_MS. The player
// already plays cue('win'); this adds one celebratory cue for the badge. Calm (data-motion=calm, reduced motion or Lite)
// shows the stars and the badge still, with no confetti and no star motion. Nothing here takes focus or pointer input,
// so the card's buttons keep the focus the player gives them.
import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Star } from 'lucide-react';
import { cue, isCalm } from '@algorithmics/course-sdk';
import lantern from './art/lantern.webp';
import { winCopy } from './copy';
import './celebration.css';

/** How many confetti pieces one burst throws (a fixed, small number), and how long the burst lives on the page. */
export const CONFETTI_PIECES = 14;
export const BURST_MS = 1400;
/** When the badge cue sounds: after the last star has landed. */
const STAR_STEP_MS = 120;
const STAR_START_MS = 150;

const TONES = ['primary', 'star', 'fits', 'look'] as const;
/** A fixed fan of pieces (no randomness, so every win and every test looks the same): an angle round the card's centre,
 *  a distance, a spin and a small delay each. */
const PIECES = Array.from({ length: CONFETTI_PIECES }, (_, i) => {
  const angle = (i / CONFETTI_PIECES) * Math.PI * 2 + 0.3;
  const reach = 110 + (i % 3) * 30;
  return {
    dx: Math.round(Math.cos(angle) * reach * 1.4),
    dy: Math.round(Math.sin(angle) * reach * 0.8 - 40),
    rot: ((i * 67) % 360) - 180,
    delay: (i % 4) * 30,
    tone: TONES[i % TONES.length],
    shape: i % 3 === 0 ? 'dot' : 'bar',
  };
});

/** Calm wins: the app's calm switch, the device asking for less motion, or Lite. */
export function celebrationCalm(): boolean {
  if (isCalm()) return true;
  if (typeof document !== 'undefined' && document.documentElement?.hasAttribute('data-lite')) return true;
  const media = (globalThis as { matchMedia?: (query: string) => { matches: boolean } }).matchMedia;
  return typeof media === 'function' && media('(prefers-reduced-motion: reduce)').matches;
}

export function WinCelebration({ stars, locale, lamp = true }: { lamp?: boolean; stars: number; locale: 'en' | 'th' }) {
  const count = Math.max(1, Math.min(3, Math.round(stars)));
  const t = winCopy[locale];
  const [calm] = useState(celebrationCalm);
  const [burst, setBurst] = useState(!calm);
  useEffect(() => {
    const sound = setTimeout(() => cue('levelUp'), calm ? 0 : STAR_START_MS + count * STAR_STEP_MS);
    const end = setTimeout(() => setBurst(false), BURST_MS);
    return () => { clearTimeout(sound); clearTimeout(end); };
  }, [calm, count]);

  return <div className="ck-win" data-calm={calm ? '' : undefined}>
    <p className="ck-win-stars" role="img" aria-label={t.starsLabel(count)}>
      {lamp && <span className="ck-win-lamp" aria-hidden="true"><img src={lantern} alt="" /></span>}
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="ck-win-star" style={{ '--i': i } as CSSProperties}><Star aria-hidden strokeWidth={2.25} fill="currentColor" /></span>
      ))}
    </p>
    <p className="ck-win-badge" style={{ '--n': count } as CSSProperties}>{t.badge(count)}</p>
    {burst && <div className="ck-confetti" aria-hidden="true">
      {PIECES.map((p, i) => (
        <span key={i} className="ck-confetti-piece" data-tone={p.tone} data-shape={p.shape}
          style={{ '--dx': `${p.dx}px`, '--dy': `${p.dy}px`, '--rot': `${p.rot}deg`, '--delay': `${p.delay}ms` } as CSSProperties} />
      ))}
    </div>}
  </div>;
}
