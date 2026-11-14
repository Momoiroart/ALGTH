import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LookupGame, lookedIn, lookupSide, lookupTimeline, lookupTiming, lookupValue } from './game';
import type { LookupCopy, LookupRound, SpriteSheet } from './game';

const make = createElement as unknown as (type: unknown, props: object, ...children: unknown[]) => ReactElement;
const html = (type: unknown, props: object) => renderToStaticMarkup(make(type, props));
const css = readFileSync(new URL('./game.css', import.meta.url), 'utf8');

const copy: LookupCopy = {
  title: 'Logbook first', roundOf: (n, total) => `Round ${n} of ${total}`, looking: 'Logbook first…', notHere: 'not here',
  yourPick: 'Your pick', next: 'Next round', again: 'Play again', coin: '+5', coinName: '5 game coins', coins: (n) => `${n} coins`,
  cardName: (card, name) => `${card}, look for ${name}`, first: 'looked at first', second: 'looked at second',
};
const own = { title: "dune's logbook", rows: [{ name: 'name', value: "'Dune'" }, { name: 'sail', value: "'red'" }] };
const shared = { title: "Boat's board", rows: [{ name: 'built', value: '2' }, { name: 'sail', value: "'white'" }] };
const sail: LookupRound = { id: 'sail', name: 'sail', own, shared, ask: 'Where is sail?', right: 'Right', wrong: 'Wrong' };
const built: LookupRound = { ...sail, id: 'built', name: 'built' };
const sprite: SpriteSheet = {
  urls: { idle: 'idle.webp', walk: 'walk.webp', cheer: 'cheer.webp', 'look-again': 'look.webp' },
  meta: { fps: 12, width: 222, height: 312, clips: { idle: { frames: 1 }, walk: { frames: 12 }, cheer: { frames: 19 }, 'look-again': { frames: 25 } } },
};

describe('the lookup rule', () => {
  it('reads the logbook when it has the name, else the shared board', () => {
    expect(lookupSide(sail)).toBe('own');
    expect(lookupValue(sail)).toBe("'red'");
    expect(lookupSide(built)).toBe('shared');
    expect(lookupValue(built)).toBe('2');
  });
  it('walks to the logbook first, and on to the board only when the logbook has no such name', () => {
    const { leg, light } = lookupTiming;
    expect(lookupTimeline('own')).toEqual([{ phase: 'leg1', at: 0 }, { phase: 'own', at: leg }, { phase: 'done', at: leg + light }]);
    expect(lookupTimeline('shared').map((step) => step.phase)).toEqual(['leg1', 'own', 'leg2', 'shared', 'done']);
    expect(lookupTimeline('shared').at(-1)!.at).toBe(2 * leg + 2 * light);
  });
  it('never marks the board as looked in when the logbook had the name', () => {
    expect(lookedIn('own', 'ask', 'own')).toBe(false);
    expect(lookedIn('own', 'leg1', 'shared')).toBe(false);
    expect(lookedIn('own', 'own', 'shared')).toBe(true);
    expect(lookedIn('shared', 'done', 'own')).toBe(false);
    expect(lookedIn('shared', 'leg2', 'shared')).toBe(false);
    expect(lookedIn('shared', 'shared', 'shared')).toBe(true);
  });
});

describe('LookupGame', () => {
  const out = html(LookupGame, { rounds: [sail, built], copy, sprite, calm: true });
  it('opens on the ask: a named game, round 1 of 2, two tappable cards in look order, nothing lit, no answer shown', () => {
    expect(out).toContain('<section class="kit-game" aria-label="Logbook first" data-phase="ask" style="--slots:2">');
    expect(out).toContain('Round 1 of 2');
    expect(out.match(/<button type="button" class="kit-game-card"/g)).toHaveLength(2);
    expect(out).toContain('class="kit-sr">dune&#x27;s logbook, look for sail, looked at first</span>');
    expect(out).toContain('class="kit-sr">Boat&#x27;s board, look for sail, looked at second</span>');
    expect(out).not.toContain('data-state=');
    expect(out).not.toContain('aria-disabled');
    expect(out).toContain('<p class="kit-game-line" role="status"><span class="kit-game-line-say">Where is sail?</span></p>');
    expect(out).not.toContain('kit-game-next');
    expect(out).not.toContain('coins');
  });
  it('names each card by its title and look order, and lets a screen reader hear its rows too (Relief 14 Nov P2 #3)', () => {
    const buttons = out.match(/<button [^>]*>/g)!;
    for (const button of buttons) {
      expect(button).not.toContain('aria-label=');
      const name = button.match(/aria-labelledby="([^"]+)"/)![1];
      const rows = button.match(/aria-describedby="([^"]+)"/)![1];
      expect(out).toContain(`id="${name}" class="kit-sr"`);
      expect(out).toContain(`id="${rows}" class="kit-game-rows"`);
    }
    expect(new Set(buttons.map((b) => b.match(/aria-labelledby="([^"]+)"/)![1])).size).toBe(2);
    expect(out).toContain('<span class="kit-game-key">sail</span><span class="kit-sr">: </span><span class="kit-game-val">&#x27;red&#x27;</span>');
  });
  it('keeps room for the ghost row: --slots counts it when the logbook lacks the name', () => {
    expect(html(LookupGame, { rounds: [built], copy, calm: true })).toContain('style="--slots:3"');
    expect(css).toMatch(/\.kit-game-rows \{[^}]*min-height: calc\(var\(--slots/);
  });
  it('plays the lesson Check through Pong: cheer and the line on right, look again on wrong', () => {
    const right = html(LookupGame, { rounds: [sail], copy, sprite, calm: true, react: { key: 1, mood: 'right', line: 'Yes, that one!' } });
    expect(right).toContain('data-react="right"');
    expect(right).toContain('data-clip="cheer"');
    expect(right).toContain('<span class="kit-game-line-say">Yes, that one!</span>');
    const wrong = html(LookupGame, { rounds: [sail], copy, sprite, calm: true, react: { key: 2, mood: 'look', line: 'Look again.' } });
    expect(wrong).toContain('data-react="look"');
    expect(wrong).toContain('data-clip="look-again"');
    expect(wrong).toContain('Look again.');
  });
  it('stays mounted but out of view when hidden (a code step), so its round and coins wait', () => {
    expect(html(LookupGame, { rounds: [sail], copy, calm: true, hidden: true })).toMatch(/<section class="kit-game" aria-label="Logbook first" hidden=""/);
    expect(css).toContain('.kit-game[hidden] { display: none; }');
  });
  it('gives Pong one box for every clip (no max-height that the yard can squeeze)', () => {
    expect(css).toMatch(/\.kit-game-runner \{[^}]*height: var\(--pong\)/);
    expect(css).not.toMatch(/\.kit-game-pong \{[^}]*max-height/);
  });
  it('shows Pong idle from his own strip, sized from the sheet, and the walk path hidden from a screen reader', () => {
    expect(out).toContain('data-clip="idle"');
    expect(out).toContain('data-still=""');
    expect(out).toContain('background-image:url(idle.webp)');
    expect(out).toContain('aspect-ratio:222 / 312');
    expect(out).toContain('<div class="kit-game-lane" aria-hidden="true">');
  });
  it('plays without Pong when no sheet is given', () => {
    expect(html(LookupGame, { rounds: [sail], copy, calm: true })).not.toContain('kit-game-pong');
  });
  it('keeps a locked round closed: card names only, no rows, no values, nothing to tap', () => {
    const locked = html(LookupGame, { rounds: [{ ...sail, locked: true, lockLine: 'Opens after the Challenge.' }], copy, calm: true });
    expect(locked).toContain('data-closed');
    expect(locked).toContain('data-locked');
    expect(locked).not.toContain('<button');
    expect(locked).not.toContain('class="kit-game-row"');
    expect(locked).not.toContain("'red'");
    expect(locked).toContain('Opens after the Challenge.');
  });
});

describe('game.css', () => {
  it('uses tokens, not raw colours', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toMatch(/rgba?\(/);
  });
  it('has a calm branch for the device setting and for the page setting', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain(':root[data-motion=calm] .kit-game-pong');
  });
  it('gives every tap target at least 48 px', () => {
    expect(css).toMatch(/\.kit-game-card \{[^}]*min-height: 48px/);
    expect(css).toMatch(/\.kit-game-next \{[^}]*min-height: 48px/);
  });
});
