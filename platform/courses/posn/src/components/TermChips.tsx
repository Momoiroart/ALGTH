// The review's term chips (M6): each term the review's English uses, as one Thai and English pair from terms.ts. The
// pair reads the same in both languages, Thai first, so a learner sees the word the test may use either way.
import { useContext } from 'react';
import { traceCopy } from '../copy.ts';
import { termsIn } from '../terms.ts';
import { ProseContext } from './Prose.tsx';

export function TermChips({ texts, id }: { texts: readonly string[]; id: string }) {
  const { locale } = useContext(ProseContext);
  const terms = termsIn(texts);
  if (!terms.length) return null;
  return (
    <div className="review-card review-terms" data-kind="terms">
      <h3 id={`${id}-terms`}>{traceCopy[locale].termsTitle}</h3>
      <ul aria-labelledby={`${id}-terms`}>
        {/* The pair is the point, so neither half is machine-translated (and the language checks skip it, as they skip code). */}
        {terms.map(term => <li key={term.en}><span lang="th" translate="no">{term.th}</span><span aria-hidden="true"> · </span><span lang="en" translate="no">{term.en}</span></li>)}
      </ul>
    </div>
  );
}
