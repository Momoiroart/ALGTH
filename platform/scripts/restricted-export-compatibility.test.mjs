// Optional local-only check. Never prints payloads, paths, fingerprints or parser inputs.
import { readFile, realpath } from 'node:fs/promises';
import { resolve, relative, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { readRestrictedPayload } from '../apps/web/src/features/student/players/restrictedLessonClient.ts';
const input=process.env.RESTRICTED_PRIVATE_EXPORT;
it.skipIf(!input)('private export is compatible with the narrow public reader',async()=>{
 const root=await realpath(input);const repo=await realpath(fileURLToPath(new URL('../..',import.meta.url)));
 const rel=relative(repo,root);if(rel===''||(!rel.startsWith('..')&&!isAbsolute(rel)))throw Error('Input must remain outside checkout');
 const resources=JSON.parse(await readFile(join(root,'resources.private.json'),'utf8'));
 const counts=[];
 for(const r of resources.filter(r=>r.resource==='lesson')){
  if(!/^payload\/[a-f0-9]{64}\.json$/.test(r.object_path))throw Error('Invalid private descriptor');
  const value=JSON.parse(await readFile(resolve(root,r.object_path),'utf8'));
  try{const lesson=readRestrictedPayload(value,r.lesson_slug);counts.push(lesson.steps.length);}catch{throw Error('Private payload incompatible; no content emitted');}
 }
 expect(counts.sort((a,b)=>a-b)).toEqual([16,20]);
});
