// The Owner 19 Oct (P1, TEAM_CHAT 22:37-22:41): the scene acts out each stepped line of a replay, not only the code and the
// boxes. A DOM layer over the scene (the 3D meadow or the flat Lite panel alike) shows what the line that just ran did, held
// until the next step: the boxes it changed, a condition's ✓/✗, the loop's round, what it printed. Built only from the
// recorded steps; the scene stays aria-hidden (the runner announces the lines).
import { fill } from '../trace-core.ts';
import type { PyCopy } from '../pysteps/copy.ts';
import type { PyRunnerStep } from '../pysteps/types.ts';
import './sceneBeat.css';

export interface Beat {
  changes: { name: string; value: string }[];
  /** A condition line (if/elif/while): ok = the trace went into its block. */
  test?: { ok: boolean; code: string };
  /** The innermost loop round the line belongs to: n of the loop's rounds this run. */
  round?: { n: number; of: number };
  /** What the line put on the screen (its lines joined by ↵; '' = an empty line). */
  printed?: string;
}

const indent = (text: string) => text.length - text.trimStart().length;
const LOOP = /^\s*(while|for)\b/;
const TEST = /^\s*(if|elif|while)\b/;
const MAX_PRINTED = 40;

/** The runs of one loop line: its hits (steps on the loop line) and the last step inside it; done = the trace left the loop. */
function runsOf(steps: readonly PyRunnerStep[], loop: number, bodyEnd: number) {
  const runs: { hits: number[]; last: number; done: boolean }[] = [];
  let run: (typeof runs)[number] | null = null;
  let frame: number | undefined;
  steps.forEach((step, s) => {
    if (run && step.frame !== frame) return; // a call made from the loop body: still inside the round
    if (run && step.line > loop && step.line <= bodyEnd) { run.last = s; return; }
    if (step.line === loop) {
      if (!run) { run = { hits: [], last: s, done: false }; runs.push(run); frame = step.frame; }
      run.hits.push(s); run.last = s; return;
    }
    if (run) { run.done = true; run = null; }
  });
  return runs;
}

/** The round of the innermost loop whose run holds step i. The loop line runs once more than the rounds (its last check is
 * False), unless the loop was left by a break or the trace stopped inside it. */
function loopRound(lines: readonly string[], steps: readonly PyRunnerStep[], i: number): Beat['round'] {
  let best: { start: number; n: number; of: number } | undefined;
  lines.forEach((text, k) => {
    if (!LOOP.test(text)) return;
    // shortcut: a comment indented less than the body ends it early; good enough for lesson and child programs
    let bodyEnd = lines.length;
    for (let j = k + 1; j < lines.length; j++) if (lines[j]!.trim() && indent(lines[j]!) <= indent(text)) { bodyEnd = j; break; }
    for (const run of runsOf(steps, k + 1, bodyEnd)) {
      if (i < run.hits[0]! || i > run.last || (best && best.start > run.hits[0]!)) continue;
      const of = run.hits.length - (run.done && run.last === run.hits.at(-1) ? 1 : 0);
      const n = Math.min(of, run.hits.filter(hit => hit <= i).length);
      best = { start: run.hits[0]!, n, of };
    }
  });
  return best && best.n > 0 ? { n: best.n, of: best.of } : undefined;
}

/** What steps[at - 1].line (the line that just ran, taking the program from steps[at - 1] to steps[at]) did. */
export function sceneBeat(code: string, steps: readonly PyRunnerStep[], at: number): Beat {
  const lines = code.replace(/\n$/, '').split('\n');
  const now = steps[at], ran = steps[at - 1];
  if (!now || !ran) return { changes: [] };
  const beat: Beat = { changes: Object.entries(now.vars).filter(([name, value]) => ran.vars[name] !== value).map(([name, value]) => ({ name, value })) };
  const text = lines[ran.line - 1] ?? '';
  // An assignment that leaves its box as it was (p = p * k with k = 1) still acts: its box shows the same value (Relief P3).
  const target = /^\s*([A-Za-z_]\w*)\s*(?:\*\*|\/\/|[-+*/%])?=(?!=)/.exec(text)?.[1];
  if (!beat.changes.length && target && target in now.vars) beat.changes = [{ name: target, value: now.vars[target]! }];
  if (TEST.test(text)) {
    // True when the next line of the same call is in its own block (below it, deeper, with no else/elif or other line at its
    // indent in between); False when it skips past it, goes back up (a while) or the run ends.
    const next = steps.slice(at).find(step => step.frame === ran.frame);
    const inBlock = !!next && next.line > ran.line && lines.slice(ran.line, next.line).every(each => !each.trim() || indent(each) > indent(text));
    beat.test = { ok: inBlock, code: text.trim().replace(/^(if|elif|while)\s+/, '').replace(/:\s*$/, '') };
  }
  if (now.out.length > ran.out.length && now.out.startsWith(ran.out)) {
    const added = now.out.slice(ran.out.length);
    const shown = (added.endsWith('\n') ? added.slice(0, -1) : added).split('\n').join(' ↵ ');
    beat.printed = shown.length > MAX_PRINTED ? `${shown.slice(0, MAX_PRINTED - 1)}…` : shown;
  }
  beat.round = loopRound(lines, steps, at - 1);
  return beat;
}

const MAX_DOTS = 12;

export function SceneBeat({ code, steps, at, t }: { code: string; steps: readonly PyRunnerStep[]; at: number; t: PyCopy }) {
  const { changes, test, round, printed } = sceneBeat(code, steps, at);
  if (!changes.length && !test && !round && printed === undefined) return null;
  // Keys carry the step, so each new beat lands again (motion); the round marker lands only when its round changes.
  return (
    <div className="scene-beat" aria-hidden="true">
      <div className="beat-in">
        {round && <p className="beat-round" key={`r${round.n}-${round.of}`}><strong>{fill(t.round, { n: round.n })}</strong>
          {round.of <= MAX_DOTS ? <span>{Array.from({ length: round.of }, (_, k) => <i key={k} data-on={k < round.n || undefined} data-new={k === round.n - 1 || undefined}/>)}</span>
            : <span translate="no" lang="en">{round.n}/{round.of}</span>}</p>}
        {printed !== undefined && <p className="beat-print" key={`p${at}`}><span translate="no" lang="en" dir="ltr">{printed || t.logPrintedEmpty}</span></p>}
        <div className="beat-row">
          {test && <p className="beat-test" key={`t${at}`} data-ok={test.ok}><b>{test.ok ? '✓' : '✗'}</b><code translate="no" lang="en" dir="ltr">{test.code}</code><span translate="no" lang="en">{test.ok ? 'True' : 'False'}</span></p>}
          {changes.slice(0, 3).map(each => <p className="beat-var" key={`v${at}-${each.name}`}><code translate="no" lang="en" dir="ltr">{each.name} = {each.value}</code></p>)}
        </div>
      </div>
    </div>
  );
}
