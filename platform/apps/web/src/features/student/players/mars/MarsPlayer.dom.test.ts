// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { m1l1Missions } from '@algorithmics/posn/mars';
import { lessonEvidence, openMission, readDraft } from './MarsPlayer';

beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); document.documentElement.dataset.motion = 'calm'; });
afterEach(() => { vi.unstubAllGlobals(); delete document.documentElement.dataset.motion; });

it('reads a saved draft and opens missions in order', () => {
  const draft = readDraft(JSON.stringify({ v: 2, passed: ['straight', 'nope'], at: 1, programs: {} }), m1l1Missions);
  expect(draft.passed).toEqual(['straight']);
  expect(draft.at).toBe(1);
  expect(openMission(draft, m1l1Missions, 1)).toBe(true);
  expect(openMission(draft, m1l1Missions, 2)).toBe(false);
  expect(readDraft('not json', m1l1Missions)).toMatchObject({ passed: [], at: 0 });
  expect(readDraft(JSON.stringify({ v: 1 }), m1l1Missions)).toMatchObject({ passed: [] });
});

it('lesson evidence has one check per mission and passes only when all have passed', () => {
  const all = { v: 2 as const, passed: m1l1Missions.map(m => m.id), at: 4, programs: {} };
  const some = { ...all, passed: ['straight'] };
  const full = lessonEvidence(all, m1l1Missions, 'mars-m1l1', 7, null);
  expect(full.checks.map(c => c.id)).toEqual(['straight', 'turn', 'zigzag', 'fix', 'build']);
  expect(full).toMatchObject({ passed: true, contentVersion: 'mars-m1-2026-12-v2', lessonId: 'mars-m1l1', attempts: 7 });
  expect(lessonEvidence(some, m1l1Missions, 'mars-m1l1', 1, null).passed).toBe(false);
});

it('renders the game page: program, stage (2D when calm), mission card and Run', async () => {
  const { player } = await import('./MarsPlayer');
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(player.Player, { slug: 'mars-m1l1', locale: 'th', initialCode: '', onProgress: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() } as never)));
    expect(host.querySelector('.mars-code')).not.toBeNull();
    expect(host.querySelector('.mars-board-still .mars-still-backdrop')).not.toBeNull();
    expect(host.querySelector('.mars-mission h2')?.textContent).toContain('ภารกิจ 1 จาก 4');
    expect(host.querySelector('.mars-run')?.textContent).toContain('เริ่มโปรแกรม');
    expect(host.querySelectorAll('.mars-steps li')).toHaveLength(5);
    expect(host.querySelector('.mars-steps li:nth-child(2) button')?.hasAttribute('disabled')).toBe(true);
  } finally { await act(async () => root.unmount()); host.remove(); }
});

it('finds the lesson by slug with an empty draft as its starter', async () => {
  const { player } = await import('./MarsPlayer');
  expect(player.find('mars-m1l1')?.title.th).toContain('ส่งแบตเตอรี่');
  expect(JSON.parse(player.find('mars-m1l1')!.starter)).toMatchObject({ v: 2, passed: [] });
  expect(player.find('mars-m1l2')).toBeUndefined();
});
