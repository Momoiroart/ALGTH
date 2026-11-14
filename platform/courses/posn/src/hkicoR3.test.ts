import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SETTLE_S, SETTLE_TICKS, buildDesert, type Desert } from './blocks/desert3d.ts';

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
    // Relief r3b (a): 16px from 600 to 1023 (the card's own sides there), and the note row over the blocks 12px on a phone.
    expect(css).toContain(`@media (min-width:600px) and (max-width:1023px){${both}{padding-inline:16px}}`);
    expect(css).toContain('html[data-lesson-layout=rework] .py-player[data-blocks][data-kind=code]:not([data-done]) .lesson-card:not(#rw){padding:6px 16px}');
    expect(css).toContain(`@media (max-width:599px){${code} .py-top:has(>:not(.py-heading):not(.pc-rail):not(.py-past[data-welcome])):not(#rw){padding:12px}}`);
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
    // Q7 G1: trail mode (Pong's desert trail) never hurries a replay; a Scratch run still does.
    expect(desert).toContain('walker.hurry = !trailOn && !!next.ended && playing;');
    expect(desert).toContain('while (ticks++ < SETTLE_TICKS && step(SETTLE_S))');
    expect(desert).toContain('const onHide = () => { if (away()) settle(); };');
  });
  it('H4: the folded "Right!" chip is whole and 12px in; on a phone (HKICO only) it sits over the action row', () => {
    expect(css).toContain(`${folded}:not(#rw):not(#rw):not(#rw){right:12px}`);
    expect(css).toContain(`${folded} .py-tray-toggle:not(#rw):not(#rw):not(#rw){border-right:2px solid currentColor;border-radius:16px}`);
    const blocksFolded = 'html[data-lesson-layout=rework] .py-player[data-blocks][data-kind]:not([data-done]) .py-tray[data-drawer][data-folded]';
    expect(css).toContain(`${blocksFolded}:not(#rw):not(#rw):not(#rw){top:auto;right:8px;bottom:calc(100vh - var(--tray-foot,100vh) + 12px);bottom:calc(100dvh - var(--tray-foot,100dvh) + 12px)}`);
    expect(css).toContain('html[data-lesson-layout=rework] .py-player[data-blocks][data-kind]:not([data-done]):has(.py-tray[data-drawer][data-folded])>.py-step:not(#rw):not(#rw){padding-bottom:80px}');
    // Relief r3b (b): a POSN Python lesson's phone tab is unchanged.
    expect(css).not.toContain(`${folded}:not(#rw):not(#rw):not(#rw){top:auto`);
    expect(css).not.toContain('.py-player[data-kind]:not([data-done]):has(.py-tray[data-drawer][data-folded])>.py-step');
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
    expect(css).toContain(`${code} .lesson-card .lesson-card-steps:not(#rw):not(#rw):not(#rw){flex-wrap:wrap;row-gap:4px}`);
    expect(css).toContain(`${code} .lesson-card .lesson-card-steps>li:not([data-done]):not(#rw):not(#rw):not(#rw){flex:1 1 100%}`);
    expect(css).toContain(`${code} .lesson-card .lesson-card-steps>li:not([data-done]) .lesson-card-step:not(#rw):not(#rw):not(#rw){position:static;width:auto;height:auto;margin:0;overflow:visible;clip-path:none;white-space:normal}`);
    expect(css).toContain(`${code} .lesson-card:not(#rw):not(#rw){max-height:min(280px,38dvh)}`);
    expect(css).toContain(`${code} .lesson-card-goal-slot .pc-goal>*:not(#rw){min-width:0;max-width:100%}`);
    expect(css).toContain(`${code} .lesson-card-goal-slot .pc-goal code:not(#rw):not(#rw){box-sizing:border-box;max-width:100%;overflow-wrap:anywhere}`);
  });
});

/** A selector's specificity [ids, classes, elements]: :not(), :has() and :is() count as their argument (no commas here). */
function specificity(selector: string): [number, number, number] {
  const sum: [number, number, number] = [0, 0, 0];
  let rest = '';
  for (let i = 0; i < selector.length; i++) {
    const open = /^:(?:not|has|is)\(/.exec(selector.slice(i));
    if (!open) { rest += selector[i]; continue; }
    let depth = 1, j = i + open[0].length;
    for (; depth > 0; j++) depth += selector[j] === '(' ? 1 : selector[j] === ')' ? -1 : 0;
    const inner = specificity(selector.slice(i + open[0].length, j - 1));
    sum[0] += inner[0]; sum[1] += inner[1]; sum[2] += inner[2];
    rest += ' '; i = j - 1;
  }
  const attributes = rest.match(/\[[^\]]*\]/g)?.length ?? 0;
  rest = rest.replace(/\[[^\]]*\]/g, ' ');
  sum[0] += rest.match(/#[\w-]+/g)?.length ?? 0;
  sum[1] += attributes + (rest.match(/[.:][\w-]+/g)?.length ?? 0);
  sum[2] += rest.match(/(?:^|[\s>~+])[a-z][\w-]*/gi)?.length ?? 0;
  return sum;
}
const beats = (a: number[], b: number[]) => a[0]! !== b[0]! ? a[0]! > b[0]! : a[1]! !== b[1]! ? a[1]! > b[1]! : a[2]! > b[2]!;
/** The selector of the one rule in the stylesheet whose declarations are exactly `body`, under `start`. */
const ruleWith = (start: string, body: string) => {
  const at = css.indexOf(`{${body}}`, css.indexOf(start));
  expect(at, body).toBeGreaterThan(0);
  return css.slice(css.lastIndexOf('\n', at) + 1, at).trim();
};

describe('HKICO r3b H7: the phone code-step rules outrank the shared phone card rules (Relief 9 Nov 23:15)', () => {
  const shared = 'html[data-lesson-layout=rework] .py-player:not([data-done])>.lesson-card .lesson-card-steps';
  const nowrap = ruleWith(shared, 'flex-wrap:nowrap;gap:6px;font-size:15px;line-height:1.4');
  const firstGrows = ruleWith(shared, 'flex:1 1 0');
  const laterHidden = `${shared}>li:not([data-done])~li:not([data-done]) .lesson-card-step:not(#rw):not(#rw)`;
  const wrap = ruleWith(code, 'flex-wrap:wrap;row-gap:4px');
  const ownLine = ruleWith(code, 'flex:1 1 100%');
  const shown = ruleWith(code, 'position:static;width:auto;height:auto;margin:0;overflow:visible;clip-path:none;white-space:normal');
  it('reads the specificity the review measured', () => {
    expect(specificity(firstGrows)).toEqual([2, 7, 4]);
    expect(specificity(`${code} .lesson-card-steps>li:not(#rw):not(#rw)`)).toEqual([2, 6, 2]);
    expect(css).toContain(`${laterHidden}{position:absolute;`);
  });
  it('wraps the steps, gives each step to do its own line, and shows its words, whatever the source order', () => {
    expect(beats(specificity(wrap), specificity(nowrap))).toBe(true);
    expect(beats(specificity(ownLine), specificity(firstGrows))).toBe(true);
    expect(beats(specificity(shown), specificity(laterHidden))).toBe(true);
    // All three sit in the phone block (max-width:599px) and nowhere wider.
    for (const rule of [wrap, ownLine, shown]) {
      const at = css.indexOf(rule);
      const media = css.lastIndexOf('@media', at);
      expect(css.slice(media, css.indexOf('{', media)), rule).toBe('@media (max-width:599px)');
    }
  });
});

describe('HKICO r3b minors (c) and (d): the desert stage (Relief 9 Nov 23:15)', () => {
  const FIX = { goal: { x: 50, y: 0 }, step: 'fix' } as const;
  const ended = (desert: Desert) => desert.set({ sprite: { x: 50, y: 0, direction: 90 }, walks: [[[0, 0]], [[100, 0], [50, 0]]], pass: false, notYet: false, ended: true, ...FIX });
  const walkTicks = (desert: Desert) => { let n = 0; while (!desert.settled && n++ < 4000) desert.tick(1 / 30); return n; };
  it('(c) a last frame shown on its own walks in at Pong\'s pace; after a frame still playing it hurries', () => {
    const alone = buildDesert({ ground: false }); ended(alone);
    const replay = buildDesert({ ground: false });
    replay.set({ sprite: { x: 0, y: 0, direction: 90 }, walks: [[[0, 0]]], pass: false, notYet: false, ...FIX });
    ended(replay);
    const own = walkTicks(alone), hurried = walkTicks(replay);
    expect(hurried).toBeLessThan(own);
    alone.dispose(); replay.dispose();
  });
  it('(d) a stage settled off screen on a found stop with no pass leaves no storm to blow over the grown oasis', () => {
    const desert = buildDesert({ ground: false }); ended(desert);
    expect(desert.state).toBe('found');
    let ticks = 0;
    while (ticks++ < SETTLE_TICKS && desert.tick(SETTLE_S)) { /* settle(), as mountDesert does off screen */ }
    expect(desert.grown).toBeCloseTo(1, 9);
    expect(desert.storm.cleared).toBe(true);
    expect(desert.tick(1 / 30)).toBe(false);
    desert.dispose();
  });
});
