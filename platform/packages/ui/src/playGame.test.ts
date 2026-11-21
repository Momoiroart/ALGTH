import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PlayGame, playMark, playReady, playRight, playShowTime, playStart } from './playGame';
import type { PlayCopy, PlayRound } from './playGame';

const make = createElement as unknown as (type: unknown, props: object, ...children: unknown[]) => ReactElement;
const html = (props: object) => renderToStaticMarkup(make(PlayGame, props));
const css = readFileSync(new URL('./playGame.css', import.meta.url), 'utf8');
const stage = readFileSync(new URL('./stage.css', import.meta.url), 'utf8');

const copy: PlayCopy = {
  title: 'Signal lamps', roundOf: (n, total) => `Round ${n} of ${total}`, go: 'Send', next: 'Next round', again: 'Play again',
  looking: 'Sending', coin: '+5', coinName: '5 game coins', coins: (n) => `${n} coins`, undo: 'Undo', built: 'The sign', onName: 'lit',
};
const lamps: PlayRound = {
  id: 'lamps', mode: 'set', scene: 'a ^ b', result: '0b0101',
  tiles: [{ id: 'l4', label: '4', name: 'lamp 4', on: true }, { id: 'l2', label: '2', name: 'lamp 2', on: true }, { id: 'l1', label: '1', name: 'lamp 1' }],
  answer: ['l4', 'l1'], ask: 'Flip the lamps', right: 'Sent', wrong: 'Look again',
};
const pick: PlayRound = { ...lamps, id: 'pick', mode: 'one', tiles: [{ id: 'a', label: '6', name: '6' }, { id: 'b', label: '-7', name: '-7' }], answer: ['b'] };
const paint: PlayRound = { ...lamps, id: 'paint', mode: 'order', tiles: [{ id: 'ha', label: 'ha', name: 'stamp ha' }, { id: '!', label: '!', name: 'stamp !' }], answer: ['ha', 'ha', '!'] };
const sort: PlayRound = {
  ...lamps, id: 'sort', mode: 'sort', bins: [{ id: 'crate', label: 'crate' }, { id: 'jug', label: 'jug' }],
  tiles: [{ id: 'a', label: '9 / 3', name: '9 / 3' }, { id: 'b', label: '9 // 2', name: '9 // 2' }], answer: ['jug', 'crate'],
};

describe('the play rules', () => {
  it('starts a set from its lit tiles, a sort from no bins, a row empty', () => {
    expect(playStart(lamps)).toEqual(['l4', 'l2']);
    expect(playStart(sort)).toEqual(['', '']);
    expect(playStart(paint)).toEqual([]);
  });
  it('judges a set by its members, a row and a sort by order', () => {
    expect(playRight(lamps, ['l1', 'l4'])).toBe(true);
    expect(playRight(lamps, ['l4', 'l2'])).toBe(false);
    expect(playRight(paint, ['ha', 'ha', '!'])).toBe(true);
    expect(playRight(paint, ['ha', '!', 'ha'])).toBe(false);
    expect(playRight(sort, ['jug', 'crate'])).toBe(true);
    expect(playRight(sort, ['crate', 'crate'])).toBe(false);
    expect(playRight(pick, ['b'])).toBe(true);
  });
  it('lets Go play only a board that is ready', () => {
    expect(playReady(paint, [])).toBe(false);
    expect(playReady(paint, ['ha'])).toBe(true);
    expect(playReady(sort, ['jug', ''])).toBe(false);
    expect(playReady(lamps, [])).toBe(true);
  });
  it('shows the work: right and wrong where the child acted, missed where the answer was', () => {
    const marks = (picks: string[]) => lamps.tiles.map((_, i) => playMark(lamps, picks, i));
    expect(marks(['l4', 'l2'])).toEqual(['right', 'wrong', 'missed']);
    expect(playMark(sort, ['crate', 'crate'], 0)).toBe('wrong');
    expect(playMark(paint, ['ha'], 0)).toBeUndefined();
  });
  it('marks a numbered row on the tiles: right in its place, wrong out of place, missed where the answer was', () => {
    const flags: PlayRound = { ...paint, numbered: true, tiles: ['a', 'b', 'c'].map((id) => ({ id, label: id, name: id })), answer: ['c', 'b'] };
    expect(flags.tiles.map((_, i) => playMark(flags, ['b', 'a'], i))).toEqual(['wrong', 'wrong', 'missed']);
    expect(flags.tiles.map((_, i) => playMark(flags, ['c', 'b'], i))).toEqual([undefined, 'right', 'right']);
    const out = html({ game: 'flags', rounds: [flags], copy: { ...copy, placeName: (n: number) => `picked ${n}` } });
    expect(out).not.toContain('kit-play-built');
    expect(out).toMatch(/aria-pressed="false"[^>]*aria-label="a"/);
  });
  it('keeps the reveal short: a beat per item, never past 1.4 s', () => {
    expect(playShowTime(1)).toBe(500);
    expect(playShowTime(30)).toBe(1400);
  });
});

describe('PlayGame', () => {
  it('draws the round: chips, code, tiles with their state, Pong\'s line and Go', () => {
    const out = html({ game: 'lamps', rounds: [lamps, pick], copy });
    expect(out).toContain('data-game="lamps"');
    expect(out).toContain('Round 1 of 2');
    expect(out).toContain('a ^ b');
    expect(out).toMatch(/aria-pressed="true"[^>]*aria-label="lamp 4, lit"/);
    expect(out).toMatch(/aria-pressed="false"[^>]*aria-label="lamp 1"/);
    expect(out).toContain('role="status"');
    expect(out).toContain('>Send</button>');
  });
  it('locks the exam round: no tiles, no code, only the lock line', () => {
    const out = html({ game: 'lamps', rounds: [{ ...lamps, locked: true, lockLine: 'Round 3 is the real exam.' }], copy });
    expect(out).toContain('data-locked=""');
    expect(out).toContain('kit-play-closed');
    expect(out).not.toContain('a ^ b');
    expect(out).not.toContain('kit-play-tile');
    expect(out).toContain('Round 3 is the real exam.');
  });
  it('keeps a tap round without Go, a row with Undo, a sort with a bin choice per item', () => {
    expect(html({ game: 'x', rounds: [pick], copy })).not.toContain('>Send<');
    const row = html({ game: 'x', rounds: [paint], copy });
    expect(row).toContain('Undo');
    expect(row).toMatch(/data-go=""[^>]*aria-disabled="true"/);
    const bins = html({ game: 'x', rounds: [sort], copy });
    expect(bins.match(/class="kit-play-bin"/g)).toHaveLength(4);
    expect(bins).toContain('role="group" aria-label="9 / 3"');
  });
  it('holds Pong\'s line at the round\'s tallest text, and the stage keeps its 340 px band for the game', () => {
    const out = html({ game: 'x', rounds: [lamps], copy, reactLines: ['Check right'] });
    for (const line of ['Flip the lamps', 'Sending', 'Sent', 'Look again', 'Check right']) expect(out).toContain(`aria-hidden="true">${line}</span>`);
    expect(stage).toContain(':is(.kit-game, .kit-play):not([hidden])) { height: 340px; }');
  });
  it('has a calm branch and touch targets of 48 px', () => {
    expect(css).toMatch(/prefers-reduced-motion: reduce/);
    expect(css).toMatch(/:root\[data-motion=calm\] \.kit-play-piece/);
    expect(css).toMatch(/\.kit-play-tile \{[^}]*min-width: 48px; min-height: 48px/);
    expect(css).toMatch(/\.kit-play-bin \{[^}]*width: 48px; height: 48px/);
    // Phone stage: Go/Next beside the chips, so Pong's line takes the foot's width.
    expect(css).toMatch(/grid-template-areas: "chips chips act" "board board board" "pong line line"/);
  });
});
