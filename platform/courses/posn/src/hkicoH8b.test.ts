import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Relief H8b defects (10 Nov 04:10, h8b-defects.md): source pins; Relief's live Old | New measure checks them on the screen.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const css = read('./lesson-rework.css');
const choiceCard = read('./components/ChoiceCard.tsx');
const verdictTray = read('./components/VerdictTray.tsx');
const blocksPick = 'html[data-lesson-layout=rework] .py-player[data-blocks]:not([data-done]):not([data-kind=code])';
/** The `@media` block a rule sits in. */
const mediaOf = (rule: string) => {
  const at = css.indexOf(rule);
  expect(at, rule).toBeGreaterThan(0);
  return css.slice(css.lastIndexOf('@media', at), css.indexOf('{', css.lastIndexOf('@media', at)) + 1);
};

describe('H8b major 1 and minor 3: no answer card spills on a phone', () => {
  it('marks a tile set with a value of 3 characters or more', () => {
    expect(choiceCard).toContain('data-tile-wide={(tiles && tileWidth(ask, locale) >= 3) || undefined}');
  });
  it('2 wide tiles per row, the odd last one the full row, values 22 px, under 600 px', () => {
    for (const rule of [
      'html[data-lesson-layout=rework] .py-player .py-choice[data-tiles] label>code:not(#rw):not(#rw){font-size:22px}',
      'html[data-lesson-layout=rework] .py-player .py-choice[data-tiles][data-tile-wide] li:not(#rw):not(#rw){grid-column:span 3}',
      'html[data-lesson-layout=rework] .py-player .py-choice[data-tiles][data-tile-wide] li:last-child:nth-child(odd):not(#rw):not(#rw){grid-column:1/-1}',
      'html[data-lesson-layout=rework] .py-player .py-choice[data-lines] ul:not(#rw):not(#rw):not(#rw){grid-template-columns:repeat(2,minmax(0,1fr))}',
      'html[data-lesson-layout=rework] .py-player .py-choice[data-lines] li:last-child:nth-child(odd):not(#rw):not(#rw){grid-column:1/-1}',
    ]) expect(mediaOf(rule)).toBe('@media (max-width:599px){');
  });
});

describe('H8b major 2: on a short phone the trail band is not pinned over the answers', () => {
  it('the block pick player grows and the page scrolls; the action row stays the foot', () => {
    for (const rule of [
      `${blocksPick}:not(#rw):not(#rw){height:auto;min-height:var(--py-fit,calc(100dvh - 112px));overflow:visible}`,
      `${blocksPick}>.py-step:not(#rw):not(#rw){flex:1 0 auto;overflow:visible}`,
      `${blocksPick}>.py-bar.lesson-band:not(#rw):not(#rw){position:sticky;bottom:0}`,
      'html[data-lesson-layout=rework]:has(.py-player[data-blocks]:not([data-done]):not([data-kind=code])){scroll-padding-bottom:88px}',
    ]) expect(mediaOf(rule)).toBe('@media (max-width:599px) and (max-height:799px){');
  });
});

describe('H8b minor 4: from 1024 to 1279 the lesson name gets the top bar\'s room', () => {
  it('the back link shows its arrow only and the language word drops', () => {
    for (const rule of [
      'html[data-lesson-layout=rework] .app-topbar>.topbar-page>.lesson-header>a:not(#rw){flex:none;justify-content:center;box-sizing:border-box;width:48px;min-width:48px;padding:0;font-size:0}',
      'html[data-lesson-layout=rework] .app-topbar:has(>.topbar-page>.lesson-header) .language-switch>span:not(#rw){display:none}',
    ]) expect(mediaOf(rule)).toBe('@media (min-width:1024px) and (max-width:1279px){');
  });
});

describe('H8b minor 5: the chip and "Run to the end" stay in view at 1440', () => {
  it('a block pick step fits its box from 1024', () => {
    expect(mediaOf(`${blocksPick} .py-step:not(#rw):not(#rw){gap:12px;padding:16px 24px}`)).toBe('@media (min-width:1024px){');
  });
  it('the side chip never starts under the app\'s top bar', () => {
    expect(verdictTray).toContain("document.querySelector?.('.app-topbar')?.getBoundingClientRect().bottom ?? 0");
    expect(verdictTray).toMatch(/Math\.max\(host\.getBoundingClientRect\(\)\.top, appBar,/);
  });
});

describe('H8b minor 6: a focused card comes into view whole', () => {
  it('focusing an option scrolls its card, not only its radio', () => {
    expect(choiceCard).toContain("event.currentTarget.closest?.('li')?.scrollIntoView?.({ block: 'nearest' })");
    expect(choiceCard).toMatch(/<input type=\{many \? 'checkbox' : 'radio'\}.* onFocus=\{showCard\}\/>/);
  });
});

describe('H8b minor 7: no pupil\'s name in a Thai task line', () => {
  const dir = new URL('./pysteps/', import.meta.url);
  const files = readdirSync(dir).filter(name => /^hkico-py\d-.*\.ts$/.test(name));
  it('reads every HKICO Python lesson', () => { expect(files.length).toBeGreaterThanOrEqual(29); });
  it.each(files)('%s', name => {
    expect(readFileSync(new URL(name, dir), 'utf8')).not.toContain('{learner} รู้เรื่อง');
  });
});
