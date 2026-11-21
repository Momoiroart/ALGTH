import { describe, expect, it } from 'vitest';
import { playRight, playStart } from '@algorithmics/ui';
import type { PlayRound } from '@algorithmics/ui';
import { yardCopy, yardGames, yardRounds } from './yard.ts';
import type { YardGame } from './yard.ts';
import { hkicoIsland } from '../islands-hkico.ts';

const lessonOf: Record<YardGame, string> = {
  special: 'hkico-py5-l4',
  ferry: 'hkico-py5-l5',
  yardExam: 'hkico-py5-final',
};
const programs = (lesson: string) => import(`../${lesson}.programs.json`).then((m) => m.default as Record<string, { code: string }>);
const squash = (text: string) => text.replace(/\s+/g, '');
const text = (node: unknown) => (typeof node === 'string' ? node : '');

describe('the sand-boat yard games (HKICO Python module 5)', () => {
  it('gives each of the 3 lessons its own game, and no two lessons the same one', () => {
    for (const game of yardGames) expect(hkicoIsland(lessonOf[game])?.play, game).toBe(game);
    expect(new Set(Object.values(lessonOf)).size).toBe(yardGames.length);
  });

  for (const game of yardGames) {
    describe(game, () => {
      it('has three rounds in TH and EN with the same shape and answers', () => {
        const en = yardRounds(game, 'en', true); const th = yardRounds(game, 'th', true);
        expect(en).toHaveLength(3);
        expect(th.map((r) => [r.id, r.mode, r.answer, r.tiles.map((t) => t.id)])).toEqual(en.map((r) => [r.id, r.mode, r.answer, r.tiles.map((t) => t.id)]));
        for (const [a, b] of en.map((r, i) => [r, th[i]] as const)) {
          for (const key of ['ask', 'right', 'wrong'] as const) expect(text(b[key]), `${game} ${a.id} ${key}`).not.toBe(text(a[key]));
        }
      });

      it('has an answer the board can make, and the start is not already the answer', () => {
        for (const round of yardRounds(game, 'en', true)) {
          const ids = new Set(round.tiles.map((t) => t.id));
          if (round.mode === 'sort') expect(round.answer.every((bin) => round.bins?.some((b) => b.id === bin))).toBe(true);
          else expect(round.answer.every((id) => ids.has(id)), round.id).toBe(true);
          expect(playRight(round, playStart(round)), round.id).toBe(false);
          expect(playRight(round, [...round.answer]), round.id).toBe(true);
        }
      });

      it('keeps the exam round locked until the Challenge is right or shown, and only that round', () => {
        const closed = yardRounds(game, 'en', false);
        expect(closed.map((r) => !!r.locked)).toEqual([false, false, true]);
        expect(text(closed[2].lockLine)).toMatch(/real exam|ข้อสอบจริง/);
        expect(yardRounds(game, 'th', true).every((r) => !r.locked)).toBe(true);
      });

      it('plays its own values in rounds 1-2: nothing from a lesson step', async () => {
        const steps = Object.entries(await programs(lessonOf[game])).filter(([id]) => !id.startsWith('challenge')).map(([, p]) => squash(p.code));
        const keywords = new Set(['continue', 'break', 'return', 'def', 'print', 'class', 'pass', 'def__str__(self):', 'def__eq__(self,other):']);
        for (const round of yardRounds(game, 'en', true).slice(0, 2)) {
          const bits = [...text(round.scene).split(/\s{3,}/), ...round.tiles.map((t) => text(t.label))].map(squash).filter((bit) => bit.length >= 6 && !keywords.has(bit));
          for (const bit of bits) for (const code of steps) expect(code.includes(bit), `${round.id}: ${bit}`).toBe(false);
        }
      });

      it('takes round 3 from the lesson\'s own HKICO challenge', async () => {
        const exam = squash((await programs(lessonOf[game])).challenge.code);
        const marker = game === 'special' ? ['print(v1+v2)']
          : game === 'ferry' ? ['A.__init__(self,3)']
          : ['self.__i=1'];
        for (const bit of marker) expect(exam, bit).toContain(bit);
      });

      it('names the game and its button in both languages', () => {
        const en = yardCopy(game, 'en'); const th = yardCopy(game, 'th');
        expect(en.title).not.toBe(th.title);
        expect(en.go).not.toBe(th.go);
        expect(th.roundOf(1, 3)).toBe('รอบที่ 1 จาก 3');
      });
    });
  }
});

describe('the sand-boat yard game answers match Python', () => {
  const round = (game: YardGame, i: number): PlayRound => yardRounds(game, 'en', true)[i];

  it('Name plates and parts: __str__, __eq__ and __add__ match CPython', () => {
    expect(round('special', 0).answer).toEqual(['a']); // 'Tag: Cargo'
    expect(round('special', 1).answer).toEqual(['a']); // 'True False'
    expect(round('special', 2).answer).toEqual(['a']); // 'Hello (7, 8)'
  });

  it('Passenger boats: inheritance and method override match CPython', () => {
    expect(round('ferry', 0).answer).toEqual(['a']); // 'ding'
    expect(round('ferry', 1).answer).toEqual(['a']); // 'honk'
    expect(round('ferry', 2).answer).toEqual(['a']); // '3 1'
  });

  it('Sand-boat yard exam: isinstance, class attributes and name mangling match CPython', () => {
    expect(round('yardExam', 0).answer).toEqual(['a']); // 'True True'
    expect(round('yardExam', 1).answer).toEqual(['a']); // '50 100'
    expect(round('yardExam', 2).answer).toEqual(['a']); // '1 7'
  });
});
