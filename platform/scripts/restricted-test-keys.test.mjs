// Invented keys only (a repeating a-e pattern). No exam paper, no real key, no DB.
import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkKeys, parseKeyText, readKeyFile, keysSql, writeKeys, keyCounts, checkKeyAlignment, lessonIdFor } from './restricted-test-keys.mjs';
import { parseArgs } from './export-restricted-lessons.mjs';

const pattern = n => Array.from({ length: n }, (_, i) => 'abcde'[i % 5]);
const synthetic = () => ({ 6: pattern(20), 7: pattern(16) });
const asText = (keys, row = (n, c) => `${n}. ${c.toUpperCase()}`) =>
 Object.entries(keys).map(([set, list]) => `Set ${set}\n${list.map((c, i) => row(i + 1, c)).join('\n')}`).join('\n\n');
const roots = [];
afterEach(async () => { for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true }); });
const tempRoot = async () => { const root = await mkdtemp(join(tmpdir(), 'restricted-keys-')); roots.push(root); return root; };

describe('answer key checks', () => {
 it('accepts exactly Set 6 = 20 and Set 7 = 16, stored lower case', () => {
  const upper = { 6: pattern(20).map(c => c.toUpperCase()), 7: pattern(16) };
  expect(checkKeys(upper)).toEqual(synthetic());
  expect(keyCounts(upper)).toEqual({ 6: 20, 7: 16 });
 });
 it('stops on a wrong count, a missing or extra set, or a choice outside a-e', () => {
  expect(() => checkKeys({ 6: pattern(19), 7: pattern(16) })).toThrow('Set 6 must have 20');
  expect(() => checkKeys({ 6: pattern(20), 7: pattern(17) })).toThrow('Set 7 must have 16');
  expect(() => checkKeys({ 6: pattern(20) })).toThrow('exactly sets');
  expect(() => checkKeys({ ...synthetic(), 8: pattern(10) })).toThrow('exactly sets');
  for (const bad of ['f', 'F', '', 'ab', 1, null]) {
   const keys = synthetic(); keys[7][3] = bad;
   expect(() => checkKeys(keys)).toThrow('question 4');
  }
  expect(() => checkKeys([pattern(20)])).toThrow('map set number');
 });
});

describe('key text parser', () => {
 it('reads several row shapes and Thai set headings, other sets ignored', () => {
  expect(parseKeyText(asText(synthetic()))).toEqual(synthetic());
  expect(parseKeyText(asText(synthetic(), (n, c) => `${n} ${c}`))).toEqual(synthetic());
  expect(parseKeyText(asText(synthetic(), (n, c) => `ข้อ ${n}) ${c.toUpperCase()}`))).toEqual(synthetic());
  const thai = asText(synthetic()).replace('Set 6', 'ชุดที่ 6').replace('Set 7', 'ชุดที่ 7');
  expect(parseKeyText(`Set 5\n1. A\n2. B\n\n${thai}\n\nSet 8\n1. C`)).toEqual(synthetic());
 });
 it('stops instead of guessing', () => {
  const text = asText(synthetic());
  expect(() => parseKeyText(text.replace('\n7. B', ''))).toThrow('found 19 answers');
  expect(() => parseKeyText(text.replace('7. B', '7. B\n7. C'))).toThrow('appears twice');
  expect(() => parseKeyText(`${text}\nSet 6`)).toThrow('found 2');
  // A missing Set 7 heading lets Set 6 run into Set 7's rows: refused (repeated question numbers).
  expect(() => parseKeyText(text.replace('Set 7', 'Part 7'))).toThrow('appears twice');
  expect(() => parseKeyText(asText({ 6: pattern(20) }))).toThrow('Set 7: expected one heading, found 0');
  expect(() => parseKeyText(text.replace('3. C', '3. F'))).toThrow();
  // A table with numbers on one line and letters on the next has no number-letter pairs: refused.
  expect(() => parseKeyText('Set 6\n1 2 3 4\nA B C D\nSet 7\n1 2\nA B')).toThrow();
 });
});

describe('reading the key file', () => {
 it('reads a private JSON and a PDF through the text extractor, refuses other files', async () => {
  const root = await tempRoot();
  const json = join(root, 'key.json'); await writeFile(json, JSON.stringify(synthetic()));
  expect(await readKeyFile(json)).toEqual(synthetic());
  const seen = [];
  expect(await readKeyFile(join(root, 'Key.PDF'), { extract: file => { seen.push(file); return asText(synthetic()); } })).toEqual(synthetic());
  expect(seen).toEqual([join(root, 'Key.PDF')]);
  await expect(readKeyFile(join(root, 'key.txt'))).rejects.toThrow('.pdf or a private .json');
 });
});

describe('keys.private.sql', () => {
 it('upserts every step against the lesson row and stops on a short load', () => {
  const sql = keysSql(synthetic());
  expect(sql.match(/'::uuid,\d+,'[a-e]'\)/g)).toHaveLength(36);
  expect(sql).toContain(`('${lessonIdFor(6)}'::uuid,20,'e')`);
  expect(sql).toContain(`('${lessonIdFor(7)}'::uuid,16,'a')`);
  expect(sql).not.toContain(`('${lessonIdFor(7)}'::uuid,17,`);
  expect(sql).toContain('select l.org_id,l.id,l.content_version,k.step,k.right_id from public.lessons l');
  expect(sql).toContain('on conflict(lesson_id,content_version,step) do update set right_id=excluded.right_id;');
  expect(sql).toContain("raise exception 'Set 6 key count is not 20'");
  expect(sql).toContain("raise exception 'Set 7 key count is not 16'");
  expect(sql.startsWith('-- PRIVATE.')).toBe(true);
  expect(sql.trim().endsWith('commit;')).toBe(true);
  expect(lessonIdFor(6)).toBe('f1800000-0000-4000-8000-000000000006');
 });
 it('writes once beside the export and returns counts only', async () => {
  const root = await tempRoot(); const out = join(root, 'export'); await mkdir(out);
  expect(await writeKeys({ keys: synthetic(), outputRoot: out })).toEqual({ 6: 20, 7: 16 });
  expect(await readFile(join(out, 'keys.private.sql'), 'utf8')).toBe(keysSql(synthetic()));
  await expect(writeKeys({ keys: synthetic(), outputRoot: out })).rejects.toThrow();
 });
});

describe('question n = step n', () => {
 const lesson = (id, n) => ({ id, steps: Array.from({ length: n }, (_, i) => ({ id: `q${i + 1}` })) });
 it('needs one lesson per keyed set with the same question count', () => {
  expect(() => checkKeyAlignment([lesson('hkico-scratch-set6-final', 20), lesson('hkico-scratch-set7-final', 16)], synthetic())).not.toThrow();
  expect(() => checkKeyAlignment([lesson('hkico-scratch-set6-final', 19), lesson('hkico-scratch-set7-final', 16)], synthetic())).toThrow('lesson has 19 questions');
  expect(() => checkKeyAlignment([lesson('hkico-scratch-set6-final', 20)], synthetic())).toThrow('Set 7: expected one exported lesson, found 0');
  expect(() => checkKeyAlignment([lesson('set6-a', 20), lesson('set6-b', 20), lesson('set7', 16)], synthetic())).toThrow('found 2');
 });
});

describe('command line', () => {
 it('takes --key anywhere and keeps the old two-argument form', () => {
  expect(parseArgs(['entry.ts', 'out'])).toEqual({ entry: 'entry.ts', outputRoot: 'out', key: null });
  expect(parseArgs(['--key', 'k.pdf', 'entry.ts', 'out'])).toEqual({ entry: 'entry.ts', outputRoot: 'out', key: 'k.pdf' });
  expect(parseArgs(['entry.ts', 'out', '--key', 'k.json'])).toEqual({ entry: 'entry.ts', outputRoot: 'out', key: 'k.json' });
  expect(() => parseArgs(['entry.ts', 'out', '--key'])).toThrow('--key needs a file');
  expect(() => parseArgs(['entry.ts', '--key', 'a', 'out', '--key', 'b'])).toThrow('twice');
  expect(() => parseArgs(['entry.ts'])).toThrow('Usage');
  expect(() => parseArgs(['entry.ts', 'out', 'extra'])).toThrow('Usage');
 });
});
