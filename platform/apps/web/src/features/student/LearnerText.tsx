// Student text with a {learner} slot: the learner's display name is plain text (user data, never HTML) in
// a translate="no" span; without a name the sentence is written without it. See course-sdk learner.ts.
import { learnerPieces } from '@algorithmics/course-sdk';

export function LearnerText({ text, name }: { text: string; name?: string | null }) {
  return <>{learnerPieces(text, name).map((piece, i) => (piece.name ? <span key={i} className="learner-name" translate="no">{piece.text}</span> : piece.text))}</>;
}
