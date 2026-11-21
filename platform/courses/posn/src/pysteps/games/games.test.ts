import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lookupSide, lookupValue } from '@algorithmics/ui';
import provenance from './provenance.json' with { type: 'json' };
import { logbookCopy, logbookRounds } from './logbookFirst.ts';
import { hkicoIsland } from '../islands-hkico.ts';

const here = (name: string) => new URL(`./${name}`, import.meta.url);

describe('the games art', () => {
  it('has a provenance row with a matching sha256 for every file in the folder', () => {
    const art = readdirSync(here('')).filter((name) => /\.(webp|png|json)$/.test(name) && name !== 'provenance.json');
    expect(art.sort()).toEqual(provenance.assets.map((row) => row.file).sort());
    for (const row of provenance.assets) {
      expect(createHash('sha256').update(readFileSync(here(row.file))).digest('hex'), row.file).toBe(row.sha256);
      expect(row.license).toBe('project-owned');
    }
  });
});

describe('Logbook first (hkico-py5-l3)', () => {
  it('is the game on the class attributes lesson, and only there', () => {
    expect(hkicoIsland('hkico-py5-l3')?.play).toBe('lookup');
    for (const id of ['hkico-py5-l1', 'hkico-py5-l2', 'hkico-py5-l4', 'hkico-py5-l5']) expect(hkicoIsland(id)?.play).not.toBe('lookup');
  });
  it('asks one name from the logbook, one from the board, then the exam question from the board', () => {
    const rounds = logbookRounds('en', true);
    expect(rounds.map((round) => [round.id, lookupSide(round), lookupValue(round)])).toEqual([
      ['sail', 'own', "'red'"], ['wheels', 'shared', '3'], ['q15', 'shared', '0'],
    ]);
  });
  it('shows nothing from the lesson steps in the open rounds: no Boat, no built, no value 2 (the Guess answer)', () => {
    for (const locale of ['en', 'th'] as const) {
      for (const round of logbookRounds(locale, false).slice(0, 2)) {
        const cards = [round.own, round.shared];
        const words = [round.ask, round.right, round.wrong, round.result, ...cards.map((card) => card.title)].map(String).join(' ');
        expect(words).not.toMatch(/\bBoat\b|\bbuilt\b/);
        for (const card of cards) for (const row of card.rows) {
          expect(row.name).not.toBe('built');
          expect(row.value).not.toBe('2');
        }
      }
    }
  });
  it('keeps the exam round locked until the Challenge is answered or shown, in both languages', () => {
    for (const locale of ['en', 'th'] as const) {
      const closed = logbookRounds(locale, false);
      expect(closed.slice(0, 2).every((round) => !round.locked)).toBe(true);
      expect(closed[2].locked).toBe(true);
      expect(closed[2].lockLine).toBeTruthy();
      expect(logbookRounds(locale, true)[2].locked).toBe(false);
    }
  });
  it('never puts the exam answer in the ask, and both lines say where the value came from', () => {
    for (const locale of ['en', 'th'] as const) {
      for (const round of logbookRounds(locale, true)) {
        const value = lookupValue(round)!;
        expect(String(round.ask)).not.toContain(value);
        expect(String(round.right)).toContain(value);
        expect(String(round.wrong)).toContain(value);
      }
    }
  });
  it('has the same words in TH and EN, with Thai on every Thai line', () => {
    const en = logbookCopy('en'); const th = logbookCopy('th');
    expect(Object.keys(th).sort()).toEqual(Object.keys(en).sort());
    for (const key of ['title', 'looking', 'notHere', 'yourPick', 'next', 'again', 'coinName', 'first', 'second'] as const) {
      expect(String(th[key]), key).toMatch(/[฀-๿]/);
    }
    expect(th.roundOf(1, 3)).toMatch(/[฀-๿]/);
    for (const round of logbookRounds('th', false)) {
      for (const line of [round.ask, round.right, round.wrong]) expect(String(line)).toMatch(/[฀-๿]/);
    }
  });
});
