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
    // The island scenes' 3D stays off in Lite (the flat scene is the one that moves).
    expect(readFileSync(new URL('./scenes/islandGate.ts', import.meta.url), 'utf8')).toContain("still() || document.documentElement.hasAttribute('data-lite') || liteCeiling()");
  });
});
