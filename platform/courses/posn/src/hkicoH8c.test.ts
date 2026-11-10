import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Relief H8c minors (TEAM_CHAT 10 Nov 05:08): source pins; Relief's 360x740 measure checks them on the screen.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('H8c (Relief 10 Nov 05:08)', () => {
  it('m1: a step looked back at lifts its "Looking back" note clear of the folded verdict chip', () => {
    const player = read('./PyStepsPlayer.tsx');
    expect(player).toContain('{review && <p ref={pastRef} className="py-past" role="note">');
    // Only a chip that floats (position fixed) and stands across the note's width moves the page, and never past the note's top.
    expect(player).toContain("if (!chip || getComputedStyle(chip).position !== 'fixed') return;");
    expect(player).toContain('if (over.left >= box.right || over.right <= box.left) return;');
    expect(player).toContain('const lift = Math.min(box.bottom + 8 - over.top, box.top - 8);');
    expect(player).toContain("if (lift > 1) window.scrollBy({ top: lift, behavior: 'auto' });");
    expect(player).toContain('}, [review, view]);');
  });
  it('m2: on a phone a Python pick step\'s task card grows to show all its words, over the shared 150 px phone cap', () => {
    const css = read('./lesson-rework.css');
    const rule = 'html[data-lesson-layout=rework] .py-player:not([data-blocks]):not([data-kind=code]):not([data-done])>.lesson-card:not(#rw):not(#rw):not(#rw){max-height:none}';
    const at = css.indexOf(rule);
    expect(at).toBeGreaterThan(0);
    const media = css.lastIndexOf('@media', at);
    expect(css.slice(media, css.indexOf('{', media))).toBe('@media (max-width:599px)');
    // The shared phone cap it outranks (two ids) stays for block lessons and code steps.
    expect(css).toContain('html[data-lesson-layout=rework] .py-player:not([data-done])>.lesson-card:not(#rw):not(#rw){position:relative;max-height:150px;padding:8px 12px}');
    expect(css.indexOf(rule)).toBeGreaterThan(css.indexOf('.py-player:not([data-done])>.lesson-card:not(#rw):not(#rw){position:relative;max-height:150px'));
  });
  it('nit: tileWidth is spaced as the rest of ChoiceCard', () => {
    expect(read('./components/ChoiceCard.tsx')).toContain('export const tileWidth = (ask: Choice, locale: Locale) =>');
  });
});
