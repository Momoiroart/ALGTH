// The trap card (lesson idea 6): two tiles, the trap (its printed line, then what happens there) and the rule. Each tile
// is named by an icon and a word, never by colour alone. Shown after a pass in Explain, and in the learner's Trap deck.
import { useContext, type ReactNode } from 'react';
import { ShieldCheck, TriangleAlert } from 'lucide-react';
import { boxed } from '../box.ts';
import { traceCopy } from '../copy.ts';
import type { PyStepsLesson } from '../pysteps/types.ts';
import { answerFacts } from '../sets.ts';
import { fill, lessonLines } from '../trace-core.ts';
import { trapCard, type TrapCard } from '../trapCard.ts';
import type { CompiledTrace, Copy, Locale, TraceLesson } from '../types.ts';
import { keepMai } from './HintBody.tsx';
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

/**
 * One card of the review deck ("before a test", card 8): what the deck page needs to show a passed lesson's Remember and
 * Watch out cards outside the player. A Python or block lesson's trap may have no line number.
 */
export interface TrapDeckEntry { slug: string; title: Copy; recap: Copy; card: Omit<TrapCard, 'line'> & { line: number | null }; words: RegExp | null }

/**
 * The deck's cards for these lesson slugs, in that order. A trace lesson loads its own trace (its lazy chunk), then its
 * card, and Remember is its big idea; a Python or block step lesson (card 8, the Owner 27 Oct: the whole course) has its
 * Remember and trap in its text. A slug with no shipped lesson or no card is left out. Rejects when a trace cannot be
 * loaded (the deck shows its error).
 */
export async function loadTrapDeck(slugs: readonly string[], lessons: readonly TraceLesson[], steps: readonly PyStepsLesson[] = []): Promise<TrapDeckEntry[]> {
  const entries = await Promise.all(slugs.map(async (slug): Promise<TrapDeckEntry | null> => {
    const step = steps.find(lesson => lesson.id === slug);
    if (step) return { slug, title: step.title, recap: step.recap, card: step.trap, words: null };
    const lesson = lessons.find(each => each.id === slug);
    if (!lesson) return null;
    const trace: CompiledTrace = await lesson.trace();
    const card = trapCard(lesson, trace);
    if (!card) return null;
    const shown = boxed(lesson, trace);
    // The big idea as the review shows it, with the run's own answer facts (sets.ts) filled in.
    const facts = answerFacts(lesson, trace); const big = lesson.recap.bigIdea;
    return { slug, title: lesson.title, recap: { en: fill(big.en, facts), th: fill(big.th, facts) }, card, words: lessonWords(shown.lesson, shown.trace, lessonLines(shown.lesson)) };
  }));
  return entries.filter((entry): entry is TrapDeckEntry => entry !== null);
}

/**
 * A deck card: its heading (the app's link to the lesson), then the lesson review's numbered Remember and Watch out cards,
 * with the lesson's own code words for English prose. `learner` fills a {learner} slot as the player does (empty: the
 * pronoun-free sentence).
 */
export function TrapDeckCard({ entry, locale, learner, heading, headingId }: { entry: TrapDeckEntry; locale: Locale; learner?: string | null; heading: ReactNode; headingId: string }) {
  const t = traceCopy[locale];
  return (
    <ProseContext.Provider value={{ locale, words: entry.words, learner: cleanName(learner) }}>
      <article className="review-deck-card" aria-labelledby={headingId} lang={locale}>
        <h3 id={headingId}>{heading}</h3>
        <div className="review-cards">
          <div className="review-card" data-kind="remember"><h4>{t.recapTitle}</h4><p><Prose text={keepMai(entry.recap[locale])}/></p></div>
          <div className="review-card trace-trap" data-kind="trap"><h4>{t.watchOutTitle}</h4><TrapTiles card={entry.card}/></div>
        </div>
      </article>
    </ProseContext.Provider>
  );
}
