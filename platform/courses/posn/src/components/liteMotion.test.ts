import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { calmNow, liteMoves, still } from './scenes/beat.ts';

// A page with the app's motion attributes (lib/devicePrefs.ts: Lite sets data-lite and data-motion=calm; reduced motion or
// Motion off also sets data-reduced).
function page(attrs: Record<string, string>, osReduce = false) {
  const root = { dataset: { motion: attrs['data-motion'] }, hasAttribute: (name: string) => name in attrs, getAttribute: (name: string) => attrs[name] ?? null };
  vi.stubGlobal('document', { documentElement: root });
  vi.stubGlobal('window', { matchMedia: () => ({ matches: osReduce }) });
  vi.stubGlobal('getComputedStyle', () => ({}));
}
afterEach(() => vi.unstubAllGlobals());

describe('Lite A (PLAN item 4): Graphics Lite moves its flat 2D scenes; reduced motion stops them', () => {
  it('full mode moves; Lite moves; Lite with reduced motion, calm and the OS setting stay still', () => {
    page({ 'data-motion': 'full' });
    expect([still(), liteMoves(), calmNow()]).toEqual([false, false, false]);
    page({ 'data-lite': '', 'data-motion': 'calm' });
    expect([still(), liteMoves(), calmNow()]).toEqual([false, true, false]);
    page({ 'data-lite': '', 'data-motion': 'calm', 'data-reduced': '' });
    expect([still(), liteMoves(), calmNow()]).toEqual([true, false, true]);
    page({ 'data-motion': 'calm', 'data-reduced': '' });
    expect([still(), liteMoves(), calmNow()]).toEqual([true, false, true]);
    page({ 'data-lite': '', 'data-motion': 'calm' }, true);
    expect(still()).toBe(true);
  });

  it('keeps the LA1 three-slime arrival within six concurrent moves, with the original wave length', () => {
    const css = readFileSync(new URL('./liteMotion.css', import.meta.url), 'utf8');
    const faces = readFileSync(new URL('../../../../packages/lantern-art/src/lite2d.css', import.meta.url), 'utf8');
    // Use the actual CSS delays/durations, not a second hard-coded choreography. Include Wun and the walker.
    const wave = Number(faces.match(/animation:lite2d-wave ([.\d]+)s/)![1]);
    const drop = Number(css.match(/animation:trace-drop ([.\d]+)s/)![1]);
    const tag = Number(css.match(/animation:lite-tag ([.\d]+)s/)![1]);
    const landing = css.match(/\.trace-slimes \.trace-game-slot\{animation-delay:calc\(([.\d]+)s \+ var\(--i\) \* (\d+)ms\)/)!;
    const greeting = css.match(/\.trace-journey-team \.lite2d\[data-mood=ready\]\{animation-delay:calc\(([.\d]+)s \+ var\(--trace-slots\) \* (\d+)ms\)/)!;
    const moves = [
      ...Array.from({ length: 2 }, () => ({ start: 0, duration: wave })),
      ...Array.from({ length: 2 }, () => ({ start: 0, duration: tag })),
      ...Array.from({ length: 3 }, (_, i) => ({ start: Number(landing[1]) + i * Number(landing[2]) / 1000, duration: drop })),
      ...Array.from({ length: 3 }, () => ({ start: Number(greeting[1]) + 3 * Number(greeting[2]) / 1000, duration: wave })),
    ];
    const peak = Math.max(...moves.map(({ start }) => moves.filter(move => move.start <= start && start < move.start + move.duration - 1e-9).length));
    expect(moves).toHaveLength(10);
    expect(wave).toBe(.9);
    expect(peak).toBe(5);
    expect(peak).toBeLessThanOrEqual(6);
    expect(Number(greeting[1]) + 3 * Number(greeting[2]) / 1000).toBeGreaterThanOrEqual(Number(landing[1]) + 2 * Number(landing[2]) / 1000 + drop);
  });

  it('the Lite rules match only Lite without reduced motion, inside the no-preference query, and skip the idle loops', () => {
    const css = readFileSync(new URL('./liteMotion.css', import.meta.url), 'utf8');
    const rules = css.split(/\r?\n/).filter(line => /^\s+html\[/.test(line));
    expect(rules.length).toBeGreaterThan(40);
    for (const rule of rules) expect(rule).toMatch(/^\s+html\[data-lite\]:not\(\[data-reduced\]\) /);
    expect(css.match(/@media[^{]*\{/g)?.every(query => query.includes('prefers-reduced-motion:no-preference'))).toBe(true);
    expect(css).not.toMatch(/infinite|garden-breathe|garden-firefly|garden-bob/);
    // Every cast one-shot has a data-alt twin, so a second error or a repeated pose plays again.
    for (const name of ['hop', 'shake', 'nod', 'jump', 'grow', 'wobble', 'pop']) expect(css).toMatch(new RegExp(`lite-${name}-a[\\s\\S]*lite-${name}-b`));
    // Both lesson players load the Lite rules themselves, not only through the cast.
    for (const player of ['../PyStepsPlayer.tsx', '../TracePlayground.tsx']) expect(readFileSync(new URL(player, import.meta.url), 'utf8')).toContain("import './components/liteMotion.css';");
    // Card 1 LA1's budget: no box-shadow glow, colour flash, left transition or falling party paper; four confetti at once.
    expect(css).not.toMatch(/trace-glow|trace-flash|transition:left|party-paper|var\(--k\) \* 40ms/);
    expect(css).toContain('.trace-confetti i:nth-child(n+5){display:none}');
    for (const frames of css.match(/@keyframes (?:lite-tag|lite-ring)[^{]*\{.*\}\}/g) ?? []) expect(frames).not.toMatch(/box-shadow|background|color/);
    // Relief 21:58 FIX 3: each move plays once; no halo glow (Wun's win is her dance); the Meadow's 2D slimes do their own
    // move, not a second hop; the walker crosses and the gate rings only when fresh; a still face holds without a move.
    expect(css).not.toMatch(/trace-wun-glow| 2!important/);
    expect(css).toContain('.revised-friend-art:not([data-friend=mok]):not(.lite2d>img){animation:trace-cheer-hop');
    expect(css).toContain('.trace-game-scene:not(.trace-slimes) .trace-game-slot[data-mood=fits] .trace-game-body{animation:trace-hop');
    expect(css).toContain('.trace-game-scene[data-ended]:not(.trace-slimes) .trace-game-body{animation:trace-hop');
    expect(css).not.toMatch(/\.meadow-walker\{animation|\.trace-journey-gate\[data-lit\]::after\{animation/);
    expect(css).toContain('.meadow-walker[data-cross]{animation:meadow-cross');
    expect(css).toContain('.trace-journey-gate[data-lit][data-fresh]::after{animation:lite-ring');
    for (const holder of ['.meadow-lite', '.trace-wun']) expect(css).toContain(`html[data-lite]:not([data-reduced]) ${holder}[data-still] .lite2d{animation:none!important}`);
    // The island scenes' 3D stays off in Lite (the flat scene is the one that moves).
    expect(readFileSync(new URL('./scenes/islandGate.ts', import.meta.url), 'utf8')).toContain("still() || document.documentElement.hasAttribute('data-lite') || liteCeiling()");
  });
});
