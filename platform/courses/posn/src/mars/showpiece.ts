import * as BlocklyCore from 'blockly/core';
import { javascriptGenerator } from 'blockly/javascript';
import { runBlocks, type BlockProgram } from '../blocks/run.ts';
import { runRover, starterBlocks } from '../blocks/rover.ts';
import { exhibition, exhibitionChecks } from './m1l5.ts';

const Blockly = (BlocklyCore as unknown as { default?: typeof BlocklyCore }).default ?? BlocklyCore;
export type Story = 'power' | 'rocks';
export type Spot = 'A' | 'B';
export const lines = {
  solar: { en: 'Panels open!', th: 'กางแผงแล้ว' },
  light: { en: 'Lights on!', th: 'ไฟติดแล้ว' },
  case: { en: 'Case open!', th: 'เปิดกล่องหินแล้ว' },
  scan: { en: 'Rock scanned!', th: 'สแกนหินแล้ว' },
};
export type Message = keyof typeof lines;
export const stories: Record<Story, readonly Message[]> = { power: ['solar','light'], rocks: ['case','scan'] };
export const exhibitTypes = ['rover_exhibit','rover_say'] as const;
export const exhibitionPalette = [...exhibition.palette, ...exhibitTypes];
type Locale = 'en' | 'th';
let language: Locale = 'en';
let registered = false;

// Only a project workspace registers the two new types. Keep the common runner and HKICO types untouched.
export function defineExhibits(locale: Locale) {
  language = locale;
  if (registered) return;
  // Localize each new instance when the workspace changes language, not the saved field values.
  Blockly.Blocks.rover_exhibit = { init(this: BlocklyCore.Block) {
    this.jsonInit({ message0: language === 'th' ? 'เมื่อแตะ %1' : 'when tapped %1',
      args0: [{ type: 'field_dropdown', name: 'SPOT', options: [['A','A'],['B','B']] }],
      hat: 'cap', nextStatement: null, colour: '#ffbf00' });
  } };
  Blockly.Blocks.rover_say = { init(this: BlocklyCore.Block) {
    const messages = Object.entries(lines).map(([id, label]) => [label[language], id]);
    this.jsonInit({ message0: language === 'th' ? 'พูด %1' : 'say %1',
      args0: [{ type: 'field_dropdown', name: 'MESSAGE', options: messages }],
      previousStatement: null, colour: '#c9e7f0' });
  } };
  javascriptGenerator.forBlock.rover_exhibit = () => '';
  javascriptGenerator.forBlock.rover_say = block =>
    `window.rover.say(${JSON.stringify(block.getFieldValue('MESSAGE'))});\n`;
  registered = true;
}

type Saved = { type: string; fields?: { SPOT?: string; MESSAGE?: string; TIMES?: number };
  inputs?: { STACK?: { block?: Saved } }; next?: { block?: Saved }; disabled?: boolean; enabled?: boolean };
const programOf = (blocks: object[]): BlockProgram => ({ blocks: { languageVersion: 0, blocks } });
const stacks = (program: BlockProgram) => (program as { blocks?: { blocks?: Saved[] } }).blocks?.blocks ?? [];
export function starterProject(): BlockProgram {
  const start = starterBlocks(exhibition.starter).blocks.blocks;
  // Each sign has a separate script. The duplicate lines invite the learner to make the signs different.
  return programOf([...start, ...['A','B'].map((SPOT, i) => ({
    type: 'rover_exhibit', fields: { SPOT }, x: 12, y: 302 + i * 154,
    next: { block: { type: 'rover_say', fields: { MESSAGE: 'solar' } } },
  }))]);
}

export interface ProjectDraft { story: Story | null; program: BlockProgram }
export function openProject(code: string): ProjectDraft {
  try {
    const d = JSON.parse(code);
    // Blockly serializes an empty workspace as {}. Respect an intentional blank canvas.
    if (d?.v === 2 && d.program && typeof d.program === 'object' && !Array.isArray(d.program) &&
        Object.keys(d.program).length === 0) d.program = programOf([]);
    if (d?.v === 2 && Array.isArray(d.program?.blocks?.blocks)) {
      return { story: d.story === 'power' || d.story === 'rocks' ? d.story : null, program: d.program };
    }
  } catch { /* A new learner has no project yet. */ }
  return { story: null, program: starterProject() };
}

// Check only runnable flag code. Keep the flat-expanding Rover repeat bounded and meaningful.
export function runShow(program: BlockProgram) {
  const flags = stacks(program).filter(b => b.type === 'rover_flag');
  const invalid = () => ({ run: runRover(programOf([]), exhibition.map), loop: false });
  if (flags.length !== 1) return invalid();
  let count = 1;
  let hasDriveLoop = false;
  for (let b = flags[0].next?.block; b; b = b.next?.block) {
    if (++count > exhibition.maxBlocks || b.disabled || b.enabled === false) return invalid();
    if (b.type === 'rover_repeat') {
      let drives = false;
      for (let step = b.inputs?.STACK?.block; step; step = step.next?.block) {
        if (++count > exhibition.maxBlocks || step.disabled || step.enabled === false ||
            !['rover_left','rover_right','rover_forward'].includes(step.type)) return invalid();
        if (step.type === 'rover_forward') drives = true;
      }
      if (!drives) return invalid();
      hasDriveLoop ||= Number(b.fields?.TIMES) >= 2;
    } else if (!['rover_forward','rover_left','rover_right','rover_drop'].includes(b.type)) return invalid();
  }
  const run = runRover(programOf(flags), exhibition.map, exhibition.maxBlocks);
  return { run, loop: hasDriveLoop && run.steps.some(step => step.did === 'lap' && step.lap === 2) };
}

// A tap dispatches exactly its own hat. Loose say blocks and duplicate handlers never earn a check.
export function activateSign(program: BlockProgram, spot: Spot): Message | undefined {
  const hats = stacks(program).filter(b => b.type === 'rover_exhibit' && b.fields?.SPOT === spot);
  const say = hats[0]?.next?.block;
  if (hats.length !== 1 || say?.type !== 'rover_say' || say.next?.block ||
      !Object.hasOwn(lines, say.fields?.MESSAGE ?? '') || hats[0].disabled || hats[0].enabled === false ||
      say.disabled || say.enabled === false) return;
  let message: Message | undefined;
  const result = runBlocks(programOf(hats), [], { rover: { say: (id: Message) => { message = id; } } });
  return result.error ? undefined : message;
}

export type SignState = Partial<Record<Spot, Message>>;
export function assessShow(story: Story | null, show: ReturnType<typeof runShow> | null, signs: SignState) {
  const distinct = !!story && stories[story].every(id => id === signs.A || id === signs.B);
  const passed = [!!story, !!show?.run.passed, !!show?.loop, distinct];
  return exhibitionChecks.map((check,i) => ({ ...check, passed: passed[i] }));
}
