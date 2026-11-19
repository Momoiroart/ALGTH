import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LookupGame, lookedIn, lookupHold, lookupReactHold, lookupSide, lookupStand, lookupSwapGuard, lookupTapHeld, lookupTimeline,
  lookupTiming, lookupValue, nextLabel,
} from './game';
import type { LookupCopy, LookupRound, SpriteSheet } from './game';

const make = createElement as unknown as (type: unknown, props: object, ...children: unknown[]) => ReactElement;
const html = (type: unknown, props: object) => renderToStaticMarkup(make(type, props));
const css = readFileSync(new URL('./game.css', import.meta.url), 'utf8');

const copy: LookupCopy = {
  title: 'Logbook first', roundOf: (n, total) => `Round ${n} of ${total}`, looking: 'Logbook firstâ€¦', notHere: 'not here',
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
    expect(out).toContain('<section class="kit-game" aria-label="Logbook first" data-phase="ask" style="--slots:2;--aspect:0.7115384615384616"><div class="kit-game-play"><div class="kit-game-chips">');
    expect(out).toContain('Round 1 of 2');
    expect(out.match(/<button type="button" class="kit-game-card"/g)).toHaveLength(2);
    expect(out).toContain('class="kit-sr">dune&#x27;s logbook, look for sail, looked at first</span>');
    expect(out).toContain('class="kit-sr">Boat&#x27;s board, look for sail, looked at second</span>');
    expect(out).not.toContain('data-state=');
    expect(out).not.toContain('aria-disabled');
    expect(out).toContain('<p class="kit-game-line" role="status"><span class="kit-game-line-say">Where is sail?</span><span class="kit-game-line-hold" aria-hidden="true">');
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

const out0 = () => html(LookupGame, { rounds: [sail], copy, sprite, calm: true });

describe('round 3 (Relief 14 Nov P2 r2)', () => {
  afterEach(() => { vi.useRealTimers(); });
  it('#1: Pong stays in the middle when the yard is clear, else stands in the middle of the gap between result and Next', () => {
    expect(lookupStand(1000, 53, 300, 800)).toBe(0);
    // 375 EN: yard 317, result ends at 175, Next starts at 253: the middle (158.5) is under the chip.
    expect(lookupStand(317, 53, 175, 253)).toBe(Math.round(214 - 158.5));
    // No result chip (end 0) and Next at the far right: the middle is clear.
    expect(lookupStand(317, 53, 0, 317)).toBe(0);
    expect(css).toMatch(/\.kit-game\[data-phase=done\] \.kit-game-runner \{ transform: translateX\(calc\(-50% \+ var\(--stand, 0px\)\)\); \}/);
    expect(css).toContain('left: calc(50% + 2.2em + var(--stand, 0px))');
  });
  it('#1: a short Next label for the phone yard, the long one kept as the button name', () => {
    expect(renderToStaticMarkup(make('b', {}, nextLabel('Next round', 'Next')))).toBe(
      '<b><span class="kit-game-next-long">Next round</span><span class="kit-game-next-short" aria-hidden="true">Next</span></b>');
    expect(nextLabel('Next round')).toBe('Next round');
    expect(css).toContain('.kit-game-next-short { display: none; }');
    expect(css).toMatch(/@container \(max-width: 420px\) \{[\s\S]*\.kit-game-next-long \{ position: absolute;[^}]*clip-path: inset\(50%\)/);
  });
  it('#3: a Check line takes the round line\'s place; the round line keeps its room unseen and comes back after the hold', () => {
    const asking = html(LookupGame, { rounds: [sail], copy, sprite, calm: true, react: { key: 1, mood: 'right', line: 'Yes!' } });
    // P2 round 5: the round line is held unseen (visibility and aria-hidden) in the same cell, so the line keeps its height.
    expect(asking).toContain('<span class="kit-game-line-say">Yes!</span><span class="kit-game-line-hold" aria-hidden="true">Where is sail?</span>');
    const locked = html(LookupGame, { rounds: [{ ...sail, locked: true, lockLine: 'Opens after the Challenge.' }], copy, calm: true, react: { key: 1, mood: 'look', line: 'Look again.' } });
    expect(locked).toContain('<span class="kit-game-line-hold" aria-hidden="true">Opens after the Challenge.</span>');
    // After the hold the round line is said again (its room is held in every phase since P2 round 6).
    expect(out0()).toContain('<span class="kit-game-line-say">Where is sail?</span>');
    expect(out0()).not.toContain('kit-game-line-say">Yes!');
    expect(css).toContain('.kit-game-line-hold { display: block; visibility: hidden; }');
  });
  it('#7: a shown answer is neutral: Pong idles, no cheer, no look again', () => {
    const shown = html(LookupGame, { rounds: [sail], copy, sprite, calm: true, react: { key: 3, mood: 'shown', line: 'Here it is.' } });
    expect(shown).toContain('data-react="shown"');
    expect(shown).toContain('data-clip="idle"');
    expect(shown).not.toContain('data-clip="cheer"');
    expect(shown).not.toContain('data-clip="look-again"');
  });
  it('#8: Pong holds a Check for lookupReactHold ms, then gives the line back; a new Check cancels the old hold', () => {
    vi.useFakeTimers();
    const heard = vi.fn();
    lookupHold(7, heard);
    vi.advanceTimersByTime(lookupReactHold - 1);
    expect(heard).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(heard).toHaveBeenCalledWith(7);
    const later = vi.fn();
    const cancel = lookupHold(8, later);
    cancel();
    vi.advanceTimersByTime(lookupReactHold * 2);
    expect(later).not.toHaveBeenCalled();
  });
  it('#9: a tap within lookupSwapGuard ms of Next round / Play again is held, in play() and in again()', () => {
    expect(lookupTapHeld(1000, 1000)).toBe(true);
    expect(lookupTapHeld(1000 + lookupSwapGuard - 1, 1000)).toBe(true);
    expect(lookupTapHeld(1000 + lookupSwapGuard, 1000)).toBe(false);
    expect(lookupTapHeld(5, -Infinity)).toBe(false);
    const src = readFileSync(new URL('./game.tsx', import.meta.url), 'utf8');
    expect(src).toContain('if (pick || round.locked || lookupTapHeld(performance.now(), swapAt.current)) return;');
    expect(src).toContain('const again = () => { if (!lookupTapHeld(performance.now(), swapAt.current)) go(0); };');
  });
  it('self-score 375 TH: chips never squeezed, the card title has the full width, the coin clear of Next', () => {
    expect(css).toMatch(/\.kit-game-chips \{[^}]*min-height: min-content/);
    expect(css).not.toMatch(/\.kit-game-card-head \{[^}]*padding-inline-end/);
    expect(css).toMatch(/@container \(max-width: 420px\) \{[\s\S]*\.kit-game-coin \{ top: var\(--tuck\); left: auto; right: calc\(50% - var\(--stand, 0px\) \+ 2\.2em\); \}/);
  });
  it('#6: every value stays on one line (the result chip: see round 4 #4)', () => {
    expect(css).toMatch(/\.kit-game-val \{[^}]*white-space: nowrap/);
  });
  it('#5: the Thai ghost row keeps room for its tone marks and end vowel without growing the card', () => {
    expect(css).toContain('.kit-game-row[data-state=miss] { padding-block: 2px 0; padding-inline-end: 14px; outline-offset: 0; }');
    // Same height as a plain row (1px + 1px), so the reserved --slots room still fits.
    expect(css).toMatch(/\.kit-game-row \{[^}]*padding: 1px 8px/);
  });
});

describe('round 4 (Relief 14 Nov P2 r3)', () => {
  it('#1: the ghost row stays inside its card on a phone: tighter end and gap, "not here" wraps only when it must', () => {
    expect(css).toMatch(/@container \(max-width: 420px\) \{[\s\S]*\.kit-game-row\[data-state=miss\] \{ flex-wrap: wrap; column-gap: 4px; padding-inline: 4px; \}/);
    expect(css).toMatch(/@container \(max-width: 420px\) \{[\s\S]*\.kit-game-row\[data-state=miss\]:lang\(th\) \{ padding-inline-end: 10px; \}/);
    expect(css).toMatch(/@container \(max-width: 330px\) \{[\s\S]*\.kit-game-card \{ padding-inline: 4px; \}/);
  });
  it('#2: a locked round keeps two slots (no ghost row is shown, so none is reserved)', () => {
    const locked = html(LookupGame, { rounds: [{ ...built, locked: true, lockLine: 'Later.' }], copy, calm: true });
    expect(locked).toContain('style="--slots:2"');
    expect(html(LookupGame, { rounds: [built], copy, calm: true })).toContain('style="--slots:3"');
  });
  it('#3: the play grid sits inside the size container (round 5: a Check no longer folds the chips)', () => {
    expect(css).not.toMatch(/\[data-react\] \.kit-game-chips/);
    // The grid sits inside the container section, so the canvas-size rules can reach its gap and padding.
    expect(css).toMatch(/\.kit-game \{[^}]*container-type: size/);
    expect(css).not.toMatch(/\.kit-game \{[^}]*display: grid/);
    expect(css).toMatch(/\.kit-game-play \{[^}]*grid-template-rows: max-content 1fr max-content/);
    expect(css).toMatch(/@container \(max-height: 360px\) \{\s*\.kit-game-play \{ --gap: 4px; padding-block: 4px 6px; \}/);
    expect(css).not.toMatch(/@container[^{]*\{[^@]*\n\s*\.kit-game \{/);
  });
  it('#4: the result chip may wrap only in a narrow yard; Pong keeps a room as wide as he is', () => {
    expect(css).toMatch(/\.kit-game-result \{[^}]*min-width: 0;[^}]*overflow-wrap: break-word/);
    expect(css).not.toMatch(/\.kit-game-result \{[^}]*white-space: nowrap/);
    expect(css).toContain('.kit-game-room { flex: none; width: calc(var(--pong) * var(--aspect, .71)');
    const done = html(LookupGame, { rounds: [{ ...sail, result: "dune.sail → 'red'" }], copy, sprite, calm: true });
    expect(done).toContain('--aspect:0.7115384615384616');
  });
  it('#4: with no room in the gap, Pong stands just past the result chip, inside the yard', () => {
    // Gap 45 px < Pong 53 + 8: he stands 4 px past the chip (175 + 4 + 26.5 = 205.5), not in the gap's middle.
    expect(lookupStand(317, 53, 175, 220)).toBe(Math.round(205.5 - 158.5));
    // Never past the yard's end.
    expect(lookupStand(100, 53, 90, 100)).toBe(Math.round(100 - 26.5 - 50));
  });
  it('#5: a held Enter or Space never repeats into the next round', () => {
    const src = readFileSync(new URL('./game.tsx', import.meta.url), 'utf8');
    expect(src).toContain("if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();");
    expect(src).toContain('onKeyDown={held}');
  });
});

describe('round 5 (Relief 14 Nov P2 round 4)', () => {
  const lines = ['Well done!', 'No problem. Let\'s look again together.', 'Here it is.'];
  it('#1: the chips stay drawn and read during a Check; nothing folds them', () => {
    const reacting = html(LookupGame, { rounds: [sail], copy, sprite, calm: true, react: { key: 1, mood: 'look', line: lines[1] }, reactLines: lines });
    expect(reacting).toContain('data-react="look"');
    expect(reacting).toContain('<div class="kit-game-chips"><span class="kit-game-chip" data-kind="title">');
    expect(css).not.toMatch(/\.kit-game-chips \{[^}]*(height: 0|visibility|transition)/);
  });
  it('#1: Pong\'s line keeps room for every Check line before, during and after a Check (one cell, same height)', () => {
    const holdsOf = (out: string) => [...out.matchAll(/<span class="kit-game-line-hold" aria-hidden="true">([^<]*)<\/span>/g)].map((m) => m[1]);
    const before = html(LookupGame, { rounds: [sail], copy, sprite, calm: true, reactLines: lines });
    const during = html(LookupGame, { rounds: [sail], copy, sprite, calm: true, react: { key: 1, mood: 'look', line: lines[1] }, reactLines: lines });
    // Before and during a Check the held set is the same: every line the round can show plus the three Check lines, so
    // the cell's tallest item never changes.
    const roundSet = ['Where is sail?', copy.looking, 'Right', 'Wrong'];
    const checkSet = lines.map((l) => l.replace("'", '&#x27;'));
    expect(holdsOf(before)).toEqual([...roundSet, ...checkSet]);
    expect(holdsOf(during)).toEqual([...roundSet, ...checkSet]);
    expect(css).toMatch(/\.kit-game-line \{ display: grid;/);
    expect(css).toContain('.kit-game-line > :not(.kit-sr) { grid-area: 1 / 1; }');
  });
  it('#2: no negative margin anywhere in the play rules', () => {
    expect(css).not.toMatch(/margin(-(top|right|bottom|left|block|inline)(-(start|end))?)?\s*:[^;}]*(^|[\s:(,])-(\d|\.\d|calc|var|min|max|clamp)/m);
    expect(css).not.toMatch(/margin[^;}]*calc\(\s*-/);
  });
});

describe('round 6 (Relief 15 Nov P2 round 5)', () => {
  const holdsOf = (out: string) => [...out.matchAll(/<span class="kit-game-line-hold" aria-hidden="true">([^<]*)<\/span>/g)].map((m) => m[1]);
  it('#1: the line holds every line of the round in every phase (ask, walk, right, wrong, lock), so it never changes height', () => {
    const lock = { ...sail, lockLine: 'Opens after the Challenge.' };
    const ask = html(LookupGame, { rounds: [lock], copy, sprite, calm: true });
    const locked = html(LookupGame, { rounds: [{ ...lock, locked: true }], copy, sprite, calm: true });
    const all = ['Where is sail?', copy.looking, 'Right', 'Wrong', 'Opens after the Challenge.'];
    expect(holdsOf(ask)).toEqual(all);
    expect(holdsOf(locked)).toEqual(all);
    // The source holds the round's lines whatever the phase, never only while a Check plays.
    const src = readFileSync(new URL('./game.tsx', import.meta.url), 'utf8');
    expect(src).toContain('const roundLines = [round.ask, copy.looking, round.right, round.wrong, round.lockLine]');
    expect(src).not.toContain('...(reacting ? [roundLine] : [])');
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
