// Invented offline inputs only. No uploaded paper, DB or network access.
import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { exportRestrictedLessons } from './export-restricted-lessons.mjs';
const roots=[];
afterEach(async()=>{for(const root of roots.splice(0)) await rm(root,{recursive:true,force:true});});
async function setup(){
 const root=await mkdtemp(join(tmpdir(),'restricted-synthetic-'));roots.push(root);
 const repo=join(root,'repo'),source=join(root,'private');await mkdir(repo);await mkdir(source);
 const file=join(source,'invented.webp');await writeFile(file,'RIFF0000WEBPsynthetic');
 const media={src:pathToFileURL(file).href,width:10,height:10,alt:{en:'Invented',th:'ทดสอบ'},description:{en:'Invented non-exam media description',th:'ภาพที่สร้างสำหรับทดสอบ'}};
 const step={id:'synthetic-q',assessment:'checked',points:20,intro:{en:'Do not retain'},hint:{en:'Remove'},task:{done:{en:'Old'}},media,ask:{kind:'choice',options:[{id:'a',media}]}};
 const lessons=[{id:'synthetic-lesson',format:'py-steps',navigation:'full-test',steps:[step,{...step,id:'synthetic-q2'}]}];
 return{root,repo,source,file,lessons,output:join(root,'export')};
}
const run=(f,outputRoot=f.output)=>exportRestrictedLessons({lessons:f.lessons,sourceRoot:f.source,repositoryRoot:f.repo,outputRoot});
describe('private offline exporter',()=>{
 it('handles shared media, withholds grading and writes only content-addressed private output',async()=>{
  const f=await setup();expect(await run(f)).toEqual({lessons:1,resources:2,uniqueMedia:1});
  const resources=JSON.parse(await readFile(join(f.output,'resources.private.json'),'utf8'));
  expect(resources[0].media_id).toBe('m-1');expect(resources[0].object_path).toMatch(/^media\/[a-f0-9]{64}\.webp$/);
  const payload=JSON.parse(await readFile(join(f.output,resources[1].object_path),'utf8'));expect(payload.schemaVersion).toBe(1);
  for(const step of payload.lesson.steps){expect(step.assessment).toBe('withheld');expect(step.points).toBe(0);expect(step.intro).toBeUndefined();expect(step.hint).toBeUndefined();expect(step.media.src).toBe('m-1');expect(step.ask.options[0].media.src).toBe('m-1');}
  expect(f.lessons[0].steps[0].points).toBe(20);expect(f.lessons[0].steps[0].media.src).toMatch(/^file:/);
  await expect(run(f)).rejects.toThrow();
 });
 it('refuses output in repository including a linked parent',async()=>{
  const f=await setup();await expect(run(f,join(f.repo,'export'))).rejects.toThrow('Private paths');
  const linked=join(f.root,'linked');await symlink(f.repo,linked,'junction');await expect(run(f,join(linked,'export'))).rejects.toThrow('Private paths');
 });
 it('rejects executable tasks and nonfile media',async()=>{
  const f=await setup();f.lessons[0].steps[0].program='never';await expect(run(f)).rejects.toThrow('nonexecuting');
  delete f.lessons[0].steps[0].program;f.lessons[0].steps[0].media.src='https://outside.invalid/image.webp';await expect(run(f,join(f.root,'second'))).rejects.toThrow('local file');
 });
 it('rejects media outside source and malformed WebP',async()=>{
  const f=await setup();const outside=join(f.root,'outside.webp');await writeFile(outside,'RIFF0000WEBPsynthetic');f.lessons[0].steps[0].media.src=pathToFileURL(outside).href;
  await expect(run(f)).rejects.toThrow('outside private');f.lessons[0].steps[0].media.src=pathToFileURL(f.file).href;await writeFile(f.file,'not a WebP');await expect(run(f,join(f.root,'second'))).rejects.toThrow('Invalid');
 });
});
