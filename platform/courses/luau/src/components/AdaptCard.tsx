// Lesson idea 7, "Try a change": the lesson's adapt challenge, in the guide pane's own flow (it scrolls, so the one-screen
// layout keeps its rows). The player decides when it shows (lib/adapt adaptOpen) and when it is done; the card only draws.
// The learner keeps the code in the editor: nothing here replaces it (no lesson defines adapt.starter, and none is offered).
// The hint opens inline. "Done" is a word beside the tick, never colour alone, and stays; the player's own hidden status
// announces it once, so this line is not a live region.
import type { Adapt, Language } from '../types';
import { playgroundCopy } from '../copy';
import { LearnerText } from './LearnerText';

export interface AdaptCardProps {
  adapt: Adapt; lessonId: string; locale: Language;
  /** The learner's display name, already cleaned; Thai text addresses the learner by it only in a {learner} slot. */
  learner: string;
  hintOpen: boolean; onToggleHint: () => void; done: boolean;
}
export function AdaptCard({ adapt, lessonId, locale, learner, hintOpen, onToggleHint, done }: AdaptCardProps) {
  const t = playgroundCopy[locale]; const say = (text: string) => <LearnerText text={text} name={learner}/>;
  const heading = `adapt-${lessonId}`; const hint = `adapt-hint-${lessonId}`;
  return <section className="luau-adapt" aria-labelledby={heading}><h2 id={heading}>{t.adapt}</h2><p>{say(adapt.goal[locale])}</p>{done&&<p className="luau-adapt-done"><span aria-hidden="true">✓</span><span><b>{t.adaptDone}</b> {say(adapt.success[locale])}</span></p>}<p className="luau-adapt-keep">{t.adaptKeep}</p><button type="button" aria-expanded={hintOpen} aria-controls={hint} onClick={onToggleHint}>{hintOpen?t.adaptHintHide:t.adaptHintShow}</button><p id={hint} hidden={!hintOpen}>{say(adapt.hint[locale])}</p></section>;
}
