import { describe, expect, it } from 'vitest';
import { playRight, playStart } from '@algorithmics/ui';
import type { PlayRound } from '@algorithmics/ui';
import { tentCopy, tentGames, tentRounds } from './tent.ts';
import type { TentGame } from './tent.ts';
import { hkicoIsland } from '../islands-hkico.ts';

const lessonOf: Record<TentGame, string> = {
  desk: 'hkico-py1-final',
  crates: 'hkico-py2-l1',
  sorter: 'hkico-py2-l2',
  bundles: 'hkico-py2-l3',
  shelf: 'hkico-py2-l4',
};
const programs = (lesson: string) => import(`../${lesson}.programs.json`).then((m) => m.default as Record<string, { code: string }>);
const squash = (text: string) => text.replace(/\s+/g, '');
const text = (node: unknown) => (typeof node === 'string' ? node : '');

describe('the supply tent games (HKICO Python module 1 final and module 2)', () => {
  it('gives each of the 5 lessons its own game, and no two lessons the same one', () => {
    for (const game of tentGames) expect(hkicoIsland(lessonOf[game])?.play, game).toBe(game);
    expect(new Set(Object.values(lessonOf)).size).toBe(tentGames.length);
  });

  for (const game of tentGames) {
    describe(game, () => {
      it('has three rounds in TH and EN with the same shape and answers', () => {
        const en = tentRounds(game, 'en', true); const th = tentRounds(game, 'th', true);
        expect(en).toHaveLength(3);
        expect(th.map((r) => [r.id, r.mode, r.answer, r.tiles.map((t) => t.id)])).toEqual(en.map((r) => [r.id, r.mode, r.answer, r.tiles.map((t) => t.id)]));
        for (const [a, b] of en.map((r, i) => [r, th[i]] as const)) {
          for (const key of ['ask', 'right', 'wrong'] as const) expect(text(b[key]), `${game} ${a.id} ${key}`).not.toBe(text(a[key]));
        }
      });

      it('has an answer the board can make, and the start is not already the answer', () => {
        for (const round of tentRounds(game, 'en', true)) {
          const ids = new Set(round.tiles.map((t) => t.id));
          if (round.mode === 'sort') expect(round.answer.every((bin) => round.bins?.some((b) => b.id === bin))).toBe(true);
          else expect(round.answer.every((id) => ids.has(id)), round.id).toBe(true);
          expect(playRight(round, playStart(round)), round.id).toBe(false);
          expect(playRight(round, [...round.answer]), round.id).toBe(true);
        }
      });

      it('keeps the exam round locked until the Challenge is right or shown, and only that round', () => {
        const closed = tentRounds(game, 'en', false);
        expect(closed.map((r) => !!r.locked)).toEqual([false, false, true]);
        expect(text(closed[2].lockLine)).toMatch(/real exam|ข้อสอบจริง/);
        expect(tentRounds(game, 'th', true).every((r) => !r.locked)).toBe(true);
      });

      it('plays its own values in rounds 1-2: nothing from a lesson step', async () => {
        const steps = Object.entries(await programs(lessonOf[game])).filter(([id]) => !id.startsWith('challenge')).map(([, p]) => squash(p.code));
        for (const round of tentRounds(game, 'en', true).slice(0, 2)) {
          const bits = [...text(round.scene).split(/\s{3,}/), ...round.tiles.map((t) => text(t.label))].map(squash).filter((bit) => bit.length >= 6);
          for (const bit of bits) for (const code of steps) expect(code.includes(bit), `${round.id}: ${bit}`).toBe(false);
        }
      });

      it('takes round 3 from the lesson\'s own HKICO challenge', async () => {
        const exam = squash((await programs(lessonOf[game])).challenge.code);
        const marker = game === 'crates' ? ['sampleList.append(2,"Scott")']
          : game === 'sorter' ? ['list1[0]=4']
          : game === 'bundles' ? ["z.add('san')"]
          : game === 'shelf' ? ['sorted(a)']
          : ['"Hello".lower().capitalize()'];
        for (const bit of marker) expect(exam, bit).toContain(bit);
      });

      it('names the game and its button in both languages', () => {
        const en = tentCopy(game, 'en'); const th = tentCopy(game, 'th');
        expect(en.title).not.toBe(th.title);
        expect(en.go).not.toBe(th.go);
        expect(th.roundOf(1, 3)).toBe('รอบที่ 1 จาก 3');
      });
    });
  }
});

describe('the supply tent game answers match Python', () => {
  const round = (game: TentGame, i: number): PlayRound => tentRounds(game, 'en', true)[i];

  it('Exam desk: operators and string slicing/methods match CPython', () => {
    expect(round('desk', 0).answer).toEqual(['a']); // 11 // 3 = 3, 11 % 3 = 2, 2 ** 3 = 8
    expect(round('desk', 1).answer).toEqual(['a']); // "PyNative"[2:5] = "Nat"
    expect(round('desk', 2).answer).toEqual(['a']); // "Hello".lower().capitalize() = "Hello"
  });

  it('Crate loader: indexing and list mutation match CPython', () => {
    expect(round('crates', 0).answer).toEqual(['a']); // c[1]=20, c[-1]=40, len(c)=4
    expect(round('crates', 1).answer).toEqual(['box', 'net', 'oar']);
    expect(round('crates', 2).answer).toEqual(['a']); // TypeError
  });

  it('Crate sorter: sort vs sorted and aliasing match CPython', () => {
    expect(round('sorter', 0).answer).toEqual(['inplace', 'newlist', 'inplace']);
    expect(round('sorter', 1).answer).toEqual(['a']); // [5, 2, 9]
    expect(round('sorter', 2).answer).toEqual(['a']); // [4, 3]
  });

  it('Bundles and badges: tuples and sets match CPython', () => {
    expect(round('bundles', 0).answer).toEqual(['tuple', 'set', 'set', 'tuple']);
    expect(round('bundles', 1).answer).toEqual(['a']); // 6 (2, 2, 2)
    expect(round('bundles', 2).answer).toEqual(['a']); // 6 elements
  });

  it('Supply shelf: dictionary keys and sorted keys match CPython', () => {
    expect(round('shelf', 0).answer).toEqual(['a']); // True False
    expect(round('shelf', 1).answer).toEqual(['box', 'map', 'oar']);
    expect(round('shelf', 2).answer).toEqual(['A', 'B', 'C']);
  });
});
