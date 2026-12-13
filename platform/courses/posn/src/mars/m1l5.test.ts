import { describe, expect, it } from 'vitest';
import * as Blockly from 'blockly/core';
import { marsCheckIds, marsLessons } from './m1l1.ts';
import { activateSign, assessShow, defineExhibits, openProject, runShow, starterProject } from './showpiece.ts';
import { starterBlocks } from '../blocks/rover.ts';

const build = (times = 2, a = 'solar', b = 'light') => {
  const blocks = starterBlocks(['rover_flag', { repeat: times, body: ['rover_forward','rover_forward','rover_left','rover_forward','rover_right'] }, 'rover_drop']);
  for (const [index, message] of [a, b].entries()) blocks.blocks.blocks.push({
    type: 'rover_exhibit', fields: { SPOT: index ? 'B' : 'A' },
    next: { block: { type: 'rover_say', fields: { MESSAGE: message } } },
  });
  return blocks;
};
describe('one open Mars exhibition', () => {
  it('registers four checks for one project', () => {
    expect(marsLessons['mars-m1l5'].missions).toHaveLength(1);
    expect(marsCheckIds('mars-m1l5')).toEqual(['project-plan', 'start-scene', 'repeat-effect', 'item-events']);
  });
  it.each(['th', 'en'] as const)('requires an actual flag run and both distinct signs in %s', lang => {
    defineExhibits(lang);
    expect(runShow(starterProject()).run.passed).toBe(false);
    const program = build();
    const show = runShow(program);
    expect(show.run.passed && show.loop).toBe(true);
    expect(assessShow('power', show, {}).map(c => c.passed)).toEqual([true,true,true,false]);
    const A = activateSign(program, 'A');
    expect(A).toBe('solar');
    expect(assessShow('power', show, { A }).every(c => c.passed)).toBe(false);
    const B = activateSign(program, 'B');
    expect(B).toBe('light');
    expect(assessShow('power', show, { A,B }).every(c => c.passed)).toBe(true);
    expect(assessShow('rocks', show, { A,B }).every(c => c.passed)).toBe(false);
    expect(assessShow(null, show, { A,B }).every(c => c.passed)).toBe(false);
    expect(assessShow('power', show, { A,B:A }).every(c => c.passed)).toBe(false);
  });
  it('accepts the second story with the signs in another order', () => {
    const p = build(2, 'scan', 'case');
    expect(assessShow('rocks',runShow(p),{A:activateSign(p,'A'),B:activateSign(p,'B')}).every(c=>c.passed)).toBe(true);
  });
  it.each(['th','en'] as const)('keeps editable dropdowns and triggers through Blockly save/load (%s)', locale => {
    defineExhibits(locale);
    const ws = new Blockly.Workspace();
    try {
      Blockly.serialization.workspaces.load(starterProject(), ws);
      expect(ws.getTopBlocks(false)).toHaveLength(3);
      const repeat = ws.getBlocksByType('rover_repeat', false)[0];
      repeat.setFieldValue(2, 'TIMES');
      const b = ws.getBlocksByType('rover_exhibit', false).find(hat => hat.getFieldValue('SPOT') === 'B')!;
      b.getNextBlock()!.setFieldValue('light', 'MESSAGE');
      expect(b.getNextBlock()!.getField('MESSAGE')!.getText()).toBe(locale === 'th' ? 'ไฟติดแล้ว' : 'Lights on!');
      const program = Blockly.serialization.workspaces.save(ws);
      const restored = openProject(JSON.stringify({ v: 2, story: 'power', program }));
      const signs = { A: activateSign(restored.program, 'A'), B: activateSign(restored.program, 'B') };
      expect(signs).toEqual({ A: 'solar', B: 'light' });
      expect(assessShow(restored.story, runShow(restored.program), signs).every(c => c.passed)).toBe(true);
    } finally { ws.dispose(); }
  });
  it('rejects early drops, missing or empty loops and detached blocks', () => {
    expect(runShow(build(1)).run.passed).toBe(false);
    expect(runShow(build(3)).run.passed).toBe(false);
    const straight = starterBlocks(['rover_flag','rover_forward','rover_forward','rover_left','rover_forward','rover_right','rover_forward','rover_forward','rover_left','rover_forward','rover_drop']);
    straight.blocks.blocks.push(...starterBlocks([{repeat:2,body:['rover_forward']}]).blocks.blocks);
    expect(runShow(straight)).toMatchObject({loop:false,run:{passed:true}});
    expect(runShow(starterBlocks(['rover_flag',{repeat:2,body:[]},'rover_forward','rover_forward','rover_drop'])).loop).toBe(false);
    expect(activateSign(straight,'B')).toBeUndefined();
  });
  it('invalidates ambiguous triggers and ignores saved credit', () => {
    const p=build();
    p.blocks.blocks.push(p.blocks.blocks[1]!);
    expect(activateSign(p,'A')).toBeUndefined();
    expect(openProject('{')).toEqual({story:null,program:starterProject()});
    expect(openProject(JSON.stringify({v:2,story:'rocks',program:{}}))).toMatchObject({
      story:'rocks', program:{blocks:{blocks:[]}},
    });
    expect(openProject(JSON.stringify({story:'power',passed:true})).story).toBeNull();
    expect(openProject(JSON.stringify({v:2,story:'rocks',program:p,passed:true}))).toEqual({story:'rocks',program:p});
  });
});
