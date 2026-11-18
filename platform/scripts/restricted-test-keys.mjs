// Offline only. Turns the private answer key into keys.private.sql for restricted_test_keys.
// The key never enters Git, the bundle, logs or chat: callers print counts only (Relief ANSWER 2026-11-19 00:02).
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { extname, join } from 'node:path';

// Set number -> number of questions. Question n is step n of that set's full test.
export const EXPECTED_SETS = Object.freeze({ 6: 20, 7: 16 });
export const lessonIdFor = set => `f1800000-0000-4000-8000-${String(set).padStart(12, '0')}`;

// Stops unless exactly the expected sets are present, each with the expected count and every choice a-e.
// Upper-case letters from the paper are accepted and stored lower case.
export function checkKeys(input) {
 if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('Key must map set number to a list of choices');
 const sets = Object.keys(input).sort();
 const wanted = Object.keys(EXPECTED_SETS).sort();
 if (sets.join() !== wanted.join()) throw Error(`Key must hold exactly sets ${wanted.join(', ')}`);
 const keys = {};
 for (const set of wanted) {
  const list = input[set];
  if (!Array.isArray(list) || list.length !== EXPECTED_SETS[set]) throw Error(`Set ${set} must have ${EXPECTED_SETS[set]} answers`);
  keys[set] = list.map((choice, i) => {
   if (typeof choice !== 'string' || !/^[a-eA-E]$/.test(choice.trim())) throw Error(`Set ${set} question ${i + 1}: choice must be a-e`);
   return choice.trim().toLowerCase();
  });
 }
 return keys;
}

// Reads the expected sets from the key's text. Strict: inside each set, every question 1..N must appear exactly
// once as "number, then one letter A-E"; anything else stops the run instead of guessing.
export function parseKeyText(text) {
 const heading = /(?:\bSet|\bSET|ชุดที่|ชุด)\s*(\d{1,2})\b/g;
 const marks = [...String(text).matchAll(heading)].map(m => ({ set: Number(m[1]), at: m.index, end: m.index + m[0].length }));
 const keys = {};
 for (const [setText, count] of Object.entries(EXPECTED_SETS)) {
  const set = Number(setText);
  const found = marks.filter(m => m.set === set);
  if (found.length !== 1) throw Error(`Set ${set}: expected one heading, found ${found.length}`);
  const next = marks.find(m => m.at > found[0].at && m.set !== set);
  const part = String(text).slice(found[0].end, next ? next.at : undefined);
  const answers = new Map();
  for (const m of part.matchAll(/(?<![\d.])(\d{1,3})\s*[.):-]?\s*([A-Ea-e])(?![A-Za-z])/g)) {
   const n = Number(m[1]);
   if (answers.has(n)) throw Error(`Set ${set}: question ${n} appears twice`);
   answers.set(n, m[2]);
  }
  if (answers.size !== count) throw Error(`Set ${set}: found ${answers.size} answers, expected ${count}`);
  keys[set] = Array.from({ length: count }, (_, i) => {
   if (!answers.has(i + 1)) throw Error(`Set ${set}: question ${i + 1} missing`);
   return answers.get(i + 1);
  });
 }
 return checkKeys(keys);
}

// PyMuPDF (pymupdf) text, read in memory only. -P -E keep Python from loading code beside the paper or from PYTHON* settings (-I would also drop the user site where pymupdf is installed).
const PDF_TEXT = 'import sys,pymupdf\nd=pymupdf.open(sys.argv[1])\nsys.stdout.buffer.write("\\n".join(p.get_text() for p in d).encode("utf-8"))';
export const pdfText = file => execFileSync('python', ['-P', '-E', '-c', PDF_TEXT, file], { maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }).toString('utf8');

export async function readKeyFile(file, { extract = pdfText } = {}) {
 const kind = extname(file).toLowerCase();
 if (kind === '.json') return checkKeys(JSON.parse(await readFile(file, 'utf8')));
 if (kind === '.pdf') return parseKeyText(extract(file));
 throw Error('Key must be a .pdf or a private .json file');
}

// Upsert per (lesson, its current content_version, step). The DO block stops the load if any lesson is missing
// or its key count is off, so a partial key is never left in place.
export function keysSql(input) {
 const keys = checkKeys(input);
 const rows = Object.entries(keys).flatMap(([set, list]) => list.map((choice, i) => `('${lessonIdFor(set)}'::uuid,${i + 1},'${choice}')`));
 const checks = Object.entries(keys).map(([set, list]) =>
  ` if (select count(*) from public.restricted_test_keys k join public.lessons l on l.id=k.lesson_id and l.content_version=k.content_version where l.id='${lessonIdFor(set)}')<>${list.length} then raise exception 'Set ${set} key count is not ${list.length}'; end if;`);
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

// Question n = step n: each keyed set must match exactly one exported lesson with the same number of steps.
export function checkKeyAlignment(lessons, input) {
 const keys = checkKeys(input);
 for (const [set, list] of Object.entries(keys)) {
  const matches = lessons.filter(lesson => Number(/set(\d+)/i.exec(String(lesson.id))?.[1]) === Number(set));
  if (matches.length !== 1) throw Error(`Set ${set}: expected one exported lesson, found ${matches.length}`);
  if (matches[0].steps?.length !== list.length) throw Error(`Set ${set}: lesson has ${matches[0].steps?.length} questions, key has ${list.length}`);
 }
}

// Counts only: never the letters.
export const keyCounts = keys => Object.fromEntries(Object.entries(checkKeys(keys)).map(([set, list]) => [set, list.length]));

export async function writeKeys({ keys, outputRoot }) {
 await writeFile(join(outputRoot, 'keys.private.sql'), keysSql(keys), { flag: 'wx' });
 return keyCounts(keys);
}
