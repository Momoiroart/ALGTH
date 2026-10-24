// D2: the evidence after a Run (or a visible case at Check): what the screen should show next to what the child's program
// showed, compared the way the server judges (public.normalize_step_answer: CRLF -> LF, final newlines dropped, spaces
// kept), and one sentence a child can act on (TH/EN in pysteps/copy.ts `ev`).
import { fill } from '../trace-core.ts';
import type { PyCopy } from '../pysteps/copy.ts';

export interface Evidence {
  want: readonly string[]; got: readonly string[];
  /** The first screen line (1-based) that differs; null when the screen matches. */
  first: number | null;
  sentence: string;
}
/** How the program ended: crashed (on a code line when known) or ran too long; null when it finished. */
export type RunEnd = { crash: true; line: number | null } | { timeout: true } | null;

const lines = (text: string) => { const plain = text.replace(/\r\n/g, '\n').replace(/\n+$/, ''); return plain === '' ? [] : plain.split('\n'); };
/** A line as the sentence says it: an empty line in words, spaces at either end as · (they matter to the check). */
const say = (line: string, t: PyCopy) => (line === '' ? t.ev.empty : line.replace(/^ +| +$/g, spaces => '·'.repeat(spaces.length)));

export function evidence(expected: readonly string[], out: string, end: RunEnd, t: PyCopy): Evidence {
  const want = lines(expected.join('\n')); const got = lines(out);
  let first: number | null = null;
  for (let n = 0; n < Math.max(want.length, got.length); n++) if (want[n] !== got[n]) { first = n + 1; break; }
  const ev = t.ev;
  let sentence: string;
  if (end && 'timeout' in end) sentence = t.timeout;
  else if (first === null) sentence = end ? ev.matchCrash : ev.match;
  else if (first > want.length) sentence = fill(ev.extra, { k: want.length, n: first, got: say(got[first - 1]!, t) });
  else if (first <= got.length) sentence = fill(ev.wrong, { n: first, want: say(want[first - 1]!, t), got: say(got[first - 1]!, t) });
  else if (end) sentence = end.line ? fill(ev.crash, { c: end.line, n: first }) : fill(ev.crashPlain, { n: first });
  else sentence = fill(ev.missing, { n: first, want: say(want[first - 1]!, t) });
  return { want, got, first, sentence };
}
