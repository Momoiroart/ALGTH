// The tools a child opens when needed (audit 9 Oct, P1-1): Jump to a far round, Crack the pattern, Scratch paper and Hints
// share one tray, one open at a time, so the lesson shows only the code, the game, the table, Predict and the answer.
// Every tool stays mounted (hidden when closed), so what a child typed or opened in it is kept when it closes.
// The deck (the Owner, 10 Oct 06:43: a switching deck like CodeMonkey's Console | Hints, never over the game or the
// table): tabs for the result, the hints and the tools beside the game and the table; one tab is always open.
import type { ReactNode } from 'react';
import { ChartColumnIncreasing, ClipboardCheck, Lightbulb, NotebookPen, Rocket } from 'lucide-react';
import { cue } from '@algorithmics/course-sdk';

export type ToolKey = 'result' | 'jump' | 'crack' | 'scratch' | 'hints';
export interface Tool { key: ToolKey; label: string; content: ReactNode }
const icons = { result: ClipboardCheck, jump: Rocket, crack: ChartColumnIncreasing, scratch: NotebookPen, hints: Lightbulb } as const;

interface TrayProps { id: string; title: string; open: ToolKey | null; onOpen: (tool: ToolKey | null) => void; tools: Tool[] }

/** The tool buttons; `labelled` names the group when it stands alone (a wide page), not inside the labelled tray. */
export function ToolsBar({ id, title, open, onOpen, tools, labelled = false }: TrayProps & { labelled?: boolean }) {
  return (
    <div className="trace-tools-bar" role={labelled ? 'group' : undefined} aria-label={labelled ? title : undefined}>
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
  );
}

export function ToolPanels({ id, open, tools }: Pick<TrayProps, 'id' | 'open' | 'tools'>) {
  return <>{tools.map(({ key, content }) => <div key={key} id={`${id}-tool-${key}`} className="trace-tool-panel" hidden={open !== key}>{content}</div>)}</>;
}

export function ToolsTray(props: TrayProps) {
  return (
    <section className="trace-tools" aria-label={props.title} data-open={props.open ?? undefined}>
      <ToolsBar {...props}/>
      <ToolPanels {...props}/>
    </section>
  );
}
