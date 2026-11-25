// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { player } from '../grid';
const WorksheetPlayer = player.Player;
import { worksheetLessons } from './tasks-worksheets';

it('lets learners step through and replay the program example without saving an answer', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const onProgress = vi.fn();
  try {
    await act(async () => root.render(createElement(WorksheetPlayer, { slug: 'ck-l11', locale: 'en', initialCode: '', onProgress } as never)));
    const example = host.querySelector('.ws-program-example')!;
    const button = example.querySelector('button')!;
    for (const beat of [1, 2, 3, 1]) {
      await act(async () => button.click());
      expect(example.querySelector('[role=status]')?.textContent).toBe(`${beat} / 3: Hop`);
    }
    expect(onProgress).not.toHaveBeenCalled();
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
    await act(async () => host.querySelector<HTMLButtonElement>('.ws-option-card')!.click());
    await act(async () => host.querySelector<HTMLButtonElement>('.ws-btn-primary')!.click());
    expect(onProgress).toHaveBeenLastCalledWith(expect.objectContaining({ attempts: 1 }));
    expect(onRun).not.toHaveBeenCalled();
    expect(onComplete).not.toHaveBeenCalled();
    expect(host.querySelector('.ws-finished-banner')).toBeNull();
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

it.each(Object.entries(worksheetLessons))('%s submits the authored check IDs in order', async (slug, lesson) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const onRun = vi.fn(async (_evidence: unknown) => {});
  const onComplete = vi.fn(async (_evidence: unknown) => {});
  const responses = Object.fromEntries(lesson.steps.map(step => [step.id, step.answer]));
  try {
    await act(async () => root.render(createElement(WorksheetPlayer, { slug, locale: 'th', initialCode: JSON.stringify({ responses }), onRun, onComplete } as never)));
    await act(async () => host.querySelector<HTMLButtonElement>('.ws-btn-primary')!.click());
    expect(onComplete).toHaveBeenCalledTimes(1);
    const evidence = onRun.mock.calls[0][0];
    expect(evidence).toMatchObject({ lessonId: slug, checks: lesson.steps.map(step => ({ id: step.id, passed: true })) });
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
    expect(host.querySelector('.ws-prompt-text')?.textContent).toBe(second.prompt.en);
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
    expect(host.querySelectorAll('.ws-option-card[aria-pressed=true]')).toHaveLength(0);
    expect(host.querySelector<HTMLButtonElement>('.ws-btn-primary')?.disabled).toBe(true);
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
    const options = [...host.querySelectorAll<HTMLButtonElement>('.ws-option-card')];
    expect(options.filter(el => el.getAttribute('aria-pressed') === 'true')).toHaveLength(2);
    for (const id of step.answer.slice(2)) await act(async () => options[step.options.findIndex(option => option.id === id)].click());
    await act(async () => host.querySelector<HTMLButtonElement>('.ws-btn-primary')!.click());
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(host.querySelector('.ws-finished-banner')).toBeNull();
    await act(async () => host.querySelector<HTMLButtonElement>('.ws-btn-primary')!.click());
    expect(onRun).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[1]?.[0]).toMatchObject({
      lessonId: 'ck-l12', contentVersion: 'ck-ws-2026-11-v1', passed: true,
      checks: [{ id: 'finale', passed: true }], attempts: 1,
    });
    expect(onComplete).toHaveBeenCalledTimes(2);
    expect(host.querySelector('.ws-finished-banner')).not.toBeNull();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
