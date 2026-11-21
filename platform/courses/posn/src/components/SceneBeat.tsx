// The Owner 19 Oct (P1, TEAM_CHAT 22:37-22:41): the scene acts out each stepped line of a replay, not only the code and the
// boxes. A DOM layer over the scene (the 3D meadow or the flat Lite panel alike) shows what the line that just ran did, held
// until the next step: the boxes it changed, a condition's ✓/✗, the loop's round, what it printed. Built only from the
// recorded steps; the scene stays aria-hidden (the runner announces the lines).
import { fill, shownValue } from '../trace-core.ts';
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

/** An if/elif/while line's condition and the statement after its colon ('' = a block follows); a # comment is dropped. */
function header(text: string) {
  const body = text.trim().replace(/^(if|elif|while)\s+/, '');
  let depth = 0, quote = '';
  for (let k = 0; k < body.length; k++) {
    const c = body[k]!;
    if (quote) { if (c === '\\') k++; else if (c === quote) quote = ''; }
    else if (c === '"' || c === "'") quote = c;
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (c === '#') break;
    else if (c === ':' && !depth && body[k + 1] !== '=') return { cond: body.slice(0, k).trim(), rest: body.slice(k + 1).replace(/#.*$/, '').trim() };
  }
  return { cond: body.replace(/#.*$/, '').replace(/:\s*$/, '').trim(), rest: '' };
}

/** The runs of one loop line: its hits (steps on the loop line) and the last step inside it; done = the trace left the loop. */
function runsOf(steps: readonly PyRunnerStep[], loop: number, bodyEnd: number) {
  const runs: { hits: number[]; last: number; done: boolean }[] = [];
  let run: (typeof runs)[number] | null = null;
  let frame: number | undefined, depth = 0;
  steps.forEach((step, s) => {
    if (run && step.frame !== frame) {
      if ((step.depth ?? 0) > depth) return; // a call made from the loop body: still inside the round
      run.done = true; run = null; // the loop's call returned (or another call runs): its run ends
    }
    if (run && step.line > loop && step.line <= bodyEnd) { run.last = s; return; }
    if (step.line === loop) {
      if (!run) { run = { hits: [], last: s, done: false }; runs.push(run); frame = step.frame; depth = step.depth ?? 0; }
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
  // The boxes are per call: compare with the last step of the same call (a return shows the caller's z = add(...) as z only).
  let before: PyRunnerStep | undefined;
  for (let s = at - 1; s >= 0 && !before; s--) if (steps[s]!.frame === now.frame) before = steps[s];
  const beat: Beat = { changes: Object.entries(now.vars).filter(([name, value]) => before?.vars[name] !== value).map(([name, value]) => ({ name, value: shownValue(value) })) };
  const text = lines[ran.line - 1] ?? '';
  // An assignment that leaves its box as it was (p = p * k with k = 1) still acts: its box shows the same value (Relief P3).
  const target = /^\s*([A-Za-z_]\w*)\s*(?:\*\*|\/\/|[-+*/%])?=(?!=)/.exec(text)?.[1];
  if (!beat.changes.length && target && now.frame === ran.frame && target in now.vars) beat.changes = [{ name: target, value: shownValue(now.vars[target]!) }];
  // A def or class line makes a name the runtime does not list (only plain values are boxes): it still acts, as the
  // recorded runner shows it (Relief 14:56 #3).
  const defined = /^\s*(def|class)\s+([A-Za-z_]\w*)/.exec(text);
  if (!beat.changes.length && defined && now.frame === ran.frame) beat.changes = [{ name: defined[2]!, value: `${defined[1] === 'def' ? 'function' : 'class'} ${defined[2]}` }];
  if (TEST.test(text)) {
    // True when the next line of the same call is in its own block (below it, deeper, with no else/elif or other line at its
    // indent in between); False when it skips past it, goes back up (a while) or the run ends.
    const next = steps.slice(at).find(step => step.frame === ran.frame);
    const { cond, rest } = header(text);
    let ok: boolean | undefined;
    if (!rest) ok = !!next && next.line > ran.line && lines.slice(ran.line, next.line).every(each => !each.trim() || indent(each) > indent(text));
    // One line `while c: stmt`: the trace comes back to the line after each round. `if c: stmt` leaves no line of its own:
    // True when its statement left a mark (a box of this call or the screen); shortcut: a mark-free statement (pass, break)
    // or a condition that prints gives no chip, read the statement's kind if lessons need it.
    else if (/^\s*while\b/.test(text)) ok = next?.line === ran.line;
    else if (next ? next.out.length > ran.out.length || Object.entries(next.vars).some(([name, value]) => ran.vars[name] !== value) : now.out.length > ran.out.length) ok = true;
    if (ok !== undefined) beat.test = { ok, code: cond };
  }
  if (now.out.length > ran.out.length && now.out.startsWith(ran.out)) {
    const added = now.out.slice(ran.out.length);
    const shown = (added.endsWith('\n') ? added.slice(0, -1) : added).split('\n').join(' ↵ ');
    beat.printed = shown.length > MAX_PRINTED ? `${shown.slice(0, MAX_PRINTED - 1)}…` : shown;
  }
  beat.round = loopRound(lines, steps, at - 1);
  return beat;
}

/** The cast's move for the line that just ran (the Owner 20 Oct P1: the characters act every step, not only the chips). */
/** round: the loop round the line belongs to (any kind), so each new round pops its slime once (Relief 06:28 P2 4). */
// var: name and value are what the slime holds up on its sign. error: the box the last line changed before it stopped, if any.
export type ActorBeat = ({ kind: 'var'; name: string; slime: number; value: string; before?: string } | { kind: 'test'; ok: boolean } | { kind: 'round'; n: number; slime: number } | { kind: 'print' } | { kind: 'error'; name?: string; slime?: number; value?: string } | { kind: 'idle' })
  & { round?: { n: number; slime: number } };
/** How many slimes the step player's meadow has: box names map onto them in order of first appearance, cycling. */
export const CAST_SLIMES = 3;
/** A sign's text: a long value shows its end, where a list or text grows, so each change reads (Relief 08:37 P3). */
export function signText(value: string, before?: string, room = 9) {
  if (value.length <= room) return value;
  // Where the value changed, when that is not its end (a list grew at the front: Relief 14:56 P3).
  let at = 0;
  if (before !== undefined) while (at < value.length && value[at] === before[at]) at++;
  const end = before === undefined || at >= value.length - room + 1;
  return end ? `…${value.slice(-(room - 1))}` : `${at > 0 ? '…' : ''}${value.slice(at, at + room - 2)}…`;
}
/** The sign names its box, so a slime shared by two boxes never shows one box's value as the other's (Relief 09:33 P2 1);
 * a long name leaves less room for the value, so the whole sign reads (Relief 14:56 P3). */
/** Round 7 P3 (Relief 18:14): the whole sign fits its tag (14 characters: about 120 px of 12 px mono, the flat tag; the 3D
 * sign is 140 px), so it is cut once, here, never again by the tag's width; a name over 7 characters ends in "…". */
export const SIGN_CHARS = 14;
/** G2 item 5: the lesson-flow stage's sign has room (it wraps, up to 220 px), so the name shows whole and the value keeps
 * up to 20 characters (a longer list still shows its end, where it grows). */
export const WHOLE_VALUE_CHARS = 20;
export const signLabel = (name: string, value: string, before?: string, whole = false) => {
  if (whole) return `${name} = ${signText(value, before, WHOLE_VALUE_CHARS)}`;
  const shown = name.length > 7 ? `${name.slice(0, 6)}…` : name;
  return `${shown} = ${signText(value, before, Math.max(3, SIGN_CHARS - 3 - shown.length))}`;
};

/** One beat per stepped line, from the same beat as the chips: an error, a condition, a box, a print, a round. A run that
 * stopped acts its error on its last step, also when that is its only one (a SyntaxError: Relief 06:28 P2 3). */
export function actorBeat(code: string, steps: readonly PyRunnerStep[], at: number, error = false): ActorBeat {
  const { changes, test, round, printed } = sceneBeat(code, steps, at);
  const seen: string[] = [];
  for (const step of steps) for (const name of Object.keys(step.vars)) if (!seen.includes(name)) seen.push(name);
  const slimeOf = (name: string) => Math.max(0, seen.indexOf(name)) % CAST_SLIMES;
  // The box the line assigned leads (x = c.pop() changes c and x: x is the line's box, Relief 09:33 P2 1).
  const line = code.replace(/\n$/, '').split('\n')[(steps[at - 1]?.line ?? 0) - 1] ?? '';
  const target = /^\s*([A-Za-z_]\w*)\s*(?:\*\*|\/\/|[-+*/%])?=(?!=)/.exec(line)?.[1];
  const lead = (list: typeof changes) => list.find(each => each.name === target) ?? list[0];
  // The stopping step still shows what the line before it did (Relief 07:48 P2 5), also when the stop is its own step
  // (See it run repeats the stopping line: Relief 09:33 P2 2).
  if (error && at === steps.length - 1) {
    const box = lead(changes.length ? changes : at > 1 ? sceneBeat(code, steps, at - 1).changes : []);
    return box ? { kind: 'error', name: box.name, slime: slimeOf(box.name), value: box.value } : { kind: 'error' };
  }
  const inRound = round ? { n: round.n, slime: (round.n - 1) % CAST_SLIMES } : undefined;
  const withRound = (beat: ActorBeat): ActorBeat => (inRound ? { ...beat, round: inRound } : beat);
  if (test) return withRound({ kind: 'test', ok: test.ok });
  const box = lead(changes);
  const earlier = box ? steps.slice(0, at).reverse().find(step => box.name in step.vars)?.vars[box.name] : undefined;
  if (box) return withRound({ kind: 'var', name: box.name, slime: slimeOf(box.name), value: box.value, ...(earlier !== undefined && earlier !== box.value ? { before: shownValue(earlier) } : {}) });
  // An attribute set (y.colour = 'blue', self.n = n) changes no box the trace records, so it acted as idle (Relief 18:14
  // P3): the object's slime holds up obj.attr = the value (a literal as written, a box's value, else the code).
  const attr = /^\s*([A-Za-z_]\w*)\.([A-Za-z_]\w*)\s*=(?!=)\s*(.+?)\s*$/.exec(line);
  if (attr && printed === undefined) {
    const [, owner, field, rhs] = attr as unknown as [string, string, string, string];
    const vars = steps[at - 1]?.vars ?? {};
    const value = rhs in vars ? shownValue(vars[rhs]!) : rhs;
    return withRound({ kind: 'var', name: `${owner}.${field}`, slime: slimeOf(owner), value });
  }
  if (printed !== undefined) return withRound({ kind: 'print' });
  if (inRound) return { kind: 'round', ...inRound, round: inRound };
  return { kind: 'idle' };
}

/** The data-actor-beat value (Relief's probe): var:p@0 | test:true | test:false | round:2 | print | error | idle. */
export const actorKey = (beat: ActorBeat) => (beat.kind === 'var' ? `var:${beat.name}@${beat.slime}` : beat.kind === 'test' ? `test:${beat.ok}` : beat.kind === 'round' ? `round:${beat.n}` : beat.kind);

const MAX_DOTS = 12;

/** layout: the 3D scene's projected heads (CSS px from its top left). The print bubble hangs at Wun's head with its tail
 * to her (Relief 06:28 P1); the line's box sign hangs at its own slime, kept inside the scene and below the chips
 * (Relief 12:58 P2 1). Without it (the flat cast) the bubble sits beside the flat Wun and the flat slime holds its tag.
 * error: the run stopped, so its last step is the error beat. */
export function SceneBeat({ code, steps, at, t, layout, error = false }: { code: string; steps: readonly PyRunnerStep[]; at: number; t: PyCopy; layout?: { wun?: { x: number; y: number }; slimes: readonly { x: number; y: number }[]; whole?: boolean }; error?: boolean }) {
  const wun = layout?.wun;
  const actor = layout ? actorBeat(code, steps, at, error) : null;
  const signed = actor && (actor.kind === 'var' || actor.kind === 'error') && actor.name !== undefined && actor.value !== undefined && actor.slime !== undefined ? actor : null;
  const spot = signed ? layout!.slimes[signed.slime!] : undefined;
  const { changes, test, round, printed } = sceneBeat(code, steps, at);
  if (!changes.length && !test && !round && printed === undefined && !spot) return null;
  // A chip lands again (motion) only when what it shows changes, so Run to the end does not restart every chip each tick; a
  // print keeps the step (the same line printed again is news).
  return (
    <div className="scene-beat" aria-hidden="true">
      <div className="beat-in">
        {round && <p className="beat-round" key={`r${round.n}-${round.of}`}><strong>{fill(t.round, { n: round.n })}</strong>
          {round.of <= MAX_DOTS && <span className="beat-dots">{Array.from({ length: round.of }, (_, k) => <i key={k} data-on={k < round.n || undefined} data-new={k === round.n - 1 || undefined}/>)}</span>}
          <span className="beat-of" translate="no" lang="en">{round.n}/{round.of}</span></p>}
        {printed !== undefined && <p className="beat-print" key={`p${at}`} data-wun={wun ? '3d' : 'flat'} style={wun ? { left: `${Math.round(wun.x + 24)}px`, top: `${Math.max(4, Math.round(wun.y - 52))}px`, right: 'auto' } : undefined}><span translate="no" lang="en" dir="ltr">{printed || t.logPrintedEmpty}</span></p>}
        {signed && spot && spot.x > -900 && <p className="beat-sign" key={`s${at}`} style={{ ['--x' as string]: `${Math.round(spot.x)}px`, ['--y' as string]: `${Math.round(spot.y)}px` }}><code translate="no" lang="en" dir="ltr">{signLabel(signed.name!, signed.value!, signed.kind === 'var' ? signed.before : undefined, layout?.whole)}</code></p>}
        <div className="beat-row">
          {test && <p className="beat-test" key={`t${test.code}-${test.ok}`} data-ok={test.ok}><b>{test.ok ? '✓' : '✗'}</b><code translate="no" lang="en" dir="ltr">{test.code}</code><span translate="no" lang="en">{test.ok ? 'True' : 'False'}</span></p>}
          {changes.slice(0, 3).map(each => <p className="beat-var" key={`v${each.name}=${each.value}`}><code translate="no" lang="en" dir="ltr">{each.name} = {each.value}</code></p>)}
        </div>
      </div>
    </div>
  );
}
