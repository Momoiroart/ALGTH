// The block code workspace (Owner 25 Oct, PLAN item 1: "we need a code workspace for them to do like we have for c and
// python"): the code step's engine for Blockly and Scratch-look lessons. The child's program is Blockly's JSON save as
// text; the editor is a live Blockly workspace (drag, snap, delete, keyboard navigation from Blockly core) with a block
// palette; Run plays it a block at a time like the Python debugger (the running block lights up) and Check runs it on
// every case the server hands over. A Scratch-look program's output is what the sprite says, then where it stopped.
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import * as Blockly from 'blockly/core';
import { blockText, runBlocks, traceBlocks, workspaceLines, type BlockProgram, type BlockStep } from './run.ts';
import { runSprite, stage, type Sprite, type Point } from './sprite.ts';
import { BlockView, type BlockLook } from './BlockView.tsx';
import { SpriteStage } from './SpriteStage.tsx';
import type { PythonEditorHandle, PythonEditorProps } from '../pycode/PythonEditor.tsx';
import { CodeTask, type CodeEngine, type CodeTaskProps } from '../pycode/CodeTask.tsx';
import type { RunResult } from '../pycode/runtime/client.ts';
import { TRACE_MAX_STEPS } from '../pycode/runtime/execute.ts';
import type { PyCopy } from '../pysteps/copy.ts';
import type { Locale } from '../types.ts';
import './blocks.css';

type Json = Record<string, unknown>;
const shadow = (type: string, fields: Json) => ({ shadow: { type, fields } });
const num = (value: number) => shadow('math_number', { NUM: value });
const word = (value: string) => shadow('text', { TEXT: value });
const block = (type: string, inputs?: Json) => ({ kind: 'block', type, ...(inputs ? { inputs } : {}) });
const category = (name: string, colour: string, ...contents: Json[]) => ({ kind: 'category', name, colour, contents });
const variables = { kind: 'category', name: 'Variables', colour: '#ff8c1a', custom: 'VARIABLE' };

/** The palettes: the blocks HKICO papers use, in English like the paper (Owner decision 4, 19 Oct). */
export const toolboxes: Record<BlockLook, Blockly.utils.toolbox.ToolboxInfo> = {
  blockly: { kind: 'categoryToolbox', contents: [
    category('Text', '#5ba58c', block('text_print', { TEXT: word('Hello') }), block('text'), block('text_join'),
      block('text_length', { VALUE: word('abc') }), block('text_prompt_ext', { TEXT: word('Your answer?') })),
    category('Math', '#5b67a5', block('math_number'), block('math_arithmetic', { A: num(1), B: num(1) }),
      block('math_modulo', { DIVIDEND: num(10), DIVISOR: num(3) }), block('math_round', { NUM: num(3.1) })),
    category('Logic', '#5b80a5', block('controls_if'), block('logic_compare'), block('logic_operation'), block('logic_negate'), block('logic_boolean')),
    category('Loops', '#5ba55b', block('controls_repeat_ext', { TIMES: num(3) }), block('controls_whileUntil'),
      block('controls_for', { FROM: num(1), TO: num(5), BY: num(1) })),
    variables,
  ] },
  scratch: { kind: 'categoryToolbox', contents: [
    category('Motion', '#4c97ff', block('sprite_move', { STEPS: num(10) }), block('sprite_turn_right', { DEGREES: num(90) }),
      block('sprite_turn_left', { DEGREES: num(90) }), block('sprite_go_to', { X: num(0), Y: num(0) }), block('sprite_point', { DIRECTION: num(90) }),
      block('sprite_change_x', { DX: num(10) }), block('sprite_change_y', { DY: num(10) }), block('sprite_x'), block('sprite_y'), block('sprite_direction')),
    category('Looks', '#9966ff', block('sprite_say', { MESSAGE: word('Hello!') })),
    category('Pen', '#0fbd8c', block('sprite_pen_down'), block('sprite_pen_up')),
    category('Control', '#ffab19', block('controls_repeat_ext', { TIMES: num(4) }), block('controls_if')),
    category('Operators', '#59c059', block('math_number'), block('math_arithmetic', { A: num(1), B: num(1) }), block('logic_compare'),
      block('math_modulo', { DIVIDEND: num(10), DIVISOR: num(3) }), block('text_join'), block('math_round', { NUM: num(3.1) })),
    variables,
  ] },
};

/** The program in the text a child saves (Blockly's JSON save); null when it is not a program. */
export function readProgram(code: string): BlockProgram | null {
  try {
    const value = JSON.parse(code) as unknown;
    return value && typeof value === 'object' && !Array.isArray(value) ? value as BlockProgram : null;
  } catch { return null; }
}
/** The program as text lines (blockText), one per statement block: the replay log and the cast read these. */
export const programLines = (code: string) => {
  const program = readProgram(code);
  if (!program) return '';
  try { return blockText(program).join('\n'); } catch { return ''; }
};

/** A stage frame: the sprite and its pen strokes as one block is about to run (the last frame is the end). */
export interface StageFrame { sprite: Sprite; strokes: Point[][] }
export type BlockRunResult = RunResult & { frames?: StageFrame[] };

const LOOP = 'The loop ran more than';
const outOf = (lines: readonly string[]) => lines.map(line => `${line}\n`).join('');
/** Where a Scratch-look run stopped, as the last line of its output (a case checks it like a printed line). */
export const spriteEnd = (sprite: Pick<Sprite, 'x' | 'y' | 'direction'>) => `x: ${sprite.x}, y: ${sprite.y}, direction: ${sprite.direction}`;

/** Runs a block program on the case input (`input` as Run and Check give it: one answer per line). trace: the replay's
 * steps (and a Scratch look's stage frames), as runPython's traced run. A loop past the limit is a timeout, as Python's. */
export function runProgram(code: string, input: string, look: BlockLook, trace = false): BlockRunResult {
  const answers = input === '' ? [] : input.split('\n');
  const base = { out: '', error: null, line: null, timedOut: false, truncated: false };
  const program = readProgram(code);
  if (!program) return { ...base, kind: 'error', error: 'The blocks could not be read.' };
  try {
    let steps: BlockStep[] | undefined; let frames: StageFrame[] | undefined; let output: string[]; let error: string | undefined;
    if (look === 'scratch') {
      const run = runSprite(program, answers);
      output = [...run.said, spriteEnd(run.sprite)]; error = run.error;
      if (trace) {
        // the replay: a stage frame with each step (watch runs once per step, the end included)
        const { api, sprite, said, strokes } = stage();
        const shots: StageFrame[] = [];
        steps = traceBlocks(program, answers, { extra: { sprite: api }, printed: said, watch: () => {
          shots.push({ sprite: { ...sprite, x: api.x(), y: api.y() }, strokes: strokes.map(stroke => [...stroke]) });
          return { 'x position': api.x(), 'y position': api.y(), direction: api.direction() };
        } });
        frames = shots;
        // the replay's last screen is the whole output, where it stopped included
        steps[steps.length - 1] = { ...steps.at(-1)!, out: outOf(output) };
      }
    } else {
      const run = runBlocks(program, answers);
      output = run.output; error = run.error;
      if (trace) steps = traceBlocks(program, answers);
    }
    const timedOut = !!error?.startsWith(LOOP);
    // the block that was running when it stopped: the last step before the end
    const line = error && steps && steps.length > 1 ? steps.at(-2)!.line || null : null;
    const cut = !!steps && steps.length > TRACE_MAX_STEPS;
    return {
      ...base, kind: timedOut ? 'timeout' : error ? 'error' : 'ok', out: outOf(output), timedOut, error: timedOut ? null : error ?? null, line,
      ...(steps ? { steps: cut ? steps.slice(0, TRACE_MAX_STEPS) : steps, traceCut: cut, frames: cut ? frames?.slice(0, TRACE_MAX_STEPS) : frames } : {}),
    };
  } catch (caught) {
    return { ...base, kind: 'error', error: caught instanceof Error ? caught.message : String(caught) };
  }
}

/** The live workspace in the code step's editor slot (PythonEditor's props and handle): value is the program's JSON save. */
export const BlockEditor = forwardRef<PythonEditorHandle, PythonEditorProps & { look: BlockLook }>(function BlockEditor(
  { value, onChange, onRun, describedBy, disabled = false, errorLine = null, debug = null, look }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const space = useRef<Blockly.WorkspaceSvg | null>(null);
  // The JSON the workspace holds now, so a value we sent out is not loaded back in (that would drop the drag in hand).
  const held = useRef('');
  const change = useRef(onChange); change.current = onChange;
  const [lines, setLines] = useState<string[]>([]);
  const lineIds = useRef(new Map<number, string>());
  const remap = (workspace: Blockly.WorkspaceSvg) => {
    const at = new Map<string, number>();
    setLines(workspaceLines(workspace, at));
    lineIds.current = new Map([...at].map(([id, line]) => [line, id]));
  };
  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const workspace = Blockly.inject(box, {
      toolbox: toolboxes[look], renderer: look === 'scratch' ? 'zelos' : 'geras', sounds: false, trashcan: true,
      move: { scrollbars: true, drag: true, wheel: false }, zoom: { controls: true, wheel: true, startScale: look === 'scratch' ? 0.75 : 0.9, pinch: true },
      grid: { spacing: 24, length: 2, colour: '#d6dae3', snap: true },
    });
    space.current = workspace;
    const listen = (event: Blockly.Events.Abstract) => {
      if (event.isUiEvent) return;
      const saved = JSON.stringify(Blockly.serialization.workspaces.save(workspace));
      if (saved === held.current) return;
      held.current = saved; remap(workspace); change.current(saved);
    };
    workspace.addChangeListener(listen);
    const watch = new ResizeObserver(() => Blockly.svgResize(workspace));
    watch.observe(box);
    return () => { watch.disconnect(); workspace.dispose(); space.current = null; held.current = ''; };
  }, [look]);
  useEffect(() => {
    const workspace = space.current;
    if (!workspace || value === held.current) return;
    const program = readProgram(value);
    workspace.clear();
    if (program) Blockly.serialization.workspaces.load(program, workspace);
    held.current = JSON.stringify(Blockly.serialization.workspaces.save(workspace));
    remap(workspace);
    workspace.scrollCenter();
  }, [value, look]);
  useEffect(() => { space.current?.setIsReadOnly(disabled); }, [disabled, look]);
  // The replay's block (or the block it stopped on) lights up, as the Python editor's line does.
  const lit = debug?.line ?? errorLine;
  useEffect(() => {
    const workspace = space.current;
    if (!workspace) return;
    workspace.highlightBlock(lit ? lineIds.current.get(lit) ?? null : null);
  }, [lit, lines]);
  useImperativeHandle(ref, () => ({ focusLine(line: number) {
    const id = lineIds.current.get(line);
    if (id) { space.current?.highlightBlock(id); space.current?.centerOnBlock(id, true); }
  } }), []);
  return (
    <div className="block-editor" data-look={look} translate="no" lang="en" dir="ltr" aria-describedby={describedBy}
      onKeyDown={event => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); onRun?.(); } }}>
      <div ref={host} className="block-editor-space"/>
      {/* Screen readers and the replay read the program as text lines (Blockly's own keyboard navigation edits it). */}
      <ol className="trace-sr" aria-label="Your blocks">{lines.map((line, i) => <li key={i} aria-current={lit === i + 1 || undefined}>{line}</li>)}</ol>
    </div>
  );
});

/** A program shown, not edited (Show me how's model, Hint 2's plan): the blocks as a picture. */
export function BlockProgramView({ code, label, look }: { code: string; label: string; look: BlockLook }) {
  const program = useMemo(() => readProgram(code), [code]);
  return program ? <BlockView program={program} look={look} label={label}/> : null;
}

/** The stage as the replay step on screen left it (a Scratch look's game). */
export function ReplayStage({ run, at, label }: { run: BlockRunResult | null; at: number; label: string }) {
  const frame = run?.frames?.[Math.min(at, run.frames.length - 1)];
  return <SpriteStage run={frame ?? { sprite: { x: 0, y: 0, direction: 90, saying: '' }, strokes: [] }} label={label}/>;
}

/** The step player's words for blocks, where its Python words would be wrong. */
export const blockCopy: Record<Locale, Partial<PyCopy>> = {
  en: {
    fixTask: 'These blocks have a bug. Run them to see what goes wrong, then fix the blocks.',
    writeTask: 'Build the program with blocks, run it, then check it.',
    editorHelp: 'Drag blocks from the palette and snap them together. Drag a block to the bin to delete it. Ctrl+Enter (or Cmd+Enter) runs them.',
    runWait: 'Press Run: your blocks run here one by one',
    loading: 'Getting the blocks ready…', loadingTask: 'Opening the block workspace…',
    errorAt: 'The blocks stopped with an error at block {n}', errorPlain: 'The blocks stopped with an error',
    pyDetail: 'The message from the blocks',
    pyUnavailable: 'The blocks could not run on this device. Try again, or try another browser.',
    timeout: 'Your blocks ran too long (a loop ran more than 10,000 times). Is there a loop that never ends?',
    line: 'Block {n} runs next', stoppedAt: 'Stopped at block {n}',
    boxesWait: 'Press Run: the boxes fill as each block runs.', stage: 'The stage',
    skeletonHow: 'Swap each ___ for your own blocks. The plan does not run until every ___ is gone.',
  },
  th: {
    fixTask: 'บล็อกชุดนี้มีบั๊ก กดรันดูก่อนว่าผิดตรงไหน แล้วแก้บล็อกให้ถูก',
    writeTask: 'ต่อบล็อกเป็นโปรแกรม กดรัน แล้วกดตรวจ',
    editorHelp: 'ลากบล็อกจากแถบบล็อกมาต่อกัน ลากบล็อกไปที่ถังขยะเพื่อลบ กด Ctrl+Enter (หรือ Cmd+Enter) เพื่อรัน',
    runWait: 'กดรัน แล้วบล็อกจะทำงานทีละบล็อกที่นี่',
    loading: 'กำลังเตรียมบล็อก…', loadingTask: 'กำลังเปิดพื้นที่ต่อบล็อก…',
    errorAt: 'บล็อกหยุดเพราะเกิดข้อผิดพลาดที่บล็อกที่ {n}', errorPlain: 'บล็อกหยุดเพราะเกิดข้อผิดพลาด',
    pyDetail: 'ข้อความแจ้งข้อผิดพลาดจากบล็อก',
    pyUnavailable: 'เครื่องนี้รันบล็อกไม่ได้ ลองอีกครั้ง หรือลองเบราว์เซอร์อื่น',
    timeout: 'บล็อกทำงานนานเกินไป (มีลูปวนเกิน 10,000 รอบ) มีลูปที่ไม่มีวันจบหรือเปล่า',
    line: 'บล็อกที่ {n} จะทำงานต่อไป', stoppedAt: 'หยุดที่บล็อกที่ {n}',
    boxesWait: 'กดรัน แล้วกล่องจะมีค่าตามแต่ละบล็อกที่ทำงาน', stage: 'เวที',
    skeletonHow: 'แทนที่ ___ แต่ละช่องด้วยบล็อกของเราเอง แผนนี้จะรันได้เมื่อไม่มี ___ เหลือ',
  },
};

function engineFor(look: BlockLook): CodeEngine {
  const Editor = forwardRef<PythonEditorHandle, PythonEditorProps>(function LookEditor(props, ref) { return <BlockEditor ref={ref} {...props} look={look}/>; });
  return {
    Editor,
    run: async (code, input) => runProgram(code, input, look, true),
    runCases: async (code, inputs) => inputs.map(input => runProgram(code, input, look)),
    lines: programLines,
    Program: function Program({ code, label }) { return <BlockProgramView code={code} label={label} look={look}/>; },
    ...(look === 'scratch' ? { Stage: function Stage({ run, at, label }: { run: BlockRunResult | null; at: number; label: string }) { return <ReplayStage run={run} at={at} label={label}/>; } } : {}),
    copy: blockCopy,
  };
}
const engines: Record<BlockLook, CodeEngine> = { blockly: engineFor('blockly'), scratch: engineFor('scratch') };

/** A Blockly or Scratch-look lesson's code step: the Python code step with the block engine (PyStepsPlayer loads it lazily). */
export const BlocklyCodeTask = (props: CodeTaskProps) => <CodeTask {...props} engine={engines.blockly}/>;
export const ScratchCodeTask = (props: CodeTaskProps) => <CodeTask {...props} engine={engines.scratch}/>;
