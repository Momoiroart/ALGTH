import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Relief r3 fixes H1-H7 (TEAM_CHAT 9 Nov 22:14): source pins; Relief's r3b sweep checks them on the screen.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const css = read('./lesson-rework.css');
const code = 'html[data-lesson-layout=rework] .py-player[data-blocks][data-kind=code]:not([data-done])';
const folded = 'html[data-lesson-layout=rework] .py-player[data-kind]:not([data-done]) .py-tray[data-drawer][data-folded]';

describe('HKICO r3 fixes (Relief 9 Nov 22:14)', () => {
  it('H1: the island name, mission and case line keep the card gutter (24px, 12px on a phone)', () => {
    const both = `${code} .py-task>.hkico-island:not(#rw),${code} .py-task>.py-review-cases:not(#rw)`;
    expect(css).toContain(`${both}{padding-inline:24px}`);
    expect(css).toContain(`@media (max-width:599px){${both}{padding-inline:12px}}`);
  });
  it('H2/H3: a quiet first look shows the start, and the replay\'s last frame hurries and settles', () => {
    const stage = read('./blocks/Stage3D.tsx');
    expect(stage).toContain("const QUIET_START: StageProps['run'] = { sprite: { x: 0, y: 0, direction: 90, saying: '' }, strokes: [], walks: [[[0, 0]]] };");
    expect(stage).toContain('quiet ? QUIET_START : run');
    const walker = read('./blocks/scratch3d.ts');
    expect(walker).toContain('const kept = (leg: Segment) => timed(leg) && !hurry;');
    expect(walker).toContain('set hurry(on: boolean) { hurry = on; },');
    const desert = read('./blocks/desert3d.ts');
    expect(desert).toContain('export const SETTLE_S = 60, SETTLE_TICKS = 4;');
    expect(desert).toContain('walker.hurry = !!next.ended;');
    expect(desert).toContain('while (ticks++ < SETTLE_TICKS && step(SETTLE_S))');
    expect(desert).toContain('const onHide = () => { if (away()) settle(); };');
  });
  it('H4: the folded "Right!" chip is whole and 12px in; on a phone it sits over the action row', () => {
    expect(css).toContain(`${folded}:not(#rw):not(#rw):not(#rw){right:12px}`);
    expect(css).toContain(`${folded} .py-tray-toggle:not(#rw):not(#rw):not(#rw){border-right:2px solid currentColor;border-radius:16px}`);
    expect(css).toContain(`${folded}:not(#rw):not(#rw):not(#rw){top:auto;right:8px;bottom:calc(100dvh - var(--tray-foot,100dvh) + 12px)}`);
    expect(css).toContain('html[data-lesson-layout=rework] .py-player[data-kind]:not([data-done]):has(.py-tray[data-drawer][data-folded])>.py-step:not(#rw):not(#rw){padding-bottom:80px}');
  });
  it('H5: a palette name never breaks mid-word; the column grows to its longest name', () => {
    const blocks = read('./blocks/blocks.css');
    expect(blocks).toContain('.block-editor[data-look=scratch] .blocklyToolbox{box-sizing:border-box;width:auto;min-width:64px;');
    expect(blocks).toContain('.block-editor[data-look=scratch] .blocklyToolboxCategory{display:block;height:auto;margin:0;padding:6px 6px;line-height:normal;white-space:nowrap;');
    expect(blocks).toContain('white-space:nowrap;word-break:keep-all;overflow-wrap:normal;');
    expect(blocks).not.toMatch(/\.blocklyToolboxCategoryLabel\{[^}]*overflow-wrap:anywhere/);
  });
  it('H6: the block picture is inert; the figure and the card are tab stops only while they scroll', () => {
    const view = read('./blocks/BlockView.tsx');
    expect(view).toContain('<div ref={host} className="block-view-picture" aria-hidden="true" inert/>');
    expect(view).toContain('const scrolls = useScrollStop(frame, program);');
    expect(view).toContain('tabIndex={scrolls ? 0 : undefined}');
    const player = read('./PyStepsPlayer.tsx');
    expect(player).toContain('const cardScrolls = useScrollStop(cardBox, step?.id);');
    expect(player).toContain('<section ref={setCardBox} className="lesson-card" aria-label={t.goalCard} tabIndex={cardScrolls ? 0 : undefined}>');
  });
  it('H7: on a phone a code step\'s steps stack, the card grows to fit and the goal program wraps', () => {
    expect(css).toContain(`${code} .lesson-card-steps>li:not(#rw):not(#rw){flex:1 1 100%}`);
    expect(css).toContain(`${code} .lesson-card:not(#rw):not(#rw){max-height:min(280px,38dvh)}`);
    expect(css).toContain(`${code} .lesson-card-goal-slot .pc-goal>*:not(#rw){min-width:0;max-width:100%}`);
    expect(css).toContain(`${code} .lesson-card-goal-slot .pc-goal code:not(#rw):not(#rw){box-sizing:border-box;max-width:100%;overflow-wrap:anywhere}`);
  });
});
