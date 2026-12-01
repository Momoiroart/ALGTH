// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { player } from '../grid';
const WorksheetPlayer = player.Player;
import { worksheetLessons } from './tasks-worksheets';

it('plays a staged program and saves a wrong try without completing the lesson', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const onProgress = vi.fn();
  try {
    await act(async () => root.render(createElement(WorksheetPlayer, { slug: 'ck-l11', locale: 'en', initialCode: '', onProgress } as never)));
    expect(host.querySelector('.ws-options-grid, .ws-btn-primary')).toBeNull();
    const hop = host.querySelector<HTMLButtonElement>('[data-command="hop"]')!;
    await act(async () => hop.click());
    await act(async () => host.querySelector<HTMLButtonElement>('[data-stage-play]')!.click());
    expect(host.querySelector('[data-stage-result="wrong"]')).not.toBeNull();
    expect(JSON.parse(onProgress.mock.lastCall?.[0].code).responses['hop-loop']).toEqual(['hop']);
    expect(onProgress).toHaveBeenLastCalledWith(expect.objectContaining({ attempts: 1 }));
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

it('does not record a completion when the checked answer is wrong', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const onProgress = vi.fn();
  const onRun = vi.fn();
  const onComplete = vi.fn();
  try {
    await act(async () => root.render(createElement(WorksheetPlayer, { slug: 'ck-l11', locale: 'en', initialCode: '', onProgress, onRun, onComplete } as never)));
    await act(async () => host.querySelector<HTMLButtonElement>('[data-command="right"]')!.click());
    await act(async () => host.querySelector<HTMLButtonElement>('[data-stage-play]')!.click());
    expect(onProgress).toHaveBeenLastCalledWith(expect.objectContaining({ attempts: 1 }));
    expect(onRun).not.toHaveBeenCalled();
    expect(onComplete).not.toHaveBeenCalled();
    expect(host.querySelector('[data-stage-finished]')).toBeNull();
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

it.each(Object.entries(worksheetLessons).flatMap(([slug, lesson]) => (['th', 'en'] as const).map(locale => [slug, lesson, locale] as const)))('%s submits the authored check IDs in order (%s)', async (slug, lesson, locale) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const onRun = vi.fn(async (_evidence: unknown) => {});
  const onComplete = vi.fn(async (_evidence: unknown) => {});
  const responses = Object.fromEntries(lesson.steps.map(step => [step.id, step.answer]));
  try {
    await act(async () => root.render(createElement(WorksheetPlayer, { slug, locale, initialCode: JSON.stringify({ responses }), onRun, onComplete } as never)));
    await act(async () => host.querySelector<HTMLButtonElement>('[data-stage-play]')!.click());
    expect(onComplete).toHaveBeenCalledTimes(1);
    const evidence = onRun.mock.calls[0][0];
    expect(evidence).toMatchObject({ lessonId: slug, contentVersion: 'ck-ws-2026-11-v1', checks: lesson.steps.map(step => ({ id: step.id, passed: true })) });
    expect(onComplete).toHaveBeenCalledWith(evidence);
    expect(onRun.mock.invocationCallOrder[0]).toBeLessThan(onComplete.mock.invocationCallOrder[0]);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

it('resumes at the first unanswered question after an earlier correct answer', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const [first, second] = worksheetLessons['ck-l9'].steps;
  try {
    await act(async () => root.render(createElement(WorksheetPlayer, { slug: 'ck-l9', locale: 'en', initialCode: JSON.stringify({ responses: { [first.id]: first.answer } }) } as never)));
    expect(host.querySelector('.theater-goal')?.textContent).toBe(second.prompt.en);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

it('ignores malformed saved selections without saving on mount', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const onProgress = vi.fn();
  try {
    await act(async () => root.render(createElement(WorksheetPlayer, { slug: 'ck-l12', locale: 'en', initialCode: JSON.stringify({ responses: { finale: { invalid: true } } }), onProgress } as never)));
    expect(host.querySelectorAll('.kit-program-strip li[data-step="queued"]')).toHaveLength(0);
    expect(host.querySelector<HTMLButtonElement>('[data-stage-play]')?.disabled).toBe(true);
    expect(onProgress).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

it('resumes a partial sequence and retries completion without recording a second run', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const onRun = vi.fn(async () => {});
  const onComplete = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
  const step = worksheetLessons['ck-l12'].steps[0];
  try {
    await act(async () => root.render(createElement(WorksheetPlayer, { slug: 'ck-l12', locale: 'en', initialCode: JSON.stringify({ responses: { finale: step.answer.slice(0, 2) } }), onProgress: vi.fn(), onRun, onComplete } as never)));
    expect(host.querySelectorAll('.kit-program-strip li[data-step="queued"]')).toHaveLength(2);
    for (const id of step.answer.slice(2)) await act(async () => host.querySelector<HTMLButtonElement>(`[data-command="${id}"]`)!.click());
    await act(async () => host.querySelector<HTMLButtonElement>('[data-stage-play]')!.click());
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(host.querySelector('[data-stage-finished]')).toBeNull();
    await act(async () => host.querySelector<HTMLButtonElement>('[data-stage-play]')!.click());
    expect(onRun).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[1]?.[0]).toMatchObject({
      lessonId: 'ck-l12', contentVersion: 'ck-ws-2026-11-v1', passed: true,
      checks: [{ id: 'finale', passed: true }], attempts: 1,
    });
    expect(onComplete).toHaveBeenCalledTimes(2);
    expect(host.querySelector('[data-stage-finished]')).not.toBeNull();
    await act(async () => host.querySelector<HTMLButtonElement>('[data-stage-play]')!.click());
    expect(onRun).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledTimes(2);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
