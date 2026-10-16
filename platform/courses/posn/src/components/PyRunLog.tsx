// The run log beside a Python replay (E3, TEAM_CHAT 02:08): one row per line that ran, with what that line did to the boxes
// ("gift = 8"), what it put on the screen, and a call into a function or the return from one (a child's own Run says which
// call runs each line: frame and depth from the tracer). The last row is the line that stopped with the error, or the note
// that the replay was cut. Built only from the recorded steps, so it says what Python did; nothing here runs Python.
// (The written-test "Run my answers" log is components/RunLog.tsx; this one is for the Python course only.)
import { useEffect, useRef } from 'react';
import { fill } from '../trace-core.ts';
import type { PyCopy } from '../pysteps/copy.ts';
import type { PyRunnerStep } from '../pysteps/types.ts';

/** One part of a row: code (a box and its value, a call) is shown as code, the rest as words. */
export interface LogPart { text: string; code?: true }
/** step: the runner step this row jumps to (the state before its line runs); kind error/note: the end of a stopped or cut run. */
export interface LogRow { step: number; line: number; code: string; parts: LogPart[]; kind?: 'error' | 'note' }

const MAX_PRINTED = 80;
type Frame = { frame: number | undefined; callLine: number; vars: Readonly<Record<string, string>> };

function printed(before: string, after: string, t: PyCopy): LogPart[] {
  if (after.length <= before.length || !after.startsWith(before)) return [];
  const added = after.slice(before.length);
  const lines = (added.endsWith('\n') ? added.slice(0, -1) : added).split('\n');
  if (lines.length === 1 && lines[0] === '') return [{ text: t.logPrintedEmpty }];
  const text = lines.join(' ↵ ');
  return [{ text: fill(t.logPrinted, { text: text.length > MAX_PRINTED ? `${text.slice(0, MAX_PRINTED - 1)}…` : text }) }];
}

function changed(before: Readonly<Record<string, string>>, after: Readonly<Record<string, string>>, t: PyCopy): LogPart[] {
  const parts: LogPart[] = Object.entries(after).filter(([name, value]) => before[name] !== value).map(([name, value]) => ({ text: `${name} = ${value}`, code: true }));
  for (const name of Object.keys(before)) if (!(name in after)) parts.push({ text: fill(t.logGone, { name }) });
  return parts;
}

/** The function a line belongs to: the nearest def/class above it with less indent ('lambda' when there is none). */
function functionAt(lines: readonly string[], line: number): string {
  const indent = (text: string) => text.length - text.trimStart().length;
  let limit = indent(lines[line - 1] ?? '');
  for (let i = line - 2; i >= 0; i--) {
    const text = lines[i]!;
    if (!text.trim() || indent(text) >= limit) continue;
    const def = /^\s*(?:async\s+)?(?:def|class)\s+(\w+)/.exec(text);
    if (def) return def[1]!;
    limit = indent(text);
  }
  return 'lambda';
}

/**
 * The rows of a run: row i says what steps[i].line did (steps[i] → steps[i + 1]). A step in a new call (a frame not seen yet)
 * enters it ("enters f(n=3)", the boxes it starts with); a step back in an open call returns to it ("returns to line 4"),
 * with that call's boxes compared to how it left them. Steps without frame info (the recorded lesson programs) are one call.
 */
export function runLog(steps: readonly PyRunnerStep[], code: string, error: { line: number | null; text: string; detail?: string; out?: string } | undefined, t: PyCopy, cut = false): LogRow[] {
  const lines = code.replace(/\n$/, '').split('\n');
  const text = (line: number) => (lines[line - 1] ?? '').trim();
  const rows: LogRow[] = [];
  const first = steps[0];
  if (!first) return rows;
  const stack: Frame[] = [{ frame: first.frame, callLine: 0, vars: first.vars }];
  for (let i = 0; i + 1 < steps.length; i++) {
    const now = steps[i]!, next = steps[i + 1]!;
    const parts: LogPart[] = [];
    const top = stack.at(-1)!;
    if (next.frame === undefined || next.frame === top.frame) parts.push(...changed(now.vars, next.vars, t));
    else {
      top.vars = now.vars;
      const open = stack.findIndex(each => each.frame === next.frame);
      if (open >= 0) {
        // back in an open call: it resumes after the line that made the call
        parts.push({ text: fill(t.logReturns, { n: stack[open + 1]!.callLine }) }, ...changed(stack[open]!.vars, next.vars, t));
        stack.length = open + 1;
      } else {
        // a new call; calls that ended between the two lines (f(1) + f(2)) are closed first
        const depth = Math.max(1, (next.depth ?? stack.length + 1) - 1);
        let callLine = now.line;
        if (stack.length > depth) {
          callLine = stack[depth]!.callLine;
          parts.push({ text: fill(t.logReturns, { n: callLine }) });
          stack.length = depth;
        }
        const args = Object.entries(next.vars).map(([name, value]) => `${name}=${value}`).join(', ');
        parts.push({ text: fill(t.logEnters, { call: `${functionAt(lines, next.line)}(${args})` }) });
        stack.push({ frame: next.frame, callLine, vars: next.vars });
      }
    }
    parts.push(...printed(now.out, next.out, t));
    rows.push({ step: i, line: now.line, code: text(now.line), parts });
  }
  const last = steps.length - 1;
  if (error) {
    const line = error.line ?? steps[last]!.line;
    // Python's own error line (the plain-words sentence is right under the screen); the sentence when there is no traceback
    const said = error.detail?.trim().split('\n').at(-1)?.trim();
    rows.push({ step: last, line, code: text(line), parts: [...printed(steps[last]!.out, error.out ?? steps[last]!.out, t), said ? { text: said, code: true } : { text: error.text }], kind: 'error' });
  } else if (cut) rows.push({ step: last, line: steps[last]!.line, code: text(steps[last]!.line), parts: [{ text: t.traceCut }], kind: 'note' });
  return rows;
}

/** The log itself: a list of buttons (one tab stop, arrow keys move between rows), the current runner step marked; Enter or a
 * click on a row moves the replay to it. It scrolls on its own and is not a live region (the runner's status line speaks). */
export function PyRunLog({ rows, at, t, onJump }: { rows: readonly LogRow[]; at: number; t: PyCopy; onJump: (step: number) => void }) {
  const list = useRef<HTMLOListElement>(null);
  const current = rows.findIndex(row => row.step === at);
  const stop = current >= 0 ? current : rows.length - 1;
  useEffect(() => {
    // keep the current row in view inside the log only (scrollIntoView would also scroll the page during auto-play)
    const box = list.current, row = box?.children?.[current] as HTMLElement | undefined;
    if (!box || !row) return;
    if (row.offsetTop < box.scrollTop) box.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = row.offsetTop + row.offsetHeight - box.clientHeight;
  }, [current]);
  if (!rows.length) return null;
  const move = (to: number) => list.current?.children?.[Math.max(0, Math.min(rows.length - 1, to))]?.querySelector('button')?.focus();
  return (
    <div className="py-log"><h4>{t.logTitle}</h4>
      <ol ref={list} role="log" aria-live="off" aria-label={t.logTitle}>
        {rows.map((row, k) => (
          <li key={k} data-kind={row.kind}>
            <button type="button" tabIndex={k === stop ? 0 : -1} aria-current={k === current ? 'step' : undefined} onClick={() => onJump(row.step)} onKeyDown={event => {
              const to = event.key === 'ArrowDown' ? k + 1 : event.key === 'ArrowUp' ? k - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? rows.length - 1 : null;
              if (to === null) return;
              event.preventDefault(); event.stopPropagation(); move(to);
            }}>
              <span className="py-log-line">{fill(t.logLine, { n: row.line })}</span>
              {row.code && <code translate="no" lang="en" dir="ltr">{row.code}</code>}
              {row.parts.map((part, j) => part.code
                ? <code key={j} className="py-log-part" translate="no" lang="en" dir="ltr">{part.text}</code>
                : <span key={j} className="py-log-part">{part.text}</span>)}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
