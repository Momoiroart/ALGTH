// Desert C0: the stage slot never leaves the stage blank. In Node (no page, no WebGL) and on any page that may not draw
// 3D it is exactly today's 2D stage; while the 3D chunk loads it shows the 2D stage; when the 3D stage breaks the guard
// swaps the 2D stage back in.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { runSprite } from './sprite.ts';
import { spriteSamples } from './samples.ts';
import { SpriteStage } from './SpriteStage.tsx';

const run = { ...runSprite(spriteSamples[0]!.program), walks: [[[0, 0], [50, 0]]] as [number, number][][] };
const props = { run, label: 'Stage', world: 'path' as const, step: 'fix', goal: { x: 50, y: 0, direction: 90 }, locale: 'en' as const };
// The flat stage is the 2D desert (sandstorm fix): the storm until the child's run ends.
const flat = () => renderToStaticMarkup(<SpriteStage {...props} desert/>);

describe('DesertStage', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

  it('is the 2D stage, byte for byte, with no page (a server render or Node)', async () => {
    const { DesertStage } = await import('./Stage3DSlot.tsx');
    const html = renderToStaticMarkup(<DesertStage {...props}/>);
    expect(html).toBe(flat()); expect(html).not.toContain('data-stage3d');
    expect(html).toContain('data-oasis="storm"'); expect(html).toContain('class="sprite-stage-storm"');
  });

  it('is the 2D stage with ?scratch=2d', async () => {
    vi.stubGlobal('window', { location: { search: '?scratch=2d' }, matchMedia: () => ({ matches: false }) });
    const { DesertStage } = await import('./Stage3DSlot.tsx');
    const html = renderToStaticMarkup(<DesertStage {...props}/>);
    expect(html).toBe(flat()); expect(html).not.toContain('data-stage3d');
  });

  it('shows the 2D stage while the 3D chunk loads', async () => {
    vi.stubGlobal('window', { location: { search: '' }, matchMedia: () => ({ matches: false }) });
    vi.stubGlobal('document', {
      documentElement: { hasAttribute: () => false, getAttribute: () => null },
      createElement: () => ({ getContext: () => ({ getExtension: () => ({ loseContext() {} }) }) }),
    });
    const { DesertStage } = await import('./Stage3DSlot.tsx');
    const html = renderToStaticMarkup(<DesertStage {...props}/>);
    expect(html).toContain('<svg'); expect(html).not.toContain('<canvas');
  });
});

describe('the guard', () => {
  it('turns broken on any error, says so, and then shows the fallback', async () => {
    const { Guard } = await import('./Stage3DSlot.tsx');
    expect(Guard.getDerivedStateFromError()).toEqual({ broken: true });
    const onError = vi.fn();
    const guard = new Guard({ fallback: createElement('p', null, '2D'), onError, children: createElement('i', null, '3D') });
    expect(renderToStaticMarkup(guard.render() as never)).toBe('<i>3D</i>');
    guard.componentDidCatch(); expect(onError).toHaveBeenCalledTimes(1);
    guard.state = { broken: true };
    expect(renderToStaticMarkup(guard.render() as never)).toBe('<p>2D</p>');
  });
});
