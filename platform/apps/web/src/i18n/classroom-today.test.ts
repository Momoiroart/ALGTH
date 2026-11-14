import { describe, expect, it } from 'vitest';
import { classroomTodayEn } from './classroom-today.en';
import { classroomTodayTh } from './classroom-today.th';
import { ATTENDANCE_MARKS, CLASSROOM_REFUSALS, starsWordsKey } from '../features/operations/classroom-today/classroomToday';

const strings = (value: unknown): string[] => typeof value === 'string' ? [value] : typeof value === 'function' ? [String(value(1, '1', 1))]
  : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];
const shape = (value: unknown, path = ''): string[] =>
  typeof value === 'string' ? [`${path}:text`]
    : typeof value === 'function' ? [`${path}:fn/${value.length}`]
      : value && typeof value === 'object' ? Object.entries(value).flatMap(([k, v]) => shape(v, path ? `${path}.${k}` : k))
        : [`${path}:${typeof value}`];

describe('classroom today words', () => {
  it('has the same keys in Thai and English, each the same kind, and no empty line', () => {
    expect(shape(classroomTodayTh)).toEqual(shape(classroomTodayEn));
    for (const line of [...strings(classroomTodayEn), ...strings(classroomTodayTh)]) expect(line.trim()).not.toBe('');
  });
  it('names the four marks as on the P7 mock', () => {
    expect(ATTENDANCE_MARKS.map(m => classroomTodayEn.marks[m])).toEqual(['Present', 'Late', 'Absent', 'Excused']);
    expect(ATTENDANCE_MARKS.map(m => classroomTodayTh.marks[m])).toEqual(['มาเรียน', 'สาย', 'ขาด', 'ลา']);
  });
  it('has words for every star level, as on the P7 mock', () => {
    const levels = [undefined, 1, 2, 3] as const;
    expect(levels.map(s => classroomTodayEn.stars[starsWordsKey(s)])).toEqual(['Not graded', 'Keep practising', 'Good', 'Mastery']);
    expect(levels.map(s => classroomTodayTh.stars[starsWordsKey(s)])).toEqual(['ยังไม่ประเมิน', 'ต้องฝึกเพิ่ม', 'เข้าใจปานกลาง', 'เข้าใจดีเยี่ยม']);
  });
  it('explains every refusal the server can name, and each line says the fix', () => {
    for (const copy of [classroomTodayEn, classroomTodayTh]) {
      expect(Object.keys(copy.refused).sort()).toEqual([...CLASSROOM_REFUSALS].sort());
      for (const line of Object.values(copy.refused)) expect(line.length).toBeGreaterThan(25);
    }
    // The fix is a sentence that starts with what to do (Relief review 14 Nov, fix 4).
    const enFix = /(^|[.!?]\s+)(Ask|Tap|Check|Pick|Give|Write|Add|Use|Come back|Look|Refresh|Type|Choose)\b/;
    const thFix = /ให้|แจ้ง|แตะ|เช็ก|เลือก|เขียน|เพิ่ม|ใช้|รีเฟรช|ลอง|ดู|กลับมา|พิมพ์/;
    for (const [key, line] of Object.entries(classroomTodayEn.refused)) expect(line, key).toMatch(enFix);
    for (const [key, line] of Object.entries(classroomTodayTh.refused)) expect(line, key).toMatch(thFix);
  });
  it('tells an admin who wrote the report to ask another admin', () => {
    expect(CLASSROOM_REFUSALS).toContain('own-report');
    expect(classroomTodayEn.refused['own-report']).toMatch(/another admin/);
    expect(classroomTodayTh.refused['own-report']).toMatch(/แอดมินคนอื่น/);
  });
  it('explains a locked meeting (P11 lock), in both languages', () => {
    expect(CLASSROOM_REFUSALS).toContain('session-locked');
    expect(classroomTodayEn.refused['session-locked']).toMatch(/unlock/);
    expect(classroomTodayTh.refused['session-locked']).toMatch(/ปลดล็อก/);
  });
  it('says where each pupil is in the lesson, in both languages', () => {
    expect([classroomTodayEn.liveStep.notStarted, classroomTodayEn.liveStep.noSteps, classroomTodayEn.liveStep.step(3, 6)])
      .toEqual(['Not started yet', 'In the lesson', 'Step 3 of 6']);
    expect([classroomTodayTh.liveStep.notStarted, classroomTodayTh.liveStep.noSteps, classroomTodayTh.liveStep.step(3, 6)])
      .toEqual(['ยังไม่เริ่มบทเรียน', 'อยู่ในบทเรียน', 'ขั้นที่ 3 จาก 6']);
  });
  it('counts with numbers in both languages', () => {
    expect(classroomTodayEn.count(3, 5)).toBe('3 of 5 here');
    expect(classroomTodayTh.count(3, 5)).toBe('มาเรียน 3 จาก 5 คน');
    expect(classroomTodayEn.unmarked(1)).toBe('1 pupil still needs a mark');
    expect(classroomTodayEn.unmarked(2)).toBe('2 pupils still need a mark');
    expect(classroomTodayTh.unmarked(2)).toBe('ยังไม่ได้เช็กชื่ออีก 2 คน');
  });
  it('keeps one neutral Thai voice: no นะคะ, ค่ะ, คะ or ครับ', () => {
    for (const line of strings(classroomTodayTh)) expect(line).not.toMatch(/นะคะ|ค่ะ|ครับ|คะ(?=\s|$|")/);
  });
  it('gives every Thai string real Thai text, not a copy of the English', () => {
    const en = strings(classroomTodayEn), th = strings(classroomTodayTh);
    expect(th).toHaveLength(en.length);
    th.forEach((line, i) => { expect(line).not.toBe(en[i]); expect(line).toMatch(/[฀-๿]/); });
  });
});
