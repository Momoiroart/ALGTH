// Student text with a {learner} slot: the learner's display name is plain text (user data, never HTML) in
// a translate="no" span; without a name the sentence is written without it. See course-sdk learner.ts.
// `max` is the longest name shown (default NAME_MAX); the Home heading passes Infinity and wraps instead.
import { learnerPieces } from '@algorithmics/course-sdk';

export function LearnerText({ text, name, max }: { text: string; name?: string | null; max?: number }) {
  return <>{learnerPieces(text, name, max).map((piece, i) => (piece.name ? <span key={i} className="learner-name" translate="no">{piece.text}</span> : piece.text))}</>;
}
