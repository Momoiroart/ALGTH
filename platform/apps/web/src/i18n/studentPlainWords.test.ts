import { expect, it } from 'vitest';
import { studentEn } from './student.en';
import { studentTh } from './student.th';

it('IMP-001 gives the map a plain Start action and matching instruction in both languages', () => {
  expect(studentEn.setOff).toBe('Start');
  expect(studentTh.setOff).toBe('เริ่ม');
  expect(studentEn.exp.mapHint).toContain('press Start');
  expect(studentTh.exp.mapHint).toContain('กด เริ่ม');
  expect(studentEn.exp.gameStage).toBe('Lesson game');
  expect(studentTh.exp.gameStage).toBe('เกมบทเรียน');
});
