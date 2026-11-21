// G2 review item 5 (cut text): in the task zone the step bar is about 450 px wide at 1440, so the viewport rule in trace.css
// (steps and "Step n of 5" side by side from 760 px) left about 60 px per step and broke "Predict" into "Pre / dic / t".
// Inside the workspace the bar follows the zone, not the viewport: "Step n of 5" goes under the steps, and each step
// stacks its dot over its name, as on a phone. Rendered at every size by .impeccable/critique/G2/capture.cjs.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./trace-workspace.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (selector: string) => {
  const at = css.indexOf(`${selector}{`);
  return at < 0 ? '' : css.slice(at + selector.length + 1, css.indexOf('}', at));
};

describe('G2 item 5: the trace step bar never cuts a step name in the task zone', () => {
  it('puts "Step n of 5" under the steps at every width', () => {
    expect(rule('.trace-player[data-workspace] .trace-steps.trace-steps')).toMatch(/grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  });
  it('stacks each step dot over its whole name, centred', () => {
    const li = rule('.trace-player[data-workspace] .trace-steps li');
    expect(li).toMatch(/flex-direction:\s*column/);
    expect(li).toMatch(/text-align:\s*center/);
    expect(li).toMatch(/overflow-wrap:\s*normal/);
  });
});

// G2 item 6 (measured TH 375-3840): the working table's column heads and row names were 14 px at line-height 1.3, under the
// Thai floor (design.md: never under 1.5 for body text). Thai gets 1.5; English keeps its tighter heads.
describe('G2 item 6: Thai working-table heads keep the Thai line height', () => {
  it('sets line-height 1.5 for Thai column heads and row names', () => {
    const trace = readFileSync(new URL('./trace.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(trace).toMatch(/\.trace-col-head:lang\(th\),\.trace-table tbody th:lang\(th\)\{line-height:1\.5\}/);
  });
  it('gives the Thai tool tabs and the round chip at least 1.35 (they were 1.2, and 1.15 on phones; final shots-r3)', () => {
    const trace = readFileSync(new URL('./trace.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    // Last in the file, so it wins over the wide (1.2) and phone (1.15) rules of the same weight.
    const rule = '.trace-player .trace-tools-bar .trace-tool:lang(th):lang(th),.trace-player .trace-game-round:lang(th){line-height:1.4}';
    expect(trace.trimEnd().endsWith(rule)).toBe(true);
  });
});

// G2 fix round 2 (Relief 15:09, measured TH 1920 / 3840 on 4ad183be): the Thai Jump tab 'กระโดดไปรอบไกล' was the one tool
// label that broke onto two lines (tab 71 px, bar 80 px; EN and the other Thai tabs are one line, bar 60 px), so the bar grew
// 20 px and the task zone's first fold (y991) cut the selected Hints outline (bottom y997). Every Thai tool label stays one
// line: none is longer than 'ถอดรหัสรูปแบบ', the longest one measured on one line in a 101 px tab.
describe('G2 fix round 2: every Thai tool tab label fits one line', () => {
  it('keeps each Thai tool label no longer than the longest one-line label', async () => {
    const { traceCopy } = await import('./copy.ts');
    const th = traceCopy.th;
    const labels = [th.resultTab, th.runLogTab, th.toolJump, th.crackTitle, th.calcTitle, th.hintsTitle];
    const longest = [...'ถอดรหัสรูปแบบ'].length;
    for (const label of labels) expect([...label].length, label).toBeLessThanOrEqual(longest);
  });
});

// G2 item 6 (seen at 1920 and 3840 EN): six equal tool tabs (flex 1 1 0) left "Scratch paper" wider than its tab, under the
// selected Hints tab's outline. In the task zone each tab takes its label's width and the label wraps between words.
describe('G2 item 6: the tool tabs never overlap', () => {
  // Measured at 1920 (8f603818): with tabs sized by their labels (77-141 px), the selected tab's animated outline
  // (trace.css ::before: an equal sixth of the bar) sat about 32 px left of Hints, over "Scratch paper". Equal tabs whose
  // labels wrap keep that outline on its own tab.
  it('keeps every tab an equal share (the selected outline is an equal share) and lets the labels wrap', () => {
    expect(rule('.trace-player[data-workspace] .trace-tools-bar .trace-tool.trace-tool')).toMatch(/flex:\s*1 1 0;\s*min-width:\s*48px;\s*white-space:\s*normal/);
  });
});
