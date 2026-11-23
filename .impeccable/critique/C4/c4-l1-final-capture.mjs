import fs from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire('C:/prototype1/.worktrees/claude-ck-template/platform/package.json')('@playwright/test');
const OUT = '.impeccable/critique/C4/shots/c4-l1-l3';
const browser = await chromium.launch();
const report = [];
for (const lang of ['en', 'th']) for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  const page = await browser.newPage({ viewport });
  const errors = []; page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`http://127.0.0.1:5198/kit.html?p=c4l1&lang=${lang}`);
  const article = page.locator('article#c4l1'); const root = article.locator('.ck');
  await article.locator('.ck-level').waitFor({ timeout: 60000 });
  const tag = `c4l1-${lang}-${viewport.width}`;
  const solutions = await page.evaluate(async () => {
    const [{ readBoard, startState, tap }, { knightTasks }] = await Promise.all([
      import('/src/features/student/players/knight/rules.ts'),
      import('/src/features/student/players/knight/tasks.ts'),
    ]);
    return knightTasks.map((task) => {
      const board = readBoard(task); const queue = [{ state: startState(board), route: [] }]; const seen = new Set();
      while (queue.length) {
        const { state, route } = queue.shift();
        if (state.won) return { id: task.id, route };
        const identity = JSON.stringify([state.at, state.lit, state.planted, state.scared, state.filledGaps, state.clearedGuardians]);
        if (seen.has(identity)) continue; seen.add(identity);
        for (const key of board.keys) {
          const { state: next, outcome } = tap(board, state, key);
          if (['blocked', 'pit-trap', 'no-lantern', 'no-bed', 'no-crab', 'no-guardian'].includes(outcome.kind)) continue;
          queue.push({ state: next, route: [...route, key] });
        }
      }
      return { id: task.id, route: null };
    });
  });
  const world = await root.locator('.kit-gamezone').getAttribute('data-world');
  const initial = await article.locator('.ck-card').innerText();
  const actions = [];
  for (let stageIndex = 0; stageIndex < solutions.length; stageIndex++) {
    const stage = stageIndex + 1, route = solutions[stageIndex].route;
    if (!route) throw new Error(`${tag}: no route for stage ${stage}`);
    if (stage === 6) await root.screenshot({ path: `${OUT}/${tag}-stage6-before-lantern.png`, animations: 'disabled' });
    if (stage === 12) await root.screenshot({ path: `${OUT}/${tag}-stage12-finale-start.png`, animations: 'disabled' });
    for (const key of route) {
      if (stage === 6 && key === 'light') await root.screenshot({ path: `${OUT}/${tag}-stage6-on-lantern-before-light.png`, animations: 'disabled' });
      await root.locator(`.kit-move-key[data-key="${key}"]`).click();
      await page.waitForTimeout(key === 'light' ? 600 : 340);
      if (stage === 6 && key === 'light') await root.screenshot({ path: `${OUT}/${tag}-stage6-lantern-success.png`, animations: 'disabled' });
      if (stage === 12 && key === 'light') await root.screenshot({ path: `${OUT}/${tag}-stage12-lantern-${actions.length}.png`, animations: 'disabled' });
    }
    await page.waitForTimeout(600);
    const winText = await root.locator('.ck-after').innerText();
    const board = await root.locator('.kit-grid').getAttribute('aria-label');
    actions.push({ stage, route, winText, board });
    if (stage === 12) {
      await root.screenshot({ path: `${OUT}/${tag}-stage12-finale-win.png`, animations: 'disabled' });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await root.screenshot({ path: `${OUT}/${tag}-stage12-finale-calm.png`, animations: 'disabled' });
    } else {
      await root.locator('.ck-after button[data-main]').click();
      await page.waitForTimeout(350);
    }
  }
  report.push({ tag, lang, viewport, world, initial, actions, errors, scope: 'actual ck-l1 GridPlayer; isolated no-save kit gallery; no-op callbacks' });
  await page.close();
}
await browser.close();
fs.writeFileSync(`${OUT}/l1-final-report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.map(({ tag, world, actions, errors }) => ({ tag, world, stages: actions.length, stage6: actions[5], stage12: actions[11], errors })), null, 2));
