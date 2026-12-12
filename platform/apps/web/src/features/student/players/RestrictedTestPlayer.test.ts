// Synthetic React lifecycle checks, not live auth, browser or RLS proof.
import { document as page, resetDom, removeDom, settle, find, reactProps } from '../../../../../../courses/posn/src/scratch-dom.test-helper';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlayerProps } from '../players';
import type { PyStepsLesson } from '@algorithmics/posn';
// The default marking keys every question of a lesson with no steps listed (the synthetic lesson below), see markingFor.
const markingFor=(questions:number,total=questions)=>({state:{round:1,finished:false,score:null,total,questions,unmarked:[],best:null,answers:[]},reload:vi.fn(),check:vi.fn(),finish:vi.fn(),restart:vi.fn()});
const f=vi.hoisted(()=>({ actor:'synthetic-user', roles:['student'], load:vi.fn(), player:vi.fn(), marking:vi.fn() }));
vi.mock('./restrictedTestMarking',()=>({loadTestMarking:f.marking}));
vi.mock('../../auth/AuthProvider',()=>({useAuth:()=>({session:{user:{id:f.actor}},roles:f.roles})}));
vi.mock('../copy',()=>({useStudentCopy:()=>({restrictedLoading:'Loading synthetic',restrictedUnscored:'Unscored synthetic',restrictedUnavailable:'Unavailable synthetic',restrictedClosedTitle:'Closed synthetic',restrictedBack:'Back synthetic',restrictedNotReadyTitle:'Not ready synthetic',restrictedNotReady:'Not ready body synthetic',restrictedRetry:'Retry synthetic'})}));
vi.mock('../LearnerLink',()=>({LearnerLink:({to,children,...rest}:{to:string;children?:unknown})=>createElement('a',{...rest,href:to},children as never)}));
vi.mock('@algorithmics/ui',()=>({OrbitalLoader:({label}:{label:string})=>createElement('div',{role:'status'},label),Phrases:({text}:{text:string})=>createElement('span',{className:'lf-phrase'},text)}));
vi.mock('./restrictedLessonClient',()=>({loadRestrictedLesson:f.load}));
vi.mock('@algorithmics/posn',async()=>({PyStepsPlayer:(props:unknown)=>{f.player(props); return createElement('div',{'data-testid':'protected-content'},'Synthetic content');}}));
import { RestrictedTestPlayer } from './RestrictedTestPlayer';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
const lesson={steps:[{},{}]} as unknown as PyStepsLesson;
const props=():PlayerProps=>({slug:'hkico-scratch-set6-final',locale:'en',initialCode:'saved picks',note:'',onNoteChange:vi.fn(),onPredict:vi.fn(),onHint:vi.fn(),onProgress:vi.fn(),topSlot:null,onComplete:vi.fn(),onRun:vi.fn(),onRevealStep:vi.fn(),restrictedContext:{lessonId:'f1800000-0000-4000-8000-000000000006',classId:'22222222-2222-4222-8222-222222222222'}});
let root:Root|undefined;
const render=async(p:PlayerProps)=>{root??=createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);await act(async()=>{root!.render(createElement(RestrictedTestPlayer,p));await settle();});};
beforeEach(()=>{f.marking.mockImplementation(async()=>markingFor(2));});
afterEach(async()=>{await act(async()=>root?.unmount());root=undefined;resetDom();vi.clearAllMocks();f.actor='synthetic-user';f.roles=['student'];});
afterAll(removeDom);
describe('restricted player boundary',()=>{
 it('passes only display and draft props, then disposes on unmount',async()=>{
  const dispose=vi.fn();f.load.mockResolvedValue({lesson,dispose});const input=props();await render(input);
  const shown=f.player.mock.lastCall![0] as {marking:unknown};
  expect(shown).toEqual({lesson,locale:'en',initialCode:'saved picks',onProgress:input.onProgress,topSlot:null,marking:shown.marking,
    examRoom:{set:6,languagePicker:null,pausedNote:'Unscored synthetic',map:expect.anything()}});
  expect(shown.marking).toEqual(expect.objectContaining({state:expect.objectContaining({questions:2})}));
  await act(async()=>{root!.unmount();});root=undefined;expect(dispose).toHaveBeenCalledTimes(1);
 });
 it('clears old payload on class change, aborts pending load and disposes late result',async()=>{
  const dispose=vi.fn();f.load.mockResolvedValueOnce({lesson,dispose});await render(props());
  let resolve!:(v:{lesson:PyStepsLesson;dispose:()=>void})=>void;
  f.load.mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));
  const input=props();input.restrictedContext={...input.restrictedContext!,classId:'33333333-3333-4333-8333-333333333333'};await render(input);
  expect(dispose).toHaveBeenCalledTimes(1);expect(find(el=>el.getAttribute('data-testid')==='protected-content')).toBeNull();
  const signal=f.load.mock.lastCall![2] as AbortSignal;
  f.roles=['parent'];await render(input);expect(signal.aborted).toBe(true);
  const lateDispose=vi.fn();await act(async()=>{resolve({lesson,dispose:lateDispose});await settle();});
  expect(lateDispose).toHaveBeenCalledTimes(1);expect(page.body.textContent).toContain('Unavailable synthetic');
 });
 it('drops content after identity change and denies adult roles without loading',async()=>{
  const dispose=vi.fn();f.load.mockResolvedValueOnce({lesson,dispose});await render(props());
  f.actor='another-synthetic-user';f.roles=['student','teacher'];await render(props());
  expect(dispose).toHaveBeenCalledTimes(1);expect(f.load).toHaveBeenCalledTimes(1);expect(find(el=>el.getAttribute('data-testid')==='protected-content')).toBeNull();
 });
 // Owner 18 Nov 10:06: a missing hosted function, auth, scope or storage shows only the calm "not open yet" copy.
 it.each(['restricted_unavailable','authentication_required','lesson_unavailable','synthetic server detail 503','restricted_payload'])('shows only the not-open-yet copy, no detail, content or callbacks: %s',async reason=>{
  f.load.mockRejectedValueOnce(Error(reason));const input=props();await render(input);
  const alert=find(el=>el.getAttribute('role')==='alert');
  expect(alert?.textContent).toBe('Unavailable synthetic');expect(page.body.textContent).not.toContain(reason);
  expect(find(el=>el.getAttribute('data-testid')==='protected-content')).toBeNull();expect(f.player).not.toHaveBeenCalled();
  for (const call of [input.onComplete,input.onRevealStep,input.onRun,input.onPredict,input.onHint,input.onProgress,input.onNoteChange]) expect(call).not.toHaveBeenCalled();
 });
 it('real TH+EN copy says not open yet, calmly, and keeps the saved-choices line',()=>{
  expect(studentEn.restrictedUnavailable).toMatch(/not open yet/);expect(studentEn.restrictedUnavailable).toMatch(/saved choices are kept/);
  expect(studentTh.restrictedUnavailable).toContain('ยังไม่เปิด');expect(studentTh.restrictedUnavailable).toContain('ตัวเลือกที่บันทึกไว้');
  for (const text of [studentEn.restrictedUnavailable,studentTh.restrictedUnavailable]) expect(text).not.toMatch(/try again|error|could not|ลองอีกครั้ง|ผิดพลาด/i);
 });
 // D5 (Relief 18 Nov 11:27): a closed test is a card with a heading and Back to class, and the page is never told it is ready.
 it('shows the closed card with Back to class and never reports ready',async()=>{
  f.load.mockRejectedValueOnce(Error('synthetic'));const onReady=vi.fn();await render({...props(),backTo:'/learn/lessons?class=synthetic',onReady});
  const card=find(el=>el.getAttribute('data-state')==='closed');
  expect(card?.tagName.toLowerCase()).toBe('section');
  expect(find(el=>el.tagName.toLowerCase()==='h2')?.textContent).toBe('Closed synthetic');
  expect(find(el=>el.getAttribute('role')==='alert')?.textContent).toBe('Unavailable synthetic');
  const back=find(el=>el.tagName.toLowerCase()==='a');
  expect(back?.getAttribute('href')).toBe('/learn/lessons?class=synthetic');expect(back?.textContent).toBe('Back synthetic');expect(String((back as unknown as {className?:string}).className ?? back?.getAttribute('class'))).toContain('lf-btn-main');
  expect(onReady).not.toHaveBeenCalledWith(true);
  // R4 (Relief 18 Nov 12:48): the title, the reason and the button words wrap only between phrases (Phrases).
  const phrase=(text:string)=>find(el=>String((el as unknown as {className?:string}).className ?? el.getAttribute('class')).includes('lf-phrase')&&el.textContent===text);
  for (const text of ['Closed synthetic','Unavailable synthetic','Back synthetic']) expect(phrase(text)).toBeTruthy();
 });
 it('shows a loading card while the test loads, then reports ready only once it is on screen',async()=>{
  let resolve!:(v:{lesson:PyStepsLesson;dispose:()=>void})=>void;f.load.mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));
  const onReady=vi.fn();await render({...props(),onReady});
  const card=find(el=>el.getAttribute('data-state')==='loading');
  expect(card?.getAttribute('aria-busy')).toBe('true');expect(card?.textContent).toBe('Loading synthetic');expect(onReady).not.toHaveBeenCalledWith(true);
  await act(async()=>{resolve({lesson,dispose:vi.fn()});await settle();});
  expect(onReady).toHaveBeenLastCalledWith(true);expect(find(el=>el.getAttribute('data-testid')==='protected-content')).not.toBeNull();
 });
 // One-class full test (OWNER APPROVAL 23:01): while the page still looks up the class, the loading card stays; no load, no closed card.
 it('keeps the loading card and loads nothing while the class is pending, then loads once it is known',async()=>{
  f.load.mockResolvedValue({lesson,dispose:vi.fn()});const onReady=vi.fn();
  await render({...props(),onReady,restrictedContext:{lessonId:'f1800000-0000-4000-8000-000000000006',classId:'',pending:true}});
  expect(find(el=>el.getAttribute('data-state')==='loading')?.getAttribute('aria-busy')).toBe('true');
  expect(find(el=>el.getAttribute('data-state')==='closed')).toBeNull();expect(f.load).not.toHaveBeenCalled();expect(onReady).not.toHaveBeenCalledWith(true);
  await render({...props(),onReady});
  expect(f.load).toHaveBeenCalledTimes(1);expect((f.load.mock.lastCall![0] as {classId:string}).classId).toBe('22222222-2222-4222-8222-222222222222');
  expect(find(el=>el.getAttribute('data-testid')==='protected-content')).not.toBeNull();expect(onReady).toHaveBeenLastCalledWith(true);
 });
 it('shows the closed card when the lookup ends with no class (none or two classes hold the test)',async()=>{
  // The client refuses an empty class (validRestrictedScope); here the synthetic load refuses the same way.
  f.load.mockRejectedValueOnce(Error('restricted_scope'));
  await render({...props(),restrictedContext:{lessonId:'f1800000-0000-4000-8000-000000000006',classId:'',pending:false}});
  expect((f.load.mock.lastCall![0] as {classId:string}).classId).toBe('');
  expect(find(el=>el.getAttribute('data-state')==='closed')).not.toBeNull();expect(find(el=>el.getAttribute('data-testid')==='protected-content')).toBeNull();
 });
 // Scored tests (OWNER APPROVAL 18 Nov 23:12): the test opens only with a marking that keys every question.
 it('passes the server marking when its question count matches the lesson, for this lesson and class',async()=>{
  const marking=markingFor(2,1);
  f.load.mockResolvedValueOnce({lesson,dispose:vi.fn()});f.marking.mockResolvedValueOnce(marking);await render(props());
  expect(f.marking.mock.lastCall![0]).toEqual({lessonId:'f1800000-0000-4000-8000-000000000006',classId:'22222222-2222-4222-8222-222222222222'});
  expect((f.player.mock.lastCall![0] as {marking?:unknown}).marking).toBe(marking);
 });
 // Relief 19 Nov item 4: no silent switch to an unscored test.
 it.each([
  ['the marking cannot be read', ()=>f.marking.mockRejectedValueOnce(Error('restricted_unavailable'))],
  ['no key is loaded', ()=>f.marking.mockResolvedValueOnce(markingFor(0))],
  ['the key covers another question count', ()=>f.marking.mockResolvedValueOnce(markingFor(3))],
  ['every question is unmarked', ()=>f.marking.mockResolvedValueOnce(markingFor(2,0))],
 ])('shows the not-ready card with Try again and never the test when %s',async(_why,setup)=>{
  setup();const dispose=vi.fn();f.load.mockResolvedValueOnce({lesson,dispose});const onReady=vi.fn();
  await render({...props(),backTo:'/learn/lessons?class=synthetic',onReady});
  const card=find(el=>el.getAttribute('data-state')==='not-ready');
  expect(card?.tagName.toLowerCase()).toBe('section');expect(find(el=>el.tagName.toLowerCase()==='h2')?.textContent).toBe('Not ready synthetic');
  expect(find(el=>el.getAttribute('role')==='alert')?.textContent).toBe('Not ready body synthetic');
  expect(f.player).not.toHaveBeenCalled();expect(dispose).toHaveBeenCalledTimes(1);expect(onReady).not.toHaveBeenCalledWith(true);
  expect(find(el=>el.tagName.toLowerCase()==='a')?.getAttribute('href')).toBe('/learn/lessons?class=synthetic');
  // Try again loads both once more; this time they fit, so the test opens.
  f.load.mockResolvedValueOnce({lesson,dispose:vi.fn()});
  const retry=find(el=>el.tagName.toLowerCase()==='button');expect(retry?.textContent).toBe('Retry synthetic');
  await act(async()=>{reactProps(retry).onClick();await settle();});
  expect(f.load).toHaveBeenCalledTimes(2);expect(f.marking).toHaveBeenCalledTimes(2);
  expect(find(el=>el.getAttribute('data-testid')==='protected-content')).not.toBeNull();expect(onReady).toHaveBeenLastCalledWith(true);
 });
 // HKICO (Director 13:56): Blockly 6 / Python 7 are delivered but never marked: they open with every question unmarked,
 // say so, and "finish" only reloads the saved choices (the server never scores them).
 it('opens a paused paper with every question unmarked, says it is not scored, and never finishes a round',async()=>{
  const marking=markingFor(2,0); marking.reload.mockResolvedValue(marking.state);
  f.load.mockResolvedValueOnce({lesson,dispose:vi.fn()});f.marking.mockResolvedValueOnce(marking);
  await render({...props(),slug:'hkico-blockly-set6-final',restrictedContext:{lessonId:'f1810000-0000-4000-8000-000000002006',classId:''}});
  expect(f.marking.mock.lastCall![0]).toEqual({lessonId:'f1810000-0000-4000-8000-000000002006',classId:''});
  expect(find(el=>el.getAttribute('data-testid')==='protected-content')).not.toBeNull();
  expect(find(el=>el.getAttribute('class')==='restricted-unscored')?.textContent).toBe('Unscored synthetic');
  const passed=(f.player.mock.lastCall![0] as {marking:{finish:()=>Promise<unknown>}}).marking;
  await passed.finish();
  expect(marking.finish).not.toHaveBeenCalled();expect(marking.reload).toHaveBeenCalledTimes(1);
 });
 it('gates only fresh Scratch Set 4 behind the hall and passes marking through unchanged',async()=>{
  const marking=markingFor(2);
  f.load.mockResolvedValueOnce({lesson,dispose:vi.fn()});f.marking.mockResolvedValueOnce(marking);
  await render({...props(),slug:'hkico-scratch-set4-final',restrictedContext:{lessonId:'f1810000-0000-4000-8000-000000001004',classId:''}});
  expect(f.player).not.toHaveBeenCalled();
  const skip=find(el=>el.tagName==='BUTTON'&&el.textContent==='Skip intro');
  expect(skip).not.toBeNull();
  await act(async()=>{reactProps(skip).onClick();await settle();});
  expect(f.player.mock.lastCall![0].marking).toBe(marking);
  expect(f.player.mock.lastCall![0].renderTestResult).toBeTypeOf('function');
  expect(marking.check).not.toHaveBeenCalled();
  expect(marking.finish).not.toHaveBeenCalled();
 });
 it('opens a finished Scratch Set 4 directly in the player',async()=>{
  const marking=markingFor(2);marking.state.finished=true;
  f.load.mockResolvedValueOnce({lesson,dispose:vi.fn()});f.marking.mockResolvedValueOnce(marking);
  await render({...props(),slug:'hkico-scratch-set4-final',restrictedContext:{lessonId:'f1810000-0000-4000-8000-000000001004',classId:''}});
  expect(f.player.mock.lastCall![0].marking).toBe(marking);
  expect(f.player.mock.lastCall![0].examRoom.map.props.to).toBe(
    '/learn/courses?course=d1000000-0000-4000-8000-000000000031&view=atlas&stop=hkico-scratch-set4-final');
  expect(f.player.mock.lastCall![0].renderTestResult).toBeTypeOf('function');
 });
 it('a marked paper with every question unmarked is still not ready (only the paused papers may be unscored)',async()=>{
  f.load.mockResolvedValueOnce({lesson,dispose:vi.fn()});f.marking.mockResolvedValueOnce(markingFor(2,0));
  await render({...props(),slug:'hkico-blockly-set4-final',restrictedContext:{lessonId:'f1810000-0000-4000-8000-000000002004',classId:''}});
  expect(find(el=>el.getAttribute('data-state')==='not-ready')).not.toBeNull();
 });
 it('shows the closed card when the server says the test is not open (42501)',async()=>{
  f.marking.mockRejectedValueOnce(Error('restricted_closed'));const dispose=vi.fn();f.load.mockResolvedValueOnce({lesson,dispose});await render(props());
  expect(find(el=>el.getAttribute('data-state')==='closed')).not.toBeNull();expect(find(el=>el.getAttribute('data-state')==='not-ready')).toBeNull();
  expect(f.player).not.toHaveBeenCalled();expect(dispose).toHaveBeenCalledTimes(1);
 });
 // Relief 19 Nov 09:53 item 1: a Thai phrase never breaks (Phrases), so each one must fit the card's text at 360 wide
 // (270 px). Measured in Sarabun 17 px: 30 code units = 237 px; the old 50-unit phrase ran 401 px and pushed the page to 446.
 it('every Thai phrase on the restricted cards is short enough to fit a 360 px phone',()=>{
  const runs=Object.entries(studentTh).filter(([key])=>key.startsWith('restricted')).flatMap(([key,text])=>(text as string).split(' ').map(run=>[key,run] as const));
  expect(runs.length).toBeGreaterThan(7);
  expect(runs.filter(([,run])=>run.length>30)).toEqual([]);
 });
 it('real TH+EN copy for the not-ready card says what happened and what to do',()=>{
  expect(studentEn.restrictedNotReadyTitle).toMatch(/not ready/i);expect(studentEn.restrictedNotReady).toMatch(/try again/i);expect(studentEn.restrictedRetry).toBe('Try again');
  expect(studentTh.restrictedNotReadyTitle).toContain('ตรวจคะแนน');expect(studentTh.restrictedNotReady).toContain('ลองใหม่');expect(studentTh.restrictedRetry).toBe('ลองใหม่');
 });
 it('never asks for marking for an adult or a pending class',async()=>{
  f.roles=['teacher'];await render(props());
  await render({...props(),restrictedContext:{lessonId:'f1800000-0000-4000-8000-000000000006',classId:'',pending:true}});
  expect(f.marking).not.toHaveBeenCalled();
 });
 it('real TH+EN copy names the closed card and the way back',()=>{
  expect(studentEn.restrictedBack).toBe('Back to class');expect(studentTh.restrictedBack).toContain('ห้องเรียน');
  expect(studentEn.restrictedClosedTitle).toMatch(/not open yet/i);expect(studentTh.restrictedClosedTitle).toContain('ยังไม่เปิด');
 });
 it('renders unavailable on rejected authorization and mismatched lesson tuple',async()=>{
  f.load.mockRejectedValueOnce(Error('denied'));await render(props());expect(page.body.textContent).toContain('Unavailable synthetic');
  const input=props();input.restrictedContext={...input.restrictedContext!,lessonId:'wrong'};await render(input);expect(f.load).toHaveBeenCalledTimes(1);
 });
});
