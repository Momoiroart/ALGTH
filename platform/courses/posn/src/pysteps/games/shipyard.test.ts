import { describe, expect, it } from 'vitest';
import { playRight, playStart } from '@algorithmics/ui';
import type { PlayRound } from '@algorithmics/ui';
import { shipyardCopy, shipyardGames, shipyardRounds } from './shipyard.ts';
import type { ShipyardGame } from './shipyard.ts';
import { hkicoIsland } from '../islands-hkico.ts';

const lessonOf: Record<ShipyardGame, string> = {
  belt: 'hkico-py4-l4',
  nested: 'hkico-py4-l5',
  funExam: 'hkico-py4-final',
  blueprints: 'hkico-py5-l1',
  fleet: 'hkico-py5-l2',
};
const programs = (lesson: string) => import(`../${lesson}.programs.json`).then((m) => m.default as Record<string, { code: string }>);
const squash = (text: string) => text.replace(/\s+/g, '');
const text = (node: unknown) => (typeof node === 'string' ? node : '');

describe('the shipyard and function games (HKICO Python module 4 final and module 5)', () => {
  it('gives each of the 5 lessons its own game, and no two lessons the same one', () => {
    for (const game of shipyardGames) expect(hkicoIsland(lessonOf[game])?.play, game).toBe(game);
    expect(new Set(Object.values(lessonOf)).size).toBe(shipyardGames.length);
  });

  for (const game of shipyardGames) {
    describe(game, () => {
      it('has three rounds in TH and EN with the same shape and answers', () => {
        const en = shipyardRounds(game, 'en', true); const th = shipyardRounds(game, 'th', true);
        expect(en).toHaveLength(3);
        expect(th.map((r) => [r.id, r.mode, r.answer, r.tiles.map((t) => t.id)])).toEqual(en.map((r) => [r.id, r.mode, r.answer, r.tiles.map((t) => t.id)]));
        for (const [a, b] of en.map((r, i) => [r, th[i]] as const)) {
          for (const key of ['ask', 'right', 'wrong'] as const) expect(text(b[key]), `${game} ${a.id} ${key}`).not.toBe(text(a[key]));
        }
      });

      it('has an answer the board can make, and the start is not already the answer', () => {
        for (const round of shipyardRounds(game, 'en', true)) {
          const ids = new Set(round.tiles.map((t) => t.id));
          if (round.mode === 'sort') expect(round.answer.every((bin) => round.bins?.some((b) => b.id === bin))).toBe(true);
          else expect(round.answer.every((id) => ids.has(id)), round.id).toBe(true);
          expect(playRight(round, playStart(round)), round.id).toBe(false);
          expect(playRight(round, [...round.answer]), round.id).toBe(true);
        }
      });

      it('keeps the exam round locked until the Challenge is right or shown, and only that round', () => {
        const closed = shipyardRounds(game, 'en', false);
        expect(closed.map((r) => !!r.locked)).toEqual([false, false, true]);
        expect(text(closed[2].lockLine)).toMatch(/real exam|ข้อสอบจริง/);
        expect(shipyardRounds(game, 'th', true).every((r) => !r.locked)).toBe(true);
      });

      it('plays its own values in rounds 1-2: nothing from a lesson step', async () => {
        const steps = Object.entries(await programs(lessonOf[game])).filter(([id]) => !id.startsWith('challenge')).map(([, p]) => squash(p.code));
        const keywords = new Set(['continue', 'break', 'return', 'def', 'print', 'lambda', 'class']);
        for (const round of shipyardRounds(game, 'en', true).slice(0, 2)) {
          const bits = [...text(round.scene).split(/\s{3,}/), ...round.tiles.map((t) => text(t.label))].map(squash).filter((bit) => bit.length >= 6 && !keywords.has(bit));
          for (const bit of bits) for (const code of steps) expect(code.includes(bit), `${round.id}: ${bit}`).toBe(false);
        }
      });

      it('takes round 3 from the lesson\'s own HKICO challenge', async () => {
        const exam = squash((await programs(lessonOf[game])).challenge.code);
        const marker = game === 'belt' ? ['x%3==0']
          : game === 'nested' ? ['func(a/2)']
          : game === 'funExam' ? ['recur(5)']
          : game === 'blueprints' ? ['setattr']
          : ['self.Change(self.variable)'.replace(/\s+/g, '')];
        for (const bit of marker) expect(exam, bit).toContain(bit);
      });

      it('names the game and its button in both languages', () => {
        const en = shipyardCopy(game, 'en'); const th = shipyardCopy(game, 'th');
        expect(en.title).not.toBe(th.title);
        expect(en.go).not.toBe(th.go);
        expect(th.roundOf(1, 3)).toBe('รอบที่ 1 จาก 3');
      });
    });
  }
});

describe('the shipyard game answers match Python', () => {
  const round = (game: ShipyardGame, i: number): PlayRound => shipyardRounds(game, 'en', true)[i];

  it('Conveyor belt: map, filter and boolean set sum match CPython', () => {
    expect(round('belt', 0).answer).toEqual(['a']); // [6, 15]
    expect(round('belt', 1).answer).toEqual(['a']); // [10, 12]
    expect(round('belt', 2).answer).toEqual(['a']); // 1
  });

  it('Nested boxes: recursive sum and Collatz match CPython', () => {
    expect(round('nested', 0).answer).toEqual(['a']); // 6
    expect(round('nested', 1).answer).toEqual(['a']); // 5
    expect(round('nested', 2).answer).toEqual(['a']); // 1
  });

  it('Function exam: default lambda and recursive countdown match CPython', () => {
    expect(round('funExam', 0).answer).toEqual(['a']); // 16
    expect(round('funExam', 1).answer).toEqual(['a']); // 10
    expect(round('funExam', 2).answer).toEqual(['a']); // 0
  });

  it('Boat blueprints: class initialization and getattr/setattr match CPython', () => {
    expect(round('blueprints', 0).answer).toEqual(['a']); // Swift
    expect(round('blueprints', 1).answer).toEqual(['a']); // 5 False
    expect(round('blueprints', 2).answer).toEqual(['a']); // 7
  });

  it('Fleet roster: method call, object loops and local param rebind match CPython', () => {
    expect(round('fleet', 0).answer).toEqual(['a']); // 1
    expect(round('fleet', 1).answer).toEqual(['a']); // 6
    expect(round('fleet', 2).answer).toEqual(['a']); // Old
  });
});
