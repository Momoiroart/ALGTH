// Offline only: output the changed payloads and full resource manifest, never write to Preview.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const papers = new Set(['scratch-4','scratch-8','scratch-9','blockly-4','blockly-5','blockly-6','python-4','python-5','python-7'].map(id => `hkico-${id.replace(/-(\d)$/, '-set$1')}-final`));
const check = (ok, message) => { if (!ok) throw Error(message); };
export async function applyDescriptions(source, reviewFile, output) {
 const read = async file => JSON.parse(await readFile(file, 'utf8'));
 const review = await read(reviewFile);
 check(review.answerKeyIncluded === false && Array.isArray(review.options) && review.options.length, 'Expected a reviewed description list without answer keys');
 const resources = await read(join(source, 'resources.private.json'));
 const changed = new Map(), seen = new Set();
 for (const { paper, question, option, description } of review.options) {
  check(papers.has(paper) && Number.isInteger(question) && question >= 1 && question <= 20 && typeof option === 'string' && /^[A-E]$/.test(option), 'Unknown paper/question/option');
  check(description && Object.keys(description).sort().join() === 'en,th' && Object.values(description).every(text => typeof text === 'string' && text.trim() && text.length <= 2000), 'Invalid bilingual description');
  const key = `${paper}/${question}/${option}`;
  check(!seen.has(key), 'Duplicate description');
  seen.add(key);
  if (!changed.has(paper)) {
   const rows = resources.filter(r => r.resource === 'lesson' && r.lesson_slug === paper);
   check(rows.length === 1 && /^payload\/[a-f0-9]{64}\.json$/.test(rows[0].object_path), 'Missing or invalid paper resource');
   const bytes = await readFile(join(source, rows[0].object_path));
   check(rows[0].object_path === `payload/${hash(bytes)}.json`, 'Paper hash mismatch');
   const payload = JSON.parse(bytes);
   check(payload.schemaVersion === 1 && payload.lesson?.id === paper && payload.lesson.steps?.length === 20, 'Paper identity mismatch');
   changed.set(paper, { row: rows[0], payload });
  }
  const step = changed.get(paper).payload.lesson.steps[question - 1];
  const target = step.ask?.options?.['ABCDE'.indexOf(option)];
  check(step.id === `q${question}` && step.assessment === 'withheld' && target?.id === option.toLowerCase()
    && target.text?.en === option && target.text?.th === option && !target.description, 'Question or option identity mismatch');
  target.description = description;
 }
 await mkdir(output); // Require a new private directory; never overwrite the source export.
 await mkdir(join(output, 'payload'));
 for (const { row, payload } of changed.values()) {
  const bytes = JSON.stringify(payload);
  row.object_path = `payload/${hash(bytes)}.json`;
  await writeFile(join(output, row.object_path), bytes);
 }
 await writeFile(join(output, 'resources.private.json'), JSON.stringify(resources, null, 2));
 return { descriptions: seen.size, papers: changed.size };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
 const [, , source, review, output] = process.argv;
 if (!source || !review || !output) throw Error('Usage: node apply-hkico-option-descriptions.mjs <private-export> <private-review.json> <new-private-output-outside-git>');
 console.log(await applyDescriptions(source, review, output));
}
