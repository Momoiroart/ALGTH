import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { runProgram } from '../blocks/program.ts';
import { runSprite } from '../blocks/sprite.ts';
import { num, program, set, spriteSamples } from '../blocks/samples.ts';
import type { BlockProgram } from '../blocks/run.ts';
import type { PyRunnerStep } from './types.ts';
import { hkicoIsland, islandCopy, islandFrame } from './islands-hkico.ts';
import { trekFrame, trekState } from './trek.ts';
import { hkicoSc1L1 } from './hkico-sc1-l1.ts';
import { hkicoSc1L2 } from './hkico-sc1-l2.ts';
import { hkicoSc1L3 } from './hkico-sc1-l3.ts';
import { hkicoSc1L4 } from './hkico-sc1-l4.ts';
import { hkicoBl1L1 } from './hkico-bl1-l1.ts';
import { hkicoBl1L2 } from './hkico-bl1-l2.ts';
import { hkicoBl1L3 } from './hkico-bl1-l3.ts';
import { hkicoBl1L4 } from './hkico-bl1-l4.ts';
import { hkicoPy1L1 } from './hkico-py1-l1.ts';
import { hkicoPy1L2 } from './hkico-py1-l2.ts';
import { hkicoPy1L3 } from './hkico-py1-l3.ts';
import { hkicoPy1L4 } from './hkico-py1-l4.ts';
import { hkicoPy1L5 } from './hkico-py1-l5.ts';
import { hkicoPy1Final } from './hkico-py1-final.ts';
import { hkicoPy2L1 } from './hkico-py2-l1.ts';
import { hkicoPy2L2 } from './hkico-py2-l2.ts';
import { hkicoPy2L3 } from './hkico-py2-l3.ts';
import { hkicoPy2L4 } from './hkico-py2-l4.ts';
import { hkicoPy2Final } from './hkico-py2-final.ts';
import { hkicoPy3L1 } from './hkico-py3-l1.ts';
import { hkicoPy3L2 } from './hkico-py3-l2.ts';
import { hkicoPy3L3 } from './hkico-py3-l3.ts';
import { hkicoPy3L4 } from './hkico-py3-l4.ts';
import { hkicoPy3L5 } from './hkico-py3-l5.ts';
import { hkicoPy3Final } from './hkico-py3-final.ts';
import { hkicoPy4L1 } from './hkico-py4-l1.ts';
import { hkicoPy4L2 } from './hkico-py4-l2.ts';
import { hkicoPy4L3 } from './hkico-py4-l3.ts';
import { hkicoPy4L4 } from './hkico-py4-l4.ts';
import { hkicoPy4L5 } from './hkico-py4-l5.ts';
import { hkicoPy4Final } from './hkico-py4-final.ts';
import { hkicoPy5L1 } from './hkico-py5-l1.ts';
import { hkicoPy5L2 } from './hkico-py5-l2.ts';
import { hkicoPy5L3 } from './hkico-py5-l3.ts';
import { hkicoPy5L4 } from './hkico-py5-l4.ts';
import { hkicoPy5L5 } from './hkico-py5-l5.ts';
import { hkicoPy5Final } from './hkico-py5-final.ts';

const route = program(['x position'], set('x position', num(999)),
  { type: 'sprite_go_to', inputs: { X: num(-12), Y: num(7) } },
  { type: 'sprite_pen_down' },
  { type: 'sprite_change_x', inputs: { DX: num(20) } },
  { type: 'sprite_change_y', inputs: { DY: num(-4) } });
const result = runProgram(JSON.stringify(route), '', 'scratch', true);

const scratch = { 'hkico-sc1-l1': 'coordinates', 'hkico-sc1-l2': 'heading', 'hkico-sc1-l3': 'repeat', 'hkico-sc1-l4': 'variables' } as const;
const lessons = Object.keys(scratch) as (keyof typeof scratch)[];
const stories = { 'hkico-sc1-l1': hkicoSc1L1, 'hkico-sc1-l2': hkicoSc1L2, 'hkico-sc1-l3': hkicoSc1L3, 'hkico-sc1-l4': hkicoSc1L4 } as const;
// C4: Blockly has no sprite; its own runner and boxes are Pong's board at camp (C9: Pong's desert expedition).
const blockly = { 'hkico-bl1-l1': hkicoBl1L1, 'hkico-bl1-l2': hkicoBl1L2, 'hkico-bl1-l3': hkicoBl1L3, 'hkico-bl1-l4': hkicoBl1L4 } as const;
// C5: HKICO Python modules one and two; the line runner and its boxes are the board, at each module's own place.
const python = {
  'hkico-py1-l1': hkicoPy1L1, 'hkico-py1-l2': hkicoPy1L2, 'hkico-py1-l3': hkicoPy1L3, 'hkico-py1-l4': hkicoPy1L4,
  'hkico-py1-l5': hkicoPy1L5, 'hkico-py1-final': hkicoPy1Final,
  'hkico-py2-l1': hkicoPy2L1, 'hkico-py2-l2': hkicoPy2L2, 'hkico-py2-l3': hkicoPy2L3, 'hkico-py2-l4': hkicoPy2L4,
  'hkico-py2-final': hkicoPy2Final,
  // C6: modules three (night watch at the oasis) and four (Nana's workshop).
  'hkico-py3-l1': hkicoPy3L1, 'hkico-py3-l2': hkicoPy3L2, 'hkico-py3-l3': hkicoPy3L3, 'hkico-py3-l4': hkicoPy3L4,
  'hkico-py3-l5': hkicoPy3L5, 'hkico-py3-final': hkicoPy3Final,
  'hkico-py4-l1': hkicoPy4L1, 'hkico-py4-l2': hkicoPy4L2, 'hkico-py4-l3': hkicoPy4L3, 'hkico-py4-l4': hkicoPy4L4,
  'hkico-py4-l5': hkicoPy4L5, 'hkico-py4-final': hkicoPy4Final,
  // C7: module five, the sand-boat yard (classes).
  'hkico-py5-l1': hkicoPy5L1, 'hkico-py5-l2': hkicoPy5L2, 'hkico-py5-l3': hkicoPy5L3, 'hkico-py5-l4': hkicoPy5L4,
  'hkico-py5-l5': hkicoPy5L5, 'hkico-py5-final': hkicoPy5Final,
} as const;
const place = {
  'hkico-py-operators': ['camp', 'แคมป์'], 'hkico-py-collections': ['supply tent', 'เต็นท์เสบียง'],
  'hkico-py-loops': ['oasis', 'โอเอซิส'], 'hkico-py-functions': ['workshop', 'โรงช่าง'],
  'hkico-py-classes': ['sand-boat yard', 'อู่เรือทราย'],
} as const;
// C9 (Owner, Relief 23:00): every card tells Pong's desert expedition; the old coast story is gone from all of them.
// C9b (Relief 00:29): widened to every coast word; not ทะเล, which sits inside ทะเลทราย (desert). The one bridge from the
// passenger boat to the Ferry class in the code is allowed.
const oldCoastEn = /beacon|lighthouse|\bdock|shipyard|\bwun\b|keeper|ferry|island|\bships?\b|\bsea\b|coast/i;
const oldCoastTh = /ประภาคาร|ท่าเรือ|อู่ต่อเรือ|วุ้น|ผู้ดูแล|เรือข้ามฟาก|เกาะ|ชายฝั่ง/;
const unbridged = (text: string) => text.replace('(Ferry in the code)', '').replace('(Ferry ในโค้ด)', '');
const registered = [...lessons, ...Object.keys(blockly), ...Object.keys(python)];
// A lesson with no code step (a module final) has no code lines; every other island has both.
const codeModes = (id: string) => (python[id as keyof typeof python] ?? blockly[id as keyof typeof blockly])?.steps
  .flatMap(step => step.ask.kind === 'code' ? [step.ask.mode] : []) ?? ['fix', 'write'];
const micro = (value: number) => Math.round(value * 1e6) / 1e6 + 0;
const snap = (value: unknown): unknown => typeof value === 'number' ? micro(value)
  : Array.isArray(value) ? value.map(snap)
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, snap(item)])) : value;

describe('HKICO presentation registry', () => {
  it('is explicit and does not turn unknown or prototype names into lessons', () => {
    for (const id of lessons) expect(hkicoIsland(id)?.mechanic).toBe(scratch[id]);
    for (const id of [...Object.keys(blockly), ...Object.keys(python)]) expect(hkicoIsland(id)?.mechanic).toBe('board');
    for (const id of ['unknown', 'hkico-sc1-l5', 'hkico-bl1-l5', 'hkico-py1-l6', 'hkico-py2-l5', 'hkico-py3-l6', 'hkico-py4-l6', 'hkico-py5-l6', 'hkico-py6-l1', 'hkico-py1', 'constructor', 'toString', '__proto__']) {
      expect(hkicoIsland(id)).toBeUndefined();
    }
  });
  it.each(Object.entries(blockly))('%s is a Blockly lesson whose fix and write steps the board card names (C4)', (id, lesson) => {
    expect(lesson.id).toBe(id);
    expect(lesson.language).toBe('blockly');
    const modes = lesson.steps.flatMap(step => step.ask.kind === 'code' ? [step.ask.mode] : []);
    expect(modes.length).toBeGreaterThan(0);
    for (const mode of modes) expect(hkicoIsland(id)!.code![mode]).toBeDefined();
    // The board reads the lesson's own runner: no sprite, so the copy never sends the child to a stage.
    const island = hkicoIsland(id)!;
    const lines = [island.title, island.locked, island.mission, island.learn, island.code!.fix, island.code!.write];
    for (const line of lines) expect(line.en).not.toMatch(/sprite|stage|character/i);
    for (const line of lines) expect(line.th).not.toMatch(/ตัวละคร|เวที/);
    // C4 fix (Relief 20:06 C4-1): the title shows in every card state, a look back included, so it names the board's
    // owner, Pong (C9). T2 (Relief 20:29): the story lines (mission, fix, write) each name Pong on their own. The locked
    // and learn lines are short how-to hints shown only under that title, so they are not asked to repeat the name.
    for (const line of [island.title, island.mission, island.code!.fix, island.code!.write]) {
      expect(line.en).toContain('Pong');
      expect(line.th).toContain('ป๋อง');
    }
    // C4-4: a code line tells the same story in both languages (the 'number test' is การทดสอบตัวเลข).
    if (id === 'hkico-bl1-l4') {
      expect(island.code!.fix.en).toContain('number test');
      expect(island.code!.fix.th).toContain('การทดสอบตัวเลข');
    }
  });
  it.each(Object.entries(python))('%s is an HKICO Python lesson whose card names its own place and code steps (C5)', (id, lesson) => {
    expect(lesson.id).toBe(id);
    expect(lesson.language).toBe('python');
    const island = hkicoIsland(id)!;
    const modes = codeModes(id);
    // A module final has no code step and so no code lines; a lesson has a line for each of its code steps, and no more.
    if (id.endsWith('-final')) expect(modes).toEqual([]);
    else expect(modes.length).toBeGreaterThan(0);
    expect(Object.keys(island.code ?? {}).sort()).toEqual([...modes].sort());
    // The line runner is the board: no sprite, so no line the card can show sends the child to a stage.
    const lines = [island.title, island.mission, island.locked, island.learn, ...Object.values(island.code ?? {})];
    for (const line of lines) expect(line.en).not.toMatch(/sprite|stage|character/i);
    for (const line of lines) expect(line.th).not.toMatch(/ตัวละคร|เวที/);
    // The card is set in the lesson's own module place. The title shows in every card state (the first one seen, a look
    // back included), so the title itself names the place (C4 fix, Relief 20:06), and so does the mission (C9: the five
    // desert places of Pong's expedition).
    const [en, th] = place[lesson.module as keyof typeof place];
    expect(island.title.en).toContain(en);
    expect(island.mission.en).toContain(en);
    // C6-17: in Thai the card sets the scene with a place phrase (at, in, on the place), not only "the place's".
    for (const line of [island.title, island.mission]) expect(line.th).toMatch(new RegExp(`(ที่|ใน|บน)${th}`));
    // C6-8 (Relief 20:41), C9: the workshop is Nana's workshop, so a functions card names Nana too.
    if (lesson.module === 'hkico-py-functions') {
      for (const line of [island.title, island.mission]) {
        expect(line.en).toContain('Nana');
        expect(line.th).toContain('นานา');
      }
    }
    // C5-1 (Relief 20:29): a final says plainly that what was learned at the place comes together in this lesson.
    if (id.endsWith('-final')) {
      expect(island.mission.en).toContain('comes together in this lesson');
      expect(island.mission.th).toContain('มารวมอยู่ในบทนี้');
      expect(island.mission.th).not.toContain('มารวมกันที่นี่');
    }
  });
  it('tells Pong’s desert expedition on every card, with none of the old coast story left (C9)', () => {
    for (const id of registered) {
      const island = hkicoIsland(id)!;
      const lines = [island.title, island.mission, island.locked, island.learn, ...Object.values(island.code ?? {})];
      for (const line of lines) {
        expect(unbridged(line.en)).not.toMatch(oldCoastEn);
        expect(unbridged(line.th)).not.toMatch(oldCoastTh);
      }
    }
  });
  // C9c (Relief 4d6c109f): Pong is the sprite, never something Pong owns.
  it('calls Pong the sprite, not Pong’s sprite (C9c)', () => {
    for (const id of registered) {
      const island = hkicoIsland(id)!;
      for (const line of [island.title, island.mission, island.locked, island.learn, ...Object.values(island.code ?? {})]) {
        expect(line.en).not.toContain('Pong’s sprite');
        expect(line.th).not.toContain('ตัวละครของป๋อง');
      }
    }
  });
  // C9b (Relief 00:29): the story header above each lesson's card tells the same desert story and names Pong.
  it.each(Object.entries({ ...stories, ...blockly, ...python }))('%s story header is desert words and names Pong (C9b)', (_, lesson) => {
    expect(unbridged(lesson.story.en)).not.toMatch(oldCoastEn);
    expect(unbridged(lesson.story.th)).not.toMatch(oldCoastTh);
    expect(lesson.story.en).toContain('Pong');
    expect(lesson.story.th).toContain('ป๋อง');
  });
  // C7-1 (Relief 20:36): the py5-l3 Learn line only says where to look. It never says a change reaches every object, which
  // would back a wrong sentence on that step; C7-2: the py5-l4 Learn line does not send the child to a special method.
  it('keeps the py5 Learn lines to where to look, without leaning to a sentence', () => {
    const l3 = hkicoIsland('hkico-py5-l3')!.learn;
    expect(l3.en).not.toMatch(/everyone|every object|all objects/i);
    expect(l3.th).not.toMatch(/ทุกออบเจกต์|ทุกดวง/);
    expect(l3.en).toContain('its own box or the class box');
    const l4 = hkicoIsland('hkico-py5-l4')!.learn;
    expect(l4.en).not.toMatch(/special method|__eq__|__str__/);
    expect(l4.th).not.toMatch(/เมธอดพิเศษ|__eq__|__str__/);
  });
  // C6 sweep (Relief 20:41): a Learn line may say where to look, never the rule a runner option tests. Each Python lesson
  // Learn line opens with a where-to-look verb and gives no rule after a colon (py5-l3 keeps Relief's own C7-1 line,
  // whose colon only names the two boxes to compare). C6-1, C6-2, C6-3/C6-14 are pinned as regressions.
  it.each(Object.keys(python).filter(id => !id.endsWith('-final')))('%s keeps its Learn line to where to look (C6 sweep)', id => {
    const learn = hkicoIsland(id)!.learn;
    expect(learn.en).toContain(' Use Check');
    const look = learn.en.slice(0, learn.en.indexOf(' Use Check'));
    expect(look).toMatch(/^(Watch|Compare|Count|Write|Trace)\b/);
    if (id !== 'hkico-py5-l3') expect(look).not.toContain(':');
    expect(learn.th).not.toMatch(/เสมอ|เพราะ/);
    const both = `${learn.en} ${learn.th}`;
    if (id === 'hkico-py3-l2') expect(both).not.toMatch(/first time|stops|ครั้งแรก|หยุด/);
    if (id === 'hkico-py3-l3') expect(both).not.toMatch(/leaves the loop|next round|ออกจากลูป|รอบถัดไป/);
    if (id === 'hkico-py3-l4') expect(both).not.toMatch(/skipped|ถูกข้าม/);
    if (id === 'hkico-py4-l1') expect(both).not.toMatch(/not the same|ไม่เหมือน/);
    if (id === 'hkico-py4-l2') expect(both).not.toMatch(/usual setting|not named|ค่าปกติ|ไม่ได้เรียกชื่อ/);
    if (id === 'hkico-py4-l3') expect(both).not.toMatch(/same list|ลิสต์เดียวกัน/);
    if (id === 'hkico-py4-l4') expect(both).not.toMatch(/every part|keeps some|only changes the order|ทุกชิ้น|บางชิ้น|แค่ลำดับ/);
    if (id === 'hkico-py4-l5') expect(both).not.toMatch(/empty crate|one by one|ลังว่าง|ทีละชั้น/);
  });
  // C8 (Relief 21:04): the Scratch and Blockly Learn lines also say only where to look, with no rule after a colon.
  // bl1-l4 no longer gives the else-if rule (C8-1) and bl1-l3 no longer restates the letter-count tick (C8-2).
  it.each([...lessons, ...Object.keys(blockly)])('%s keeps its Learn line to where to look (C8)', id => {
    const learn = hkicoIsland(id)!.learn;
    expect(learn.en).toContain(' Use Check');
    const look = learn.en.slice(0, learn.en.indexOf(' Use Check'));
    expect(look).toMatch(/^(Watch|Compare|Count)\b/);
    expect(look).not.toContain(':');
    expect(learn.th).not.toMatch(/เสมอ|เพราะ/);
    const both = `${learn.en} ${learn.th}`;
    if (id === 'hkico-bl1-l4') expect(both).not.toMatch(/first true|only the first|ทางแรก/);
    if (id === 'hkico-bl1-l3') expect(both).not.toMatch(/first one|as Blockly|ตัวแรก/);
    if (id === 'hkico-bl1-l2') expect(both).not.toMatch(/divide, remainder|own value|ให้ค่าต่างกัน/);
    if (id === 'hkico-sc1-l3') expect(both).not.toMatch(/run again each time|ทำงานซ้ำทุกรอบ/);
  });
  // C6-12 (Relief 20:41) and the sweep: these fix starters stop with an error on their first visible case (found by
  // running each starter once), so their fix line says so instead of "the output is not right".
  const crashingStarters = ['hkico-py1-l2', 'hkico-py1-l4', 'hkico-py2-l1', 'hkico-py2-l3', 'hkico-py3-l1', 'hkico-py4-l1',
    'hkico-py4-l3', 'hkico-py4-l5', 'hkico-py5-l1', 'hkico-py5-l2', 'hkico-py5-l4', 'hkico-py5-l5'];
  it.each(crashingStarters)('%s says its fix starter stops with an error (C6-12)', id => {
    const fix = hkicoIsland(id)!.code!.fix;
    expect(fix.en).toContain('stops with an error');
    expect(fix.en).not.toMatch(/not right/);
    expect(fix.th).toContain('หยุดพร้อมข้อผิดพลาด');
    expect(fix.th).not.toContain('ไม่ถูก');
  });
  // C8-5 (Relief 21:04): the converse. A fix starter that does not stop with an error never says it does.
  it.each(Object.keys(python).filter(id => !id.endsWith('-final') && !crashingStarters.includes(id)))('%s does not claim its fix starter stops with an error (C8)', id => {
    const fix = hkicoIsland(id)!.code?.fix;
    if (!fix) return;
    expect(fix.en).not.toContain('stops with an error');
    expect(fix.th).not.toContain('หยุดพร้อมข้อผิดพลาด');
  });
  // C8-4: the py5-l5 fix line sends the child to run it and read what happens, and leaves the name question to the run.
  it('keeps the py5-l5 fix line to running and reading what happens (C8)', () => {
    const fix = hkicoIsland('hkico-py5-l5')!.code!.fix;
    expect(fix.en).toContain('read what happens');
    expect(fix.th).toContain('อ่านสิ่งที่เกิดขึ้น');
    expect(`${fix.en} ${fix.th}`).not.toMatch(/gets a name|ได้ชื่อ/);
  });
  // C8-4: the py3-l1 Thai mission opens with the time of the watch, "ตอนเฝ้ายามกลางคืน…".
  it('opens the py3-l1 Thai mission with the night watch time (C8)', () => {
    expect(hkicoIsland('hkico-py3-l1')!.mission.th.startsWith('ตอนเฝ้ายามกลางคืน')).toBe(true);
  });
  // C6-15 (Relief 20:41): the module finals use the accepted C5 locked wording.
  it.each(['hkico-py1-final', 'hkico-py2-final', 'hkico-py3-final', 'hkico-py4-final'])('%s locked line works line by line (C6-15)', id => {
    const locked = hkicoIsland(id)!.locked;
    expect(locked.en).toContain('Work each question out from the code, line by line, on paper first.');
    expect(locked.th).toContain('ไล่โค้ดทีละบรรทัดบนกระดาษก่อน');
  });
  it.each(registered)('%s has both languages for teaching, locked, loading and recovery states, without assessment fields', id => {
    const island = hkicoIsland(id)!;
    const modes = codeModes(id);
    // Q7: `game` and `place` are presentation too (the trail's look and where it ends), never an assessment field.
    // P2: `play` names the stage's game (its rounds and copy live in pysteps/games), presentation too.
    const keys = Object.keys(island).filter(key => key !== 'game' && key !== 'place' && key !== 'play').sort();
    expect(keys).toEqual(modes.length ? ['code', 'learn', 'locked', 'mechanic', 'mission', 'title'] : ['learn', 'locked', 'mechanic', 'mission', 'title']);
    if (island.game !== undefined || island.place !== undefined) expect([island.game, typeof island.place]).toEqual(['trail', 'string']);
    if (island.play !== undefined) expect(['lookup', 'jugs', 'lantern', 'lamps', 'sign', 'flags', 'desk', 'crates', 'sorter', 'bundles', 'shelf', 'tentExam', 'range', 'tally', 'signals', 'dawn', 'tower', 'loopExam', 'recipes', 'knobs', 'drawers', 'belt', 'nested', 'funExam', 'blueprints', 'fleet', 'special', 'ferry', 'yardExam']).toContain(island.play);
    if (modes.length) expect(Object.keys(island.code!).sort()).toEqual(['fix', 'write']);
    for (const locale of ['en', 'th'] as const) {
      for (const key of ['title', 'mission', 'locked', 'learn'] as const) expect(island[key][locale].length).toBeGreaterThan(10);
      // Plain story only, no numbers (Arabic or Thai digits, T4 Relief 20:36): no target, end place or answer leaks
      // into the island copy (C2, C3).
      for (const key of ['title', 'mission', 'locked', 'learn'] as const) expect(island[key][locale]).not.toMatch(/[\d๐-๙]/);
      for (const mode of modes) {
        expect(island.code![mode][locale].length).toBeGreaterThan(10);
        expect(island.code![mode][locale]).not.toMatch(/[\d๐-๙]/);
      }
      expect(Object.keys(islandCopy[locale])).toEqual(Object.keys(islandCopy.en));
      expect(Object.values(islandCopy[locale]).every(value => value.length > 0)).toBe(true);
    }
    expect(island.learn.en).toContain('does not pass');
    expect(island.locked.th).toContain('ตรวจคำตอบ');
    // Each island has its own name and story, in both languages.
    for (const other of registered.filter(other => other !== id)) {
      expect(hkicoIsland(other)!.title.en).not.toBe(island.title.en);
      expect(hkicoIsland(other)!.title.th).not.toBe(island.title.th);
    }
  });
  it.each(lessons.filter(id => id !== 'hkico-sc1-l1'))('%s promises only what its island stage draws and names Pong (C3 r2, C9)', id => {
    const island = hkicoIsland(id)!;
    const lines = (locale: 'en' | 'th') => [island.title, island.mission, island.locked, island.learn, island.code!.fix, island.code!.write].map(text => text[locale]);
    // No goal or step reaches this stage, so no dock, lamp to walk round or number cards appear on it.
    for (const line of lines('en')) expect(line).not.toMatch(/dock|lamp|card/i);
    for (const line of lines('th')) expect(line).not.toMatch(/ท่าเรือ|ตะเกียง|การ์ด/);
    // Pong is named wherever a card or locked stage line can be the first one seen (C9c: Pong is the sprite).
    for (const key of ['title', 'mission', 'locked'] as const) {
      expect(island[key].en).toContain('Pong');
      expect(island[key].th).toContain('ป๋อง');
    }
    for (const mode of ['fix', 'write'] as const) {
      expect(island.code![mode].en).toContain('Pong, the sprite,');
      expect(island.code![mode].th).toContain('ป๋อง (sprite)');
    }
  });
});

describe('C3: registering a lesson moves its replay to the frame runtime without changing what it shows', () => {
  it.each(lessons)('%s: every public program runs whole, aligned, and ends as the old sprite tracer did', id => {
    const programs = JSON.parse(readFileSync(new URL(`./${id}.programs.json`, import.meta.url), 'utf8')) as Record<string, { blocks?: BlockProgram }>;
    const runners = JSON.parse(readFileSync(new URL(`./${id}.runner.json`, import.meta.url), 'utf8')) as Record<string, PyRunnerStep[]>;
    const withBlocks = Object.entries(programs).filter(([, entry]) => entry.blocks);
    expect(withBlocks.length).toBeGreaterThan(0);
    for (const [name, { blocks }] of withBlocks) {
      const run = runProgram(JSON.stringify(blocks), '', 'scratch', true);
      expect(run.kind, name).toBe('ok');
      expect(run.traceCut, name).toBe(false);
      expect(run.frames, name).toHaveLength(run.steps!.length);
      for (let at = 0; at < run.steps!.length; at++) expect(islandFrame(run.frames!, run.steps!, run.steps!, at), name).toBe(run.frames![at]);
      const old = runSprite(blocks!);
      const end = run.frames!.at(-1)!;
      expect(end.sprite, name).toEqual(old.sprite);
      // Turns through sin/cos leave ~1e-14 drift in the frame runtime's path points (e.g. -49.99999999999999 for -50);
      // that is below a pixel, so path points are compared at a micro-unit, not bit for bit.
      expect(snap(end.strokes), name).toEqual(snap(old.strokes));
      expect(snap(end.walks), name).toEqual(snap(old.walks));
      if (runners[name]) {
        expect(run.frames, name).toHaveLength(runners[name].length);
        runners[name].forEach((step, at) => {
          const frame = islandFrame(run.frames!, run.steps!, runners[name], at);
          expect(frame, `${name} ${at}`).toBeDefined();
          // The recorded Learn runner and the stage frame agree on where the sprite is and which way it points.
          for (const [label, key] of [['x position', 'x'], ['y position', 'y'], ['direction', 'direction']] as const) {
            if (step.vars[label] !== undefined) expect(micro(frame!.sprite[key]), `${name} ${at} ${label}`).toBe(micro(Number(step.vars[label])));
          }
        });
      }
    }
    // Every recorded Learn runner belongs to a public program the island can replay.
    for (const name of Object.keys(runners)) expect(programs[name]?.blocks, name).toBeDefined();
  });
});

describe('exact runtime frame selection', () => {
  it('uses sprite frames even when learner variables shadow coordinate labels', () => {
    expect(result.kind).toBe('ok');
    const steps = result.steps!;
    const frames = result.frames!;
    expect(steps.at(-1)?.vars['x position']).toBe('999');
    expect(islandFrame(frames, steps, steps, steps.length - 1)?.sprite).toMatchObject({ x: 8, y: 3 });
    expect(islandFrame(frames, steps, steps, 0)?.sprite).toMatchObject({ x: 0, y: 0 });
    // Frame 1 is before go-to; frame 2 is before pen-down, after go-to.
    expect(islandFrame(frames, steps, steps, 1)?.sprite).toMatchObject({ x: 0, y: 0 });
    expect(islandFrame(frames, steps, steps, 2)?.sprite).toMatchObject({ x: -12, y: 7 });
  });
  it('rewinds to the original path snapshots, including pen and loop turns', () => {
    for (const sample of spriteSamples) {
      const run = runProgram(JSON.stringify(sample.program), '', 'scratch', true);
      expect(run.kind).toBe('ok');
      const snapshots = JSON.stringify(run.frames);
      for (let at = run.steps!.length - 1; at >= 0; at--) {
        expect(islandFrame(run.frames!, run.steps!, run.steps!, at)).toBe(run.frames![at]);
      }
      expect(JSON.stringify(run.frames)).toBe(snapshots);
      expect(run.frames![0].strokes).toEqual([]);
      expect(run.frames![0].walks).toEqual([[[0, 0]]]);
      expect(run.frames!.at(-1)?.sprite).toMatchObject(sample.end);
    }
    expect(result.frames!.at(-1)!.strokes.length).toBeGreaterThan(0);
    expect(result.frames![0].strokes).toEqual([]);
  });
  it.each([-1, 0.5, NaN, Infinity, result.steps!.length])('rejects invalid index %s', at => {
    expect(islandFrame(result.frames!, result.steps!, result.steps!, at)).toBeUndefined();
  });
  it('fails closed for missing frames, a different count or line sequence', () => {
    expect(islandFrame(result.frames!.slice(1), result.steps!, result.steps!, 0)).toBeUndefined();
    expect(islandFrame(result.frames!, result.steps!, result.steps!.slice(1), 0)).toBeUndefined();
    const different = result.steps!.map((step, i) => i === 1 ? { ...step, line: 99 } : step);
    expect(islandFrame(result.frames!, result.steps!, different, 0)).toBeUndefined();
    expect(islandFrame([], [], [], 0)).toBeUndefined();
  });
  it('aligns the existing public Learn runner with its real block runtime (no private key imports)', () => {
    const programs = JSON.parse(readFileSync(new URL('./hkico-sc1-l1.programs.json', import.meta.url), 'utf8')) as Record<string, { blocks: BlockProgram }>;
    const runners = JSON.parse(readFileSync(new URL('./hkico-sc1-l1.runner.json', import.meta.url), 'utf8')) as Record<string, PyRunnerStep[]>;
    const run = runProgram(JSON.stringify(programs.place.blocks), '', 'scratch', true);
    expect(run.kind).toBe('ok');
    expect(run.traceCut).toBe(false);
    expect(run.frames).toHaveLength(runners.place.length);
    runners.place.forEach((step, at) => {
      const frame = islandFrame(run.frames!, run.steps!, runners.place, at);
      expect(frame).toBeDefined();
      expect(frame?.sprite.x).toBe(Number(step.vars['x position']));
      expect(frame?.sprite.y).toBe(Number(step.vars['y position']));
      expect(frame?.sprite.direction).toBe(Number(step.vars.direction));
    });
  });
});

// G4: Python module one walks to camp, module two to the supply tent; G5: module three to the oasis; G6: module four to
// Nana's workshop, module five to the sand-boat yard (the module cards' own places). Every Python lesson has the trail.
const pyModule = (n: number) => Object.keys(python).filter(id => id.startsWith(`hkico-py${n}-`));
const [py1, py2, py3, py4, py5] = [pyModule(1), pyModule(2), pyModule(3), pyModule(4), pyModule(5)];
const trailed = python;

describe('Q7 lesson games (G1: bl1-l1; G3: every Blockly lesson; G4: Python modules 1 and 2; G5: module 3; G6: modules 4 and 5)', () => {
  it('gives every Blockly lesson Pong’s trail ending at the oasis, and no Scratch lesson a game (its own stage)', () => {
    for (const lesson of Object.keys(blockly)) expect(hkicoIsland(lesson), lesson).toMatchObject({ game: 'trail', place: 'oasis' });
    for (const lesson of lessons) {
      expect(hkicoIsland(lesson)?.game).toBeUndefined();
    }
  });
  it('walks module 1 to camp, 2 to the supply tent, 3 to the oasis, 4 to Nana’s workshop and 5 to the sand-boat yard (G4-G6)', () => {
    expect(py1).toHaveLength(6); expect(py2).toHaveLength(5); expect(py3).toHaveLength(6); expect(py4).toHaveLength(6); expect(py5).toHaveLength(6);
    for (const lesson of py1) expect(hkicoIsland(lesson), lesson).toMatchObject({ game: 'trail', place: 'camp' });
    for (const lesson of py2) expect(hkicoIsland(lesson), lesson).toMatchObject({ game: 'trail', place: 'tent' });
    for (const lesson of py3) expect(hkicoIsland(lesson), lesson).toMatchObject({ game: 'trail', place: 'oasis' });
    for (const lesson of py4) expect(hkicoIsland(lesson), lesson).toMatchObject({ game: 'trail', place: 'nana' });
    for (const lesson of py5) expect(hkicoIsland(lesson), lesson).toMatchObject({ game: 'trail', place: 'yard' });
  });
  it.each(Object.entries(trailed))('%s walks one trail leg per step, all ahead before any answer (G4-G6)', (_id, lesson) => {
    const state = trekState(lesson.steps, {}, false);
    expect(state.legs).toHaveLength(lesson.steps.length);
    expect(state.legs.every(leg => leg === 'ahead')).toBe(true);
    expect(trekFrame(state).dots).toHaveLength(lesson.steps.length + 2);
  });
  it('gives every trail lesson a place, and POSN lessons nothing', () => {
    for (const lesson of registered) {
      const island = hkicoIsland(lesson);
      if (island?.game === 'trail') expect(['camp', 'tent', 'oasis', 'nana', 'yard']).toContain(island.place);
    }
    expect(hkicoIsland('posn-py1-l1')).toBeUndefined();
  });
  it.each(Object.entries(blockly))('%s walks one trail leg per step, all ahead before any answer (G3)', (_id, lesson) => {
    const state = trekState(lesson.steps, {}, false);
    expect(state.legs).toHaveLength(lesson.steps.length);
    expect(state.legs.every(leg => leg === 'ahead')).toBe(true);
    // The start, one dot per leg, then the oasis.
    expect(trekFrame(state).dots).toHaveLength(lesson.steps.length + 2);
  });
});