import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { multiLineCards, shortCards, tileWidth } from './components/ChoiceCard.tsx';

// Relief H8 defects (TEAM_CHAT 10 Nov 01:43, h8-defects.md): source pins; Relief's live Old | New deck checks them on the screen.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const css = read('./lesson-rework.css');
type Choice = Parameters<typeof shortCards>[0];
const ask = (mode: 'output' | 'tile', texts: [string, string][]) => ({
  kind: 'choice', mode, options: texts.map(([en, th], i) => ({ id: `o${i}`, text: { en, th }, note: { en: '', th: '' } })),
} as unknown as Choice);
const blocksPick = 'html[data-lesson-layout=rework] .py-player[data-blocks]:not([data-done]):not([data-kind=code])';
const pyPick = 'html[data-lesson-layout=rework] .py-player:not([data-blocks]):not([data-kind=code]):not([data-done])';

describe('H8 (1): a tile is as wide as its longest value', () => {
  it('counts characters in the shown language, at least 1', () => {
    const tiles = ask('output', [['7', '7'], ['15', '15'], ['True', 'จริง'], ['False', 'เท็จ'], ['-1', '-1']]);
    expect(shortCards(tiles)).toBe(true);
    expect(tileWidth(tiles, 'en')).toBe(5);
    expect(tileWidth(tiles, 'th')).toBe(4);
    expect(tileWidth(ask('tile', [['', ''], [' ', ' ']]), 'en')).toBe(1);
  });
  it('sets the grid from the width, in a row from 600 px', () => {
    expect(css).toContain('html[data-lesson-layout=rework] .py-player .py-choice[data-tiles] ul:not(#rw):not(#rw){grid-template-columns:repeat(auto-fit,minmax(min(100%,calc(var(--tile-ch,4) * 16px + 80px)),1fr));grid-auto-flow:row}');
  });
});

describe('H8 (2) and (3): five printed outputs over several lines sit side by side', () => {
  const column = ask('output', [['1\n2\n3', '1\n2\n3'], ['1\n2', '1\n2'], ['3\n2\n1', '3\n2\n1'], ['1 2 3', '1 2 3'], ['Runtime Error', 'Runtime Error (เกิดข้อผิดพลาดตอนรัน)']]);
  it('knows a paper set of column outputs, and nothing else', () => {
    expect(multiLineCards(column)).toBe(true);
    expect(multiLineCards(ask('output', [['1 2', '1 2'], ['2 1', '2 1'], ['1', '1'], ['2', '2'], ['12', '12']]))).toBe(false);
    expect(multiLineCards(ask('output', [['1\n2', '1\n2'], ['2\n1', '2\n1'], ['1', '1'], ['2', '2']]))).toBe(false);
    expect(multiLineCards(ask('output', [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']]))).toBe(false);
  });
  it('3 + 2 from 600 px and on a phone', () => {
    expect(css).toContain('html[data-lesson-layout=rework] .py-player .py-choice[data-lines] ul:not(#rw):not(#rw){grid-template-columns:repeat(auto-fill,minmax(128px,1fr));grid-auto-flow:row}');
    const phone = 'html[data-lesson-layout=rework] .py-player .py-choice[data-lines] ul:not(#rw):not(#rw){grid-template-columns:repeat(auto-fill,minmax(96px,1fr));grid-auto-flow:row}';
    const at = css.indexOf(phone);
    expect(at).toBeGreaterThan(0);
    expect(css.slice(css.lastIndexOf('@media', at), at).trim()).toBe('@media (max-width:599px){');
  });
});

describe('H8 (3) to (9): the rework rules', () => {
  it('(3) a block pick step scrolls to a control by 8 px, not past the sticky bar\'s 90', () => {
    const controls = ['a', 'button', 'input', 'textarea', 'select', 'summary', '[tabindex]'].map(each => `${blocksPick} ${each}:not(#rw)`).join(',');
    expect(css).toContain(`${controls}{scroll-margin-top:8px;scroll-margin-bottom:8px}`);
    expect(css).toContain(`${blocksPick} .py-step:not(#rw){scroll-padding-block:16px}`);
  });
  it('(3) (5) (7) a box with more to scroll shows a shade; Python steps keep 24 px under the last line', () => {
    expect(css).toMatch(new RegExp(`${blocksPick.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\.py-step:not\\(#rw\\),[^{]+\\{background:linear-gradient\\(var\\(--color-surface\\) 30%,transparent\\) top/100% 40px no-repeat local`));
    expect(css).toContain(`${pyPick}>.py-step:not(#rw):not(#rw){padding-bottom:24px}`);
    expect(css).toContain('>.py-step>.py-program:not(#rw):not(#rw){max-height:100%;min-height:0;padding-bottom:16px;overflow:auto;overscroll-behavior:contain}');
  });
  it('(4) on a phone the block pick step ends above the folded chip, and the pinned padding stays', () => {
    expect(css).toContain('html[data-lesson-layout=rework] .py-player[data-blocks][data-kind]:not([data-done]):not([data-kind=code]):has(.py-tray[data-drawer][data-folded])>.py-step:not(#rw):not(#rw):not(#rw){margin-bottom:68px;padding-bottom:16px}');
    expect(css).toContain('html[data-lesson-layout=rework] .py-player[data-blocks][data-kind]:not([data-done]):has(.py-tray[data-drawer][data-folded])>.py-step:not(#rw):not(#rw){padding-bottom:80px}');
  });
  it('(6) the lesson name wraps to 2 lines from 1024', () => {
    expect(css).toContain('html[data-lesson-layout=rework] .app-topbar>.topbar-page>.lesson-header h1:not(#rw){display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden;font-size:16px;line-height:1.25;white-space:normal;text-overflow:ellipsis}');
  });
  it('(8) code scrolls sideways in its own box', () => {
    expect(css).toContain('html[data-lesson-layout=rework] .py-player:not(#rw) .py-code{box-sizing:border-box;min-width:0;max-width:100%;overflow-x:auto;overscroll-behavior-x:contain;');
    expect(css).toContain('html[data-lesson-layout=rework][data-theme=dark] .py-player:not(#rw) .py-code{');
  });
  it('(9) a pick step\'s buttons never break inside a word', () => {
    expect(css).toContain('html[data-lesson-layout=rework] .py-player:not([data-kind=code]):not([data-done]) .py-bar .trace-btn:not(#rw){flex-shrink:0;white-space:nowrap;word-break:keep-all}');
  });
});

describe('H8 (10): no {learner} in a "Done when" line', () => {
  const dir = new URL('./pysteps/', import.meta.url);
  const files = readdirSync(dir).filter(name => /^hkico-py\d-.*\.ts$/.test(name));
  it('reads every HKICO Python lesson', () => { expect(files.length).toBeGreaterThanOrEqual(29); });
  it.each(files)('%s', name => {
    const text = readFileSync(new URL(name, dir), 'utf8');
    expect(text).not.toMatch(/(?:Done when|เสร็จเมื่อ):[^\n'\\]*\{learner\}/);
    expect(text).not.toMatch(/\bdone: \{[^}]*\{learner\}/);
  });
});
