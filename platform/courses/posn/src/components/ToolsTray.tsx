// The tools a child opens when needed (audit 9 Oct, P1-1): Jump to a far round, Crack the pattern, Scratch paper and Hints
// share one tray, one open at a time, so the lesson shows only the code, the game, the table, Predict and the answer.
// Every tool stays mounted (hidden when closed), so what a child typed or opened in it is kept when it closes.
import type { ReactNode } from 'react';
import { ChartColumnIncreasing, Lightbulb, NotebookPen, Rocket } from 'lucide-react';
import { cue } from '@algorithmics/course-sdk';

export type ToolKey = 'jump' | 'crack' | 'scratch' | 'hints';
const icons = { jump: Rocket, crack: ChartColumnIncreasing, scratch: NotebookPen, hints: Lightbulb } as const;

export function ToolsTray({ id, title, open, onOpen, tools }: {
  id: string; title: string; open: ToolKey | null; onOpen: (tool: ToolKey | null) => void;
  tools: { key: ToolKey; label: string; content: ReactNode }[];
}) {
  return (
    <section className="trace-tools" aria-label={title} data-open={open ?? undefined}>
      <div className="trace-tools-bar">
        {tools.map(({ key, label }) => {
          const Icon = icons[key];
          return (
            <button key={key} type="button" className="trace-btn trace-tool" aria-expanded={open === key} aria-controls={`${id}-tool-${key}`}
              onClick={() => { cue('tap'); onOpen(open === key ? null : key); }}>
              <Icon size={18} aria-hidden="true"/>{label}
            </button>
          );
        })}
      </div>
      {tools.map(({ key, content }) => <div key={key} id={`${id}-tool-${key}`} className="trace-tool-panel" hidden={open !== key}>{content}</div>)}
    </section>
  );
}
