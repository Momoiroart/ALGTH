// The tools a child opens when needed (audit 9 Oct, P1-1): Jump to a far round, Crack the pattern, Scratch paper and Hints
// share one tray, one open at a time, so the lesson shows only the code, the game, the table, Predict and the answer.
// Every tool stays mounted (hidden when closed), so what a child typed or opened in it is kept when it closes.
// The deck (the Owner, 10 Oct 06:43: a switching deck like CodeMonkey's Console | Hints, never over the game or the
// table): tabs for the result, the hints and the tools beside the game and the table; one tab is always open.
import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { ChartColumnIncreasing, ClipboardCheck, Lightbulb, NotebookPen, Rocket, ScrollText, X } from 'lucide-react';
import { cue } from '@algorithmics/course-sdk';

export type ToolKey = 'result' | 'run' | 'jump' | 'crack' | 'scratch' | 'hints';
export interface Tool { key: ToolKey; label: string; content: ReactNode }
const icons = { result: ClipboardCheck, run: ScrollText, jump: Rocket, crack: ChartColumnIncreasing, scratch: NotebookPen, hints: Lightbulb } as const;

/** A phone's bottom sheet (brief 3.1): the open panel gets Close, and Esc closes it with focus back on its tab. */
interface Sheet { closeLabel: string; onClose: () => void }
interface TrayProps { id: string; title: string; open: ToolKey | null; onOpen: (tool: ToolKey | null) => void; tools: Tool[]; sheet?: Sheet }

/**
 * The tabs (brief 3.8, check 32): a tablist with one tab stop, the arrow keys (and Home, End) move and open, the open tab
 * is aria-selected. `labelled` names the list when it stands alone, not inside the labelled tray.
 */
export function ToolsBar({ id, title, open, onOpen, tools, labelled = false }: TrayProps & { labelled?: boolean }) {
  const refs = useRef(new Map<ToolKey, HTMLButtonElement | null>());
  const stop = open && tools.some(tool => tool.key === open) ? open : tools[0]?.key;
  // The sliding pill under the open tab (motion plan §3, shell kit): the tabs share the bar equally, so its place is an index.
  const at = tools.findIndex(tool => tool.key === open);
  const move = (event: KeyboardEvent, at: number) => {
    const to = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? (at + 1) % tools.length
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? (at - 1 + tools.length) % tools.length
      : event.key === 'Home' ? 0 : event.key === 'End' ? tools.length - 1 : -1;
    if (to < 0) return;
    event.preventDefault(); cue('tab'); onOpen(tools[to].key); refs.current.get(tools[to].key)?.focus();
  };
  return (
    <div className="trace-tools-bar" role="tablist" aria-label={labelled ? title : undefined} aria-orientation="horizontal"
      data-pill={at >= 0 || undefined} style={{ ['--tabs' as string]: tools.length, ['--at' as string]: Math.max(0, at) }}>
      {tools.map(({ key, label }, at) => {
        const Icon = icons[key];
        return (
          <button key={key} ref={node => { refs.current.set(key, node); }} type="button" role="tab" id={`${id}-tab-${key}`} className="trace-btn trace-tool"
            aria-selected={open === key} aria-controls={`${id}-tool-${key}`} tabIndex={key === stop ? 0 : -1} data-tour-tab={key}
            onClick={() => { cue('tab'); onOpen(key); }} onKeyDown={event => move(event, at)}>
            <Icon size={18} aria-hidden="true"/><span className="trace-tool-label">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ToolPanels({ id, open, tools, sheet }: Pick<TrayProps, 'id' | 'open' | 'tools' | 'sheet'>) {
  const close = () => { sheet?.onClose(); if (open) document.getElementById(`${id}-tab-${open}`)?.focus(); };
  return <>{tools.map(({ key, content }) => (
    <div key={key} id={`${id}-tool-${key}`} className="trace-tool-panel" role="tabpanel" aria-labelledby={`${id}-tab-${key}`} tabIndex={0} hidden={open !== key}
      onKeyDown={sheet ? event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } } : undefined}>
      {sheet && <button type="button" className="trace-btn trace-sheet-close" onClick={close}><X size={18} aria-hidden="true"/>{sheet.closeLabel}</button>}
      {content}
    </div>
  ))}</>;
}

export function ToolsTray(props: TrayProps) {
  return (
    <section className="trace-tools" aria-label={props.title} data-open={props.open ?? undefined} data-sheet={props.sheet ? '' : undefined} data-tour="tools">
      <ToolsBar {...props}/>
      <ToolPanels {...props}/>
    </section>
  );
}
