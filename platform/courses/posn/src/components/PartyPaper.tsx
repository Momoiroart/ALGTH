// Party paper on Right! (R2, the Owner 23 Oct "the effect and achivement is approve"): 36 pieces fall once across the screen,
// visual only. Remount it (a new key) for each new right answer; calm, Lite and reduced motion show none.
import type { CSSProperties } from 'react';
import './PartyPaper.css';

const COLOURS = ['#e8a33d', '#663bc4', '#1f7a4d', '#e2557a', '#2d8fd5'];

export function PartyPaper() {
  return (
    <div className="party-paper" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        // A fixed spread (no Math.random): the same fall each time, and the same render in tests.
        <i key={i} style={{ '--c': COLOURS[i % 5], left: `${(i * 37) % 100}%`, animationDelay: `${(i * 53) % 600}ms` } as CSSProperties}/>
      ))}
    </div>
  );
}
