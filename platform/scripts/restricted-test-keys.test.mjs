// Invented keys only (a repeating a-e pattern). No exam paper, no real key, no DB.
import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
 EXPECTED_SETS, checkKeys, describeKeyMap, keysFromPairs, parseKeyText, parseKeyWords, readKeyFile, keysSql, writeKeys,
 keyCounts, checkKeyAlignment, lessonIdFor,
} from './restricted-test-keys.mjs';
import { parseArgs } from './export-restricted-lessons.mjs';

const pattern = n => Array.from({ length: n }, (_, i) => 'abcde'[i % 5]);
// The key sheet as printed: Set 6 lists 1-20, Set 7 lists 1-20 although its paper has 16 questions.
const sheet = () => ({ 6: pattern(20), 7: pattern(20) });
// What the load holds: Set 7 = 16 steps, steps 8 and 9 unmarked (null).
const synthetic = () => ({ 6: pattern(20), 7: pattern(16).map((c, i) => (i === 7 || i === 8 ? null : c)) });
const asText = (keys, row = (n, c) => `${n}. ${c.toUpperCase()}`) =>
 Object.entries(keys).map(([set, list]) => `Set ${set}\n${list.map((c, i) => row(i + 1, c)).join('\n')}`).join('\n\n');

// A page of words like PyMuPDF gives: per set a "Set N" heading, then a table of 4 column pairs "# | Answer", 5 rows.
// order 'reversed' lists the words back to front, like a text stream that does not follow the page.
function asWords(keys, { order = 'page', page = 1, top = 40, edit = words => words } = {}) {
 const words = [];
 let y = top;
 for (const [set, list] of Object.entries(keys)) {
  words.push({ page, x0: 260, y0: y, x1: 285, y1: y + 14, text: 'Set' }, { page, x0: 289, y0: y, x1: 297, y1: y + 14, text: set });
  y += 24;
  for (let col = 0; col < 4; col++) words.push({ page, x0: 60 + col * 130, y0: y, x1: 68 + col * 130, y1: y + 12, text: '#' },
   { page, x0: 100 + col * 130, y0: y, x1: 140 + col * 130, y1: y + 12, text: 'Answer' });
  y += 18;
  list.forEach((choice, i) => {
   const col = Math.floor(i / 5), row = i % 5, top0 = y + row * 18;
   words.push({ page, x0: 60 + col * 130, y0: top0, x1: 72 + col * 130, y1: top0 + 12, text: String(i + 1) },
    { page, x0: 100 + col * 130, y0: top0, x1: 108 + col * 130, y1: top0 + 12, text: choice.toUpperCase() });
  });
  y += Math.ceil(list.length / 5) * 18 + 30;
 }
 const out = edit(words);
 return order === 'reversed' ? [...out].reverse() : out;
}

const roots = [];
afterEach(async () => { for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true }); });
const tempRoot = async () => { const root = await mkdtemp(join(tmpdir(), 'restricted-keys-')); roots.push(root); return root; };

describe('the printed map', () => {
 it('says each set\'s steps, the ignored key numbers and the unmarked steps, numbers only', () => {
  expect(describeKeyMap()).toBe([
   'Set 6: 20 questions, key 1-20 -> step 1-20',
   'Set 7: 16 questions, key 1-16 -> step 1-16; key 17, 18, 19, 20 ignored (not on the paper); step 8, 9 unmarked',
  ].join('\n'));
  expect(Object.isFrozen(EXPECTED_SETS[7].unmarked)).toBe(true);
 });
 it('maps numbers to steps and refuses anything outside the map', () => {
  const pairs = n => Array.from({ length: n }, (_, i) => [i + 1, 'abcde'[i % 5]]);
  expect(keysFromPairs(7, pairs(20))).toEqual(synthetic()[7]);
  expect(() => keysFromPairs(7, pairs(16))).toThrow('Set 7: question 17 missing');
  expect(() => keysFromPairs(7, [...pairs(20), [21, 'a']])).toThrow('key number 21 is not in the map');
  expect(() => keysFromPairs(6, pairs(20).filter(([n]) => n !== 12))).toThrow('Set 6: question 12 missing');
  expect(() => keysFromPairs(6, [...pairs(20), [3, 'b']])).toThrow('question 3 appears twice');
 });
});

describe('answer key checks', () => {
 it('accepts exactly Set 6 = 20 and Set 7 = 16 with steps 8, 9 null, stored lower case', () => {
  const upper = { 6: pattern(20).map(c => c.toUpperCase()), 7: synthetic()[7] };
  expect(checkKeys(upper)).toEqual(synthetic());
  expect(keyCounts(upper)).toEqual({ 6: { questions: 20, marked: 20 }, 7: { questions: 16, marked: 14 } });
 });
 it('stops on a wrong count, a missing or extra set, a choice outside a-e, or a letter on an unmarked step', () => {
  expect(() => checkKeys({ 6: pattern(19), 7: synthetic()[7] })).toThrow('Set 6 must have 20');
  expect(() => checkKeys({ 6: pattern(20), 7: [...synthetic()[7], 'a'] })).toThrow('Set 7 must have 16');
  expect(() => checkKeys({ 6: pattern(20) })).toThrow('exactly sets');
  expect(() => checkKeys({ ...synthetic(), 8: pattern(10) })).toThrow('exactly sets');
  for (const bad of ['f', 'F', '', 'ab', 1, null]) {
   const keys = synthetic(); keys[7][3] = bad;
   expect(() => checkKeys(keys)).toThrow('question 4');
  }
  const lettered = synthetic(); lettered[7][8] = 'd';
  expect(() => checkKeys(lettered)).toThrow('Set 7 question 9: unmarked, must be null');
  expect(() => checkKeys({ 6: pattern(20), 7: pattern(16) })).toThrow('question 8: unmarked');
  expect(() => checkKeys([pattern(20)])).toThrow('map set number');
 });
});

describe('key text parser', () => {
 it('reads several row shapes and Thai set headings, other sets ignored', () => {
  expect(parseKeyText(asText(sheet()))).toEqual(synthetic());
  expect(parseKeyText(asText(sheet(), (n, c) => `${n} ${c}`))).toEqual(synthetic());
  expect(parseKeyText(asText(sheet(), (n, c) => `ข้อ ${n}) ${c.toUpperCase()}`))).toEqual(synthetic());
  const thai = asText(sheet()).replace('Set 6', 'ชุดที่ 6').replace('Set 7', 'ชุดที่ 7');
  expect(parseKeyText(`Set 5\n1. A\n2. B\n\n${thai}\n\nSet 8\n1. C`)).toEqual(synthetic());
 });
 it('stops instead of guessing', () => {
  const text = asText(sheet());
  expect(() => parseKeyText(text.replace('\n7. B', ''))).toThrow('Set 6: question 7 missing');
  expect(() => parseKeyText(text.replace('7. B', '7. B\n7. C'))).toThrow('appears twice');
  expect(() => parseKeyText(`${text}\nSet 6`)).toThrow('found 2');
  expect(() => parseKeyText(text.replace('Set 7', 'Part 7'))).toThrow('appears twice');
  expect(() => parseKeyText(asText({ 6: pattern(20) }))).toThrow('Set 7: expected one heading, found 0');
  expect(() => parseKeyText(text.replace('3. C', '3. F'))).toThrow();
  expect(() => parseKeyText(asText({ 6: pattern(20), 7: pattern(21) }))).toThrow('key number 21 is not in the map');
  expect(() => parseKeyText(asText({ 6: pattern(20), 7: pattern(16) }))).toThrow('Set 7: question 17 missing');
  expect(() => parseKeyText('Set 6\n1 2 3 4\nA B C D\nSet 7\n1 2\nA B')).toThrow();
 });
});

describe('key words parser (PDF by position)', () => {
 it('reads each set from the table under its heading, whatever order the words come in', () => {
  expect(parseKeyWords(asWords(sheet()))).toEqual(synthetic());
  expect(parseKeyWords(asWords(sheet(), { order: 'reversed' }))).toEqual(synthetic());
  // Set 7 printed above Set 6, other sets around them and on another page.
  const page = [...asWords({ 5: pattern(20) }, { page: 0 }), ...asWords({ 7: pattern(20), 6: pattern(20), 8: pattern(20) })];
  expect(parseKeyWords(page)).toEqual(synthetic());
  // Words like "Set7", "12." and "B)" still read.
  const joined = asWords(sheet(), { edit: words => words.map(w => (w.text === 'Set' ? { ...w, text: 'Set7' } : w)).filter(() => true) });
  expect(() => parseKeyWords(joined)).toThrow(); // both headings now say Set 7
  const punct = asWords(sheet(), { edit: words => words.map(w => (/^\d+$/.test(w.text) && w.x0 < 200 ? { ...w, text: `${w.text}.` } : w)) });
  expect(parseKeyWords(punct)).toEqual(synthetic());
 });
 it('stops instead of guessing', () => {
  const drop = (set, n) => words => {
   let inSet = false;
   return words.filter(w => {
    if (w.text === 'Set') inSet = false;
    if (w.text === String(set) && w.x0 === 289) inSet = true;
    return !(inSet && w.text === String(n) && w.x0 !== 289);
   });
  };
  // A missing number leaves its letter without a question.
  expect(() => parseKeyWords(asWords(sheet(), { edit: drop(7, 12) }))).toThrow('Set 7: a letter has no question number');
  // A number with no letter beside it.
  const noLetter = asWords(sheet(), { edit: words => words.filter((w, i) => !(i > 0 && words[i - 1].text === '5' && w.x0 === 100 && w.y0 > 200)) }); // Set 7's table starts at y 226
  expect(() => parseKeyWords(noLetter)).toThrow('question 5 has no single letter');
  expect(() => parseKeyWords(asWords({ 6: pattern(20), 7: pattern(16) }))).toThrow('Set 7: question 17 missing');
  expect(() => parseKeyWords(asWords({ 6: pattern(20), 7: pattern(24) }))).toThrow('key number 21 is not in the map');
  expect(() => parseKeyWords(asWords({ 6: pattern(20) }))).toThrow('Set 7: expected one heading, found 0');
  // Two set headings side by side: refused, not split by guess.
  const side = [...asWords({ 6: pattern(20) }), ...asWords({ 7: pattern(20) }).map(w => ({ ...w, x0: w.x0 + 600, x1: w.x1 + 600 }))];
  expect(() => parseKeyWords(side)).toThrow('layout not supported');
  expect(() => parseKeyWords('Set 6')).toThrow('must be a list');
 });
});

describe('reading the key file', () => {
 it('reads a private JSON and a PDF through the word extractor, refuses other files', async () => {
  const root = await tempRoot();
  const json = join(root, 'key.json'); await writeFile(json, JSON.stringify(synthetic()));
  expect(await readKeyFile(json)).toEqual(synthetic());
  const seen = [];
  expect(await readKeyFile(join(root, 'Key.PDF'), { extract: file => { seen.push(file); return asWords(sheet(), { order: 'reversed' }); } })).toEqual(synthetic());
  expect(seen).toEqual([join(root, 'Key.PDF')]);
  await expect(readKeyFile(join(root, 'key.txt'))).rejects.toThrow('.pdf or a private .json');
 });
});

describe('keys.private.sql', () => {
 it('upserts every step against the lesson row, unmarked steps as null, and stops on a short load', () => {
  const sql = keysSql(synthetic());
  expect(sql.match(/'::uuid,\d+,'[a-e]'\)/g)).toHaveLength(34);
  expect(sql.match(/'::uuid,\d+,null::text\)/g)).toHaveLength(2);
  expect(sql).toContain(`('${lessonIdFor(7)}'::uuid,8,null::text)`);
  expect(sql).toContain(`('${lessonIdFor(7)}'::uuid,9,null::text)`);
  expect(sql).toContain(`('${lessonIdFor(6)}'::uuid,20,'e')`);
  expect(sql).toContain(`('${lessonIdFor(7)}'::uuid,16,'a')`);
  expect(sql).not.toContain(`('${lessonIdFor(7)}'::uuid,17,`);
  expect(sql).toContain('select l.org_id,l.id,l.content_version,k.step,k.right_id from public.lessons l');
  expect(sql).toContain('on conflict(lesson_id,content_version,step) do update set right_id=excluded.right_id;');
  expect(sql).toContain("raise exception 'Set 6 key count is not 20'");
  expect(sql).toContain("raise exception 'Set 7 key count is not 16'");
  expect(sql).toContain("raise exception 'Set 6 marked count is not 20'");
  expect(sql).toContain("raise exception 'Set 7 marked count is not 14'");
  expect(sql).toContain("and k.right_id is null and k.step in (8,9))<>2 then raise exception 'Set 7 unmarked steps are not 8, 9'");
  expect(sql).toContain("and k.right_id is null)<>0 then raise exception 'Set 6 unmarked steps are not none'");
  expect(sql.startsWith('-- PRIVATE.')).toBe(true);
  expect(sql.trim().endsWith('commit;')).toBe(true);
  expect(lessonIdFor(6)).toBe('f1800000-0000-4000-8000-000000000006');
 });
 it('writes once beside the export and returns counts only', async () => {
  const root = await tempRoot(); const out = join(root, 'export'); await mkdir(out);
  expect(await writeKeys({ keys: synthetic(), outputRoot: out })).toEqual({ 6: { questions: 20, marked: 20 }, 7: { questions: 16, marked: 14 } });
  expect(await readFile(join(out, 'keys.private.sql'), 'utf8')).toBe(keysSql(synthetic()));
  await expect(writeKeys({ keys: synthetic(), outputRoot: out })).rejects.toThrow();
 });
});

describe('question n = step n', () => {
 const lesson = (id, n) => ({ id, steps: Array.from({ length: n }, (_, i) => ({ id: `q${i + 1}` })) });
 it('needs one lesson per keyed set with the same question count', () => {
  expect(() => checkKeyAlignment([lesson('hkico-scratch-set6-final', 20), lesson('hkico-scratch-set7-final', 16)], synthetic())).not.toThrow();
  expect(() => checkKeyAlignment([lesson('hkico-scratch-set6-final', 19), lesson('hkico-scratch-set7-final', 16)], synthetic())).toThrow('lesson has 19 questions');
  expect(() => checkKeyAlignment([lesson('hkico-scratch-set6-final', 20), lesson('hkico-scratch-set7-final', 14)], synthetic())).toThrow('lesson has 14 questions, key has 16');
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
