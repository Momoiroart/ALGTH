import { describe, expect, it } from 'vitest';
import { requireCompleteMeasurementMatrix } from './ops-measurement-evidence.mjs';

function complete() {
  const samples = [];
  for (const project of ['desktop', 'phone']) for (const phase of ['cold-classes', 'warm-navigation']) {
    for (const role of ['admin', 'teacher']) for (const sample of [1, 2])
      samples.push({ mode: 'actual-local-small-readonly', role, project, sample, phase, fixtureClasses: null });
    for (const fixtureClasses of [0, 500, 501, 1000])
      samples.push({ mode: 'browser-fixture-readonly', role: 'admin', project, sample: 1, phase, fixtureClasses });
  }
  return { samples };
}
describe('complete evidence coverage, independent of successful individual samples', () => {
  it('accepts the exact matrix in any order', () => { const r = complete(); r.samples.reverse(); expect(requireCompleteMeasurementMatrix(r)).toBe(r); });
  it('refuses a passing subset', () => { const r = complete(); r.samples = r.samples.filter(s => s.sample === 1); expect(() => requireCompleteMeasurementMatrix(r)).toThrow(); });
  it('refuses duplicates replacing missing evidence even at count32', () => { const r = complete(); r.samples[31] = r.samples[0]; expect(() => requireCompleteMeasurementMatrix(r)).toThrow(); });
  it.each(['role', 'project', 'phase', 'mode', 'fixtureClasses'])('refuses substituted %s evidence', key => {
    const r = complete(); r.samples[31] = { ...r.samples[31], [key]: key === 'fixtureClasses' ? 499 : 'unmeasured' };
    expect(() => requireCompleteMeasurementMatrix(r)).toThrow();
  });
});
