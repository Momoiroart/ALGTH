import { describe, expect, it } from 'vitest';
import { playRight, playStart } from '@algorithmics/ui';
import type { PlayRound } from '@algorithmics/ui';
import { campCopy, campGames, campRounds } from './camp.ts';
import type { CampGame } from './camp.ts';
import { hkicoIsland } from '../islands-hkico.ts';

const lessonOf: Record<CampGame, string> = {
  jugs: 'hkico-py1-l1', lantern: 'hkico-py1-l2', lamps: 'hkico-py1-l3', sign: 'hkico-py1-l4', flags: 'hkico-py1-l5',
};
const programs = (lesson: string) => import(`../${lesson}.programs.json`).then((m) => m.default as Record<string, { code: string }>);
const squash = (text: string) => text.replace(/\s+/g, '');
const text = (node: unknown) => (typeof node === 'string' ? node : '');

describe('the camp games (HKICO Python module 1)', () => {
  it('gives each lesson of module 1 its own game, and no two lessons the same one', () => {
    for (const game of campGames) expect(hkicoIsland(lessonOf[game])?.play, game).toBe(game);
    expect(new Set(Object.values(lessonOf)).size).toBe(campGames.length);
    expect(campGames).not.toContain(hkicoIsland('hkico-py1-final')?.play);
  });

  for (const game of campGames) {
    describe(game, () => {
      it('has three rounds in TH and EN with the same shape and answers', () => {
        const en = campRounds(game, 'en', true); const th = campRounds(game, 'th', true);
        expect(en).toHaveLength(3);
        expect(th.map((r) => [r.id, r.mode, r.answer, r.tiles.map((t) => t.id)])).toEqual(en.map((r) => [r.id, r.mode, r.answer, r.tiles.map((t) => t.id)]));
        for (const [a, b] of en.map((r, i) => [r, th[i]] as const)) for (const key of ['ask', 'right', 'wrong'] as const) expect(text(b[key]), `${game} ${a.id} ${key}`).not.toBe(text(a[key]));
      });

      it('has an answer the board can make, and the start is not already the answer', () => {
        for (const round of campRounds(game, 'en', true)) {
          const ids = new Set(round.tiles.map((t) => t.id));
          if (round.mode === 'sort') expect(round.answer.every((bin) => round.bins?.some((b) => b.id === bin))).toBe(true);
          else expect(round.answer.every((id) => ids.has(id)), round.id).toBe(true);
          expect(playRight(round, playStart(round)), round.id).toBe(false);
          expect(playRight(round, [...round.answer]), round.id).toBe(true);
        }
      });

      it('keeps the exam round locked until the Challenge is right or shown, and only that round', () => {
        const closed = campRounds(game, 'en', false);
        expect(closed.map((r) => !!r.locked)).toEqual([false, false, true]);
        expect(text(closed[2].lockLine)).toMatch(/real exam/);
        expect(campRounds(game, 'th', true).every((r) => !r.locked)).toBe(true);
      });

      it('plays its own values in rounds 1-2: nothing from a lesson step', async () => {
        const steps = Object.entries(await programs(lessonOf[game])).filter(([id]) => !id.startsWith('challenge')).map(([, p]) => squash(p.code));
        for (const round of campRounds(game, 'en', true).slice(0, 2)) {
          const bits = [...text(round.scene).split(/\s{3,}/), ...round.tiles.map((t) => text(t.label))].map(squash).filter((bit) => bit.length >= 4);
          for (const bit of bits) for (const code of steps) expect(code.includes(bit), `${round.id}: ${bit}`).toBe(false);
        }
      });

      it('takes round 3 from the lesson\'s own HKICO challenge', async () => {
        const exam = squash((await programs(lessonOf[game])).challenge.code);
        const round = campRounds(game, 'en', true)[2];
        const marker = game === 'flags' ? ['"JamesBond"', '[2::-1]'] : [squash(text(round.scene)).replace(/^var=/, '')];
        for (const bit of marker) expect(exam, bit).toContain(bit);
      });

      it('names the game and its button in both languages', () => {
        const en = campCopy(game, 'en'); const th = campCopy(game, 'th');
        expect(en.title).not.toBe(th.title);
        expect(en.go).not.toBe(th.go);
        expect(th.roundOf(1, 3)).toBe('รอบที่ 1 จาก 3');
      });
    });
  }
});

describe('the camp game answers match Python', () => {
  const round = (game: CampGame, i: number): PlayRound => campRounds(game, 'en', true)[i];
  it('Signal lamps: the lit lamps are a ^ b', () => {
    for (const [i, a, b] of [[0, 0b0110, 0b0011], [1, 0b1001, 0b1111]] as const) {
      const lit = [8, 4, 2, 1].filter((w) => (a ^ b) & w).map((w) => `l${w}`);
      expect(round('lamps', i).answer).toEqual(lit);
      expect(round('lamps', i).tiles.filter((t) => t.on).map((t) => t.id)).toEqual([8, 4, 2, 1].filter((w) => a & w).map((w) => `l${w}`));
    }
    let n = 6; for (let k = 0; k < 7; k++) n = ~n;
    expect(round('lamps', 2).answer).toEqual([String(n)]);
  });
  it('Flag picker: the picked flags spell the slice', () => {
    const spell = (r: PlayRound) => r.answer.map((id) => r.tiles.find((t) => t.id === id)?.label).join('');
    expect(spell(round('flags', 0))).toBe('DESERT'.slice(3, 6));
    expect(spell(round('flags', 1))).toBe([...'CAMELS'].filter((_, i) => i % 2 === 0).join(''));
    expect(spell(round('flags', 2))).toBe([...'James Bond'].slice(0, 3).reverse().join(''));
  });
  it('Sign painter: the stamps make the painted text', () => {
    const paint = (r: PlayRound) => r.answer.join('');
    expect(paint(round('sign', 0))).toBe(`${'ha'.repeat(3)}!`);
    expect(paint(round('sign', 1))).toBe(`go${'on'.repeat(2)}`);
    expect(paint(round('sign', 2))).toBe('James'.repeat(2).repeat(3));
  });
  it('Crate or jug and Lantern checks: as run in CPython 3', () => {
    expect(round('jugs', 0).tiles.map((t) => t.after)).toEqual(['3.0', '4', '1']);
    expect(round('jugs', 1).tiles.map((t) => t.after)).toEqual(['8', '3.0', '2.0']);
    expect(round('jugs', 2).answer).toEqual(['jug', 'jug']);
    expect([8 > 3, 2 === 2.0, 6 !== 6, 1 > 4].map((v, i) => (v ? round('lantern', 0).tiles[i].id : '')).filter(Boolean)).toEqual(round('lantern', 0).answer);
    expect(round('lantern', 2).answer).toEqual(['b', 'c', 'd']);
  });
});
