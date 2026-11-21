import { describe, expect, it } from 'vitest';
import { playRight, playStart } from '@algorithmics/ui';
import type { PlayRound } from '@algorithmics/ui';
import { workshopCopy, workshopGames, workshopRounds } from './workshop.ts';
import type { WorkshopGame } from './workshop.ts';
import { hkicoIsland } from '../islands-hkico.ts';

const lessonOf: Record<WorkshopGame, string> = {
  tower: 'hkico-py3-l5',
  loopExam: 'hkico-py3-final',
  recipes: 'hkico-py4-l1',
  knobs: 'hkico-py4-l2',
  drawers: 'hkico-py4-l3',
};
const programs = (lesson: string) => import(`../${lesson}.programs.json`).then((m) => m.default as Record<string, { code: string }>);
const squash = (text: string) => text.replace(/\s+/g, '');
const text = (node: unknown) => (typeof node === 'string' ? node : '');

describe('the workshop and loop games (HKICO Python module 3 final and module 4)', () => {
  it('gives each of the 5 lessons its own game, and no two lessons the same one', () => {
    for (const game of workshopGames) expect(hkicoIsland(lessonOf[game])?.play, game).toBe(game);
    expect(new Set(Object.values(lessonOf)).size).toBe(workshopGames.length);
  });

  for (const game of workshopGames) {
    describe(game, () => {
      it('has three rounds in TH and EN with the same shape and answers', () => {
        const en = workshopRounds(game, 'en', true); const th = workshopRounds(game, 'th', true);
        expect(en).toHaveLength(3);
        expect(th.map((r) => [r.id, r.mode, r.answer, r.tiles.map((t) => t.id)])).toEqual(en.map((r) => [r.id, r.mode, r.answer, r.tiles.map((t) => t.id)]));
        for (const [a, b] of en.map((r, i) => [r, th[i]] as const)) {
          for (const key of ['ask', 'right', 'wrong'] as const) expect(text(b[key]), `${game} ${a.id} ${key}`).not.toBe(text(a[key]));
        }
      });

      it('has an answer the board can make, and the start is not already the answer', () => {
        for (const round of workshopRounds(game, 'en', true)) {
          const ids = new Set(round.tiles.map((t) => t.id));
          if (round.mode === 'sort') expect(round.answer.every((bin) => round.bins?.some((b) => b.id === bin))).toBe(true);
          else expect(round.answer.every((id) => ids.has(id)), round.id).toBe(true);
          expect(playRight(round, playStart(round)), round.id).toBe(false);
          expect(playRight(round, [...round.answer]), round.id).toBe(true);
        }
      });

      it('keeps the exam round locked until the Challenge is right or shown, and only that round', () => {
        const closed = workshopRounds(game, 'en', false);
        expect(closed.map((r) => !!r.locked)).toEqual([false, false, true]);
        expect(text(closed[2].lockLine)).toMatch(/real exam|ข้อสอบจริง/);
        expect(workshopRounds(game, 'th', true).every((r) => !r.locked)).toBe(true);
      });

      it('plays its own values in rounds 1-2: nothing from a lesson step', async () => {
        const steps = Object.entries(await programs(lessonOf[game])).filter(([id]) => !id.startsWith('challenge')).map(([, p]) => squash(p.code));
        const keywords = new Set(['continue', 'break', 'return', 'def', 'print']);
        for (const round of workshopRounds(game, 'en', true).slice(0, 2)) {
          const bits = [...text(round.scene).split(/\s{3,}/), ...round.tiles.map((t) => text(t.label))].map(squash).filter((bit) => bit.length >= 6 && !keywords.has(bit));
          for (const bit of bits) for (const code of steps) expect(code.includes(bit), `${round.id}: ${bit}`).toBe(false);
        }
      });

      it('takes round 3 from the lesson\'s own HKICO challenge', async () => {
        const exam = squash((await programs(lessonOf[game])).challenge.code);
        const marker = game === 'tower' ? ['Chair', 'Table']
          : game === 'loopExam' ? ['short("talking")']
          : game === 'recipes' ? ['outerFun']
          : game === 'knobs' ? ['returna+5,b+5'.replace(/\s+/g, '')]
          : ['x=x+1'.replace(/\s+/g, '')];
        for (const bit of marker) expect(exam, bit).toContain(bit);
      });

      it('names the game and its button in both languages', () => {
        const en = workshopCopy(game, 'en'); const th = workshopCopy(game, 'th');
        expect(en.title).not.toBe(th.title);
        expect(en.go).not.toBe(th.go);
        expect(th.roundOf(1, 3)).toBe('รอบที่ 1 จาก 3');
      });
    });
  }
});

describe('the workshop game answers match Python', () => {
  const round = (game: WorkshopGame, i: number): PlayRound => workshopRounds(game, 'en', true)[i];

  it('Stone tower: nested loops match CPython', () => {
    expect(round('tower', 0).answer).toEqual(['a']); // 11 21 12 22
    expect(round('tower', 1).answer).toEqual(['a']); // 0 0 1 0
    expect(round('tower', 2).answer).toEqual(['a']); // 10 Chair, 10 Table, 20 Chair, 20 Table
  });

  it('Loop exam: comprehensions and early breaks match CPython', () => {
    expect(round('loopExam', 0).answer).toEqual(['a']); // 4
    expect(round('loopExam', 1).answer).toEqual(['a']); // 4
    expect(round('loopExam', 2).answer).toEqual(['a']); // tlk
  });

  it('Machine recipes: return values vs None match CPython', () => {
    expect(round('recipes', 0).answer).toEqual(['a']); // 9
    expect(round('recipes', 1).answer).toEqual(['a']); // None
    expect(round('recipes', 2).answer).toEqual(['a']); // 15
  });

  it('Machine dials: default arguments and tuple return match CPython', () => {
    expect(round('knobs', 0).answer).toEqual(['a']); // 2 True
    expect(round('knobs', 1).answer).toEqual(['a']); // (10, 4)
    expect(round('knobs', 2).answer).toEqual(['a']); // (8, 7)
  });

  it('Workshop drawers: variable scope and UnboundLocalError match CPython', () => {
    expect(round('drawers', 0).answer).toEqual(['a']); // 99 10
    expect(round('drawers', 1).answer).toEqual(['a']); // ['cog', 'gear']
    expect(round('drawers', 2).answer).toEqual(['a']); // UnboundLocalError
  });
});
