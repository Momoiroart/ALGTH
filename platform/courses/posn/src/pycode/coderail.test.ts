// F1 (the Owner 17 Oct, TEAM_CHAT 05:55): the wide code-step layout is CSS added after the existing blocks. Every new
// rule is scoped to .py-player[data-kind=code], so choice and console steps keep their layout byte for byte.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const steps = css('../pysteps.css'); const code = css('./pycode.css');
const marker = '\n\n/* F1';
const split = (text: string) => { const at = text.indexOf(marker); return { before: text.slice(0, at + 1), f1: text.slice(at) }; };
const sha = (text: string) => createHash('sha256').update(text).digest('hex');
describe('F1 + H1: the code-step layout (CSS)', () => {
  it('leaves everything before it as it was at 508e9fd0 (choice and console steps unchanged)', () => {
    expect(steps.indexOf(marker)).toBeGreaterThan(0);
    expect(code.indexOf(marker)).toBeGreaterThan(0);
    expect(sha(split(steps).before)).toBe('290fc5f4bd5f679e4faa9f41b663d5068391ff5a8c469ccf760fc3a02ac5e558');
    expect(sha(split(code).before)).toBe('a570455e3cca6fe4387c7ea5433f9bf36c193d509d473d01e5829eb6384cdd14');
  });
  it('scopes every new rule to a code step (H1: the one-column phone rules too)', () => {
    for (const f1 of [split(steps).f1, split(code).f1]) {
      const plain = f1.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes [\w-]+\{[^{}]*(\{[^{}]*\}[^{}]*)*\}/g, '');
      for (const media of plain.matchAll(/@media ([^{]*)\{/g)) expect(media[1]).toMatch(/^\((min-width:(1024|1280|1600|2200)px|prefers-reduced-motion:no-preference)\)/);
      const all = [...plain.replace(/@media[^{]*\{/g, '').matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap(rule => rule[1]!.split(',').map(each => each.trim()).filter(Boolean));
      expect(all.length).toBeGreaterThan(10);
      for (const selector of all) expect(selector.startsWith('.py-player[data-kind=code]'), selector).toBe(true);
    }
  });
  it('H1 layout: the game panel (Wun + the boxes slot) and the sticky tabs box in the rail, the main column ~63% from 1280', () => {
    const f1 = split(steps).f1;
    expect(f1).toContain('.py-player[data-kind=code] .pc-game-slot{margin-top:-16px;min-width:0}');
    expect(f1).toContain('.py-player[data-kind=code]{grid-template-columns:minmax(0,1fr) clamp(300px,30vw,360px);grid-template-rows:auto auto auto auto 1fr}');
    expect(f1).toMatch(/@media \(min-width:1280px\)\{\s*\.py-player\[data-kind=code\]\{grid-template-columns:minmax\(0,1\.7fr\) minmax\(340px,1fr\)\}/);
    expect(f1).toContain('.py-player[data-kind=code] .pc-game-slot{grid-column:2;grid-row:3}');
    expect(f1).toMatch(/\.py-player\[data-kind=code\] \.py-top\{grid-column:2;grid-row:4;position:sticky;top:12px;align-self:start;max-height:calc\(100dvh - 24px\);overflow-y:auto/);
    expect(f1).toContain('.py-player[data-kind=code] .py-task{grid-column:1;grid-row:2/span 4}');
    expect(f1).toMatch(/\(max-height:800px\)\{\s*\.py-player\[data-kind=code\] \.py-story\{display:none\}\s*\.py-player\[data-kind=code\] \.py-scene\{height:56px\}/);
    expect(f1).not.toContain('data-fold');
  });
  it('H1 parts: one action row, the console panel of fixed height (taller from 1600), the editor taking what is left, no replay copy', () => {
    const f1 = split(code).f1;
    expect(f1).toContain('.py-player[data-kind=code] .pc-console .trace-tool-panel:not([hidden]){display:flex;flex-direction:column;gap:6px;padding:10px 12px;height:10rem;');
    expect(f1).toMatch(/@media \(min-width:1600px\)\{[^@]*\.pc-console \.trace-tool-panel:not\(\[hidden\]\)\{height:clamp\(10rem,calc\(100dvh - 730px\),24rem\)\}/);
    expect(f1).toContain('.py-player[data-kind=code] .pc-editor .cm-scroller{min-height:150px;max-height:clamp(150px,calc(100dvh - 500px),560px)}');
    expect(f1).toContain('.py-player[data-kind=code] .pc-console .py-run-error .py-error-detail{max-height:none;overflow:visible}');
    // the boxes pop only without reduced motion (and the app's calm setting)
    expect(f1).toMatch(/@media \(prefers-reduced-motion:no-preference\)\{\s*\.py-player\[data-kind=code\]:not\(:is\(\[data-motion=calm\] \*\)\) \.pc-game li\[data-changed\] \.py-box-value\{animation:pc-box-pop/);
    for (const gone of [/\.pc-run[ {]/, /\.pc-log-slot/, /\.py-runner-side/]) expect(f1).not.toMatch(gone);
    expect(f1).toMatch(/@media \(min-width:2200px\)\{[^@]*\.pc-editor \.cm-editor\{font-size:20px\}/);
  });
});
