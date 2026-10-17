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
/** The selectors inside the @media blocks of a CSS text (comments dropped), one entry per comma-separated selector. */
const selectors = (text: string) => {
  const plain = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: string[] = [];
  for (const block of plain.matchAll(/@media[^{]*\{([\s\S]*?)\n\}/g)) {
    for (const rule of block[1]!.matchAll(/([^{}]+)\{[^{}]*\}/g)) out.push(...rule[1]!.split(',').map(each => each.trim()).filter(Boolean));
  }
  return out;
};

describe('F1: the wide code-step layout (CSS)', () => {
  it('leaves everything before it as it was at 508e9fd0 (choice and console steps unchanged)', () => {
    expect(steps.indexOf(marker)).toBeGreaterThan(0);
    expect(code.indexOf(marker)).toBeGreaterThan(0);
    expect(sha(split(steps).before)).toBe('290fc5f4bd5f679e4faa9f41b663d5068391ff5a8c469ccf760fc3a02ac5e558');
    expect(sha(split(code).before)).toBe('a570455e3cca6fe4387c7ea5433f9bf36c193d509d473d01e5829eb6384cdd14');
  });
  it('scopes every new rule to a code step on a wide screen', () => {
    for (const f1 of [split(steps).f1, split(code).f1]) {
      const plain = f1.replace(/\/\*[\s\S]*?\*\//g, '');
      expect(plain.trim()).toMatch(/^@media \(min-width:1024px\)/);
      expect(plain.replace(/@media[^{]*\{[\s\S]*?\n\}/g, '').trim()).toBe('');
      // nothing outside a media query from 1024 up
      for (const media of f1.matchAll(/@media ([^{]*)\{/g)) expect(media[1]).toMatch(/^\(min-width:(1024|1280|1440|1600|1920|2200)px\)/);
      const all = selectors(f1);
      expect(all.length).toBeGreaterThan(5);
      for (const selector of all) expect(selector.startsWith('.py-player[data-kind=code]')).toBe(true);
    }
  });
  it('puts the rail on the right at a clamped width, its task box sticky with its own scroll, the scene small', () => {
    const f1 = split(steps).f1;
    expect(f1).toContain('.py-player[data-kind=code]{grid-template-columns:minmax(0,1fr) clamp(300px,24vw,400px)');
    expect(f1).toMatch(/\.py-player\[data-kind=code\] \.py-top\{grid-column:2;grid-row:3;position:sticky;top:12px;align-self:start;max-height:calc\(100dvh - 120px\);overflow-y:auto;overscroll-behavior:contain\}/);
    expect(f1).toContain('.py-player[data-kind=code] .py-task{grid-column:1;grid-row:2/span 2}');
    expect(f1).toMatch(/\.py-scene\{grid-column:2;grid-row:2;[^}]*height:96px/);
    expect(f1).toMatch(/\(min-height:1000px\)\{\s*\.py-player\[data-kind=code\] \.py-scene\{height:clamp\(200px,22vh,280px\)\}/);
    expect(f1).toMatch(/\(max-height:760px\)\{\s*\.py-player\[data-kind=code\] \.py-story\{display:none\}\s*\.py-player\[data-kind=code\] \.py-scene\{height:56px\}/);
    expect(f1).toMatch(/\.py-story\{[^}]*-webkit-line-clamp:1/);
  });
  it('caps the heights so the work fits one scroll at 1280-1440, each part scrolling inside its own box', () => {
    const f1 = split(code).f1;
    for (const cap of [
      '.pc-editor .cm-scroller{max-height:clamp(220px,calc(100dvh - 330px),520px)}',
      '.pc-run .py-code{max-height:150px;overflow:auto',
      '.pc-run .py-output pre{max-height:4.5em;overflow-y:auto}',
      '.pc-run .py-output .py-run-error{max-height:6em;overflow-y:auto',
      '.pc-run .py-log ol{max-height:64px',
      '.pc-ev-col ol{max-height:96px;overflow-y:auto',
      '.pc-cases ul{max-height:120px;overflow-y:auto',
    ]) expect(f1).toContain(`.py-player[data-kind=code] ${cap}`);
    expect(f1).toMatch(/\(max-height:720px\)\{\s*\.py-player\[data-kind=code\] \.pc-editor \.cm-scroller\{max-height:220px\}\s*\.py-player\[data-kind=code\] \.pc-run \.py-code\{max-height:120px\}/);
  });
  it('from 1280: editor | game (5fr 6fr from 1920), the runner code beside its boxes and screen (3fr 2fr from 1440)', () => {
    const f1 = split(code).f1;
    expect(f1).toMatch(/@media \(min-width:1280px\)\{\s*\.py-player\[data-kind=code\] \.pc-task-body\{grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/);
    // review P2 (07:10): the game column is the run plus the verdict, case list and nudge
    expect(f1).toContain('.py-player[data-kind=code] .pc-task-body>.pc-game{grid-column:2;grid-row:1/span 4}');
    expect(f1).toContain('.py-player[data-kind=code] .pc-run .py-runner-side{display:contents}');
    // review P2: the game column stays when the run is cleared (no :empty collapse); the replay's long lines wrap (P3)
    expect(code).not.toMatch(/:has\([^)]*pc-run:empty/);
    expect(f1).toContain('.py-player[data-kind=code] .pc-run .pc-run-wait{');
    expect(f1).toContain('.py-player[data-kind=code] .pc-run .py-code code{white-space:pre-wrap;overflow-wrap:anywhere}');
    expect(f1).toMatch(/@media \(min-width:1440px\)\{\s*\.py-player\[data-kind=code\] \.pc-run \.py-runner\{grid-template-columns:minmax\(0,3fr\) minmax\(0,2fr\)\}/);
    expect(f1).toMatch(/@media \(min-width:1920px\)\{\s*\.py-player\[data-kind=code\] \.pc-task-body\{grid-template-columns:minmax\(0,5fr\) minmax\(0,6fr\)\}/);
  });
  it('G1 (Owner 08:43): from 1600 the run log fills the left column under Run/Check, the run text grows (more from 2200)', () => {
    const f1 = split(code).f1;
    const g1 = f1.slice(f1.indexOf('@media (min-width:1600px)'));
    expect(g1).toContain('.py-player[data-kind=code] .pc-task-body{grid-template-rows:repeat(3,auto) 1fr}');
    expect(g1).toContain('.py-player[data-kind=code] .pc-task-body>.pc-game{grid-row:1/span 4}');
    // review P2: the verdict lives in the game column from 1600, so it has no row in the left column
    expect(g1).not.toContain('.pc-task-body>.py-verdict');
    // review P2: the log stretches to the game column and its floor ends at the bottom of the screen; slimmer rows up to
    // 960 px tall, so 1600x900 shows all 6 rows of the write step
    expect(g1).toContain('.py-player[data-kind=code] .pc-task-body>.pc-log-slot{grid-row:4;align-self:stretch;position:relative;min-height:clamp(12rem,calc(100dvh - 680px),20rem)}');
    expect(g1).toMatch(/@media \(min-width:2200px\)\{\s*\.py-player\[data-kind=code\] \.pc-task-body>\.pc-log-slot\{min-height:clamp\(12rem,calc\(100dvh - 680px\),23rem\)\}/);
    expect(g1).toMatch(/@media \(min-width:1600px\) and \(max-height:960px\)\{[^@]*\.pc-log-slot \.py-log button\{min-height:28px;/);
    expect(g1).toContain('.py-player[data-kind=code] .pc-log-slot .py-log{position:absolute;inset:0;');
    expect(g1).toContain('.py-player[data-kind=code] .pc-log-slot .py-log ol{flex:1 1 0;min-height:0;max-height:none');
    expect(g1).toContain('grid-template-areas:"code boxes" "code screen" "tape screen" "now screen" "controls controls"');
    expect(g1).toMatch(/@media \(min-width:1600px\)\{[^@]*\.pc-run \.py-code ol\{font-size:1\.1rem\}/);
    expect(g1).toMatch(/@media \(min-width:2200px\)\{[^@]*\.pc-run \.py-code ol\{font-size:1\.25rem\}/);
  });
});
