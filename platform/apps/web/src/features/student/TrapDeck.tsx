// The POSN Trap deck (the Owner's idea 6, 5 Oct) on the learner's lessons page, under the practice scorecard: how many
// trap cards the learner has collected (one per passed POSN lesson with a card), and the cards themselves on request.
// The count needs only the light catalog; the cards hold lesson text and each lesson's compiled trace, so they load only
// when the learner opens the deck, through the trace player's own lazy chunk (players/trace), never in the page's chunk.
// Each card links to its lesson. States: the count with an empty note (nothing collected yet), loading, the cards, and
// an error with a retry.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Layers } from 'lucide-react';
import type { StudentCopy } from '../../i18n/student.en';
import { lessonLink, type MapLesson } from './courseMapModel';
import type { TrapDeckModule } from './players/trace';
import { trapDeck } from './trapDeckModel';

/** What the deck shows once loaded: the card component and the cards, from the trace player's chunk. */
export type LoadedDeck = { Card: TrapDeckModule['Card']; entries: Awaited<ReturnType<TrapDeckModule['load']>> };
/** Loads the cards of these slugs. The default goes through the trace player's lazy chunk. */
export type DeckLoader = (slugs: readonly string[]) => Promise<LoadedDeck>;
export const loadDeck: DeckLoader = slugs => import('./players/trace').then(async module => ({ Card: module.trapDeck.Card, entries: await module.trapDeck.load(slugs) }));

export type DeckPhase = 'closed' | 'loading' | 'ready' | 'error';
type Props = { lessons: readonly MapLesson[]; t: StudentCopy; locale: 'en' | 'th'; classId: string; learner?: string | null };

/** The section as the page shows it, for a phase; TrapDeck below keeps the phase. Exported for the tests. */
export function TrapDeckView({ lessons, t, locale, classId, learner, phase, loaded, onToggle, onRetry }: Props & {
  phase: DeckPhase; loaded: LoadedDeck | null; onToggle: () => void; onRetry: () => void;
}) {
  // Try again removes its own button (the region shows loading), so focus moves to the deck's toggle, not to the page.
  const toggle = useRef<HTMLButtonElement>(null);
  const deck = trapDeck(lessons);
  if (!deck.total) return null;
  const count = deck.collected.length; const open = phase !== 'closed';
  const Card = loaded?.Card;
  const bySlug = new Map(loaded?.entries.map(entry => [entry.slug, entry]));
  return <section className="trap-deck" aria-labelledby="trap-deck-title">
    <header>
      <h2 id="trap-deck-title"><Layers size={22} aria-hidden="true"/>{t.trapDeckTitle}</h2>
      <p className="trap-deck-note">{t.trapDeckNote}</p>
      <p className="trap-deck-count">{t.trapDeckCount(count, deck.total)}</p>
    </header>
    {!count ? <p className="trap-deck-empty">{t.trapDeckEmpty}</p> : <>
      <button ref={toggle} type="button" className="primary-button trap-deck-toggle" aria-expanded={open} aria-controls="trap-deck-cards" onClick={onToggle}>
        <Layers size={18} aria-hidden="true"/>{open ? t.trapDeckHide : t.trapDeckShow}
      </button>
      <div id="trap-deck-cards" className="trap-deck-cards" hidden={!open}>
        {phase === 'loading' && <div className="data-state" role="status"><p>{t.trapDeckLoading}</p></div>}
        {phase === 'error' && <div className="data-state" role="alert"><p>{t.trapDeckError}</p><button type="button" onClick={() => { onRetry(); toggle.current?.focus(); }}>{t.tryAgain}</button></div>}
        {phase === 'ready' && Card && <ul className="trap-deck-list">
          {deck.collected.flatMap(lesson => {
            const entry = bySlug.get(lesson.slug);
            if (!entry) return [];
            const title = lesson.title[locale] || entry.title[locale];
            return [<li key={lesson.slug}>
              <Card entry={entry} locale={locale} learner={learner} headingId={`trap-deck-${lesson.slug}`} heading={<Link data-cue="select" to={lessonLink(lesson.id, classId, lesson)}>{title}</Link>}/>
            </li>];
          })}
        </ul>}
      </div>
    </>}
  </section>;
}

/**
 * The Trap deck. Closed at first; opening it loads the collected cards once (again when the collected lessons change,
 * e.g. another class picked) and keeps them while the page is open. A failed load shows its error until Try again, or
 * until the deck is hidden: showing it again loads afresh and says so (Relief's P3, 5 Oct), never the old error.
 */
export function TrapDeck({ load = loadDeck, ...props }: Props & { load?: DeckLoader }) {
  const slugs = trapDeck(props.lessons).collected.map(lesson => lesson.slug); const key = slugs.join(' ');
  const [open, setOpen] = useState(false); const [tries, setTries] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; deck: LoadedDeck } | null>(null);
  const [failed, setFailed] = useState('');
  useEffect(() => {
    if (!open || !key || loaded?.key === key) return;
    let live = true;
    load(key.split(' ')).then(deck => { if (live) setLoaded({ key, deck }); }, () => { if (live) setFailed(key); });
    return () => { live = false; };
    // slugs are read from key; load is the page's loader for its lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, key, tries]);
  const phase: DeckPhase = !open ? 'closed' : loaded?.key === key ? 'ready' : failed === key ? 'error' : 'loading';
  return <TrapDeckView {...props} phase={phase} loaded={loaded?.key === key ? loaded.deck : null}
    onToggle={() => { setOpen(value => !value); setFailed(''); }} onRetry={() => { setFailed(''); setTries(value => value + 1); }}/>;
}
