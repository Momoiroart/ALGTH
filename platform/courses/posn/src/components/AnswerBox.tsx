// The answer box: the only thing that is marked, like the real paper.
import { useState, type RefObject } from 'react';
import { Send } from 'lucide-react';
import { fill, lines } from '../trace-core.ts';
import { Prose } from './Prose.tsx';
import { pointsText, type Ctx } from './shared.ts';

export function AnswerBox({ ctx, answer, answerRef, notice, error, saving, changed, onAnswer, onHandIn, onChoosePrediction }: {
  ctx: Ctx; answer: string; answerRef: RefObject<HTMLTextAreaElement | null>; notice: '' | 'empty' | 'predict'; error: string;
  saving: boolean; changed: boolean; onAnswer: (value: string) => void; onHandIn: (skipNudge?: boolean) => void; onChoosePrediction: () => void;
}) {
  const { id, t, lesson } = ctx; const [spaces, setSpaces] = useState(false);
  const read = lines(answer, lesson.spacing).map(line => line.replace(/ /g, '·')).join('↵\n');
  return (
    <section className="trace-answer" aria-labelledby={`${id}-answer-title`}>
      <h3 id={`${id}-answer-title`}>{t.answerTitle}</h3>
      <label htmlFor={`${id}-answer`}>{t.answerLabel}</label>
      <p id={`${id}-answer-help`} className="trace-help">{t.answerHelp}</p>
      <textarea id={`${id}-answer`} ref={answerRef} value={answer} rows={3} maxLength={2000} translate="no" spellCheck={false}
        autoCapitalize="off" autoComplete="off" autoCorrect="off" inputMode={lesson.answerInput === 'numeric' ? 'numeric' : 'text'}
        aria-describedby={`${id}-answer-help ${id}-notice`} aria-invalid={notice === 'empty' ? true : undefined}
        onChange={event => onAnswer(event.target.value)}/>
      <p id={`${id}-notice`} role="alert" className="trace-error">{notice === 'empty' ? t.writeFirst : ''}</p>
      <div className="trace-row trace-answer-tools">
        <label className="trace-check"><input type="checkbox" checked={spaces} onChange={event => setSpaces(event.target.checked)}/>{t.showSpaces}</label>
        <details className="trace-marking">
          <summary>{fill(t.markSummary, { points: pointsText(t, lesson.points) })}</summary>
          <p className="trace-help"><Prose text={fill(lesson.spacing === 'exact' ? t.markSchemeExact : t.markScheme, { points: pointsText(t, lesson.points) })}/></p>
        </details>
      </div>
      {spaces && <p className="trace-preview">{t.checkerReads} <code translate="no" lang="en" dir="ltr">{read || t.emptyAnswer}</code></p>}
      <div className="trace-row">
        <button type="button" className="trace-btn" data-primary="" aria-disabled={saving || undefined} onClick={() => onHandIn()}>
          <Send size={18} aria-hidden="true"/>{saving ? t.handingIn : t.handIn}
        </button>
        {changed && <span className="trace-chip">{t.changedSince}</span>}
      </div>
      {notice === 'predict' && (
        <div className="trace-nudge" role="group" aria-labelledby={`${id}-nudge`}>
          <p id={`${id}-nudge`} role="alert">{t.nudge}</p>
          <div className="trace-row">
            <button type="button" className="trace-btn" onClick={onChoosePrediction}>{t.nudgeChoose}</button>
            <button type="button" className="trace-btn" onClick={() => onHandIn(true)}>{t.nudgeSkip}</button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="trace-error">{error}</p>}
    </section>
  );
}
