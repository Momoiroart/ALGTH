// Offline only. Explicit private authoring input and NEW output outside the checkout.
// Never uploads, writes DB grants, enables a scope, or places content in public/.
import { readFile, mkdir, writeFile, realpath } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, dirname, basename, relative, isAbsolute, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readKeyFile, checkKeyAlignment, writeKeys, describeKeyMap } from './restricted-test-keys.mjs';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const blank = () => ({ en: '', th: '' });
const inside = (root, child) => { const rel = relative(root, child); return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel)); };
export async function exportRestrictedLessons({ lessons, sourceRoot, outputRoot, repositoryRoot }) {
 const repo = await realpath(repositoryRoot);
 const source = await realpath(sourceRoot);
 const requestedOutput = resolve(outputRoot);
 const output = join(await realpath(dirname(requestedOutput)), basename(requestedOutput));
 if (inside(repo, source) || inside(source, repo) || inside(repo, output) || inside(source, output) || inside(output, source) || inside(output, repo)) throw Error('Private paths must be separate and outside repository');
 // Nonrecursive mkdir: output must not already exist; parent must exist.
 await mkdir(output);
 await mkdir(join(output, 'payload')); await mkdir(join(output, 'media'));
 const resources = []; const mediaHashes = []; const fingerprints = [];
 const files = new Set();
 for (const input of lessons) {
  const lesson = structuredClone(input);
  if (lesson.format !== 'py-steps' || lesson.navigation !== 'full-test' || !Array.isArray(lesson.steps)) throw Error('Expected full-test lesson');
  const mediaByPath = new Map(); const visitedMedia = new WeakSet();
  async function media(m) {
   if (!m || visitedMedia.has(m)) return;
   visitedMedia.add(m);
   const url = new URL(m.src);
   if (url.protocol !== 'file:') throw Error('Private media must be a local file');
   const file = await realpath(fileURLToPath(url));
   if (!inside(source, file) || !file.endsWith('.webp')) throw Error('Media outside private input');
   const bytes = await readFile(file);
   if (bytes.length > 5 * 1024 * 1024 || bytes.subarray(0,4).toString() !== 'RIFF' || bytes.subarray(8,12).toString() !== 'WEBP') throw Error('Invalid or oversized WebP');
   const sha256 = hash(bytes); const object_path = `media/${sha256}.webp`;
   const mediaId = mediaByPath.get(file) ?? `m-${mediaByPath.size + 1}`;
   if (!mediaByPath.has(file)) {
    mediaByPath.set(file, mediaId);
    resources.push({ lesson_slug: lesson.id, resource: 'media', media_id: mediaId, object_path, content_type: 'image/webp' });
    mediaHashes.push({ label: `${lesson.id}-${mediaId}`, sha256, bytes: bytes.length });
   }
   if (!files.has(object_path)) { await writeFile(join(output, object_path), bytes, { flag: 'wx' }); files.add(object_path); }
   m.src = mediaId;
  }
  // Relief 82565 FIX 1: answer-explaining text never leaves the authoring folder, even unseen.
  if (Array.isArray(lesson.hints)) lesson.hints = lesson.hints.map(() => blank());
  if ('recap' in lesson) lesson.recap = blank();
  if (lesson.trap) { lesson.trap.trap = blank(); lesson.trap.rule = blank(); }
  for (const step of lesson.steps) {
   if (step.ask?.kind !== 'choice' || step.program || step.runner) throw Error('Restricted preview must be nonexecuting choices');
   step.assessment = 'withheld'; step.points = 0;
   delete step.intro; delete step.hint; delete step.nudge; delete step.passNote;
   for (const option of step.ask.options) option.note = blank();
   if (step.task) step.task.done = { en: 'Choose one answer. Your selection is saved without grading.', th: 'เลือกคำตอบหนึ่งข้อ ระบบเก็บตัวเลือกไว้โดยยังไม่ตรวจคะแนน' };
   await media(step.media);
   for (const m of step.additionalMedia ?? []) await media(m);
   for (const option of step.ask.options) await media(option.media);
  }
  function collect(value) {
   if (typeof value === 'string' && value.length >= 32) fingerprints.push({ label: `${lesson.id}-text-${fingerprints.length + 1}`, text: value });
   else if (Array.isArray(value)) value.forEach(collect);
   else if (value && typeof value === 'object') Object.values(value).forEach(collect);
  }
  collect(lesson);
  const bytes = Buffer.from(JSON.stringify({ schemaVersion: 1, lesson }));
  if (bytes.length > 4 * 1024 * 1024) throw Error('Oversized JSON');
  const object_path = `payload/${hash(bytes)}.json`;
  await writeFile(join(output, object_path), bytes, { flag: 'wx' });
  resources.push({ lesson_slug: lesson.id, resource: 'lesson', media_id: '', object_path, content_type: 'application/json' });
 }
 await writeFile(join(output, 'resources.private.json'), JSON.stringify(resources, null, 2), { flag: 'wx' });
 await writeFile(join(output, 'audit.private.json'), JSON.stringify({ schema: 1, text: fingerprints.map(({ label, text }) => ({ label, value: text })), files: mediaHashes.map(({ label, sha256 }) => ({ label, sha256 })) }, null, 2), { flag: 'wx' });
 return { lessons: lessons.length, resources: resources.length, uniqueMedia: files.size };
}
// "--key FILE" (PDF answer key, read only, or a private JSON of set -> choices) may sit anywhere in the arguments.
export function parseArgs(argv) {
 const rest = [...argv]; let key = null;
 const at = rest.indexOf('--key');
 if (at !== -1) { key = rest[at + 1]; if (!key || key.startsWith('--')) throw Error('--key needs a file'); rest.splice(at, 2); }
 if (rest.includes('--key')) throw Error('--key given twice');
 const [entry, outputRoot, ...extra] = rest;
 if (!entry || !outputRoot || extra.length) throw Error('Usage: node --experimental-strip-types export-restricted-lessons.mjs PRIVATE_ENTRY.ts NEW_PRIVATE_OUTPUT [--key ANSWER_KEY.pdf|.json]');
 return { entry, outputRoot, key };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
 const { entry, outputRoot, key } = parseArgs(process.argv.slice(2));
 const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
 const absolute = await realpath(entry);
 if (inside(repositoryRoot, absolute)) throw Error('Authoring entry must be outside repository');
 const { suppliedTests } = await import(pathToFileURL(absolute).href);
 // The key is read and checked before anything is written, so a bad key leaves no output behind.
 if (key) console.log(`Key map (numbers only):\n${describeKeyMap()}`);
 const keys = key ? await readKeyFile(await realpath(key)) : null;
 if (keys) checkKeyAlignment(suppliedTests, keys);
 const result = await exportRestrictedLessons({ lessons: suppliedTests, sourceRoot: dirname(absolute), outputRoot, repositoryRoot });
 console.log(`Offline export only: ${result.lessons} lessons, ${result.resources} descriptors, ${result.uniqueMedia} unique WebPs. No grants/uploads.`);
 if (keys) {
  const counts = await writeKeys({ keys, outputRoot });
  console.log(`keys.private.sql written: ${Object.entries(counts).map(([set, n]) => `Set ${set} = ${n.questions} questions, ${n.marked} marked`).join(', ')}. Letters not shown.`);
 }
}
