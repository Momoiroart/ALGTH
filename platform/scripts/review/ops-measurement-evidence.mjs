import assert from 'node:assert/strict';

// Call only after the strict report sanitizer. A complete matrix is necessary
// before a partial successful report can be presented as this delivery.
export function requireCompleteMeasurementMatrix(report) {
  const key = s => [s.mode, s.role, s.project, s.sample, s.phase, s.fixtureClasses ?? 'none'].join('/');
  const expected = new Set();
  for (const project of ['desktop', 'phone']) for (const phase of ['cold-classes', 'warm-navigation']) {
    for (const role of ['admin', 'teacher']) for (const sample of [1, 2])
      expected.add(key({ mode: 'actual-local-small-readonly', role, project, sample, phase, fixtureClasses: null }));
    for (const fixtureClasses of [0, 500, 501, 1000])
      expected.add(key({ mode: 'browser-fixture-readonly', role: 'admin', project, sample: 1, phase, fixtureClasses }));
  }
  assert(Array.isArray(report.samples) && report.samples.length === 32, 'Require exactly 32 measured records');
  const actual = new Set(report.samples.map(key));
  assert(actual.size === expected.size && [...expected].every(k => actual.has(k)), 'Require every actual/fixture/role/project/sample/phase exactly once');
  return report;
}
