import { describe, expect, it } from 'vitest';
import { playRight, playStart } from '@algorithmics/ui';
import type { PlayRound } from '@algorithmics/ui';
import { oasisCopy, oasisGames, oasisRounds } from './oasis.ts';
import type { OasisGame } from './oasis.ts';
import { hkicoIsland } from '../islands-hkico.ts';

const lessonOf: Record<OasisGame, string> = {
  tentExam: 'hkico-py2-final',
  range: 'hkico-py3-l1',
  tally: 'hkico-py3-l2',
  signals: 'hkico-py3-l3',
  dawn: 'hkico-py3-l4',
};
const programs = (lesson: string) => import(`../${lesson}.programs.json`).then((m) => m.default as Record<string, { code: string }>);
const squash = (text: string) => text.replace(/\s+/g, '');
const text = (node: unknown) => (typeof node === 'string' ? node : '');

describe('the oasis games (HKICO Python module 2 final and module 3)', () => {
  it('gives each of the 5 lessons its own game, and no two lessons the same one', () => {
    for (const game of oasisGames) expect(hkicoIsland(lessonOf[game])?.play, game).toBe(game);
    expect(new Set(Object.values(lessonOf)).size).toBe(oasisGames.length);
  });

  for (const game of oasisGames) {
    describe(game, () => {
      it('has three rounds in TH and EN with the same shape and answers', () => {
        const en = oasisRounds(game, 'en', true); const th = oasisRounds(game, 'th', true);
        expect(en).toHaveLength(3);
        expect(th.map((r) => [r.id, r.mode, r.answer, r.tiles.map((t) => t.id)])).toEqual(en.map((r) => [r.id, r.mode, r.answer, r.tiles.map((t) => t.id)]));
        for (const [a, b] of en.map((r, i) => [r, th[i]] as const)) {
          for (const key of ['ask', 'right', 'wrong'] as const) expect(text(b[key]), `${game} ${a.id} ${key}`).not.toBe(text(a[key]));
        }
      });

      it('has an answer the board can make, and the start is not already the answer', () => {
        for (const round of oasisRounds(game, 'en', true)) {
          const ids = new Set(round.tiles.map((t) => t.id));
          if (round.mode === 'sort') expect(round.answer.every((bin) => round.bins?.some((b) => b.id === bin))).toBe(true);
          else expect(round.answer.every((id) => ids.has(id)), round.id).toBe(true);
          expect(playRight(round, playStart(round)), round.id).toBe(false);
          expect(playRight(round, [...round.answer]), round.id).toBe(true);
        }
      });

      it('keeps the exam round locked until the Challenge is right or shown, and only that round', () => {
        const closed = oasisRounds(game, 'en', false);
        expect(closed.map((r) => !!r.locked)).toEqual([false, false, true]);
        expect(text(closed[2].lockLine)).toMatch(/real exam|ข้อสอบจริง/);
        expect(oasisRounds(game, 'th', true).every((r) => !r.locked)).toBe(true);
      });

      it('plays its own values in rounds 1-2: nothing from a lesson step', async () => {
        const steps = Object.entries(await programs(lessonOf[game])).filter(([id]) => !id.startsWith('challenge')).map(([, p]) => squash(p.code));
        const keywords = new Set(['continue', 'break', 'return', 'breakelse:']);
        for (const round of oasisRounds(game, 'en', true).slice(0, 2)) {
          const bits = [...text(round.scene).split(/\s{3,}/), ...round.tiles.map((t) => text(t.label))].map(squash).filter((bit) => bit.length >= 6 && !keywords.has(bit));
          for (const bit of bits) for (const code of steps) expect(code.includes(bit), `${round.id}: ${bit}`).toBe(false);
        }
      });

      it('takes round 3 from the lesson\'s own HKICO challenge', async () => {
        const exam = squash((await programs(lessonOf[game])).challenge.code);
        const marker = game === 'tentExam' ? ['result.extend']
          : game === 'range' ? ['range(0.5,5.5,0.5)']
          : game === 'tally' ? ['for a, index in enumerate([4, 3, 2, 1]):'.replace(/\s+/g, '')]
          : game === 'signals' ? ['short("talking")']
          : ['if i == 3:'.replace(/\s+/g, '')];
        for (const bit of marker) expect(exam, bit).toContain(bit);
      });

      it('names the game and its button in both languages', () => {
        const en = oasisCopy(game, 'en'); const th = oasisCopy(game, 'th');
        expect(en.title).not.toBe(th.title);
        expect(en.go).not.toBe(th.go);
        expect(th.roundOf(1, 3)).toBe('รอบที่ 1 จาก 3');
      });
    });
  }
});

describe('the oasis game answers match Python', () => {
  const round = (game: OasisGame, i: number): PlayRound => oasisRounds(game, 'en', true)[i];

  it('Supply tent exam: collections and set operations match CPython', () => {
    expect(round('tentExam', 0).answer).toEqual(['a']); // len 2 1 1
    expect(round('tentExam', 1).answer).toEqual(['a']); // [10, 30]
    expect(round('tentExam', 2).answer).toEqual(['a']); // [1, 3, 5, 7, 8]
  });

  it('Range lanterns: range start, stop, step and float TypeError match CPython', () => {
    expect(round('range', 0).answer).toEqual(['1', '3', '5', '7']);
    expect(round('range', 1).answer).toEqual(['7', '5', '3']);
    expect(round('range', 2).answer).toEqual(['a']); // TypeError
  });

  it('Watchkeeper tally: while loop end value and enumerate trap match CPython', () => {
    expect(round('tally', 0).answer).toEqual(['a']); // 4
    expect(round('tally', 1).answer).toEqual(['a']); // 1 dog
    expect(round('tally', 2).answer).toEqual(['a']); // sum += index = 6
  });

  it('Caravan signals: break and continue match CPython', () => {
    expect(round('signals', 0).answer).toEqual(['2']);
    expect(round('signals', 1).answer).toEqual(['1', '3']);
    expect(round('signals', 2).answer).toEqual(['a']); // "tlk"
  });

  it('Dawn report: loop with else behavior matches CPython', () => {
    expect(round('dawn', 0).answer).toEqual(['a']); // '0 1 ok'
    expect(round('dawn', 1).answer).toEqual(['a']); // nothing
    expect(round('dawn', 2).answer).toEqual(['a']); // '0, 1, 2, '
  });
});
