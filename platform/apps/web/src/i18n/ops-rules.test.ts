import { describe, expect, it } from 'vitest';
import { opsRulesEn } from './ops-rules.en';
import { opsRulesTh } from './ops-rules.th';
import { HISTORY_WORDS, MEETING_FIELDS, OPS_REFUSALS } from '../features/operations/ops-rules/opsRules';

const strings = (value: unknown): string[] => typeof value === 'string' ? [value] : typeof value === 'function' ? [String(value(1, '1', 1))]
  : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];
const shape = (value: unknown, path = ''): string[] =>
  typeof value === 'string' ? [`${path}:text`]
    : typeof value === 'function' ? [`${path}:fn/${value.length}`]
      : value && typeof value === 'object' ? Object.entries(value).flatMap(([k, v]) => shape(v, path ? `${path}.${k}` : k))
        : [`${path}:${typeof value}`];

describe('P11 rules words', () => {
  it('has the same keys in Thai and English, each the same kind, and no empty line', () => {
    expect(shape(opsRulesTh)).toEqual(shape(opsRulesEn));
    for (const line of [...strings(opsRulesEn), ...strings(opsRulesTh)]) expect(line.trim()).not.toBe('');
  });
  it('explains every refusal the server can name, and each line says the fix', () => {
    for (const copy of [opsRulesEn, opsRulesTh]) {
      expect(Object.keys(copy.refused).sort()).toEqual([...OPS_REFUSALS].sort());
      for (const line of Object.values(copy.refused)) expect(line.length).toBeGreaterThan(25);
    }
    const enFix = /(^|[.!?]\s+)(Ask|Tap|Check|Pick|Give|Write|Add|Use|Come back|Look|Refresh|Type|Choose)\b/;
    const thFix = /ให้|แจ้ง|แตะ|เช็ก|เลือก|เขียน|เพิ่ม|ใช้|รีเฟรช|ลอง|ดู|กลับมา|พิมพ์/;
    for (const [key, line] of Object.entries(opsRulesEn.refused)) expect(line, key).toMatch(enFix);
    for (const [key, line] of Object.entries(opsRulesTh.refused)) expect(line, key).toMatch(thFix);
  });
  it('names every history line and every meeting field', () => {
    for (const copy of [opsRulesEn, opsRulesTh]) {
      expect(Object.keys(copy.history.words)).toEqual([...HISTORY_WORDS]);
      expect(Object.keys(copy.history.fields)).toEqual([...MEETING_FIELDS]);
      expect(new Set(Object.values(copy.history.words)).size).toBe(HISTORY_WORDS.length);
    }
  });
  it('a locked meeting and a closed list send the reader to an admin', () => {
    expect(opsRulesEn.refused['session-locked']).toMatch(/Ask an admin to unlock/);
    expect(opsRulesTh.refused['session-locked']).toMatch(/แอดมินปลดล็อก/);
    expect(opsRulesEn.refused['attendance-locked']).toMatch(/Ask an admin/);
    expect(opsRulesTh.refused['attendance-locked']).toMatch(/แจ้งแอดมิน/);
  });
  it('counts with numbers in both languages', () => {
    expect(opsRulesEn.batch.lockSummary(1, 2, 3)).toBe('1 meeting locked, 2 already locked, 3 not locked');
    expect(opsRulesEn.batch.lockSummary(2, 0, 0)).toBe('2 meetings locked, 0 already locked, 0 not locked');
    expect(opsRulesTh.batch.lockSummary(1, 2, 3)).toBe('ล็อกแล้ว 1 คาบ ล็อกไว้ก่อนแล้ว 2 คาบ ล็อกไม่ได้ 3 คาบ');
    expect(opsRulesEn.batch.confirmSummary(1, 1)).toBe('1 list closed, 1 pupil in all');
    expect(opsRulesEn.batch.confirmSummary(3, 17)).toBe('3 lists closed, 17 pupils in all');
    expect(opsRulesTh.batch.confirmSummary(3, 17)).toBe('ปิดการเช็กชื่อแล้ว 3 รายการ รวมนักเรียน 17 คน');
    expect(opsRulesEn.move.travel(30, 'Bang Na')).toBe('Only 30 minutes from a class at Bang Na');
    expect(opsRulesTh.move.travel(30, 'บางนา')).toBe('ห่างจากคลาสที่สาขา บางนา แค่ 30 นาที');
  });
  it('keeps one neutral Thai voice: no นะคะ, ค่ะ, คะ or ครับ', () => {
    for (const line of strings(opsRulesTh)) expect(line).not.toMatch(/นะคะ|ค่ะ|ครับ|คะ(?=\s|$|")/);
  });
  it('gives every Thai string real Thai text, not a copy of the English', () => {
    const en = strings(opsRulesEn), th = strings(opsRulesTh);
    expect(th).toHaveLength(en.length);
    th.forEach((line, i) => { expect(line).not.toBe(en[i]); expect(line).toMatch(/[฀-๿]/); });
  });
});
