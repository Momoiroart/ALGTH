// HKICO E4: the light 2.5D Stage pane wrapper (outline §4 item 4, Q6 ข). It composes painted layers and CSS-only
// particles inside the Stage area only; it never renders WebGL, never loads during an active test-taking surface on its
// own, and never touches questions, keys or scoring. Full WebGL stays on the route-map/cutscene page, not in the test.
// Lite, reduced motion and no-WebGL all degrade to the same still layers.
import type { ReactNode } from 'react';
import './stage25d.css';

export type StageParticles = 'none' | 'lanterns' | 'leaves' | 'dust';
export interface StageLayer { src: string; /** 0 = furthest, larger numbers sit nearer and move a little more. */ depth: number; alt?: string }

export interface Stage25DProps {
  layers?: readonly StageLayer[];
  particles?: StageParticles;
  locale?: 'en' | 'th';
  /** The gate name over the still (already localised by the caller). */
  title?: string;
  className?: string;
  children?: ReactNode;
}

const PARTICLE_COUNT: Record<Exclude<StageParticles, 'none'>, number> = { lanterns: 7, leaves: 9, dust: 12 };

export function Stage25D({ layers = [], particles = 'none', locale = 'th', title, className = '', children }: Stage25DProps) {
  return (
    <div className={`stage25d stage25d-${particles} ${className}`.trim()} data-testid="stage25d" data-particles={particles} data-locale={locale}>
      <div className="stage25d-layers" aria-hidden="true">
        {layers.map((layer, index) => (
          <img key={`${layer.src}-${index}`} className={`stage25d-layer stage25d-depth-${Math.min(3, Math.max(0, layer.depth))}`}
            src={layer.src} alt="" loading="lazy" decoding="async" />
        ))}
      </div>
      {particles !== 'none' && (
        <div className="stage25d-particles" aria-hidden="true">
          {Array.from({ length: PARTICLE_COUNT[particles] }, (_, index) => (
            <span key={index} className={`stage25d-particle stage25d-${particles}-${(index % 4) + 1}`} />
          ))}
        </div>
      )}
      {title && <p className="stage25d-title">{title}</p>}
      {children && <div className="stage25d-content">{children}</div>}
    </div>
  );
}
