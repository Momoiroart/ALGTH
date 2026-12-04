// @vitest-environment jsdom
// Checkpoint 01 (Owner #10147): the story card's banner responds to Talk. For Coding Knight in Full it is a small 3D camp
// (Kit, ART-007 lantern, ART-014 camp) that follows the beat: place → problem (dusk, lantern dark) → result (lit).
// Lite, no WebGL or another course keep the cover picture.
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import type { MapLesson } from '../courseMap';
import { HarborDispatch } from './HarborDispatch';

const banner = vi.hoisted(() => ({ mounts: [] as { beat: number; still: boolean }[], setBeat: vi.fn(), dispose: vi.fn(), cb: undefined as undefined | { onState(s: string): void } }));
vi.mock('./bannerScene', () => ({
  mountBanner: (_host: HTMLElement, init: { beat: number; still: boolean }, cb: { onState(s: string): void }) => {
    banner.mounts.push(init); banner.cb = cb;
    return { setBeat: banner.setBeat, setPaused() {}, dispose: banner.dispose };
  },
}));

const lessons: MapLesson[] = [{ id: 'ck1', slug: 'ck-l1', title: { en: 'Light the camp', th: 'จุดไฟ' }, courseId: 'ck', moduleId: 'm', sortOrder: 1, state: 'current' }];
let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  banner.mounts = []; banner.setBeat.mockClear(); banner.dispose.mockClear();
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

async function show(slug: string, scene: boolean, still = false) {
  await act(async () => root.render(h(MemoryRouter, null, h(HarborDispatch, {
    id: 'card', course: { id: 'ck', slug, title: { en: 'Coding Knight', th: 'Coding Knight' } }, lessons, modules: [],
    classId: 'cls', t: studentEn, locale: 'en', scene, still }))));
  await act(async () => { await Promise.resolve(); });
}

describe('Harbor story banner', () => {
  it('Coding Knight in Full mounts the 3D camp at the place beat over the cover', async () => {
    await show('coding-knight', true);
    expect(host.querySelector('.harbor-banner-scene')).not.toBeNull();
    expect(banner.mounts).toEqual([{ beat: 0, still: false }]);
    expect(host.querySelector('.harbor-cover')).not.toBeNull();
  });

  it('Talk steps the 3D camp through problem and result', async () => {
    await show('coding-knight', true);
    const talk = host.querySelector<HTMLButtonElement>('.harbor-talk')!;
    await act(async () => talk.click());
    expect(banner.setBeat).toHaveBeenLastCalledWith(1);
    await act(async () => talk.click());
    expect(banner.setBeat).toHaveBeenLastCalledWith(2);
  });

  it('ready hides the cover picture; fallback keeps it', async () => {
    await show('coding-knight', true);
    await act(async () => banner.cb!.onState('ready'));
    expect(host.querySelector<HTMLElement>('.harbor-dispatch-art')!.dataset.scene).toBe('ready');
    await act(async () => banner.cb!.onState('fallback'));
    expect(host.querySelector<HTMLElement>('.harbor-dispatch-art')!.dataset.scene).toBe('fallback');
  });

  it('reduced motion mounts it still', async () => {
    await show('coding-knight', true, true);
    expect(banner.mounts[0]!.still).toBe(true);
  });

  it('Lite or no WebGL (scene off) and other courses keep the cover only', async () => {
    await show('coding-knight', false);
    expect(banner.mounts).toHaveLength(0);
    await show('luau', true);
    expect(banner.mounts).toHaveLength(0);
    expect(host.querySelector('.harbor-banner-scene')).toBeNull();
  });
});

it('the Talk button stays drawn above the 3D banner (stacking set in the sheet)', async () => {
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const css = readFileSync(join(__dirname, 'harbor-lobby.css'), 'utf8');
  const talk = [...css.matchAll(/\.harbor-talk\s*\{([^}]*)\}/g)].map(match => match[1]).join(';');
  const scene = [...css.matchAll(/\.harbor-banner-scene\s*\{([^}]*)\}/g)].map(match => match[1]).join(';');
  const z = (body: string) => Number(/z-index:\s*(\d+)/.exec(body)?.[1] ?? 'NaN');
  expect(z(talk)).toBeGreaterThan(z(scene));
});
