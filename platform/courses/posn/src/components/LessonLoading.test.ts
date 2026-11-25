import { document as page, find, removeDom, resetDom } from '../scratch-dom.test-helper';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { LessonLoading, LOADING_DELAY, LOADING_SLOW } from './LessonLoading';
import { lessonLoadingCopy as copy } from './lessonLoadingCopy';
import { LOAD_CLOCK_GAP, resetLoadClock } from './loadClock';
import { pyCopy } from '../pysteps/copy';

let root: Root | null = null;
beforeEach(() => {
  vi.useFakeTimers(); resetLoadClock();
  Object.assign(window, { matchMedia: () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }) });
  root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
});
afterEach(async () => {
  await act(async () => root?.unmount()); root = null;
  vi.useRealTimers(); resetDom();
});
afterAll(removeDom);
const show = (props: Parameters<typeof LessonLoading>[0]) => act(async () => root!.render(createElement(LessonLoading, props)));
const advance = (ms: number) => act(async () => { vi.advanceTimersByTime(ms); });
const text = () => page.body.textContent ?? '';

describe('P1·B lesson loading (fake DOM; the look is checked on the gate pictures)', () => {
  it('shows nothing for the first 200 ms, then the kit rings with the words; unmount clears every timer', async () => {
    await show({ locale: 'en' }); await advance(LOADING_DELAY - 1);
    expect(text()).toBe('');
    expect(find(node => node.getAttribute?.('class') === 'lesson-load')).toBeTruthy();
    await advance(1);
    expect(text()).toContain(copy.en.lesson);
    expect(find(node => /kit-orbital/.test(node.getAttribute?.('class') ?? ''))).toBeTruthy();
    await act(async () => root!.unmount()); root = null;
    expect(vi.getTimerCount()).toBe(0);
  });
  it('says what it waits for (lesson or code runner), the time waited, and after 15 s what to do', async () => {
    await show({ locale: 'en', phase: 'runtime' }); await advance(3000);
    expect(text()).toContain(copy.en.runtime);
    expect(text()).toContain('0:03');
    await advance(LOADING_SLOW - 3000);
    expect(text()).toContain(copy.en.slow);
    expect(text()).not.toContain(copy.en.runtime);
  });
  it('Relief 14 Nov P1 minor: the clock goes on when the page loader hands over to the frame, and starts again for a new wait', async () => {
    await show({ locale: 'en' }); await advance(5000);
    expect(text()).toContain('0:05');
    await act(async () => root!.unmount());
    root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
    await show({ locale: 'en', frame: true }); await advance(1000);
    expect(text()).toContain('0:06');
    await act(async () => root!.unmount());
    await advance(LOAD_CLOCK_GAP + 1000);
    root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
    await show({ locale: 'en', frame: true }); await advance(1000);
    expect(text()).toContain('0:01');
  });
  it('speaks Thai in a Thai page', async () => {
    await show({ locale: 'th' }); await advance(LOADING_DELAY);
    expect(text()).toContain(copy.th.lesson);
    expect(find(node => node.getAttribute?.('lang') === 'th')).toBeTruthy();
  });
  it('never shows a made-up percentage or claims a save, in either language', () => {
    for (const words of [copy.en, copy.th]) {
      const all = JSON.stringify(words);
      expect(all).not.toMatch(/\d+\s*%/);
      expect(all).not.toMatch(/saved|บันทึก/i);
    }
  });
  it('the HKICO frame shows at once: the 3 zones with the lesson’s own titles, and Pong on the sand boat in the stage', async () => {
    await show({ locale: 'en', frame: true });
    for (const title of [pyCopy.en.flow.taskZone, pyCopy.en.flow.stageZone]) expect(text()).toContain(title);
    // Zone 1 says "Your code" or "Line-by-line trace" by step, not known yet: a shimmer bar, never a guess.
    expect(text()).not.toContain(pyCopy.en.flow.traceZone); expect(text()).not.toContain(pyCopy.en.flow.codeZone);
    type Node = { tagName?: string; childNodes?: Node[]; textContent?: string | null; getAttribute?: (name: string) => string | null };
    const all = (node: Node, test: (n: Node) => boolean): Node[] => (node.childNodes ?? []).flatMap(child => [...(test(child) ? [child] : []), ...all(child, test)]);
    const body = page.body as unknown as Node;
    const heads = all(body, n => n.tagName?.toLowerCase() === 'h2');
    expect(heads).toHaveLength(3);
    expect(all(heads[0], n => /kit-skeleton-bar/.test(n.getAttribute?.('class') ?? '') && n.getAttribute?.('data-title') === '')).toHaveLength(1);
    expect(heads[0].textContent).toBe(copy.en.loadingTrace);
    expect(all(body, n => n.getAttribute?.('class') === 'kit-zone-icon')).toHaveLength(2);
    expect(text()).toContain(copy.en.stage);
    const rider = find(node => node.tagName?.toLowerCase() === 'image' && /pong-cute-trail[^/]*\.webp/.test(node.getAttribute?.('href') ?? ''));
    expect(rider).toBeTruthy();
    await advance(LOADING_SLOW);
    expect(text()).toContain(copy.en.slow);
  });
  it('the frame zone titles are the player’s own words in Thai too', () => {
    expect(copy.th.traceZone).toBe(pyCopy.th.flow.traceZone);
    expect(copy.th.taskZone).toBe(pyCopy.th.flow.taskZone);
    expect(copy.th.stageZone).toBe(pyCopy.th.flow.stageZone);
  });
  it('is wired into the lesson page, the editor chunk and the code runner, and leaves error and retry paths alone', () => {
    const lesson = readFileSync(new URL('../../../../apps/web/src/features/student/LessonPage.tsx', import.meta.url), 'utf8');
    const task = readFileSync(new URL('../pycode/CodeTask.tsx', import.meta.url), 'utf8');
    const player = readFileSync(new URL('../PyStepsPlayer.tsx', import.meta.url), 'utf8');
    const opening = readFileSync(new URL('../../../../apps/web/src/features/student/LessonOpening.tsx', import.meta.url), 'utf8');
    const app = readFileSync(new URL('../../../../apps/web/src/PlatformApp.tsx', import.meta.url), 'utf8');
    const gate = readFileSync(new URL('../../../../apps/web/src/features/auth/RoleGate.tsx', import.meta.url), 'utf8');
    expect(lesson).toContain('<LessonWaiting key={lessonId} lessonId={lessonId}/> : <LessonLoading key={lessonId} locale={auth.locale}/>');
    // The row is still coming: the address decides; once it is in, the row does.
    expect(lesson).toContain('query.isPending || !query.isFetchedAfterMount ? HKICO_LESSON.test(lessonId) :');
    expect(opening).toContain('<LessonLoading locale={auth.locale} frame/>');
    // The same frame from the first paint: while sign-in is read and while the lesson chunk comes (P1 #5).
    expect(app).toContain("<RoleGate roles={['student']} opening={<LessonOpening fallback={<AuthLoading/>}/>}><Suspense fallback={<LessonOpening fallback={<DataState loading/>}/>}><LessonPage/>");
    // The failure view and its Try again are untouched by `opening`.
    expect(gate).toContain("if (auth.status !== 'error' && !trying) return opening ?? <AuthLoading/>;");
    expect(gate).toContain('return <LoadFailed t={t} failedTries={failedTries} trying={trying} onRetry={() => void retry()} buttonRef={button}/>;');
    expect(lesson).toContain('if (query.isError || player.isError) return <DataState error retry=');
    expect(task.split('<LessonLoading locale={locale} phase="runtime"/>').length - 1).toBe(2);
    expect(task).toContain("run.kind === 'unavailable' ? <p role=\"alert\">{t.pyUnavailable}</p>");
    expect(player.split('<Suspense fallback={<Skeleton shape="code" lines={8} label={t.loadingTask}/>}>').length - 1).toBe(2);
    for (const source of [lesson, task, player]) expect(source).not.toContain('SandBoatLoader');
  });
});
