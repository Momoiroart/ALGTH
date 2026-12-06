// Synthetic transport/lifecycle contracts only, not live authentication/RLS/browser proof.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../../lib/backend-client', () => ({ backendConfig: undefined, getSupabaseClient: vi.fn() }));
import { loadRestrictedLesson, readRestrictedPayload, restrictedBody, validRestrictedScope } from './restrictedLessonClient';
import { syntheticMediaLesson } from '../../../../../../courses/posn/src/synthetic-media.test-fixture';
const scope = { lessonId:'11111111-1111-4111-8111-111111111111', classId:'22222222-2222-4222-8222-222222222222', courseVersionId:'33333333-3333-4333-8333-333333333333' };
const payload = () => {
 const lesson = structuredClone(syntheticMediaLesson); lesson.navigation='full-test';
 lesson.hints=[{en:'',th:''},{en:'',th:''}]; lesson.recap={en:'',th:''}; lesson.trap={...lesson.trap,trap:{en:'',th:''},rule:{en:'',th:''}};
 for (const step of lesson.steps) { step.assessment='withheld'; step.source={en:'Synthetic source',th:'Synthetic source'}; step.media!.src='m-1'; if (step.ask.kind==='choice') for (const o of step.ask.options) o.note={en:'',th:''}; }
 return { schemaVersion:1, lesson };
};
type Payload = ReturnType<typeof payload>;
const choiceOption = (v: Payload) => { const ask=v.lesson.steps[0]!.ask; if (ask.kind!=='choice') throw Error('fixture'); return ask.options[0]!; };
const json = (value: unknown) => new Response(JSON.stringify(value), { headers:{'content-type':'application/json'} });
const image = () => new Response(new Blob(['RIFF0000WEBPsynthetic'],{type:'image/webp'}),{headers:{'content-type':'image/webp'}});
const urls = () => ({ createObjectURL:vi.fn(()=>'blob:synthetic'), revokeObjectURL:vi.fn() });
describe('restricted lesson transport',()=>{
 it('accepts bounded bilingual option descriptions only on the nine HKICO papers',()=>{
  const v=payload();
  Object.assign(choiceOption(v),{description:{en:'Example block',th:'บล็อกตัวอย่าง'}});
  expect(()=>readRestrictedPayload(v,v.lesson.id)).toThrow('restricted_payload');
  v.lesson.id='hkico-scratch-set8-final';
  expect(()=>readRestrictedPayload(v,v.lesson.id)).not.toThrow();
  Object.assign(choiceOption(v),{description:{en:'Example block',th:' ',answerKey:'a'}});
  expect(()=>readRestrictedPayload(v,v.lesson.id)).toThrow('restricted_payload');
 });
 it('checks all exact tuple fields',()=>{expect(validRestrictedScope(scope)).toBe(true); expect(validRestrictedScope({...scope,classId:''})).toBe(false);});
 // HKICO (Director 13:56): only the nine papers may ask without a class; SET 6–7 still need one.
 it('allows no class for an HKICO paper only, and sends it as null',async()=>{
  const paper={lessonId:'f1810000-0000-4000-8000-000000002004',classId:'',courseVersionId:'d1000000-0000-4000-8000-000000000131'};
  expect(validRestrictedScope(paper)).toBe(true);
  expect(validRestrictedScope({...paper,lessonId:'f1800000-0000-4000-8000-000000000006'})).toBe(false);
  expect(restrictedBody({...paper,resource:'lesson'})).toEqual({resource:'lesson',lessonId:paper.lessonId,classId:null,courseVersionId:paper.courseVersionId});
  expect(restrictedBody({...scope,resource:'lesson'}).classId).toBe(scope.classId);
 });
 it('downloads JSON and each unique media through authenticated request contract, then revokes blobs',async()=>{
  const value=payload(); const download=vi.fn(async(request)=>request.resource==='lesson'?json(value):image()); const u=urls();
  const result=await loadRestrictedLesson(scope,value.lesson.id,new AbortController().signal,download,u as unknown as typeof URL);
  expect(download.mock.calls.map(([r])=>r)).toEqual([{...scope,resource:'lesson'},{...scope,resource:'media',mediaId:'m-1'}]);
  expect(result.lesson.steps.every(s=>s.media?.src==='blob:synthetic')).toBe(true);
  result.dispose(); result.dispose(); expect(u.revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:synthetic');
 });
 it.each(['https://outside.invalid/image.webp','/public.webp','blob:existing','../bad','m_1'])('rejects supplied remote/path/blob media before any image request: %s',async src=>{
  const value=payload(); value.lesson.steps[0]!.media!.src=src; const download=vi.fn(async()=>json(value));
  await expect(loadRestrictedLesson(scope,value.lesson.id,new AbortController().signal,download)).rejects.toThrow(); expect(download).toHaveBeenCalledTimes(1);
 });
 it('cleans already created blobs when a later media download is denied',async()=>{
  const value=payload(); value.lesson.steps[1]!.media={...value.lesson.steps[1]!.media!,src:'m-2'};
  const download=vi.fn(async request=>request.resource==='lesson'?json(value):request.mediaId==='m-1'?image():new Response(null,{status:403})); const u=urls();
  await expect(loadRestrictedLesson(scope,value.lesson.id,new AbortController().signal,download,u as unknown as typeof URL)).rejects.toThrow(); expect(u.revokeObjectURL).toHaveBeenCalledWith('blob:synthetic');
 });
 it.each([[401,'authentication_required'],[403,'lesson_unavailable'],[404,'not_found'],[500,'internal'],[503,'unavailable']])('does not process failed JSON HTTP %s (%s) or pass its detail on',async(status,code)=>{
  const download=vi.fn(async()=>new Response(JSON.stringify({error:code,detail:'synthetic server detail'}),{status,headers:{'content-type':'application/json'}}));
  const failure=await loadRestrictedLesson(scope,'synthetic',new AbortController().signal,download).then(()=>undefined,(e:Error)=>e);
  expect(failure?.message).toBe('restricted_unavailable'); expect(download).toHaveBeenCalledTimes(1);
 });
 // Owner 18 Nov 10:06: a missing hosted function, storage object or scope fails closed (the player shows "not open yet").
 it('fails closed with no hosted backend or scope, before any request',async()=>{
  await expect(loadRestrictedLesson(scope,'synthetic',new AbortController().signal)).rejects.toThrow('restricted_unavailable');
  const download=vi.fn(async()=>json(payload()));
  await expect(loadRestrictedLesson({...scope,courseVersionId:''},'synthetic',new AbortController().signal,download)).rejects.toThrow('restricted_unavailable'); expect(download).not.toHaveBeenCalled();
 });
 it.each([['network failure',()=>Promise.reject(new TypeError('synthetic offline'))],['HTML fallback page',async()=>new Response('<html>synthetic</html>',{headers:{'content-type':'text/html'}})]])('fails closed when the hosted function is missing: %s',async(_name,reply)=>{
  const download=vi.fn(reply as () => Promise<Response>);
  await expect(loadRestrictedLesson(scope,'synthetic',new AbortController().signal,download)).rejects.toThrow(); expect(download).toHaveBeenCalledTimes(1);
 });
 it.each([['missing object',()=>new Response(null,{status:404})],['wrong type',()=>new Response('synthetic',{headers:{'content-type':'text/plain'}})]])('fails closed and cleans up when hosted storage is missing: %s',async(_name,reply)=>{
  const value=payload(); value.lesson.steps[1]!.media={...value.lesson.steps[1]!.media!,src:'m-2'};
  const download=vi.fn(async(request)=>request.resource==='lesson'?json(value):request.mediaId==='m-1'?image():reply()); const u=urls();
  await expect(loadRestrictedLesson(scope,value.lesson.id,new AbortController().signal,download,u as unknown as typeof URL)).rejects.toThrow('restricted_unavailable');
  expect(u.revokeObjectURL).toHaveBeenCalledWith('blob:synthetic');
 });
 it('rejects grading/execution payload and wrong lesson identity',()=>{
  const v=payload(); v.lesson.steps[0]!.assessment=undefined; expect(()=>readRestrictedPayload(v,v.lesson.id)).toThrow();
  expect(()=>readRestrictedPayload(payload(),'other')).toThrow();
  expect(()=>readRestrictedPayload({...payload(),answerKey:'never'},v.lesson.id)).toThrow();
 });
 // HKICO plan task 2: the paper's language is the one its slug names (hkico-<language>-set<n>-final).
 it.each(['blockly','python','scratch'])('accepts a %s paper whose slug names its language',language=>{
  const v=payload(); v.lesson.id=`hkico-${language}-set4-final`; (v.lesson as {language:string}).language=language;
  expect(readRestrictedPayload(v,v.lesson.id).steps.length).toBe(v.lesson.steps.length);
 });
 it('refuses a paper whose language differs from its slug, or a language outside the three',()=>{
  const v=payload(); v.lesson.id='hkico-blockly-set4-final'; (v.lesson as {language:string}).language='python';
  expect(()=>readRestrictedPayload(v,v.lesson.id)).toThrow('restricted_payload');
  const w=payload(); w.lesson.id='hkico-luau-set4-final'; (w.lesson as {language:string}).language='luau';
  expect(()=>readRestrictedPayload(w,w.lesson.id)).toThrow('restricted_payload');
 });
 // Relief 82565 FIX 1: notes, hints, recap and trap explain answers; the server must never deliver them.
 it('accepts the fixture only with every answer-explaining field empty',()=>{const v=payload(); expect(readRestrictedPayload(v,v.lesson.id).steps.length).toBe(v.lesson.steps.length);});
 it.each<[string,(v:Payload)=>void]>([
  ['option note EN',v=>{choiceOption(v).note={en:'Synthetic explanation',th:''};}],
  ['option note TH',v=>{choiceOption(v).note={en:'',th:'คำอธิบายทดสอบ'};}],
  ['first hint',v=>{v.lesson.hints=[{en:'Synthetic hint',th:''},v.lesson.hints[1]];}],
  ['second hint',v=>{v.lesson.hints=[v.lesson.hints[0],{en:'',th:'คำใบ้ทดสอบ'}];}],
  ['recap',v=>{v.lesson.recap={en:'Synthetic recap',th:''};}],
  ['trap.trap',v=>{v.lesson.trap.trap={en:'Synthetic trap',th:''};}],
  ['trap.rule',v=>{v.lesson.trap.rule={en:'',th:'กฎทดสอบ'};}],
 ])('refuses a payload carrying a non-empty %s',(_name,mutate)=>{
  const v=payload(); mutate(v); expect(()=>readRestrictedPayload(v,v.lesson.id)).toThrow('restricted_payload');
 });
 it('revokes blobs if cancellation happens at URL creation',async()=>{
  const value=payload(); const abort=new AbortController(); const u=urls(); u.createObjectURL.mockImplementation(()=>{abort.abort();return 'blob:synthetic';});
  await expect(loadRestrictedLesson(scope,value.lesson.id,abort.signal,async r=>r.resource==='lesson'?json(value):image(),u as unknown as typeof URL)).rejects.toThrow(); expect(u.revokeObjectURL).toHaveBeenCalledWith('blob:synthetic');
 });
});
