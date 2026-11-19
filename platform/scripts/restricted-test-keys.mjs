// Offline only. Turns the private answer key into keys.private.sql for restricted_test_keys.
// The key never enters Git, the bundle, logs or chat: callers print counts only (Relief ANSWER 2026-11-19 00:02).
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { extname, join } from 'node:path';

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const sameSteps = n => Object.freeze(Object.fromEntries(range(1, n).map(i => [i, i])));

// Per set, written out so it can be checked against the paper by number (Relief REVIEW 2026-11-19 06:54, item 2):
// - steps: questions on that set's paper (= steps of its full test);
// - map: key-sheet number -> test step; every step is reached exactly once;
// - ignore: key-sheet numbers with no question on the paper (the key sheet lists Set 7 as 1-20, its paper has 1-16);
// - unmarked: steps shown and locked like the others but never marked (OWNER APPROVAL 2026-11-19 06:41, Set 7 Q8, Q9).
// Any other number on the key sheet, or a listed number missing, stops the run.
export const EXPECTED_SETS = Object.freeze({
 6: Object.freeze({ steps: 20, map: sameSteps(20), ignore: Object.freeze([]), unmarked: Object.freeze([]) }),
 7: Object.freeze({ steps: 16, map: sameSteps(16), ignore: Object.freeze([17, 18, 19, 20]), unmarked: Object.freeze([8, 9]) }),
});
export const lessonIdFor = set => `f1800000-0000-4000-8000-${String(set).padStart(12, '0')}`;

// The map in words, printed by the export before anything is written. Numbers only, never letters.
export function describeKeyMap(sets = EXPECTED_SETS) {
 return Object.entries(sets).map(([set, spec]) => {
  const pairs = Object.entries(spec.map).map(([n, step]) => Number(n) === step ? `${n}` : `${n}->${step}`);
  const same = Object.entries(spec.map).every(([n, step]) => Number(n) === step);
  const map = same ? `key 1-${spec.steps} -> step 1-${spec.steps}` : `key -> step ${pairs.join(', ')}`;
  const ignore = spec.ignore.length ? `; key ${spec.ignore.join(', ')} ignored (not on the paper)` : '';
  const unmarked = spec.unmarked.length ? `; step ${spec.unmarked.join(', ')} unmarked` : '';
  return `Set ${set}: ${spec.steps} questions, ${map}${ignore}${unmarked}`;
 }).join('\n');
}

// The map must reach every step 1..steps exactly once and never list an ignored number.
for (const [set, spec] of Object.entries(EXPECTED_SETS)) {
 const steps = Object.values(spec.map).sort((a, b) => a - b);
 if (steps.join() !== range(1, spec.steps).join()) throw Error(`EXPECTED_SETS Set ${set}: map must reach steps 1-${spec.steps} once each`);
 if (spec.ignore.some(n => n in spec.map)) throw Error(`EXPECTED_SETS Set ${set}: a number is both mapped and ignored`);
 if (spec.unmarked.some(step => step < 1 || step > spec.steps)) throw Error(`EXPECTED_SETS Set ${set}: unmarked step out of range`);
}

// Stops unless exactly the expected sets are present, each with one entry per step: a-e for a marked step,
// null for an unmarked one. Upper-case letters from the paper are accepted and stored lower case.
export function checkKeys(input) {
 if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('Key must map set number to a list of choices');
 const sets = Object.keys(input).sort();
 const wanted = Object.keys(EXPECTED_SETS).sort();
 if (sets.join() !== wanted.join()) throw Error(`Key must hold exactly sets ${wanted.join(', ')}`);
 const keys = {};
 for (const set of wanted) {
  const { steps, unmarked } = EXPECTED_SETS[set];
  const list = input[set];
  if (!Array.isArray(list) || list.length !== steps) throw Error(`Set ${set} must have ${steps} answers`);
  keys[set] = list.map((choice, i) => {
   if (unmarked.includes(i + 1)) {
    if (choice !== null) throw Error(`Set ${set} question ${i + 1}: unmarked, must be null`);
    return null;
   }
   if (typeof choice !== 'string' || !/^[a-eA-E]$/.test(choice.trim())) throw Error(`Set ${set} question ${i + 1}: choice must be a-e`);
   return choice.trim().toLowerCase();
  });
 }
 return keys;
}

// One set's (key number, letter) pairs -> its step list. Every mapped and ignored number exactly once, nothing
// else; ignored numbers and unmarked steps keep no letter.
export function keysFromPairs(set, pairs) {
 const spec = EXPECTED_SETS[set];
 const seen = new Map();
 for (const [n, letter] of pairs) {
  if (!(n in spec.map) && !spec.ignore.includes(n)) throw Error(`Set ${set}: key number ${n} is not in the map`);
  if (seen.has(n)) throw Error(`Set ${set}: question ${n} appears twice`);
  seen.set(n, letter);
 }
 for (const n of [...Object.keys(spec.map).map(Number), ...spec.ignore]) if (!seen.has(n)) throw Error(`Set ${set}: question ${n} missing`);
 const list = Array(spec.steps).fill(null);
 for (const [n, step] of Object.entries(spec.map)) list[step - 1] = spec.unmarked.includes(step) ? null : seen.get(Number(n));
 return list;
}

// Plain text, read in stream order: inside each set, "number, then one letter A-E". Kept for private text keys.
export function parseKeyText(text) {
 const heading = /(?:\bSet|\bSET|ชุดที่|ชุด)\s*(\d{1,2})\b/g;
 const marks = [...String(text).matchAll(heading)].map(m => ({ set: Number(m[1]), at: m.index, end: m.index + m[0].length }));
 const keys = {};
 for (const setText of Object.keys(EXPECTED_SETS)) {
  const set = Number(setText);
  const found = marks.filter(m => m.set === set);
  if (found.length !== 1) throw Error(`Set ${set}: expected one heading, found ${found.length}`);
  const next = marks.find(m => m.at > found[0].at && m.set !== set);
  const part = String(text).slice(found[0].end, next ? next.at : undefined);
  const pairs = [...part.matchAll(/(?<![\d.])(\d{1,3})\s*[.):-]?\s*([A-Ea-e])(?![A-Za-z])/g)].map(m => [Number(m[1]), m[2]]);
  keys[set] = keysFromPairs(set, pairs);
 }
 return checkKeys(keys);
}

// PDF words with their boxes. The key's tables sit on image blocks, so the text stream is not the visual order
// (Relief ANSWER 2026-11-19 06:40): a set is the area under its "Set N" heading down to the next heading below it,
// and each number pairs with the first word to its right on the same row, which must be one letter A-E.
const NUMBER = /^(\d{1,3})[.):]?$/;
const LETTER = /^([A-Ea-e])[.)]?$/;
const middle = w => (w.y0 + w.y1) / 2;
const sameRow = (a, b) => Math.abs(middle(a) - middle(b)) <= Math.max(a.y1 - a.y0, b.y1 - b.y0) / 2;

function headings(words) {
 const found = [];
 words.forEach((w, i) => {
  const joined = /^set(\d{1,2})$/i.exec(w.text);
  if (joined) { found.push({ set: Number(joined[1]), page: w.page, y0: w.y0, y1: w.y1, x0: w.x0, x1: w.x1 }); return; }
  if (!/^set$/i.test(w.text)) return;
  const number = words.filter(o => o.page === w.page && o !== words[i] && sameRow(o, w) && o.x0 >= w.x1 - 1)
   .sort((a, b) => a.x0 - b.x0)[0];
  if (number && /^\d{1,2}$/.test(number.text)) found.push({ set: Number(number.text), page: w.page, y0: Math.min(w.y0, number.y0), y1: Math.max(w.y1, number.y1), x0: w.x0, x1: number.x1 });
 });
 return found;
}

export function parseKeyWords(words) {
 if (!Array.isArray(words)) throw Error('Key words must be a list');
 const all = headings(words);
 const keys = {};
 for (const setText of Object.keys(EXPECTED_SETS)) {
  const set = Number(setText);
  const found = all.filter(h => h.set === set);
  if (found.length !== 1) throw Error(`Set ${set}: expected one heading, found ${found.length}`);
  const head = found[0];
  if (all.some(h => h !== head && h.page === head.page && sameRow(h, head))) throw Error(`Set ${set}: another set heading sits beside it; layout not supported`);
  const below = all.filter(h => h.page === head.page && h.y0 > head.y1).sort((a, b) => a.y0 - b.y0)[0];
  const area = words.filter(w => w.page === head.page && w.y0 >= head.y1 && (!below || w.y1 <= below.y0));
  const claimed = new Set();
  const pairs = area.filter(w => NUMBER.test(w.text)).map(n => {
   const right = area.filter(w => w !== n && sameRow(w, n) && w.x0 >= n.x1 - 1).sort((a, b) => a.x0 - b.x0)[0];
   const number = Number(NUMBER.exec(n.text)[1]);
   if (!right || !LETTER.test(right.text)) throw Error(`Set ${set}: question ${number} has no single letter A-E to its right`);
   claimed.add(right);
   return [number, LETTER.exec(right.text)[1]];
  });
  if (area.some(w => LETTER.test(w.text) && !claimed.has(w))) throw Error(`Set ${set}: a letter has no question number`);
  keys[set] = keysFromPairs(set, pairs);
 }
 return checkKeys(keys);
}

// PyMuPDF (pymupdf) words, read in memory only. -P -E keep Python from loading code beside the paper or from PYTHON* settings (-I would also drop the user site where pymupdf is installed).
const PDF_WORDS = 'import sys,json,pymupdf\nd=pymupdf.open(sys.argv[1])\nsys.stdout.buffer.write(json.dumps([{"page":i,"x0":w[0],"y0":w[1],"x1":w[2],"y1":w[3],"text":w[4]} for i,p in enumerate(d) for w in p.get_text("words")]).encode("utf-8"))';
export const pdfWords = file => JSON.parse(execFileSync('python', ['-P', '-E', '-c', PDF_WORDS, file], { maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }).toString('utf8'));

export async function readKeyFile(file, { extract = pdfWords } = {}) {
 const kind = extname(file).toLowerCase();
 if (kind === '.json') return checkKeys(JSON.parse(await readFile(file, 'utf8')));
 if (kind === '.pdf') return parseKeyWords(extract(file));
 throw Error('Key must be a .pdf or a private .json file');
}

// Upsert per (lesson, its current content_version, step); an unmarked step is a null row. The DO block stops the
// load if any lesson is missing or its row, marked or unmarked count is off, so a partial key is never left in place.
export function keysSql(input) {
 const keys = checkKeys(input);
 const rows = Object.entries(keys).flatMap(([set, list]) =>
  list.map((choice, i) => `('${lessonIdFor(set)}'::uuid,${i + 1},${choice === null ? 'null::text' : `'${choice}'`})`));
 const checks = Object.entries(keys).flatMap(([set, list]) => {
  const unmarked = EXPECTED_SETS[set].unmarked;
  const from = `from public.restricted_test_keys k join public.lessons l on l.id=k.lesson_id and l.content_version=k.content_version where l.id='${lessonIdFor(set)}'`;
  return [
   ` if (select count(*) ${from})<>${list.length} then raise exception 'Set ${set} key count is not ${list.length}'; end if;`,
   ` if (select count(*) ${from} and k.right_id is not null)<>${list.length - unmarked.length} then raise exception 'Set ${set} marked count is not ${list.length - unmarked.length}'; end if;`,
   ` if (select count(*) ${from} and k.right_id is null${unmarked.length ? ` and k.step in (${unmarked.join(',')})` : ''})<>${unmarked.length} then raise exception 'Set ${set} unmarked steps are not ${unmarked.join(', ') || 'none'}'; end if;`,
  ];
 });
 return [
  '-- PRIVATE. Never commit, paste in chat or log. Made by export-restricted-lessons --key.',
  'begin;',
  'insert into public.restricted_test_keys(org_id,lesson_id,content_version,step,right_id)',
  'select l.org_id,l.id,l.content_version,k.step,k.right_id from public.lessons l',
  `join (values ${rows.join(',')}) k(lesson_id,step,right_id) on k.lesson_id=l.id`,
  'on conflict(lesson_id,content_version,step) do update set right_id=excluded.right_id;',
  'do $$ begin',
  ...checks,
  'end $$;',
  'commit;',
  '',
 ].join('\n');
}

// Question n = step n: each keyed set must match exactly one exported lesson with the same number of questions.
export function checkKeyAlignment(lessons, input) {
 const keys = checkKeys(input);
 for (const [set, list] of Object.entries(keys)) {
  const matches = lessons.filter(lesson => Number(/set(\d+)/i.exec(String(lesson.id))?.[1]) === Number(set));
  if (matches.length !== 1) throw Error(`Set ${set}: expected one exported lesson, found ${matches.length}`);
  if (matches[0].steps?.length !== list.length) throw Error(`Set ${set}: lesson has ${matches[0].steps?.length} questions, key has ${list.length}`);
 }
}

// Counts only: never the letters.
export const keyCounts = keys => Object.fromEntries(Object.entries(checkKeys(keys)).map(([set, list]) =>
 [set, { questions: list.length, marked: list.filter(choice => choice !== null).length }]));

export async function writeKeys({ keys, outputRoot }) {
 await writeFile(join(outputRoot, 'keys.private.sql'), keysSql(keys), { flag: 'wx' });
 return keyCounts(keys);
}
