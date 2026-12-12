// @vitest-environment jsdom
// Exercise the actual mounted player and sibling companion, with invented inputs only.
import { act, createElement as h, Fragment } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { PyStepsLesson, TestMarking, TestState } from '@algorithmics/posn';
import { PyStepsPlayer } from '../../../../../../../courses/posn/src/PyStepsPlayer.tsx';
import { syntheticMediaLesson } from '../../../../../../../courses/posn/src/synthetic-media.test-fixture.ts';
import '../../../../../../../courses/posn/src/examRoom/ExamRoom.tsx';
import { RankCompanion } from './RankCompanion';

vi.mock('../../courseMap', () => ({ useCourseMap: () => ({ refetch, isError: false }) }));
vi.mock('../../../../../../../courses/posn/src/lessonLayout.ts', async original =>
  ({ ...await original<object>(), useLessonLayout: () => 'rework' }));
vi.mock('../../../../../../../courses/posn/src/components/scenes/islandGate.ts', async original =>
  ({ ...await original<object>(), island3d: () => false }));
const refetch = vi.fn(async () => ({ isSuccess: false }));
const lesson: PyStepsLesson = {
  ...syntheticMediaLesson, navigation:'full-test', language:'python',
  steps: syntheticMediaLesson.steps.slice(0,2).map(s => ({ ...s, assessment:'withheld' })),
};
let host: HTMLElement, root: Root, moving: boolean;
const current = () => host.querySelector<HTMLElement>('[data-trial-event]')?.dataset.trialEvent;
const click = (id: string) => act(async () => {
  host.querySelector<HTMLElement>('[data-testid="' + id + '"]')!.click();
});
// jsdom exposes WebkitAnimation without AnimationEvent, so React registers the prefixed name.
const animationEnd = 'AnimationEvent' in window ? 'animationend' : 'webkitAnimationEnd';
const settle = () => act(async () => {
  const echo = host.querySelector('.hk-echo');
  echo!.dispatchEvent(Object.assign(new Event(animationEnd,{bubbles:true}),{animationName:'hk-echo'}));
});

async function mount(options: Partial<TestState> = {}, custom = false) {
  const state: TestState = { round:1, questions:2, total:2, finished:false, unmarked:[], answers:[],
    score:null, best:null, ...options };
  const marking: TestMarking = { state, reload:vi.fn(async () => state), restart:vi.fn(async () => state),
    check:vi.fn(async (step,choice) => ({ round:1, step, choice, correct:step===1 })),
    finish:vi.fn(async () => ({...state, finished:true, score:1})) };
  await act(async () => {
    root.render(h(Fragment, null,
      h(RankCompanion, { learner:'synthetic', lessonId:'trial-fixture', locale:'en' }),
      h(PyStepsPlayer, { lesson, marking, locale:'en', onProgress:vi.fn(),
        examRoom:{ set:4, map:null, languagePicker:null, pausedNote:'Synthetic practice' },
        renderTestResult:custom ? () => h('div',{'data-testid':'test-result'},h('span',{'data-testid':'test-score'})) : undefined,
      })
    ));
    await vi.dynamicImportSettled();
  });
  await act(async () => { await vi.dynamicImportSettled(); });
  act(() => { host.querySelectorAll('.hk-depth img').forEach(img => img.dispatchEvent(new Event('load'))); });
  return marking;
}

beforeEach(() => {
  moving = true;
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  vi.stubGlobal('scrollTo',vi.fn());
  vi.stubGlobal('matchMedia',(query:string) => ({
    matches:moving && query.includes('no-preference'), addEventListener:vi.fn(), removeEventListener:vi.fn(),
  }));
  host=document.createElement('div');
  document.body.append(host);
  root=createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  document.documentElement.removeAttribute('data-lite');
  host.remove();
  vi.unstubAllGlobals();
});

it.each([false,true])('reacts to committed transitions and only a confirmed result (custom %s)',async custom => {
  const marking=await mount({},custom);
  expect(current()).toBeUndefined();
  expect(host.querySelector('.hk-sheet .hk-trial')).toBeNull();
  expect(host.querySelector('.hk-scenery .hk-trial')).toBeTruthy();
  await click('choice-a');
  expect(current()).toBe('select');
  const first=host.querySelector('.hk-echo');
  await click('choice-b');
  expect(current()).toBe('select');
  expect(host.querySelector('.hk-echo')).not.toBe(first);
  await settle();
  expect(current()).toBeUndefined();
  let confirm!: () => void;
  vi.mocked(marking.check).mockImplementationOnce((step,choice) =>
    new Promise(resolve => { confirm=()=>resolve({round:1,step,choice,correct:true}); }));
  await click('question-check');
  expect(current()).toBeUndefined();
  await act(async () => confirm());
  expect(current()).toBe('lock');
  await click('test-next');
  expect(current()).toBe('next');
  await click('choice-c');
  expect(current()).toBe('select');
  await click('question-check');
  expect(current()).toBe('lock');
  let finish!: () => void;
  vi.mocked(marking.finish).mockImplementationOnce(() => new Promise(resolve => {
    finish=()=>resolve({...marking.state,finished:true,score:1});
  }));
  await click('test-next');
  expect(current()).toBeUndefined();
  await act(async () => finish());
  expect(current()).toBe('complete');
  expect(host.querySelector('[data-testid=test-result] .hk-trial-arrival')?.getAttribute('aria-hidden')).toBe('true');
  expect(vi.mocked(marking.check).mock.calls).toEqual([[1,'b'],[2,'c']]);
  expect(marking.finish).toHaveBeenCalledOnce();
  expect(marking.restart).not.toHaveBeenCalled();
  await act(async () => { host.querySelector('.hk-trial-arrival')!.dispatchEvent(new Event(animationEnd,{bubbles:true})); });
  expect(current()).toBeUndefined();
});

it('does not fake a lock if the request fails or when opening the sandbox',async () => {
  const marking=await mount();
  await click('choice-a');
  await settle();
  vi.mocked(marking.check).mockRejectedValueOnce(new Error('offline'));
  await click('question-check');
  expect(current()).toBeUndefined();
  expect(marking.finish).not.toHaveBeenCalled();
  await act(async () => { host.querySelector<HTMLButtonElement>('.hk-open')!.click(); });
  expect(document.querySelector('.hk-overlay')).toBeTruthy();
  expect(current()).toBeUndefined();
});

it.each(['lite','reduced'])('keeps %s static while completing the same round',async mode => {
  if (mode==='lite') document.documentElement.setAttribute('data-lite','');
  else moving=false;
  const marking=await mount();
  expect(host.querySelector('.hk-still')).toBeTruthy();
  expect(host.querySelector('.hk-trial')).toBeNull();
  for (const id of ['choice-a','question-check','test-next','choice-b','question-check','test-next']) {
    await click(id);
    expect(current()).toBeUndefined();
  }
  expect(marking.finish).toHaveBeenCalledOnce();
  expect(host.querySelector('[data-testid=test-score]')).toBeTruthy();
});

it('does not replay completion on a finished round opened directly', async () => {
  const marking=await mount({finished:true,score:1});
  expect(current()).toBeUndefined();
  expect(marking.finish).not.toHaveBeenCalled();
});

it('does not celebrate a failed finish before the retry succeeds',async () => {
  const marking=await mount();
  vi.mocked(marking.finish).mockRejectedValueOnce(new Error('offline'));
  for (const id of ['choice-a','question-check','test-next','choice-b','question-check','test-next']) {
    await click(id);
  }
  expect(current()).toBeUndefined();
  expect(host.querySelector('[data-testid=test-score]')).toBeNull();
  await click('test-mark-all');
  expect(current()).toBe('complete');
  await act(async () => { document.documentElement.setAttribute('data-lite',''); });
  expect(current()).toBeUndefined();
  await act(async () => { document.documentElement.removeAttribute('data-lite'); });
  expect(current()).toBeUndefined();
});

it('does not replay a finish after reviewing a completed question',async () => {
  await mount();
  for (const id of ['choice-a','question-check','test-next','choice-b','question-check','test-next']) {
    await click(id);
  }
  expect(current()).toBe('complete');
  const review=host.querySelector<HTMLButtonElement>('[data-testid=test-result] .py-test-marks button');
  expect(review).toBeTruthy();
  await act(async () => { review!.click(); });
  expect(host.querySelector('.hk-head')?.hasAttribute('data-trial-live')).toBe(false);
  await click('test-next');
  expect(current()).toBeUndefined();
});
