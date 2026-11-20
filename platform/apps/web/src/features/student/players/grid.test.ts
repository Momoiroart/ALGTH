import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { firstOpen, levelEvidence, player, readDraft, stopState, writeDraft } from './grid';
import { KNIGHT_VERSION, knightTasks } from './knight/tasks';
import { players } from '../players';

const seed = readFileSync(new URL('../../../../../../supabase/seed/20_learning.sql', import.meta.url), 'utf8');
const all = Object.fromEntries(knightTasks.map((t) => [t.id, 3]));

describe('the Coding Knight grid player', () => {
  it('is the player for lessons of kind grid, and ships the seeded lesson ck-l1', () => {
    expect(Object.keys(players)).toContain('grid');
    expect(player.find('ck-l1')?.title.th).toMatch(/อัศวินนักโค้ด/);
    expect(player.find('nope')).toBeUndefined();
  });
  it('records evidence the server accepts: the seeded check ids and content version, all passed only when all 7 are done', () => {
    const row = seed.split(/\r?\n/).find((line) => line.includes("'ck-l1'") && line.startsWith('insert into public.lessons'))!;
    expect(row).toContain(`'${KNIGHT_VERSION}'`);
    expect(row).toContain(`'${JSON.stringify(knightTasks.map((t) => t.id))}'`);
    expect(row).toContain("'grid'");
    const done = levelEvidence(all, 7, null);
    expect(done.passed).toBe(true);
    expect(done.checks.map((c) => c.id)).toEqual(knightTasks.map((t) => t.id));
    expect(done.result).toEqual({ error: null });
    expect(levelEvidence({ 'ck-t1': 2 }, 1, null).passed).toBe(false);
  });
  it('keeps stars in its draft and opens on the first unfinished task', () => {
    expect(readDraft(writeDraft({ 'ck-t1': 3, 'ck-t2': 1 }))).toEqual({ 'ck-t1': 3, 'ck-t2': 1 });
    expect(readDraft('')).toEqual({});
    expect(readDraft('{"v":1,"stars":{"ck-t9":3,"ck-t1":7}}')).toEqual({});
    expect(firstOpen({})).toBe(0);
    expect(firstOpen({ 'ck-t1': 3, 'ck-t2': 2 })).toBe(2);
    expect(firstOpen(all)).toBe(6);
  });
  it('locks a task until the one before it is finished', () => {
    const stars = { 'ck-t1': 3 };
    expect(knightTasks.map((_, i) => stopState(stars, i, 0))).toEqual(['now', 'open', 'ahead', 'ahead', 'ahead', 'ahead', 'ahead']);
  });
  it('draws the trail, the board with Pong, the 5 buttons and the five task parts in Thai', () => {
    const props = { slug: 'ck-l1', locale: 'th', initialCode: '', note: '', onNoteChange: vi.fn(), onProgress: vi.fn(), onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() };
    const html = renderToStaticMarkup(createElement(player.Player, props as never));
    expect(html.match(/class="kit-trail-stop"/g)).toHaveLength(7);
    expect(html.match(/class="kit-move-key"/g)).toHaveLength(5);
    expect(html.match(/class="kit-grid-tile"/g)).toHaveLength(16);
    expect(html).toContain('kit-game-pong');
    for (const part of ['สิ่งที่ต้องทำ', 'สิ่งที่มีให้', 'เสร็จเมื่อ', 'ตรวจ', 'สิ่งที่จะได้เรียนรู้']) expect(html).toContain(part);
    expect(html).toContain('ภารกิจที่ 1 จาก 7');
  });
});
