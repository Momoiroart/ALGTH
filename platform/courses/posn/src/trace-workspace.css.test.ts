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
