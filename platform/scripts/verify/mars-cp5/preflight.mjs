// Node 24 only. No Vite build, browser, server or database.
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { marsLessons } from '../../../courses/posn/src/mars/m1l1.ts';
import { runRover, starterBlocks } from '../../../courses/posn/src/blocks/rover.ts';
import { answers, program } from './harness/fixtures.ts';

for (const path of ['node_modules/vite/dist/node/index.js', 'node_modules/@playwright/test/index.mjs',
  'apps/web/node_modules/@vitejs/plugin-react/dist/index.js', 'apps/web/src/lantern.css',
  'apps/web/node_modules/@algorithmics/posn/src/mars/RoverWorkspace.tsx']) {
  await access(new URL('../../../' + path, import.meta.url));
}
assert.equal(Object.keys(answers).length, 4);
for (const [slug, choices] of Object.entries(answers)) {
  const missions = marsLessons[slug].missions;
  assert.deepEqual(Object.keys(choices), missions.map(m => m.id));
  assert.equal(missions.length, 5);
  for (const m of missions) {
    const run = blocks => runRover(blocks, m.map, m.maxBlocks, { requireEvent: m.requiresEvent, minEvents: m.minEvents });
    const wrong = run(starterBlocks(m.starter));
    assert.equal(wrong.passed, false, m.id);
    if (m.id === 'signal-fix') assert.equal(wrong.miss, 'no-event');
    const result = run(program(choices[m.id]));
    assert.equal(result.passed, true, m.id + ': ' + result.miss);
    if (m.id === 'signal-twice') assert.equal(result.events, 2);
    console.log(slug, m.id, wrong.miss, '-> pass', result.events, 'events');
  }
}
