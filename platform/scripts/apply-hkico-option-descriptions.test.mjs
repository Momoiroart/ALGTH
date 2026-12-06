import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { applyDescriptions } from './apply-hkico-option-descriptions.mjs';

describe('private HKICO export descriptions', () => {
 it('matches the exact question and letter, emits a new hash, and keeps media unchanged', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hkico-description-'));
  try {
   const paper = 'hkico-scratch-set8-final';
   const lesson = { id: paper, steps: Array.from({length:20}, (_, i) => ({ id:`q${i+1}`, assessment:'withheld', ask: {options:[{id:'a',text:{en:'A',th:'A'}}]} })) };
   const bytes = JSON.stringify({schemaVersion:1, lesson});
   const path = `payload/${createHash('sha256').update(bytes).digest('hex')}.json`;
   const media = {resource:'media',lesson_slug:paper,object_path:'media/synthetic.webp'};
   await mkdir(join(root,'payload'));
   await writeFile(join(root,path),bytes);
   await writeFile(join(root,'resources.private.json'),JSON.stringify([{resource:'lesson',lesson_slug:paper,object_path:path},media]));
   const reviewFile = join(root,'review.json');
   const row = {paper,question:4,option:'A',description:{en:'Example block',th:'บล็อกตัวอย่าง'}};
   await writeFile(reviewFile,JSON.stringify({answerKeyIncluded:false,options:[row,row]}));
   const out = join(root,'out');
   await expect(applyDescriptions(root,reviewFile,out)).rejects.toThrow('Duplicate description');
   await writeFile(reviewFile,JSON.stringify({answerKeyIncluded:false,options:[row]}));
   await expect(applyDescriptions(root,reviewFile,out)).resolves.toEqual({descriptions:1,papers:1});
   const manifest = JSON.parse(await readFile(join(out,'resources.private.json'),'utf8'));
   expect(manifest[1]).toEqual(media);
   expect(manifest[0].object_path).not.toBe(path);
   const changed = JSON.parse(await readFile(join(out,manifest[0].object_path),'utf8'));
   lesson.steps[3].ask.options[0].description = row.description;
   expect(changed.lesson).toEqual(lesson);
   expect(await readFile(join(root,path),'utf8')).toBe(bytes);
  } finally { await rm(root,{recursive:true,force:true}); }
 });
});
