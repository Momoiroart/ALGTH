import { describe, expect, it } from 'vitest';
import { payslipEn } from './payslip.en';
import { payslipTh } from './payslip.th';
import { BANK_HEADERS } from '../../../../packages/pay/src/breakdown';
import { DISPUTE_KINDS, DISPUTE_STATUSES, PAYROLL_HINTS, PAYSLIP_BUCKETS } from '../../../../packages/pay/src/payslip';

const strings = (value: unknown): string[] => typeof value === 'string' ? [value]
  : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];
const shape = (value: unknown, path = ''): string[] =>
  typeof value === 'string' ? [`${path}:text`]
    : value && typeof value === 'object' ? Object.entries(value).flatMap(([k, v]) => shape(v, path ? `${path}.${k}` : k))
      : [`${path}:${typeof value}`];
const slots = (line: string) => [...line.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();

describe('P12 payslip words', () => {
  it('has the same keys in Thai and English, each the same kind, and no empty line', () => {
    expect(shape(payslipTh)).toEqual(shape(payslipEn));
    for (const line of [...strings(payslipEn), ...strings(payslipTh)]) expect(line.trim()).not.toBe('');
  });

  it('keeps the same {slots} in both languages', () => {
    const en = strings(payslipEn), th = strings(payslipTh);
    en.forEach((line, i) => expect(slots(th[i]), line).toEqual(slots(line)));
  });

  it('explains every refusal the server can name, and each line says the fix', () => {
    for (const copy of [payslipEn, payslipTh]) {
      expect(Object.keys(copy.refused).sort()).toEqual([...PAYROLL_HINTS, 'other'].sort());
      for (const line of Object.values(copy.refused)) expect(line.length).toBeGreaterThan(25);
    }
    const enFix = /(^|[.!?]\s+)(Ask|Tap|Check|Pick|Give|Write|Add|Use|Come back|Look|Refresh|Type|Choose)\b/;
    const thFix = /ให้|แจ้ง|แตะ|เช็ก|เลือก|เขียน|เพิ่ม|ใช้|รีเฟรช|ลอง|ดู|กลับมา|พิมพ์/;
    for (const [key, line] of Object.entries(payslipEn.refused)) expect(line, key).toMatch(enFix);
    for (const [key, line] of Object.entries(payslipTh.refused)) expect(line, key).toMatch(thFix);
  });

  it('names every question kind, status, bucket and bank column, each with its own words', () => {
    for (const copy of [payslipEn, payslipTh]) {
      expect(Object.keys(copy.question.kinds)).toEqual([...DISPUTE_KINDS]);
      expect(Object.keys(copy.question.statuses)).toEqual([...DISPUTE_STATUSES]);
      expect(Object.keys(copy.buckets)).toEqual([...PAYSLIP_BUCKETS]);
      expect(Object.keys(copy.exports.bankColumns)).toEqual([...BANK_HEADERS]);
      expect(new Set(Object.values(copy.question.kinds)).size).toBe(DISPUTE_KINDS.length);
      expect(new Set(Object.values(copy.question.statuses)).size).toBe(DISPUTE_STATUSES.length);
      expect(new Set(Object.values(copy.question.steps)).size).toBe(3);
    }
  });

  it('says money comes from confirmed rates and fixes go on the next payslip', () => {
    expect(payslipEn.tiles.netHelp).toMatch(/confirmed pay rates/);
    expect(payslipTh.tiles.netHelp).toMatch(/อัตราค่าสอนที่โรงเรียนยืนยันแล้ว/);
    expect(payslipEn.admin.fixHelp).toMatch(/next payslip/);
    expect(payslipTh.admin.fixHelp).toMatch(/สลิปรอบถัดไป/);
    expect(payslipEn.refused['no-rate']).toMatch(/Ask the owner/);
    expect(payslipTh.refused['no-rate']).toMatch(/แจ้งเจ้าของโรงเรียน/);
  });

  it('keeps one neutral Thai voice: no นะคะ, ค่ะ, คะ or ครับ', () => {
    for (const line of strings(payslipTh)) expect(line).not.toMatch(/นะคะ|ค่ะ|ครับ|คะ(?=\s|$|")/);
  });

  it('gives every Thai string real Thai text, not a copy of the English', () => {
    const en = strings(payslipEn), th = strings(payslipTh);
    expect(th).toHaveLength(en.length);
    th.forEach((line, i) => { expect(line).not.toBe(en[i]); expect(line).toMatch(/[฀-๿]/); });
  });
});
