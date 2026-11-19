// The block code workspace (Owner 25 Oct, PLAN item 1: "we need a code workspace for them to do like we have for c and
// python"): the code step's engine for Blockly and Scratch-look lessons. The child's program is Blockly's JSON save as
// text; the editor is a live Blockly workspace (drag, snap, delete, keyboard navigation from Blockly core) with a block
// palette; Run plays it a block at a time like the Python debugger (the running block lights up) and Check runs it on
// every case the server hands over. A Scratch-look program's output is what the sprite says, then where it stopped.
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as Blockly from 'blockly/core';
import { ChevronRight, Sparkles } from 'lucide-react';
import { workspaceLines } from './run.ts';
import { gateAt, notYetBlock } from './watch.ts';
import type { PyRunnerStep } from '../pysteps/types.ts';
import { missOf, programLines, readProgram, runProgram, spriteGoal, type BlockRunResult, type SpriteMiss } from './program.ts';
import { BLOCKLY_MEDIA, BlockView, type BlockLook } from './BlockView.tsx';
import { type Mood, SpriteStage } from './SpriteStage.tsx';
import { FIREFLIES, worldOf } from './world.ts';
import { DesertStage, stage3dOf } from './Stage3DSlot.tsx';
import type { PythonEditorHandle, PythonEditorProps } from '../pycode/PythonEditor.tsx';
import { useLineRunner } from '../components/LineRunner.tsx';
import { CodeTask, type CodeEngine, type CodeTaskProps } from '../pycode/CodeTask.tsx';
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

/** Stage FIX (Relief 27 Oct 20:41 #7): the Scratch look's category names in Thai, as Scratch shows them (the blocks stay
 *  English like the paper; the Blockly look keeps its English categories, Owner decision 4). */
export const CATEGORY_TH: Record<string, string> = { Motion: 'การเคลื่อนที่', Looks: 'รูปลักษณ์', Pen: 'ปากกา', Control: 'ควบคุม', Operators: 'ตัวดำเนินการ', Variables: 'ตัวแปร' };

/** Stage FIX (Relief 20:41 #7, the stage mock): Scratch's category column, a coloured circle above the name, the chosen one
 *  marked by a tint and a bar rather than a full fill (blocks.css). */
class ScratchCategory extends Blockly.ToolboxCategory {
  static readonly kind = 'scratch_category';
  protected override createIconDom_() {
    const dot = document.createElement('span');
    dot.className = 'scratch-cat-dot';
    dot.style.backgroundColor = this.colour_;
    dot.setAttribute('aria-hidden', 'true');
    return dot;
  }
  protected override createLabelDom_(name: string) {
    const label = super.createLabelDom_(name);
    if (/[฀-๿]/.test(name)) label.setAttribute('lang', 'th');
    return label;
  }
  // The circle carries the colour, so no strip on the row's edge.
  protected override addColourBorder_() {}
  override setSelected(isSelected: boolean) {
    super.setSelected(isSelected);
    if (this.rowDiv_) this.rowDiv_.style.backgroundColor = '';
  }
}
Blockly.registry.register(Blockly.registry.Type.TOOLBOX_ITEM, ScratchCategory.kind, ScratchCategory, true);

/** The palette a lesson shows: the Scratch look's categories as the column above, named in the lesson's language. */
export function toolboxFor(look: BlockLook, locale: Locale): Blockly.utils.toolbox.ToolboxInfo {
  if (look !== 'scratch') return toolboxes[look];
  return { ...toolboxes.scratch, contents: toolboxes.scratch.contents.map(each => {
    const name = (each as { name: string }).name;
    return { ...each, kind: ScratchCategory.kind, name: locale === 'th' ? CATEGORY_TH[name] ?? name : name };
  }) as Blockly.utils.toolbox.ToolboxItemInfo[] };
}

/** Where a loaded program sits: in the middle, or (P1, the lesson flow) from its first block when it is wider or taller than
 *  the editor, so a phone shows where the program starts and not its middle. */
/** How small a program may get to fit its editor. On a PC (1024 px and up) whole lines matter more than the 16 px words:
 *  Relief 14 Nov P1 #11 measured "with message" 79 px past the edge at 1440 and 111 px at 1366 at full size, and the
 *  gate counts the editor's own field size as a note only. 0.75 is still larger than Scratch's own 0.675 start, and the
 *  + button brings it back. A phone keeps full size and scrolls from the program's start instead (310 px over at 375). */
const fitFloor = () => (window.innerWidth >= 1024 ? 0.75 : 1);
/** Where the editor's zoom buttons go in the lesson flow: one row along its bottom edge, left of the bin, in the order
 *  zoom out, zoom in, then (after a wider gap) back to the start. Blockly's own column runs up the right edge and, in a
 *  short editor, reaches the first lines, where a program's longest line ends (Relief 14 Nov P1 re-gate #3: the recentre
 *  button sat on the end of "with message" at 1366). A program starts at the top, so the bottom row stays clear of it.
 *  Each button keeps Blockly's 32 px picture; the numbers are its own (zoom_controls). */
export const ZOOM_ROW = { size: 32, small: 2, large: 11, margin: 20, gap: 16 } as const;
export function zoomRow({ viewLeft, viewTop, viewWidth, viewHeight, bin, reset }: {
  viewLeft: number; viewTop: number; viewWidth: number; viewHeight: number; bin: { top: number; bottom: number; left: number } | null; reset: boolean;
}): { left: number; top: number; width: number; offsets: number[] } {
  const { size, small, large, margin, gap } = ZOOM_ROW;
  const offsets = [0, size + small]; if (reset) offsets.push(2 * size + small + large);
  const width = offsets[offsets.length - 1] + size;
  const right = bin ? bin.left - gap : viewLeft + viewWidth - margin;
  const bottom = bin ? bin.bottom : viewTop + viewHeight - margin;
  return { left: right - width, top: bottom - size, width, offsets };
}
type ZoomParts = {
  zoomOutControl: { getGroup(): SVGGElement } | null; zoomInControl: { getGroup(): SVGGElement } | null; zoomResetControl: { getGroup(): SVGGElement } | null;
  svgGroup: SVGGElement | null; left: number; top: number;
  position(metrics: { viewMetrics: { width: number; height: number }; absoluteMetrics: { left: number; top: number } }, saved: Blockly.utils.Rect[]): void;
  getBoundingRectangle(): Blockly.utils.Rect | null;
};
function rowZoom(workspace: Blockly.WorkspaceSvg): void {
  const zoom = workspace.zoomControls_ as unknown as ZoomParts | null;
  if (!zoom) return;
  let width = 0;
  zoom.position = (metrics) => {
    const bin = workspace.trashcan?.getBoundingRectangle() ?? null;
    const row = zoomRow({ viewLeft: metrics.absoluteMetrics.left, viewTop: metrics.absoluteMetrics.top, viewWidth: metrics.viewMetrics.width,
      viewHeight: metrics.viewMetrics.height, bin, reset: !!zoom.zoomResetControl });
    [zoom.zoomOutControl, zoom.zoomInControl, zoom.zoomResetControl].forEach((control, i) => control?.getGroup().setAttribute('transform', `translate(${row.offsets[i]}, 0)`));
    zoom.left = row.left; zoom.top = row.top; width = row.width;
    zoom.svgGroup?.setAttribute('transform', `translate(${row.left},${row.top})`);
  };
  zoom.getBoundingRectangle = () => new Blockly.utils.Rect(zoom.top, zoom.top + ZOOM_ROW.size, zoom.left, zoom.left + width);
  workspace.resize();
}
function place(workspace: Blockly.WorkspaceSvg, box: HTMLElement): void {
  workspace.scrollCenter();
  if (!box.closest('[data-flow]')) return;
  const metrics = workspace.getMetricsManager(); let content = metrics.getContentMetrics(); let view = metrics.getViewMetrics();
  // A program wider than the editor first gets smaller, down to the floor above, so a whole line shows. Past that it
  // scrolls from its start.
  const floor = fitFloor();
  if (content.width > view.width - 32 && workspace.scale > floor) {
    workspace.setScale(Math.max(floor, workspace.scale * (view.width - 32) / content.width));
    workspace.scrollCenter(); content = metrics.getContentMetrics(); view = metrics.getViewMetrics();
  }
  // A program reads from its top like code, so in the lesson flow it always starts 16 px under the editor's top edge
  // (P1 re-check 14 Nov: centred, it left a third of the editor empty above the first block at 1440 and 768).
  const wide = content.width > view.width - 32;
  workspace.scroll(wide ? 16 - content.left : workspace.scrollX, 16 - content.top);
  markMore(workspace, box);
}
/** Relief 14 Nov P1 #9 (375 EN, "prompt for" runs past the edge): a phone keeps blocks at full size, and a whole line of
 *  this lesson would need 0.44 of it to fit, so the editor says where the program goes on instead. While blocks reach past
 *  its right edge, the edge fades and an arrow shows (blocks.css); a drag sideways or the scrollbar brings the rest in. */
function markMore(workspace: Blockly.WorkspaceSvg, box: HTMLElement): void {
  const metrics = workspace.getMetricsManager(); const content = metrics.getContentMetrics(); const view = metrics.getViewMetrics();
  const more = content.width > 0 && content.left + content.width > view.left + view.width + 4;
  box.parentElement?.toggleAttribute('data-more-end', more);
}

/** The live workspace in the code step's editor slot (PythonEditor's props and handle): value is the program's JSON save. */
export const BlockEditor = forwardRef<PythonEditorHandle, PythonEditorProps & { look: BlockLook }>(function BlockEditor(
  { value, onChange, onRun, describedBy, disabled = false, errorLine = null, debug = null, notYetLine = null, inert = false, look, locale }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const space = useRef<Blockly.WorkspaceSvg | null>(null);
  // The JSON the workspace holds now, so a value we sent out is not loaded back in (that would drop the drag in hand).
  const held = useRef(''); const uncentred = useRef(false);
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
    // P1: in the lesson flow the words on a block are 16 px or more (the editor has the room there).
    const workspace = Blockly.inject(box, {
      toolbox: toolboxFor(look, locale), renderer: look === 'scratch' ? 'zelos' : 'geras', media: BLOCKLY_MEDIA, sounds: false, trashcan: true,
      move: { scrollbars: true, drag: true, wheel: false }, zoom: { controls: true, wheel: true, startScale: box.closest('[data-flow]') ? (look === 'scratch' ? 1 : window.innerWidth >= 1024 ? 1.25 : 1.1) : look === 'scratch' ? 0.75 : 0.9, pinch: true },
      grid: { spacing: 24, length: 2, colour: '#d6dae3', snap: true },
    });
    space.current = workspace;
    if (box.closest('[data-flow]')) rowZoom(workspace);
    const listen = (event: Blockly.Events.Abstract) => {
      if (box.closest('[data-flow]')) markMore(workspace, box);
      if (event.isUiEvent) return;
      const saved = JSON.stringify(Blockly.serialization.workspaces.save(workspace));
      if (saved === held.current) return;
      held.current = saved; remap(workspace); change.current(saved);
    };
    workspace.addChangeListener(listen);
    // A workspace loaded while hidden (a narrow screen's Task or Stage view) is centred once it shows. REWORK (Relief 31 Oct
    // 07:02 must 1): a box that had its width but no height yet (the flex column still settling) waits for both.
    const watch = new ResizeObserver(() => { Blockly.svgResize(workspace); if (uncentred.current && box.offsetWidth && box.offsetHeight) { uncentred.current = false; place(workspace, box); } else if (box.closest('[data-flow]')) markMore(workspace, box); });
    watch.observe(box);
    return () => { watch.disconnect(); workspace.dispose(); space.current = null; held.current = ''; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a language switch renames the categories below, keeping the blocks
  }, [look]);
  useEffect(() => { space.current?.updateToolbox(toolboxFor(look, locale)); }, [look, locale]);
  useEffect(() => {
    const workspace = space.current;
    if (!workspace || value === held.current) return;
    const program = readProgram(value);
    workspace.clear();
    if (program) Blockly.serialization.workspaces.load(program, workspace);
    held.current = JSON.stringify(Blockly.serialization.workspaces.save(workspace));
    remap(workspace);
    if (host.current?.offsetWidth && host.current.offsetHeight) place(workspace, host.current); else uncentred.current = true;
  }, [value, look]);
  useEffect(() => { space.current?.setIsReadOnly(disabled); }, [disabled, look]);
  // The replay's block (or the block it stopped on) lights up, as the Python editor's line does.
  const lit = debug?.line ?? errorLine;
  useEffect(() => {
    const workspace = space.current;
    if (!workspace) return;
    workspace.highlightBlock(lit ? lineIds.current.get(lit) ?? null : null);
  }, [lit, lines]);
  useEffect(() => {
    const id = notYetLine ? lineIds.current.get(notYetLine) : undefined;
    const named = id ? space.current?.getBlockById(id) as Blockly.BlockSvg | null : null;
    named?.addClass('block-notyet');
    return () => { if (named && !named.isDisposed()) named.removeClass('block-notyet'); };
  }, [notYetLine, lines]);
  useImperativeHandle(ref, () => ({ focusLine(line: number) {
    const id = lineIds.current.get(line);
    if (id) { space.current?.highlightBlock(id); space.current?.centerOnBlock(id, true); }
  } }), []);
  return (
    <div className="block-editor" data-look={look} translate="no" lang="en" dir="ltr" aria-describedby={describedBy} inert={inert || undefined}
      onKeyDown={event => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); onRun?.(); } }}>
      <div ref={host} className="block-editor-space"/>
      <span className="block-editor-more" aria-hidden="true"><ChevronRight size={20} strokeWidth={2.25}/></span>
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

/** The device asks for reduced motion (LineRunner's own test: its replay then never steps by itself). */
const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** The stage as the replay step on screen left it (a Scratch look's game), with the case's goal, the pass cheer and the
 * lesson's small world (M5), drawn from the frame's walks so far; done: the step is solved, now or before. */
export function ReplayStage({ run, at, label, goal, cheer, done, lesson, step, locale, mood, notYet, compact, quiet }: { run: BlockRunResult | null; at: number; label: string; goal?: readonly string[]; cheer?: boolean; done?: boolean; lesson?: string; step?: string; locale?: Locale; mood?: Mood; notYet?: boolean; compact?: boolean; quiet?: boolean }) {
  // Desert R2 (Relief 31 Oct 21:16): with the device's reduced motion the replay never steps by itself, so a Run would leave
  // Pong on its first frame; the desert shows the run's end at once (the same as Lite) until the child steps it.
  const [opened, setOpened] = useState({ run, at, moved: false });
  let seen = opened;
  if (seen.run !== run) setOpened(seen = { run, at, moved: false });
  else if (!seen.moved && at !== seen.at) setOpened(seen = { ...seen, moved: true });
  const shown = stage3dOf(lesson) && !quiet && !seen.moved && reducedMotion() ? Infinity : at;
  const frame = run?.frames?.[Math.min(shown, run.frames.length - 1)];
  // The sandstorm fix (Owner 31 Oct 19:17): the desert shows the end state only on the replay's last frame.
  const ended = !!frame && shown >= run!.frames!.length - 1;
  // Desert C0: a lesson with a 3D world gets the lazy 3D stage, the small Code-view copy too (Owner 31 Oct c0d); 2D on every fallback.
  const Stage = stage3dOf(lesson) ? DesertStage : SpriteStage;
  const vars = run?.steps ? run.steps[Math.min(shown, run.steps.length - 1)]?.vars : undefined;
  return <Stage run={frame ?? { sprite: { x: 0, y: 0, direction: 90, saying: '' }, strokes: [] }} label={label} goal={spriteGoal(goal)} cheer={cheer}
    done={done} world={worldOf(lesson)} step={step} locale={locale} mood={mood} notYet={notYet} ended={ended} vars={vars} compact={compact} quiet={quiet}/>;
}

const gateCopy: Record<Locale, Record<'open' | 'shut' | 'wait', string>> = {
  en: { open: 'true: the gate opens', shut: 'false: the gate stays shut', wait: 'waiting for its turn' },
  th: { open: 'จริง: ประตูเปิด', shut: 'เท็จ: ประตูปิดอยู่', wait: 'ยังไม่ถึงตา' },
};
/** M4: Blockly's stage beside the jars: a gate for the latest if the replay passed, open when its blocks ran. */
export function BlockGate({ run, at, code = '', locale = 'en' }: { run: { steps?: readonly PyRunnerStep[] } | null; at: number; code?: string; locale?: Locale }) {
  const gate = gateAt(code, run?.steps ?? [], at);
  if (!gate) return null;
  const state = gate.open === undefined ? 'wait' : gate.open ? 'open' : 'shut';
  return (
    <p className="block-gate" data-state={state}>
      {/* Room above the posts for the open bar (raised 70°, its tip reaches y −16). */}
      <svg viewBox="0 -18 40 50" width="40" height="50" aria-hidden="true">
        <rect x="3" y="6" width="5" height="24" rx="2"/><rect x="32" y="6" width="5" height="24" rx="2"/>
        <rect className="block-gate-bar" x="5" y="12" width="30" height="6" rx="3"/>
      </svg>
      <span><code translate="no" lang="en" dir="ltr">if {gate.cond}</code> {gateCopy[locale][state]}</span>
    </p>
  );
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
    writeTask: 'ต่อบล็อกเป็นโปรแกรม ลองรัน แล้วส่งตรวจ',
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

type SandboxWords = Record<'open' | 'bigger' | 'title' | 'lead' | 'close' | 'empty' | 'mine' | 'run' | 'fast' | 'input' | 'screen' | 'boxes' | 'stage' | 'wait' | 'nothing' | 'error', string>;
export const sandboxCopy: Record<Locale, SandboxWords> = {
  en: {
    open: 'Try it freely', bigger: 'Open full screen', title: 'Free workspace', lead: 'Nothing here is marked or saved. Build anything, then press Run.',
    close: 'Close', empty: 'Start empty', mine: 'Copy my step’s blocks', run: 'Run', fast: 'Skip to the end',
    input: "Answers for the 'prompt' blocks, one per line", screen: 'Screen', boxes: 'Boxes', stage: 'The stage',
    wait: 'Press Run to watch your blocks work.', nothing: '(nothing on the screen)', error: 'The blocks stopped with an error',
  },
  th: {
    open: 'ลองเล่นอิสระ', bigger: 'เปิดเต็มจอ', title: 'พื้นที่ลองเล่นอิสระ', lead: 'ที่นี่ไม่มีการให้คะแนนและไม่บันทึก ต่อบล็อกอะไรก็ได้ แล้วกดรัน',
    close: 'ปิด', empty: 'เริ่มจากว่าง', mine: 'คัดลอกบล็อกจากข้อนี้', run: 'รัน', fast: 'ข้ามไปตอนจบ',
    input: "คำตอบสำหรับบล็อก 'prompt' บรรทัดละหนึ่งคำตอบ", screen: 'หน้าจอ', boxes: 'กล่อง', stage: 'เวที',
    wait: 'กดรันเพื่อดูบล็อกทำงาน', nothing: '(ไม่มีอะไรขึ้นบนจอ)', error: 'บล็อกหยุดเพราะเกิดข้อผิดพลาด',
  },
};
const EMPTY = '{}';
const NO_NOTES = new Map<number, string>();

/** Stage mock v2: the ribbon under a Scratch-look stage after a Run that matches the example (run) and after a Check. The
 * fireflies step says what it is checked on; any other Not yet names what differs on the first visible test that failed
 * (Relief 27 Oct 18:44 #5). Relief 20:31 #3: the mock's plain sentences, no comparison line, no English in the Thai. */
const ribbonCopy: Record<Locale, Record<SpriteMiss | 'flies' | 'pass' | 'run' | 'right', string>> = {
  en: {
    place: 'Not yet. The sprite stopped somewhere else. The faint outline shows where it should end.',
    turn: 'Not yet. The sprite ends in the right place but faces another way. The faint outline\'s nose shows the way.',
    say: 'Not yet. The sprite ends in the right place, but what it says is different. Compare shows both.',
    notyet: 'Not yet. The sprite does not end the way the test wants yet.',
    flies: 'Not yet. Some fireflies are still dark.',
    pass: 'Check passed. Every hidden test matches.',
    // {b}: the Check button's words on this screen, filled by CodeTask (Relief 14 Nov P1 #1).
    run: "Your screen matches the example. Press '{b}' to try the hidden tests.",
    right: 'Your sprite ends just where every test wants.',
  },
  th: {
    place: 'ยังไม่ผ่าน ตัวละครไปหยุดที่อื่น เส้นจาง ๆ คือจุดที่ควรไปหยุด',
    turn: 'ยังไม่ผ่าน ตัวละครหยุดถูกที่แล้ว แต่หันไปอีกทาง จมูกของเส้นจาง ๆ บอกทิศที่ควรหัน',
    say: 'ยังไม่ผ่าน ตัวละครหยุดถูกที่แล้ว แต่สิ่งที่พูดยังไม่ตรง ดูทั้งสองแบบได้ในแท็บเทียบผล',
    notyet: 'ยังไม่ผ่าน ตัวละครยังจบไม่ตรงกับที่แบบทดสอบต้องการ',
    flies: 'ยังไม่ผ่าน ยังมีหิ่งห้อยที่ไม่สว่าง',
    pass: 'ตรวจผ่าน แบบทดสอบที่ซ่อนอยู่ตรงทุกข้อ',
    run: "หน้าจอตรงกับตัวอย่างแล้ว กด '{b}' เพื่อลองกับแบบทดสอบที่ซ่อนอยู่",
    right: 'ตัวละครไปจบตรงที่แบบทดสอบทุกข้อต้องการ',
  },
};
export const stageSays: NonNullable<CodeEngine['stageSays']> = (verdict, lesson, step, locale, miss) => verdict === 'run' ? ribbonCopy[locale].run
  : ribbonCopy[locale][verdict === 'pass' ? 'pass' : worldOf(lesson) === 'fireflies' && FIREFLIES[step] ? 'flies' : missOf(miss)];

/** Relief 20:31 #8 (the card 5 mock): the answer panel's plain reason in the friend's bubble, and the quiet line under it. */
const whyCopy: Record<Locale, Record<'blocksRight' | 'blocksNotYet' | 'more' | 'fix', string>> = {
  en: {
    blocksRight: 'Your blocks show just what every test wants.', blocksNotYet: 'Your blocks do not show what every test wants yet.',
    more: 'Every hidden test matches.', fix: 'Fix the blocks, then press Check.',
  },
  th: {
    blocksRight: 'บล็อกแสดงผลตรงกับที่แบบทดสอบทุกข้อต้องการ', blocksNotYet: 'ผลของบล็อกยังไม่ตรงกับที่แบบทดสอบบางข้อต้องการ',
    more: 'แบบทดสอบที่ซ่อนอยู่ตรงทุกข้อ', fix: 'แก้บล็อก แล้วกดตรวจคำตอบ',
  },
};
/** The ribbon's Not yet words without their "Not yet" (the panel's mark and word say it already). */
const plain = (text: string) => text.replace(/^Not yet\. |^ยังไม่ผ่าน /, '');
const stageWhyOf = (look: BlockLook): NonNullable<CodeEngine['stageWhy']> => (right, lesson, step, locale, miss) => ({
  why: look === 'scratch' ? (right ? ribbonCopy[locale].right : plain(stageSays('notyet', lesson, step, locale, miss))) : whyCopy[locale][right ? 'blocksRight' : 'blocksNotYet'],
  more: whyCopy[locale][right ? 'more' : 'fix'],
});

/** M3 (Owner 25 Oct: "we need a button for student to be able to open to test run the code freely"): a free workspace over
 * the code step, the whole screen. Nothing in it is marked or saved: the step's blocks are copied in, never back. Run plays
 * the blocks one by one (the stage moves, the boxes fill); the page behind is inert until Close or Escape. */
/** `inline` (a scored full test on a wide screen, Owner 19 Nov 11:55 "Open Try it under the picture"): the workspace sits
 * open in the page under the question picture, and "Open full screen" moves the same blocks into the dialog. */
export function BlockSandbox({ code, locale, look, inline = false, headSlot }: {
  code: string; locale: Locale; look: BlockLook; inline?: boolean;
  /** D2b (Relief 19 Nov 18:07): where the inline head row (Run, Start empty, Open full screen) goes: the reference zone's
   * foot, so Run is in view at first paint. Without it the row sits on top of the workspace. */
  headSlot?: HTMLElement | null;
}) {
  const c = sandboxCopy[locale];
  const [open, setOpen] = useState(false);
  // null until the first open, which copies the step's blocks; a later open keeps what the child built here
  const [program, setProgram] = useState<string | null>(null);
  const [answers, setAnswers] = useState('');
  const [run, setRun] = useState<{ id: number; result: BlockRunResult } | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const steps = run?.result.steps;
  const runner = useLineRunner(steps?.length ?? 0, { autoPlay: true, key: run?.id ?? -1 });
  useEffect(() => {
    const root = box.current;
    if (!open || !root) return;
    // Blockly's pop-ups (dropdowns, tooltips) are the body's own children and must stay live
    const behind = [...document.body.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el !== root && !el.inert && !/^blockly/.test(el.className));
    behind.forEach(el => { el.inert = true; });
    const page = document.documentElement; const overflow = page.style.overflow;
    page.style.overflow = 'hidden';
    root.focus();
    const back = opener.current;
    return () => { behind.forEach(el => { el.inert = false; }); page.style.overflow = overflow; back?.focus(); };
  }, [open]);
  const start = () => { if (program === null) setProgram(code); setOpen(true); };
  const load = (value: string) => { setProgram(value); setRun(null); };
  const doRun = () => setRun(was => ({ id: (was?.id ?? 0) + 1, result: runProgram(program ?? EMPTY, answers.replace(/\r/g, '').replace(/\n+$/, ''), look, true) }));
  const result = run?.result ?? null;
  const ended = !steps || runner.ended;
  const now = steps?.[ended ? steps.length - 1 : runner.at];
  const failed = !!result && ended && (result.kind === 'error' || result.kind === 'timeout');
  const screen = result ? (ended ? result.out : now?.out ?? '') : '';
  const vars = now ? Object.entries(now.vars) : [];
  // Relief 19 Nov 18:07 D2b: in the page, Run sat under the workspace and the zone's foot cut it at 1600-1920. Inline, Run
  // leads the head row, so it is in view at first paint whatever the picture's height; a run then brings the stage into view.
  const side = useRef<HTMLElement>(null);
  const runInline = () => {
    doRun();
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => side.current?.scrollIntoView?.({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }));
  };
  const runRow = (onRun: () => void) => <div className="block-sandbox-run">
    <button type="button" className="trace-btn" data-primary="" onClick={onRun}>{c.run}</button>
    {result && !ended && <button type="button" className="trace-btn" onClick={runner.runAll}>{c.fast}</button>}
  </div>;
  // One workspace at a time: in the page (inline) or in the dialog, never both (one Blockly editor per program).
  const body = <div className="block-sandbox-body">
          <BlockEditor value={program ?? EMPTY} locale={locale} look={look} onRun={doRun}
            onChange={value => { setProgram(value); setRun(null); }}
            debug={result && !ended && now ? { line: now.line, notes: NO_NOTES } : null} errorLine={failed ? result.line : null}/>
          <section ref={side} className="block-sandbox-side" aria-label={c.screen}>
            {look === 'blockly' && (program ?? '').includes('text_prompt') && <label className="block-sandbox-input">{c.input}
              <textarea value={answers} rows={2} translate="no" lang="en" dir="ltr" onChange={event => { setAnswers(event.target.value); setRun(null); }}/>
            </label>}
            {(open || !inline) && runRow(doRun)}
            {look === 'scratch' && <ReplayStage run={result} at={ended ? Infinity : runner.at} label={c.stage}/>}
            <pre className="block-sandbox-screen" translate="no" lang="en" dir="ltr" aria-label={c.screen}>{result ? screen || c.nothing : c.wait}</pre>
            {failed && <p className="block-sandbox-error" role="alert">{result.kind === 'timeout' ? blockCopy[locale].timeout : `${c.error}: ${result.error}`}</p>}
            {vars.length > 0 && <ul className="block-sandbox-boxes" aria-label={c.boxes} translate="no" lang="en" dir="ltr">
              {vars.map(([name, value]) => <li key={name} className="trace-chip">{name} = {value}</li>)}
            </ul>}
            <p className="trace-sr" role="status">{result && ended ? `${c.screen}: ${result.out || c.nothing}` : ''}</p>
          </section>
        </div>;
  const head = <div className="block-sandbox-inline-head" data-look={look} lang={locale}>
    {!open && runRow(runInline)}
    <button type="button" className="trace-btn" onClick={() => load(EMPTY)}>{c.empty}</button>
    <button ref={opener} type="button" className="trace-btn block-sandbox-open" aria-haspopup="dialog" onClick={start}><Sparkles size={18} strokeWidth={2.4} aria-hidden="true"/><span>{c.bigger}</span></button>
  </div>;
  return <>
    {inline
      ? <div className="block-sandbox-inline" data-look={look} lang={locale}>
          {headSlot ? createPortal(head, headSlot) : head}
          {!open && body}
        </div>
      : <button ref={opener} type="button" className="trace-btn block-sandbox-open" aria-haspopup="dialog" onClick={start}><Sparkles size={18} strokeWidth={2.4} aria-hidden="true"/><span>{c.open}</span></button>}
    {open && createPortal(
      <div ref={box} className="block-sandbox" data-look={look} role="dialog" aria-modal="true" aria-labelledby="block-sandbox-title" aria-describedby="block-sandbox-lead" tabIndex={-1} lang={locale}
        onKeyDown={event => { if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); setOpen(false); } }}>
        <header className="block-sandbox-head">
          <h2 id="block-sandbox-title">{c.title}</h2>
          <p id="block-sandbox-lead">{c.lead}</p>
          <button type="button" className="trace-btn" onClick={() => load(EMPTY)}>{c.empty}</button>
          {code !== EMPTY && <button type="button" className="trace-btn" onClick={() => load(code)}>{c.mine}</button>}
          <button type="button" className="trace-btn" onClick={() => setOpen(false)}>{c.close}</button>
        </header>
        {body}
      </div>, document.body)}
  </>;
}

function engineFor(look: BlockLook): CodeEngine {
  const Editor = forwardRef<PythonEditorHandle, PythonEditorProps>(function LookEditor(props, ref) { return <BlockEditor ref={ref} {...props} look={look}/>; });
  return {
    Editor,
    run: async (code, input) => runProgram(code, input, look, true),
    runCases: async (code, inputs) => inputs.map(input => runProgram(code, input, look)),
    lines: programLines,
    Program: function Program({ code, label }) { return <BlockProgramView code={code} label={label} look={look}/>; },
    Stage: look === 'scratch' ? ReplayStage : BlockGate,
    // A Scratch look is checked on where the sprite ends, not on lines shown, so it names no block (Relief M4 gate minor 1).
    notYet: look === 'scratch' ? undefined : notYetBlock,
    stageSays: look === 'scratch' ? stageSays : undefined,
    // ReplayStage's R2 end, which CodeTask's replay then steps to as well (FIX-V, Relief 1 Nov 02:44 item 4).
    endFirst: look === 'scratch' ? lesson => !!stage3dOf(lesson) : undefined,
    stageWhy: stageWhyOf(look),
    Sandbox: function Sandbox({ code, locale }) { return <BlockSandbox code={code} locale={locale} look={look}/>; },
    copy: blockCopy,
  };
}
const engines: Record<BlockLook, CodeEngine> = { blockly: engineFor('blockly'), scratch: engineFor('scratch') };

/** A Blockly or Scratch-look lesson's code step: the Python code step with the block engine (PyStepsPlayer loads it lazily). */
export const BlocklyCodeTask = (props: CodeTaskProps) => <CodeTask {...props} engine={engines.blockly}/>;
export const ScratchCodeTask = (props: CodeTaskProps) => <CodeTask {...props} engine={engines.scratch}/>;
