// The trap card (lesson idea 6): two tiles, the trap (its printed line, then what happens there) and the rule. Each tile
// is named by an icon and a word, never by colour alone. Shown after a pass in Explain, and in the learner's Trap deck.
import { useContext, type ReactNode } from 'react';
import { ShieldCheck, TriangleAlert } from 'lucide-react';
import { boxed } from '../box.ts';
import { traceCopy } from '../copy.ts';
import { fill, lessonLines } from '../trace-core.ts';
import { trapCard, type TrapCard } from '../trapCard.ts';
import type { CompiledTrace, Copy, Locale, TraceLesson } from '../types.ts';
import { Boxed, cleanName, lessonWords, Prose, ProseContext } from './Prose.tsx';

/** The two tiles. Reads the language from ProseContext, so the card's code and prose follow the page around it. */
export function TrapTiles({ card }: { card: Omit<TrapCard, 'line'> & { line: number | null } }) {
  const { locale } = useContext(ProseContext); const t = traceCopy[locale];
  return (
    <div className="trace-trap-tiles">
      <div className="trace-trap-tile" data-kind="trap">
        <h4><TriangleAlert size={20} aria-hidden="true"/>{t.trapLabel}</h4>
        <p className="trace-trap-line">
          {card.line !== null && <span>{fill(t.trapLine, { n: card.line })}</span>}
          <code translate="no" lang="en" dir="ltr"><Boxed text={card.code} locale={locale}/></code>
        </p>
        <p><Prose text={card.trap[locale]}/></p>
      </div>
      <div className="trace-trap-tile" data-kind="rule">
        <h4><ShieldCheck size={20} aria-hidden="true"/>{t.trapRuleLabel}</h4>
        <p><Prose text={card.rule[locale]}/></p>
      </div>
    </div>
  );
}

/** One card of the Trap deck: what the deck page needs to show it outside the player. */
export interface TrapDeckEntry { slug: string; title: Copy; card: TrapCard; words: RegExp | null }

/**
 * The deck's cards for these lesson slugs, in that order: each lesson's own trace (its lazy chunk), then its card. A
 * slug with no shipped lesson or no card is left out. Rejects when a trace cannot be loaded (the deck shows its error).
 */
export async function loadTrapDeck(slugs: readonly string[], lessons: readonly TraceLesson[]): Promise<TrapDeckEntry[]> {
  const found = slugs.flatMap(slug => lessons.filter(lesson => lesson.id === slug).slice(0, 1));
  const entries = await Promise.all(found.map(async (lesson): Promise<TrapDeckEntry | null> => {
    const trace: CompiledTrace = await lesson.trace();
    const card = trapCard(lesson, trace);
    if (!card) return null;
    const shown = boxed(lesson, trace);
    return { slug: lesson.id, title: lesson.title, card, words: lessonWords(shown.lesson, shown.trace, lessonLines(shown.lesson)) };
  }));
  return entries.filter((entry): entry is TrapDeckEntry => entry !== null);
}

/**
 * A deck card: its heading (the app's link to the lesson) and the two tiles, with the lesson's own code words for English
 * prose. `learner` fills a {learner} slot as the player does (empty: the pronoun-free sentence).
 */
export function TrapDeckCard({ entry, locale, learner, heading, headingId }: { entry: TrapDeckEntry; locale: Locale; learner?: string | null; heading: ReactNode; headingId: string }) {
  return (
    <ProseContext.Provider value={{ locale, words: entry.words, learner: cleanName(learner) }}>
      <article className="trace-trap" aria-labelledby={headingId} lang={locale}>
        <h3 id={headingId}>{heading}</h3>
        <TrapTiles card={entry.card}/>
      </article>
    </ProseContext.Provider>
  );
}
