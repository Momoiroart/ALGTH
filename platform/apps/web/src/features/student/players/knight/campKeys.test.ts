import { describe, expect, it } from 'vitest';
import { campKeysLine } from './CampIntros';
import { knightTasks } from './tasks';
import { oasisTasks } from './tasks-oasis';
import { OASIS_STAGE_TASKS } from './oasisStage';

// QA 10 Dec (AppSheet ac909c8d / bdb86478): Camp stages 1, 8 and 10 have no Space action, so their line must not offer it;
// lantern stages 6, 7, 9, 11 and 12 keep "Space" because Space lights the lantern there.
describe('Camp keyboard line matches the stage actions', () => {
  for (const locale of ['en', 'th'] as const) {
    it(`${locale}: names Space only on lantern stages`, () => {
      knightTasks.forEach((task, i) => {
        const line = campKeysLine(locale, task.keys);
        if (task.keys.includes('light')) expect(line, `stage ${i + 1}`).toMatch(/Space/);
        else expect(line, `stage ${i + 1}`).not.toMatch(/Space/);
      });
      const lantern = knightTasks.flatMap((task, i) => task.keys.includes('light') ? [i + 1] : []);
      expect(lantern).toEqual([6, 7, 9, 11, 12]);
    });
    it(`${locale}: Oasis stages on the stage kit name Space, since Space plants there`, () => {
      for (const task of oasisTasks.filter(t => OASIS_STAGE_TASKS.has(t.id))) {
        expect(task.keys, task.id).toContain('plant');
        expect(campKeysLine(locale, task.keys), task.id).toMatch(/Space/);
      }
    });
  }
});
