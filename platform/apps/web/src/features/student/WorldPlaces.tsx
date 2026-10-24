// My World's places (the Owner's idea 2, 5 Oct): the three places of the Luau world with what the learner's XP has
// done for each. Unlocked ones say so; the next one shows the XP still to go and a bar from the place before it; the
// later ones say the XP they open at. Each state is a word with its icon, never colour alone; the bar is decoration
// (aria-hidden) beside the words that say the same.
import type { CSSProperties } from 'react';
import { CheckCircle2, Flower2, Lock, Telescope, Trees, type LucideIcon } from 'lucide-react';
import type { UpgradeId } from '@algorithmics/luau/world';
import type { StudentCopy } from '../../i18n/student.en';
import { worldPlaces } from './worldGrowth';

export const placeIcon: Record<UpgradeId, LucideIcon> = { garden: Trees, pond: Flower2, lookout: Telescope };

export function WorldPlaces({ xp, t, locale }: { xp: number; t: StudentCopy; locale: 'en' | 'th' }) {
  const places = worldPlaces(xp);
  const allOpen = places.every(place => place.state === 'unlocked');
  return <section className="world-places" aria-labelledby="world-places-title">
    <header><h2 id="world-places-title">{t.worldPlaces}</h2><p className="world-xp">{allOpen ? `${t.worldXp(xp)} · ${t.worldAllOpen}` : t.worldXp(xp)}</p></header>
    <ol>{places.map(place => {
      const Icon = placeIcon[place.id];
      return <li key={place.id} className="world-place" data-state={place.state}>
        <span className="world-place-icon" aria-hidden="true"><Icon size={26}/></span>
        <div>
          <h3>{place.name[locale]}</h3>
          <p>{place.description[locale]}</p>
          {place.state === 'unlocked' && <p className="world-place-state"><CheckCircle2 size={18} aria-hidden="true"/>{t.placeUnlocked}</p>}
          {place.state === 'next' && <>
            <p className="world-place-state">{t.placeToGo(place.toGo)}</p>
            <span className="world-place-bar" aria-hidden="true"><span style={{ '--progress': String(place.progress) } as CSSProperties}/></span>
          </>}
          {place.state === 'later' && <p className="world-place-state"><Lock size={16} aria-hidden="true"/>{t.placeAt(place.xp)}</p>}
        </div>
      </li>;
    })}</ol>
  </section>;
}
