// M4 (Owner 21:21, card 7: "HKICO blocks you can watch run"): what the Blockly stage and the Not yet tray read from a Run's
// steps. The program is its text lines (programLines); a step's line is the block about to run.
import { sceneBeat } from '../components/SceneBeat.tsx';
import { fill, shownValue } from '../trace-core.ts';
import type { PyRunnerStep } from '../pysteps/types.ts';
import type { Locale } from '../types.ts';

const IF = /^\s*if\s/;
/** A block's line as the child reads it: an if without its trailing "do". */
const blockSays = (text: string) => text.trim().replace(/\s+do$/, '');
const printed = (out: string) => out.split('\n').length - 1;

/** The gate: the latest if the replay has passed (open: its blocks ran), else the program's first if, waiting. */
export function gateAt(code: string, steps: readonly PyRunnerStep[], at: number): { cond: string; open?: boolean } | null {
  const lines = code.split('\n');
  for (let s = Math.min(at, steps.length - 1); s > 0; s--) {
    const text = lines[steps[s - 1]!.line - 1] ?? '';
    const test = IF.test(text) ? sceneBeat(code, steps, s).test : undefined;
    if (test) return { cond: blockSays(text).replace(/^if\s+/, ''), open: test.ok };
  }
  const first = lines.find(text => IF.test(text));
  return first ? { cond: blockSays(first).replace(/^if\s+/, '') } : null;
}

const words: Record<Locale, { test: string; print: string; is: string }> = {
  en: { test: '{block} was false', print: '{block} showed {got}', is: '{name} is {value}' },
  th: { test: '{block} เป็นเท็จ', print: '{block} แสดง {got}', is: '{name} คือ {value}' },
};

/** The block to look at when the screen's line `first` (1-based) is not the goal's: the last if that was false after the
 * line before it showed (it skipped the blocks that would show it), else the block that showed the wrong line. Its sentence
 * names the boxes the block reads, as they were when it ran. */
export function notYetBlock(code: string, steps: readonly PyRunnerStep[], first: number, locale: Locale): { line: number; sentence: string } | null {
  const lines = code.split('\n'); const w = words[locale];
  const say = (s: number, sentence: string, got = '') => {
    const step = steps[s]!; const text = blockSays(lines[step.line - 1] ?? '');
    const tokens = new Set(text.split(/[^\p{L}\p{N}_]+/u));
    const boxes = Object.entries(step.vars).filter(([name]) => tokens.has(name)).map(([name, value]) => fill(w.is, { name, value: shownValue(value) }));
    return { line: step.line, sentence: `${fill(sentence, { block: text, got })}${boxes.length ? `: ${boxes.join(', ')}` : ''}` };
  };
  const shown = steps.findIndex(step => printed(step.out) >= first);
  for (let s = (shown > 0 ? shown : steps.length) - 1; s > 0 && printed(steps[s - 1]!.out) >= first - 1; s--) {
    const text = lines[steps[s - 1]!.line - 1] ?? '';
    if (IF.test(text) && sceneBeat(code, steps, s).test?.ok === false) return say(s - 1, w.test);
  }
  return shown > 0 ? say(shown - 1, w.print, steps[shown]!.out.split('\n')[first - 1]) : null;
}
