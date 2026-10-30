// F1 (the Owner 17 Oct, TEAM_CHAT 05:55): the wide code-step layout is CSS added after the existing blocks. Every new
// rule is scoped to .py-player[data-kind=code], so choice and console steps keep their layout byte for byte.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const steps = css('../pysteps.css'); const code = css('./pycode.css');
const marker = '\n\n/* F1';
// HKICO round 2 (Owner 20 Oct 21:46) comes after F1 and restyles choice and console steps on purpose: F1 ends there.
const round2 = '\n\n/* HKICO round 2';
const split = (text: string) => { const at = text.indexOf(marker); const end = text.indexOf(round2); return { before: text.slice(0, at + 1), f1: text.slice(at, end > at ? end : undefined) }; };
const sha = (text: string) => createHash('sha256').update(text).digest('hex');
describe('F1 + H1: the code-step layout (CSS)', () => {
  it('leaves everything before it as it was at 508e9fd0 (choice and console steps unchanged)', () => {
    expect(steps.indexOf(marker)).toBeGreaterThan(0);
    expect(code.indexOf(marker)).toBeGreaterThan(0);
    // pysteps.css re-pinned for the Order panel (the Owner 18 Oct: .py-order rules only; was 290fc5f4bd5f…)
    // and for the HKICO card letters (19 Oct: the .py-option-letter rule only; was 4b657023a88d…)
    // and for the bar foot (24 Oct row 8 F1: the three sticky tops only; was 0e3df8381017…)
    // and for the review cards (M6, 27 Oct: .py-recap left the trap's two rules; was 872946755a83…)
    // and for the trap heading (M6b, 27 Oct: .py-trap h3 to 18px only; was 7e8fc1cb4e36…)
    // and, both files, for the axe heading-order retag (28 Oct: h4 to h3 and h5 to h4 in the selectors, with size and font
    // pins so nothing looks different; pysteps was 51ed4f796ac6…, pycode a570455e3cca…; 29 Oct line-height and specificity pins)
    // and for card 8 (28 Oct: the two .py-trap rules removed, the trap is a numbered review card; with the retag was da5f32420f4b…)
    // and for A1 (30 Oct lesson plan: buttons read as buttons, 48px action rows, a bordered hint, the .primary rule moved to
    // trace.css; was e6ab50ca6965…)
    expect(sha(split(steps).before)).toBe('797661c7ba26dff0ab4228330155cb15e98b8ca7ce2bfb19fb48f53e005b84a1');
    expect(sha(split(code).before)).toBe('92de4d889374b2d2eb6862f0e7dcd3ab236c8c3c325ffe9ab5defcd76e4f4862');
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
    expect(f1).toContain('.py-player[data-kind=code]{grid-template-columns:minmax(0,1fr) clamp(300px,30vw,360px);grid-template-rows:auto auto auto auto auto 1fr}');
    expect(f1).toMatch(/@media \(min-width:1280px\)\{\s*\.py-player\[data-kind=code\]\{grid-template-columns:minmax\(0,1\.7fr\) minmax\(340px,1fr\)\}/);
    expect(f1).toContain('.py-player[data-kind=code] .pc-game-slot{grid-column:2;grid-row:4}');
    expect(f1).toMatch(/\.py-player\[data-kind=code\] \.py-top\{grid-column:2;grid-row:5;position:sticky;top:calc\(var\(--py-bar-foot,0px\) \+ 12px\);align-self:start;max-height:calc\(100dvh - var\(--py-bar-foot,0px\) - 24px\);overflow-y:auto/);
    expect(f1).toContain('.py-player[data-kind=code] .py-task{grid-column:1;grid-row:3/span 4}');
    expect(f1).toMatch(/\(max-height:800px\)\{\s*\.py-player\[data-kind=code\] \.py-story\{display:none\}\s*\}/);
    expect(f1).not.toContain('data-fold');
  });
  it('the action bar over the game (the Owner 22 Oct 07:03): row 2 across the grid from 1024, at the top of the screen at every width', () => {
    const tail = steps.slice(steps.indexOf(round2));
    expect(tail).toMatch(/@media \(min-width:1024px\)\{\s*\.py-bar\{grid-column:1\/-1;grid-row:2\}/);
    // Sticky at every width (Relief 24 Oct row 8 F1): the sticky columns sit under its measured foot, never at a fixed 12px.
    expect(tail).toMatch(/\n\.py-bar\{[^}]*position:sticky;top:0;z-index:4;/);
    expect(tail).not.toMatch(/@media \(max-width:1023px\)\{\s*\.py-bar\{/);
    for (const text of [steps, css('../pysteps-paper.css')]) {
      expect(text).not.toMatch(/position:sticky;top:12px/);
      expect(text.match(/position:sticky;top:calc\(var\(--py-bar-foot,0px\) \+ 12px\)/g)?.length).toBeGreaterThan(0);
    }
    expect(tail).toContain('.py-player :is(a,button,input,textarea,select,summary,[tabindex]){scroll-margin-top:calc(var(--py-bar-foot,0px) + 8px)}');
    expect(tail).toContain('.py-player:not([data-kind=code]) .py-step{display:grid;grid-column:1;grid-row:3;');
    expect(tail).toContain('grid-template-rows:auto auto 1fr;max-width:2000px}');
    // phone fold: the tray toggle on the row under the actions, the reason in a shorter box
    expect(tail).toMatch(/@media \(max-width:479px\)\{\s*\.py-bar \.py-tray-toggle\{grid-row:1\}\s*\.py-bar \.py-tray>\.py-verdict\{grid-row:2;max-height:min\(26vh,13rem\)\}/);
  });
  it('A4 (30 Oct plan), the Owner 30 Oct 20:27: from 1024 the bar is the pinned top of the work column on every step kind', () => {
    const a4 = steps.slice(steps.indexOf('/* A4 (the 30 Oct lesson plan'));
    // the base sticky bar (no position here), in the work column's second row, the work under it
    expect(a4).toContain('.py-player.trace-player .py-bar{grid-column:1;grid-row:2;align-self:start;box-shadow:none}');
    expect(a4).toContain('.py-player.trace-player:not([data-kind=code]):not([data-done]) .py-step{grid-row:3}');
    expect(a4).toContain('.py-player.trace-player[data-kind=code]:not([data-blocks=scratch]) .py-task{grid-row:3/span 2}');
    expect(a4).toContain('.py-player.trace-player[data-kind=code][data-blocks=scratch] .py-task{grid-row:3/span 2}');
    expect(a4).toContain('.py-player.trace-player[data-kind=code][data-blocks=scratch] .pc-game-slot{grid-row:1/span 3}');
    expect(steps).toContain('.py-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;min-width:0;padding:8px 12px;border:1px solid var(--color-border);border-radius:16px;background:var(--color-surface);position:sticky;top:0;');
    // the block minimum is 20rem (was 28rem), so 1366 x 768 fits; Python's replay sits in the game slot; the story is a chip
    expect(steps).not.toContain('max(28rem,');
    expect(steps.match(/height:max\(20rem,var\(--py-fit,calc\(100dvh - 16px\)\)\)/g)?.length).toBe(4);
    expect(a4).toContain('.py-player[data-kind=code]:not([data-blocks]) .pc-game-slot>.pc-replay{');
    expect(a4).toContain('.py-player.trace-player .py-header>details.py-story{position:relative;display:block;');
    expect(a4).toMatch(/@media \(min-width:1024px\)\{[^@]*\.py-player\.trace-player \.py-header>details\.py-story\{grid-column:2;grid-row:1\}/);
  });
  it('A5 (30 Oct plan): the goal card over the blocks and Look here\'s orange ring round the stage', () => {
    const a5 = steps.slice(steps.indexOf('/* A5 (the 30 Oct lesson plan'));
    expect(a5).toContain('.py-player[data-kind=code] .pc-goal-card{display:grid;');
    expect(a5).toMatch(/\.py-player\[data-kind=code\] \.pc-look,\.py-player \.py-task-card \.pc-look\{[^}]*min-height:40px/);
    expect(a5).toContain('.py-player[data-kind=code] .pc-game-slot[data-look-ring]{outline:4px solid #ea580c;');
  });
  it('A6 (30 Oct plan), the Owner 30 Oct 20:27: under 1024 one bar, the pinned top too, never fixed at the screen\'s foot', () => {
    const a6 = steps.slice(steps.indexOf('/* A6 (the 30 Oct lesson plan'));
    expect(steps).not.toMatch(/\.py-bar\{position:fixed/);
    expect(steps).not.toContain('--py-bar-h');
    expect(a6).toContain(':root .py-player.trace-player[data-blocks] .py-bar .pc-run-row{padding:8px 12px 0}');
    // a focused control scrolls clear under the sticky bar
    expect(steps).toContain('.py-player :is(a,button,input,textarea,select,summary,[tabindex]){scroll-margin-top:calc(var(--py-bar-foot,0px) + 8px)}');
    const player = readFileSync(new URL('../PyStepsPlayer.tsx', import.meta.url), 'utf8');
    expect(player).not.toContain('--py-bar-h');
    // A4 (Relief 30 Oct 18:45 #3, #5): on a PC too, one action place: the bar.
    expect(player).toMatch(/ bar=\{taskBar\} barRun /);
    // a block lesson's Run row and verdict go into the bar (never a second row under the blocks); the sheet stands on it
    const task = readFileSync(new URL('./CodeTask.tsx', import.meta.url), 'utf8');
    expect(task).toContain('const inBar = !!bar && (!blocks || !!props.barRun);');
    expect(task).toContain('{blocks && !inBar && <>{actions}{verdictBox}</>}');
    const tray = readFileSync(new URL('../components/VerdictTray.tsx', import.meta.url), 'utf8');
    expect(tray).toContain('const floor = dock ? Math.min(window.innerHeight, dock.getBoundingClientRect().top)');
  });
  it('A4 gate fixes (Relief 30 Oct 18:45 #1, #3-#6): the replay on the stage, one action row, one solid main, short PCs', () => {
    const fix = steps.slice(steps.indexOf('/* A4 (Relief 30 Oct 18:45 #4)'));
    // #4: a strip over Scratch's picture foot, the last row of Blockly's game card; the slot's empty replay row goes
    expect(fix).toContain('.py-player[data-kind=code][data-blocks=scratch] .pc-game-slot>.pc-game>.pc-stage-replay{grid-row:1;grid-column:1;z-index:2;align-self:end;width:var(--st-w);');
    expect(fix).toContain('.py-player[data-kind=code][data-blocks=blockly] .pc-game>.pc-stage-replay{grid-row:3;grid-column:1/-1}');
    expect(fix).toMatch(/@media \(min-width:1024px\)\{:root \.py-player\[data-kind=code\]\[data-blocks\] \.pc-game-slot:not\(:empty\)\{grid-template-rows:minmax\(0,1fr\)\}\}/);
    const task = readFileSync(new URL('./CodeTask.tsx', import.meta.url), 'utf8');
    expect(task).toContain('{blocks && replay && <div className="pc-stage-replay">{replay}</div>}');
    expect(task).toContain('const stage = <>{game}{!blocks && replay}</>;');
    // #3, #5: the Hint icon in the action row, the run row and the task nav one row on a PC
    expect(task).toMatch(/className="trace-btn pc-hint" aria-label=\{t\.needHint\}/);
    expect(fix).toContain('.py-player .pc-actions>.pc-hint{display:inline-flex;align-items:center;justify-content:center;width:44px;min-width:44px;height:44px;padding:0}');
    expect(fix).toMatch(/@media \(min-width:1024px\)\{[^@]*\.py-player\[data-blocks\] \.py-bar \.py-tasknav\{flex:1 1 auto;min-height:0\}/);
    // #6, the Owner 30 Oct 20:27: the bar's Next stays (the solid one); the tray's Next is outlined, in the side card and the sheet
    expect(steps).not.toContain(':has(.py-tray-next) .py-tasknav-next{display:none}');
    expect(steps).not.toContain(':has(.py-tray-next) .py-next{display:none}');
    expect(readFileSync(new URL('../components/VerdictTray.tsx', import.meta.url), 'utf8')).toContain("{tone === 'right' && open && mode && next && <button type=\"button\" className=\"trace-btn py-tray-next\"");
    expect(steps).toContain('.py-tray[data-place=sheet]:not([data-folded])>.py-tray-next{grid-row:3;grid-column:1/-1;justify-self:end;');
    // #1: a short PC keeps 140px of blocks and a tighter choice card
    expect(fix).toMatch(/@media \(min-width:1024px\) and \(max-height:800px\)\{[^@]*\.block-editor-space\{min-height:140px\}[^@]*\.py-step\{gap:8px 16px;padding:12px 16px\}/);
  });
  it('Relief 30 Oct 19:17 sweep: the intro card Next in the foot bar under 1024, a lower phone scene', () => {
    const intro = readFileSync(new URL('../components/IntroCard.tsx', import.meta.url), 'utf8');
    expect(intro).toContain('{navTo ? createPortal(nav, navTo) : nav}');
    expect(intro).toContain('<div className="py-intro-nav" role="group" aria-labelledby={titleId}>');
    expect(readFileSync(new URL('../PyStepsPlayer.tsx', import.meta.url), 'utf8')).toContain('navTo={wide ? null : stepBar}');
    const fix = steps.slice(steps.indexOf('/* Relief 30 Oct 19:17: under 1024 px'));
    expect(fix).toContain('.py-bar-step>.py-intro-nav{order:-1;flex:1 1 100%;min-width:0}');
    expect(fix).toContain('.py-player .py-bar:has(>.py-bar-step>.py-intro-nav) .py-actions>.trace-btn:is([data-primary],.primary){background:var(--color-surface);color:var(--color-primary);box-shadow:none}');
    expect(fix).toContain('@media (max-width:599px){.py-player:not([data-kind=code]) .py-scene{min-height:128px}}');
  });
  it('M3b follow-up: Python half sheets fill the measured region without changing folded or block sheets', () => {
    expect(steps).toContain('.py-player[data-kind]:not([data-blocks]):not([data-done]) .py-tray[data-place=sheet]:not([data-folded]){top:var(--tray-top)}');
  });
  it('M3b readability: desktop editor help spans the grid instead of squeezing beside symbol keys', () => {
    expect(split(code).f1).toContain('.py-player[data-kind=code] .pc-editor-help{grid-column:1/-1;min-width:0;font-size:.9rem}');
  });
  it('M3b reachability: the Python sheet verdict stretches into its scrollable row, not beyond the screen', () => {
    expect(steps).toContain('.py-player[data-kind]:not([data-blocks]):not([data-done]) .py-tray[data-place=sheet]:not([data-folded])>.py-verdict{align-self:stretch;min-height:0}');
    expect(steps).toMatch(/\.py-tray\[data-place=sheet\]\{[^}]*grid-template-rows:auto minmax\(0,1fr\)/);
    expect(steps).toMatch(/\.py-tray\[data-plain\]:not\(\[data-folded\]\)>\.py-verdict\{[^}]*overflow-y:auto/);
  });
  it('M3b FIX: short right verdicts keep Next beside the content inside the full-height Python panel', () => {
    expect(steps).toContain('.py-player[data-kind]:not([data-blocks]):not([data-done]) .py-tray[data-plain][data-place=side][data-verdict=right]:not([data-folded])>.py-verdict{flex:0 1 auto}');
    expect(steps).toContain('.py-player[data-kind]:not([data-done]) .py-tray[data-place=side]{top:calc(var(--tray-top) + 12px);right:calc(var(--tray-right,0px) + 12px);bottom:calc(100dvh - var(--tray-foot,calc(100dvh - 12px)));width:var(--tray-w)}');
  });
  it('I1: the game panel has room for the 3D meadow from 1024 x 761 (taller from 1600 x 1000), a 56 px flat badge from 760 down', () => {
    const f1 = split(steps).f1;
    // I1 review P2: the tall panel only with data-want3d (3D can run: PyStepsPlayer drops it on failure); else 96 px, flat Wun at 2x
    expect(f1).toMatch(/@media \(min-width:1024px\)\{[^@]*\.py-player\[data-kind=code\] \.py-scene\{grid-column:2;grid-row:3;[^}]*height:96px;/);
    expect(f1).toMatch(/@media \(min-width:1024px\)\{[^@]*\.py-player\[data-kind=code\] \.py-scene-flat \.trace-wun\{transform:scale\(2\)\}/);
    expect(f1).toMatch(/@media \(min-width:1024px\) and \(min-height:761px\)\{\s*\.py-player\[data-kind=code\] \.py-scene\[data-want3d\]\{height:clamp\(200px,28vh,320px\)\}\s*\.py-player\[data-kind=code\] \.py-scene\[data-want3d\] \.py-scene-flat \.trace-wun\{transform:scale\(2\.6\)\}/);
    expect(f1).toMatch(/@media \(min-width:1600px\) and \(min-height:1000px\)\{\s*\.py-player\[data-kind=code\] \.py-scene\[data-want3d\]\{height:clamp\(260px,30vh,420px\)\}/);
    expect(f1.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/\.py-scene\{[^}]*height:clamp/);
    expect(f1).toMatch(/@media \(min-width:1024px\) and \(max-height:760px\)\{\s*\.py-player\[data-kind=code\] \.py-scene\{height:56px\}/);
    // the JS gate (PyStepsPlayer CODE_SCENE) starts where the badge stops
    expect(readFileSync(new URL('../PyStepsPlayer.tsx', import.meta.url), 'utf8')).toContain("CODE_SCENE = '(min-width: 1024px) and (min-height: 761px)'");
  });
  it('H1 + I1 parts: one action row, the console panel of one height (--pc-con), the editor a fixed height taking the rest, no replay copy', () => {
    const f1 = split(code).f1;
    expect(f1).toContain('.py-player[data-kind=code] .pc-console .trace-tool-panel:not([hidden]){display:flex;flex-direction:column;gap:6px;padding:10px 12px;height:10rem;');
    // I1 (the Owner 17 Oct 19:13: editor : console 60:40 to 80:20): from 1024 both heights come from --pc-con / --pc-rest
    expect(f1).toMatch(/@media \(min-width:1024px\)\{\s*\.py-player\[data-kind=code\]\{--pc-con:clamp\(9\.25rem,18dvh,19rem\);--pc-rest:365px\}/);
    expect(f1).toContain('.py-player[data-kind=code] .pc-editor .cm-scroller{min-height:150px;height:clamp(150px,calc(100dvh - var(--pc-rest) - var(--pc-con)),900px);max-height:none}');
    expect(f1).toContain('.py-player[data-kind=code] .pc-console .trace-tool-panel:not([hidden]){height:var(--pc-con)}');
    expect(f1).toMatch(/@media \(min-width:1024px\) and \(max-height:800px\)\{\s*\.py-player\[data-kind=code\]\{--pc-con:8\.25rem;--pc-rest:312px\}/);
    expect(f1).toMatch(/@media \(min-width:1600px\)\{\s*\.py-player\[data-kind=code\]\{--pc-con:clamp\(9\.25rem,20dvh,22rem\)\}/);
    expect(f1).toMatch(/@media \(min-width:2200px\)\{\s*\.py-player\[data-kind=code\]\{--pc-rest:385px\}/);
    expect(f1).not.toContain('100dvh - 730px');
    expect(f1).toContain('.py-player[data-kind=code] .pc-console .py-run-error .py-error-detail{max-height:none;overflow:visible}');
    // the boxes pop only without reduced motion (and the app's calm setting)
    expect(f1).toMatch(/@media \(prefers-reduced-motion:no-preference\)\{\s*\.py-player\[data-kind=code\]:not\(:is\(\[data-motion=calm\] \*\)\) \.pc-game li\[data-changed\] \.py-box-value\{animation:pc-box-pop/);
    for (const gone of [/\.pc-run[ {]/, /\.pc-log-slot/, /\.py-runner-side/]) expect(f1).not.toMatch(gone);
    expect(f1).toMatch(/@media \(min-width:2200px\)\{[^@]*\.pc-editor \.cm-editor\{font-size:20px\}/);
  });
});
