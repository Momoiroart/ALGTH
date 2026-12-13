import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { firstOpen, levelEvidence, player, readDraft, stopState, writeDraft } from './grid';
import { KNIGHT_VERSION, knightTasks } from './knight/tasks';
import { OASIS_VERSION, oasisTasks } from './knight/tasks-oasis';
import { CAVE_VERSION, caveTasks } from './knight/tasks-cave';
import { PLAN_VERSION, planTasks } from './knight/tasks-plan';
import { GUARDIAN_VERSION, guardianTasks } from './knight/tasks-guardians';
import { fewestTaps, readBoard } from './knight/rules';
import { players } from '../players';

const seed = readFileSync(new URL('../../../../../../supabase/seed/20_learning.sql', import.meta.url), 'utf8');
const all = Object.fromEntries(knightTasks.map((t) => [t.id, 3]));

describe('the Coding Knight grid player', () => {
  it('is the player for lessons of kind grid, and ships seeded lessons ck-l1 to ck-l5', () => {
    expect(Object.keys(players)).toContain('grid');
    expect(player.find('ck-l1')?.title.th).toMatch(/อัศวินนักโค้ด/);
    expect(player.find('ck-l2')?.title.th).toMatch(/ชุบชีวิตโอเอซิส/);
    expect(player.find('ck-l4')?.title.th).toMatch(/วางแผนแล้วลุย/);
    expect(player.find('ck-l5')?.title.th).toMatch(/ผู้พิทักษ์หิน/);
    expect(planTasks).toHaveLength(12);
    expect(guardianTasks).toHaveLength(12);
    expect(player.find('nope')).toBeUndefined();
  });
  it('records evidence the server accepts: the seeded check ids and content version, all passed only when all 12 are done', () => {
    const row = seed.split(/\r?\n/).find((line) => line.includes("'ck-l1'") && line.startsWith('insert into public.lessons'))!;
    expect(row).toContain(`'${KNIGHT_VERSION}'`);
    expect(row).toContain(`'${JSON.stringify(knightTasks.map((t) => t.id))}'`);
    expect(row).toContain("'grid'");
    const done = levelEvidence(all, 7, null);
    expect(done.passed).toBe(true);
    expect(done.checks.map((c) => c.id)).toEqual(knightTasks.map((t) => t.id));
    expect(done.checks[0].label).toEqual({ en: 'Step 1', th: 'ขั้นที่ 1' });
    expect(done.result).toEqual({ error: null });
    expect(levelEvidence({ 'ck-t1': 2 }, 1, null).passed).toBe(false);
  });
  it('keeps stars in its draft and opens on the first unfinished task', () => {
    expect(readDraft(writeDraft({ 'ck-t1': 3, 'ck-t2': 1 }))).toEqual({ 'ck-t1': 3, 'ck-t2': 1 });
    expect(readDraft('')).toEqual({});
    expect(readDraft('{"v":2,"stars":{"ck-t99":3,"ck-t1":7}}')).toEqual({});
    expect(readDraft('{"v":1,"stars":{"ck-t1":3}}')).toEqual({});
    expect(firstOpen({})).toBe(0);
    expect(firstOpen({ 'ck-t1': 3, 'ck-t2': 2 })).toBe(2);
    expect(firstOpen(all)).toBe(11);
  });
  it('locks a task until the one before it is finished', () => {
    const stars = { 'ck-t1': 3 };
    expect(knightTasks.map((_, i) => stopState(stars, i, 0))).toEqual(['now', 'open', ...Array(10).fill('ahead')]);
  });
  it('draws the Thai Camp mission, twelve stops and only the right command in the Pilot tray', () => {
    const props = { slug: 'ck-l1', locale: 'th', initialCode: '', note: '', onNoteChange: vi.fn(), onProgress: vi.fn(), onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() };
    const html = renderToStaticMarkup(createElement(player.Player, props as never));
    expect(html.match(/class="kit-trail-stop"/g)).toHaveLength(12);
    expect(html.match(/class="ck-source"/g)).toHaveLength(1);
    expect(html.match(/data-key="/g)).toHaveLength(1);
    expect(html).not.toContain('kit-move-key');
    expect(html).toContain('data-key="right"');
    expect(html.match(/class="kit-grid-tile"/g)).toHaveLength(7);
    expect(html).toContain('kit-game-pong');
    expect(html).toContain('class="kit-gamezone"');
    expect(html).toContain('class="ck-goal"');
    expect(html).toContain('1/12');
    expect(html).toContain('กดค้าง');
  });
  it('keeps one Pilot tray or one direct dock and the separate chapter result', () => {
    const source = readFileSync(new URL('./grid.tsx', import.meta.url), 'utf8');
    const gridPlayer = source.slice(source.indexOf('function GridPlayer('), source.indexOf('function PlanPlayer('));
    expect(gridPlayer.match(/<MoveDock /g)).toHaveLength(1);
    expect(gridPlayer).toContain('<MoveDock keys={dockKeys} show={board.keys} onTap={play} disabled={state.won} />');
    expect(gridPlayer.match(/<CommandTray /g)).toHaveLength(1);
    expect(gridPlayer).toContain('overlay={chapter ? undefined : winCard}');
    expect(gridPlayer).toContain('{chapter && winCard && <div className="ck-camp-result">{winCard}</div>}');
  });
  it('proves every one of the 12 stages in Level 1 is mechanically solvable via BFS (C3 GZ4)', () => {
    for (const [i, task] of knightTasks.entries()) {
      const board = readBoard(task);
      const shortest = fewestTaps(board);
      expect(shortest, `Stage ${i + 1} (${task.id}) must have a valid solution`).not.toBeNull();
      expect(shortest).toBe(task.fewest);
    }
  });
  it('renders Level 2 (ck-l2) with 12 trail stops, seed bed tile, and Plant button in TH and EN', () => {
    for (const locale of ['en', 'th'] as const) {
      const props = { slug: 'ck-l2', locale, initialCode: '', note: '', onNoteChange: vi.fn(), onProgress: vi.fn(), onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() };
      const html = renderToStaticMarkup(createElement(player.Player, props as never));
      expect(html.match(/class="kit-trail-stop"/g)).toHaveLength(12);
      expect(html.match(/class="ck-source"/g)).toHaveLength(1);
      expect(html.match(/data-key="/g)).toHaveLength(2);
      expect(html).toContain('data-key="right"');
      expect(html).toContain('data-key="plant"');
      expect(html).toMatch(/data-kind="bed"[^>]*data-bed="palm"/);
      expect(html).toContain(locale === 'th' ? 'บทที่ 2 · ชุบชีวิตโอเอซิส' : 'Lesson 2 · Bring the oasis back');
    }
  });
  it('matches Level 4 seed version and check ids to the authored plan', () => {
    const row = seed.split(/\r?\n/).find(line => line.includes("'ck-l4'") && line.startsWith('insert into public.lessons'))!;
    expect(row).toContain(`'${PLAN_VERSION}'`);
    expect(row).toContain(`'${JSON.stringify(planTasks.map(task => task.id))}'`);
    expect(row).toContain("'grid'");
  });
  it('keeps Coding Knight Levels 1 to 5 inside the approved desert world and differentiates cave obstacles', () => {
    const source = readFileSync(new URL('./grid.tsx', import.meta.url), 'utf8');
    expect(source.match(/slug: 'ck-l[1-5]'[\s\S]*?theme: 'desert'/g)).toHaveLength(5);
    expect(source).toContain("'ck-l3': {");
    expect(source).toContain("'ck-l4': {");
    expect(source).toContain("'ck-l5': {");
    expect(source.match(/obstacle: 'cave'/g)).toHaveLength(3);
    expect(source).toContain('<GameZone label={t.board} theme={cfg.theme} obstacle={cfg.obstacle}');
  });
  it('matches Level 5 seed version and check IDs to the guardian tasks', () => {
    const row = seed.split(/\r?\n/).find(line => line.includes("'ck-l5'") && line.startsWith('insert into public.lessons'))!;
    expect(row).toContain(`'${GUARDIAN_VERSION}'`);
    expect(row).toContain(`'${JSON.stringify(guardianTasks.map(task => task.id))}'`);
    expect(row).toContain("'grid'");
  });
  it('requires all twelve Level 5 checks before evidence can pass', () => {
    expect(guardianTasks).toHaveLength(12);
    const partial = levelEvidence(Object.fromEntries(guardianTasks.slice(0, 11).map(task => [task.id, 1])), 12, null, GUARDIAN_VERSION, guardianTasks, 'ck-l5');
    expect(partial.passed).toBe(false);
    const complete = levelEvidence(Object.fromEntries(guardianTasks.map(task => [task.id, 1])), 12, null, GUARDIAN_VERSION, guardianTasks, 'ck-l5');
    expect(complete.passed).toBe(true);
  });
  it('requires all twelve Level 4 checks before evidence can pass', () => {
    expect(planTasks).toHaveLength(12);
    const partial = levelEvidence(Object.fromEntries(planTasks.slice(0, 11).map(task => [task.id, 1])), 12, null, PLAN_VERSION, planTasks, 'ck-l4');
    expect(partial.passed).toBe(false);
    expect(partial.checks.map(check => check.id)).toEqual(planTasks.map(task => task.id));
    const complete = levelEvidence(Object.fromEntries(planTasks.map(task => [task.id, 1])), 12, null, PLAN_VERSION, planTasks, 'ck-l4');
    expect(complete.passed).toBe(true);
  });
  it('renders Level 4 with a program strip and crate push control', () => {
    const props = { slug: 'ck-l4', locale: 'en', initialCode: '', note: '', onNoteChange: vi.fn(), onProgress: vi.fn(), onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() };
    const html = renderToStaticMarkup(createElement(player.Player, props as never));
    expect(html).toContain('class="ck-track"');
    expect(html.match(/class="kit-trail-stop"/g)).toHaveLength(12);
    expect(html).toContain('aria-label="Play from start"');
    expect(html).toContain('data-key="push"');
    expect(html).toContain('Plan then go');
    expect(html).toContain('Queue three steps to the gate');
    expect(html).toContain('Fewest: 3');
  });
  it('keeps the Level 5 Thai Space hint aligned with the shared program key mapping', () => {
    for (const locale of ['en', 'th'] as const) {
      const props = { slug: 'ck-l5', locale, initialCode: '', onProgress: vi.fn() };
      const html = renderToStaticMarkup(createElement(player.Player, props as never));
      expect(html).toContain(locale === 'en' ? 'Space = Sword' : 'Space = ดาบ');
    }
  });
  it('renders L4 and L5 without persistence through the kit demo player in TH and EN', () => {
    for (const slug of ['ck-l4', 'ck-l5'] as const) {
      for (const locale of ['en', 'th'] as const) {
        const props = { slug, locale, initialCode: '', note: '', onNoteChange: vi.fn(), onProgress: vi.fn(), onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() };
        const html = renderToStaticMarkup(createElement(player.Player, props as never));
        expect(html).toContain(slug === 'ck-l4' ? (locale === 'en' ? 'Lesson 4 · Plan then go' : 'บทที่ 4 · วางแผนแล้วลุย') : (locale === 'en' ? 'Lesson 5 · Stone guardians' : 'บทที่ 5 · ผู้พิทักษ์หิน'));
        expect(html).toContain(slug === 'ck-l4' ? 'class="ck-track"' : 'class="kit-program"');
        expect(html).toContain('class="kit-gamezone"');
        expect(html).toContain('data-world="desert"');
        expect(html).toContain('data-obstacle="cave"');
      }
    }
  });
  it('renders Level 5 with a program strip, sword button, and guardian tiles in TH and EN', () => {
    for (const locale of ['en', 'th'] as const) {
      const props = { slug: 'ck-l5', locale, initialCode: '', note: '', onNoteChange: vi.fn(), onProgress: vi.fn(), onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() };
      const html = renderToStaticMarkup(createElement(player.Player, props as never));
      expect(html.match(/class="kit-trail-stop"/g)).toHaveLength(12);
      expect(html).toContain('data-key="sword"');
      expect(html).toContain('data-kind="guardian"');
      expect(html).toContain(locale === 'th' ? 'ผู้พิทักษ์หิน' : 'Stone guardians');
    }
  });
  it('renders Level 3 (ck-l3) with 11 stops, a crab and the Torch button, in TH and EN', () => {
    expect(player.find('ck-l3')?.title.th).toMatch(/ถ้ำปู/);
    for (const locale of ['en', 'th'] as const) {
      const props = { slug: 'ck-l3', locale, initialCode: '', note: '', onNoteChange: vi.fn(), onProgress: vi.fn(), onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() };
      const html = renderToStaticMarkup(createElement(player.Player, props as never));
      expect(html.match(/class="kit-trail-stop"/g)).toHaveLength(11);
      expect(html).toContain('data-key="torch"');
      expect(html).toContain('data-kind="crab"');
      expect(html).toContain(locale === 'th' ? 'บทที่ 3 · ถ้ำปู' : 'Lesson 3 · The crab cave');
    }
  });
  it('records Level 3 evidence matching the seeded ck-l3 row', () => {
    const row = seed.split(/\r?\n/).find((line) => line.includes("'ck-l3'") && line.startsWith('insert into public.lessons'))!;
    expect(row).toContain(`'${CAVE_VERSION}'`);
    expect(row).toContain(`'${JSON.stringify(caveTasks.map((t) => t.id))}'`);
    const done = levelEvidence(Object.fromEntries(caveTasks.map((t) => [t.id, 3])), 3, null, CAVE_VERSION, caveTasks, 'ck-l3');
    expect(done.passed).toBe(true);
    expect(done.lessonId).toBe('ck-l3');
  });
  it('records Level 2 evidence with OASIS_VERSION and all 12 ck2-t* check ids matching the seed', () => {
    const row = seed.split(/\r?\n/).find((line) => line.includes("'ck-l2'") && line.startsWith('insert into public.lessons'))!;
    expect(row).toContain(`'${OASIS_VERSION}'`);
    expect(row).toContain(`'${JSON.stringify(oasisTasks.map((t) => t.id))}'`);
    expect(row).toContain("'grid'");
    const allOasis = Object.fromEntries(oasisTasks.map((t) => [t.id, 3]));
    const done = levelEvidence(allOasis, 4, null, OASIS_VERSION, oasisTasks, 'ck-l2');
    expect(done.passed).toBe(true);
    expect(done.lessonId).toBe('ck-l2');
    expect(done.contentVersion).toBe(OASIS_VERSION);
    expect(done.checks.map((c) => c.id)).toEqual(oasisTasks.map((t) => t.id));
  });
});
