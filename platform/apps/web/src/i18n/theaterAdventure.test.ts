import { describe, expect, it } from 'vitest';
import { studentEn } from './student.en';
import { studentTh } from './student.th';

const labels = [
  'stageProgram', 'stageTrail', 'theaterLabel', 'play', 'clear', 'resetStage',
  'nextStage', 'repeatCount', 'fewerRepeats', 'moreRepeats', 'repeatLast',
  'commandRehearsal', 'threeHops', 'pauseBeat', 'executedBeats', 'unavailable',
  'performanceFinished', 'success', 'successFeedback', 'tryAgain', 'dropHint',
  'stageReady', 'actorName',
];
const commandIds = ['start', 'show', 'hop', 'left', 'right', 'grow', 'shrink', 'wait', 'speed', 'repeat'];
const categoryIds = ['movement', 'looks', 'control', 'start'];

// A missing/blank locale entry must not leave a command or live announcement unnamed.
describe('theater adventure copy contract', () => {
  it.each([['en', studentEn], ['th', studentTh]] as const)('%s names every player control and command', (_locale, student) => {
    const copy = student.theaterAdventure;
    expect(copy).toBeDefined();
    for (const key of labels) expect(copy[key as keyof typeof copy], key).toEqual(expect.stringMatching(/\S/));
    expect(Object.keys(copy.commands).sort()).toEqual([...commandIds].sort());
    expect(Object.keys(copy.categories).sort()).toEqual([...categoryIds].sort());
    for (const value of [...Object.values(copy.commands), ...Object.values(copy.categories)]) {
      expect(value).toMatch(/\S/);
    }
  });

  it('keeps both language key sets and value kinds aligned', () => {
    const en = studentEn.theaterAdventure;
    const th = studentTh.theaterAdventure;
    expect(en).toBeDefined();
    expect(th).toBeDefined();
    expect(Object.keys(th).sort()).toEqual(Object.keys(en).sort());
    for (const key of Object.keys(en) as (keyof typeof en)[]) expect(typeof th[key], key).toBe(typeof en[key]);
  });

  it('uses the ScratchJr category names without changing legacy task IDs', () => {
    expect(studentEn.theaterAdventure.categories).toEqual({ movement: 'Motion', looks: 'Looks', control: 'Control', start: 'Start' });
    for (const word of ['Motion', 'Looks', 'Control', 'Start']) {
      expect(Object.values(studentTh.theaterAdventure.categories).some(label => label.includes(word))).toBe(true);
    }
  });

  it.each([['en', studentEn], ['th', studentTh]] as const)('%s announces the chosen command, category and stage numbers', (_locale, student) => {
    const copy = student.theaterAdventure;
    expect(copy).toBeDefined();
    expect(copy.stageOf(2, 9)).toMatch(/2.*9/);
    expect(copy.playingBeat(3, 8)).toMatch(/3.*8/);
    expect(copy.commandAdded('Hop')).toContain('Hop');
    expect(copy.commandRemoved('Hop')).toContain('Hop');
    expect(copy.categoryChosen('Motion')).toContain('Motion');
    for (const text of [copy.stageOf(2, 9), copy.playingBeat(3, 8), copy.commandAdded('Hop'), copy.commandRemoved('Hop'), copy.categoryChosen('Motion')]) {
      expect(text).toMatch(/\S/);
      expect(text).not.toMatch(/undefined|null/);
    }
  });
});
