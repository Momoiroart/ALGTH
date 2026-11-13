// Trace kit (P1 trace zone): the code with line numbers and the line that runs now, and the variable watch.
// The current line is marked by a soft fill, a pointer and aria-current, never by a coloured side stripe.
// Every word comes in as a prop; the kit holds no copy.
import { useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import './kit-base.css';
import './trace.css';

export interface CodeLinesProps {
  /** The code block's name ("Program"). */
  label: string;
  lines: readonly string[];
  /** 1-based number of the line that runs now. */
  current?: number;
  /** Words a screen reader adds to the current line ("runs now"). */
  currentWord?: string;
  /** 1-based number of the line where the program stopped with an error. */
  errorLine?: number;
  /** Words a screen reader adds to the error line ("error here"). */
  errorWord?: string;
}
export interface LineTrack { line?: number; from: number }
/** How many lines away the last running line was. Kept until the line changes again, so a re-render never restarts the
 *  slide; the first running line (nothing ran before) does not slide. */
export function trackLine(track: LineTrack, current?: number): LineTrack {
  if (track.line === current) return track;
  return { line: current, from: track.line === undefined || current === undefined ? 0 : track.line - current };
}

/** JetBrains Mono, sticky line numbers, the running line in a soft amethyst band. Long lines scroll inside the block.
 *  The band and its pointer slide from the line that ran before (200 ms), so the eye follows the jump; calm: they jump. */
export function CodeLines({ label, lines, current, currentWord, errorLine, errorWord }: CodeLinesProps) {
  const track = useRef<LineTrack>({ line: current, from: 0 });
  track.current = trackLine(track.current, current);
  const from = track.current.from;
  return <figure className="kit-code" aria-label={label}>
    <ol className="kit-code-lines">
      {lines.map((line, index) => {
        const now = current === index + 1;
        const slide = now && from !== 0 ? { '--kit-from': from } as CSSProperties : undefined;
        const error = errorLine === index + 1;
        return <li className="kit-code-line" data-line={index + 1} data-now={now ? '' : undefined} data-error={error ? '' : undefined} aria-current={now ? 'step' : undefined} style={slide} key={index}>
          <span className="kit-code-no" aria-hidden="true">{index + 1}</span>
          <code className="kit-code-text">{line || ' '}</code>
          {now && currentWord && <span className="kit-sr">{currentWord}</span>}
          {error && errorWord && <span className="kit-sr">{errorWord}</span>}
        </li>;
      })}
    </ol>
  </figure>;
}

export interface WatchedVariable { name: string; value: ReactNode; changed?: boolean }
export interface VariableWatchProps {
  /** "Variables". */
  title: ReactNode;
  vars: readonly WatchedVariable[];
  /** Shown when nothing has a value yet ("No variables yet"). */
  empty: ReactNode;
  /** Words a screen reader adds to a value that just changed ("changed"). */
  changedWord?: string;
}
/** Name = value rows; a value that just changed pops once and keeps a soft fill until the next step. */
export function VariableWatch({ title, vars, empty, changedWord }: VariableWatchProps) {
  return <section className="kit-watch" aria-label={typeof title === 'string' ? title : undefined}>
    <p className="kit-watch-title">{title}</p>
    {vars.length === 0
      ? <p className="kit-watch-empty">{empty}</p>
      : <dl className="kit-watch-list">
          {vars.map(item => <div className="kit-watch-row" data-changed={item.changed ? '' : undefined} key={item.name}>
            <dt className="kit-watch-name">{item.name}</dt>
            <dd className="kit-watch-value">{item.value}{item.changed && changedWord && <span className="kit-sr">{changedWord}</span>}</dd>
          </div>)}
        </dl>}
  </section>;
}
