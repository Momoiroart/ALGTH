// The Luau world meets the shared 3D rules (student-side motion plan §3, Luau 1).
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { lessons } from './lessons';
import { LessonPlayground } from './LessonPlayground';
import { playgroundCopy } from './copy';

vi.mock('./components/CodeEditor', () => ({ CodeEditor: () => null }));

const source = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');

describe('the Luau world on the shared stage rules', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it('draws through the shared loop: its tier ceiling and sharpness cap, no frame loop of its own', () => {
    const world = source('./components/World.tsx');
    expect(world).toContain("import { antialiasFor, createRenderLoop, pageQuality } from '@algorithmics/stage3d';");
    expect(world).toContain('antialias: antialiasFor()');
    expect(world).toContain('createRenderLoop({');
    expect(world).not.toMatch(/requestAnimationFrame|setPixelRatio|new ResizeObserver/);
    // Shadows only on High and Medium; the idle life stops under reduced motion.
    expect(world).toContain("const shadows = loop.tier === 'high' || loop.tier === 'medium';");
    expect(world).toContain('loop.idle(motion.matches ? null :');
  });
  it('"Watch it build" plays a Director beat per step inside the 400 ms step, the same for every change (Luau 2)', async () => {
    const world = source('./components/World.tsx');
    const beat = world.match(/const BEAT = \{ highlight: (\d+), act: (\d+), react: (\d+) \};/);
    expect(beat, 'beat lengths found').toBeTruthy();
    const { REPLAY_STEP_MS } = await import('./lib/replay');
    expect(Number(beat![1]) + Number(beat![2]) + Number(beat![3])).toBeLessThanOrEqual(REPLAY_STEP_MS);
    // Before the state effect, so the step's new colour tweens in; null (the replay over) eases the camera home.
    expect(world).toMatch(/useEffect\(\(\) => \{ api\.current\?\.beat\(focus\?\.object \?\? null\); \}, \[focus\?\.step, focus\?\.object\]\);\s*useEffect\(\(\) => \{ api\.current\?\.update\(state, selected\); \}/);
    const playground = source('./LessonPlayground.tsx');
    expect(playground).toContain('focus:replay&&replayChange?{object:replayChange.object,step:replay.step}:null,verdict:worldVerdict,running:busy};');
    expect(playground).toContain("useEffect(()=>{if(replay)cue('place');},[replay?.step,replay?.total]);");
  });
  it('the builder is our own explorer (the Owner chose look B, 16:51), not the blocky Roblox-like figure', () => {
    const world = source('./components/World.tsx');
    expect(world).not.toMatch(/Noob|'#f3c94b', -9\.78/);
    expect(world).toContain("part(new THREE.SphereGeometry(.62, 32, 24), SKIN, -9, 2.32, 0, .6); // head");
    // Shirt and pants keep the reward colours; a reward hat replaces the hard hat.
    expect(world).toContain('torso.material.color.set(cos.shirt); for (const arm of arms) arm.material.color.set(cos.shirt);');
    expect(world).toContain('buildHat(cos.hat); hardHat.visible = !cos.hat;');
  });
  it('the explorer is GPT\'s rigged model (the Owner 12 Oct: "use more effort than just sphere"), the figure only its fallback', async () => {
    const world = source('./components/World.tsx');
    expect(world).toContain("const EXPLORER_URL = SHARED_MODEL_URLS.traveller;");
    expect(world).toContain('loadWorldAsset(EXPLORER_URL, abort.signal)');
    // The figure hides only once the model has loaded; a failed load keeps it.
    expect(world).toContain('for (const child of figure) child.visible = false;');
    expect(world).toContain('.catch(() => { /* the figure stays */ });');
    // Walk while walking, run while a run moves it, else idle; the clips advance with the quiet life (still with reduced motion).
    expect(world).toContain("const want: Clip = strolling || crossing ? 'walk' : running ? 'run' : 'idle';");
    expect(world).toMatch(/const ambient = \(now: number\) => \{\s*if \(motion\.matches\) return false;/);
    // A late load after unmount is freed, and the model is freed with the world.
    expect(world).toContain('if (disposed) { disposeWorldAsset(gltf.scene); return; }');
    expect(world).toContain('disposed = true; abort.abort();');
    expect(world).toContain('explorer.mixer.uncacheRoot(explorer.root); disposeWorldAsset(explorer.root);');
    const { createHash } = await import('node:crypto');
    const provenance = JSON.parse(source('./components/assets/provenance.json')) as { files: Record<string, { bytes: number; sha256: string }> };
    for (const [name, pin] of Object.entries(provenance.files)) {
      const bytes = readFileSync(new URL(name === 'explorer.glb' ? '../../../packages/lantern-art/assets/models/explorer.glb' : `./components/assets/${name}`, import.meta.url));
      expect(bytes.length, name).toBe(pin.bytes);
      expect(createHash('sha256').update(bytes).digest('hex'), name).toBe(pin.sha256);
    }
  });
  it('three.js loads only with the world: the player imports it lazily', () => {
    const playground = source('./LessonPlayground.tsx');
    expect(playground).not.toMatch(/^import \{ World \}/m);
    expect(playground).toContain("lazy(() => import('./components/World')");
    expect(source('./components/World.tsx')).toMatch(/^import \* as THREE from 'three';/m);
    for (const file of ['./LessonPlayground.tsx', './index.ts', './lib/replay.ts', './lib/adapt.ts', './components/WorldFlat.tsx', './lib/flat.ts']) expect(source(file), file).not.toMatch(/from 'three'/);
  });
  it('a page that measured Lite earlier gets the flat world too, with no three.js (Relief 14:37 P1)', async () => {
    const { pageQuality } = await import('@algorithmics/stage3d');
    const before = pageQuality.tier;
    pageQuality.tier = 'lite';
    try { expect(renderToStaticMarkup(createElement(LessonPlayground, { lesson: lessons[0]!, locale: 'en' }))).toContain('world-flat'); }
    finally { pageQuality.tier = before; }
  });
  it('Lite draws the world flat (the Owner, 24 Oct 11:36) with its note in both languages, never the 3D', () => {
    vi.stubGlobal('document', { documentElement: { hasAttribute: (name: string) => name === 'data-lite' } });
    for (const locale of ['en', 'th'] as const) {
      const html = renderToStaticMarkup(createElement(LessonPlayground, { lesson: lessons[0]!, locale }));
      expect(html).toContain('<div class="world-shell world-flat"><svg class="flat-scene" role="img"');
      expect(html).toContain(`<p class="world-flat-note">${playgroundCopy[locale].worldLite}</p></div>`);
      expect(html).not.toContain('world-canvas');
      // The property list stays the source of truth.
      expect(html).toContain('class="luau-inspector"');
    }
  });
  it('a full device gets the world (its place held while it loads), no poster', () => {
    const html = renderToStaticMarkup(createElement(LessonPlayground, { lesson: lessons[0]!, locale: 'en' }));
    expect(html).not.toContain('world-flat');
    expect(html).toContain('<div class="world-shell"></div>');
  });
});
