// The lesson map (HKICO round 2, concept A; Owner 20 Oct 16:36: "make it clear that any step has how much quiz to do. and
// lable hardest one as Star mark"): every step of the lesson with its type and question count, the one on screen outlined
// with "question q of n", the steps done ticked and the hardest one starred with its word (never the star alone). On a
// phone the chips keep only their counts and the line under them says where the child is.
import { Check, Star } from 'lucide-react';
import './lesson-map.css';

export interface MapItem { name: string; count: number; done: boolean; reach: boolean; star: boolean }

export function LessonMap({ items, current, viewed, q, label, hardest, questions, line, onPick }: {
  items: readonly MapItem[]; current: number; viewed: number; q: number; label: string; hardest: string;
  /** "{n} questions": the count's words for a screen reader. */
  questions: (n: number) => string; line: string; onPick: (i: number) => void;
}) {
  return (
    <nav className="py-map" aria-label={label}>
      <ol>
        {items.map((item, i) => {
          const now = i === viewed;
          const body = <>
            {item.done && <Check className="py-map-icon" size={16} strokeWidth={3} aria-hidden="true"/>}
            {item.star && <Star className="py-map-icon" size={16} strokeWidth={2.4} aria-hidden="true"/>}
            <span className="py-map-name">{item.name}</span>
            {item.star && <span className="py-map-star">{hardest}</span>}
            <span className="py-map-count" aria-hidden="true">{now ? `${q}/${item.count}` : item.count}</span>
            <span className="trace-sr"> · {questions(item.count)}</span>
          </>;
          // Steps done, the current one and any the round can reach open their step; the others are only shown.
          const pick = item.done || i === current || item.reach;
          return (
            <li key={i} data-done={item.done || undefined} data-now={now || undefined} data-star={item.star || undefined}>
              {pick ? <button type="button" className="py-map-pick" data-name={item.name} data-done={item.done || undefined} aria-current={now ? 'step' : undefined} onClick={() => onPick(i)}>{body}</button>
                : <span aria-current={now ? 'step' : undefined}>{body}</span>}
            </li>
          );
        })}
      </ol>
      <p className="py-map-line">{line}</p>
    </nav>
  );
}
