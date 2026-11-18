// Synthetic React lifecycle checks, not live auth, browser or RLS proof.
import { document as page, resetDom, removeDom, settle, find } from '../../../../../../courses/posn/src/scratch-dom.test-helper';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import type { PlayerProps } from '../players';
import type { PyStepsLesson } from '@algorithmics/posn';
const f=vi.hoisted(()=>({ actor:'synthetic-user', roles:['student'], load:vi.fn(), player:vi.fn() }));
vi.mock('../../auth/AuthProvider',()=>({useAuth:()=>({session:{user:{id:f.actor}},roles:f.roles})}));
vi.mock('../copy',()=>({useStudentCopy:()=>({restrictedLoading:'Loading synthetic',restrictedUnavailable:'Unavailable synthetic'})}));
vi.mock('./restrictedLessonClient',()=>({loadRestrictedLesson:f.load}));
vi.mock('@algorithmics/posn',async()=>({PyStepsPlayer:(props:unknown)=>{f.player(props); return createElement('div',{'data-testid':'protected-content'},'Synthetic content');}}));
import { RestrictedTestPlayer } from './RestrictedTestPlayer';
const lesson={} as PyStepsLesson;
const props=():PlayerProps=>({slug:'hkico-scratch-set6-final',locale:'en',initialCode:'saved picks',note:'',onNoteChange:vi.fn(),onPredict:vi.fn(),onHint:vi.fn(),onProgress:vi.fn(),topSlot:null,onComplete:vi.fn(),onRun:vi.fn(),onRevealStep:vi.fn(),restrictedContext:{lessonId:'f1800000-0000-4000-8000-000000000006',classId:'22222222-2222-4222-8222-222222222222'}});
let root:Root|undefined;
const render=async(p:PlayerProps)=>{root??=createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);await act(async()=>{root!.render(createElement(RestrictedTestPlayer,p));await settle();});};
afterEach(async()=>{await act(async()=>root?.unmount());root=undefined;resetDom();vi.clearAllMocks();f.actor='synthetic-user';f.roles=['student'];});
afterAll(removeDom);
describe('restricted player boundary',()=>{
 it('passes only display and draft props, then disposes on unmount',async()=>{
  const dispose=vi.fn();f.load.mockResolvedValue({lesson,dispose});const input=props();await render(input);
  expect(f.player.mock.lastCall![0]).toEqual({lesson,locale:'en',initialCode:'saved picks',onProgress:input.onProgress,topSlot:null});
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
 it('renders unavailable on rejected authorization and mismatched lesson tuple',async()=>{
  f.load.mockRejectedValueOnce(Error('denied'));await render(props());expect(page.body.textContent).toContain('Unavailable synthetic');
  const input=props();input.restrictedContext={...input.restrictedContext!,lessonId:'wrong'};await render(input);expect(f.load).toHaveBeenCalledTimes(1);
 });
});
