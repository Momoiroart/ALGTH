// "A thought worth keeping": the lesson's notebook entry (saved by the host with save_notebook).
import { Prose } from './Prose.tsx';
import type { Ctx } from './shared.ts';

export function Notebook({ ctx, note, onNote }: { ctx: Ctx; note: string; onNote: (value: string) => void }) {
  const { id, t, lesson, locale } = ctx;
  return (
    <div className="trace-notebook">
      <label htmlFor={`${id}-note`}>{t.noteTitle}</label>
      <p id={`${id}-note-help`} className="trace-help"><Prose text={lesson.notePrompt[locale]}/></p>
      <textarea id={`${id}-note`} value={note} rows={3} maxLength={2000} aria-describedby={`${id}-note-help`} onChange={event => onNote(event.target.value)}/>
    </div>
  );
}
