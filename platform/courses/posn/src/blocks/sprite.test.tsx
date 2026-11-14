import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { blockCode, blockText } from './run.ts';
import { runSprite, traceSprite } from './sprite.ts';
import { labelSize, SpriteStage, stageText, tickSize } from './SpriteStage.tsx';
import { missOf, spriteEnd, spriteGoal } from './program.ts';
import { chain, get, num, program, set, spriteSamples, text } from './samples.ts';

const block = (type: string, inputs: Record<string, unknown> = {}) => ({ type, inputs });
const one = (type: string, value: number, name: string) => block(type, { [name]: num(value) });

describe('runSprite: Scratch stage rules', () => {
  it('starts at (0, 0) pointing right; direction 0 is up', () => {
    expect(runSprite(program([], one('sprite_move', 10, 'STEPS'))).sprite).toMatchObject({ x: 10, y: 0, direction: 90 });
    expect(runSprite(program([], one('sprite_point', 0, 'DIRECTION'), one('sprite_move', 10, 'STEPS'))).sprite).toMatchObject({ x: 0, y: 10 });
  });
  it('keeps directions in -179..180 like Scratch', () => {
    expect(runSprite(program([], one('sprite_turn_left', 270, 'DEGREES'))).sprite.direction).toBe(180);
    expect(runSprite(program([], one('sprite_turn_right', 91, 'DEGREES'))).sprite.direction).toBe(-179);
    expect(runSprite(program([], one('sprite_point', 360, 'DIRECTION'))).sprite.direction).toBe(0);
  });
  it('gives whole numbers where Scratch shows them, and keeps real fractions', () => {
    const run = runSprite(program([], one('sprite_point', 30, 'DIRECTION'), one('sprite_move', 20, 'STEPS')));
    expect(run.sprite.x).toBe(10);
    expect(run.sprite.y).toBeCloseTo(17.3205, 4);
  });
  it('records each pen stroke from pen down to pen up', () => {
    const run = runSprite(program([], one('sprite_move', 10, 'STEPS'), block('sprite_pen_down'), one('sprite_change_y', 5, 'DY'), block('sprite_pen_up'),
      one('sprite_change_x', 5, 'DX'), block('sprite_pen_down'), one('sprite_change_x', 5, 'DX')));
    expect(run.strokes).toEqual([[[10, 0], [10, 5]], [[15, 5], [20, 5]]]);
  });
  it('reads a text argument that is not a number as 0, and says any value', () => {
    const run = runSprite(program(['word'], set('word', text('abc')), block('sprite_move', { STEPS: get('word') }), block('sprite_say', { MESSAGE: { block: { type: 'sprite_direction' } } })));
    expect(run.sprite).toMatchObject({ x: 0, saying: '90' });
    expect(run.said).toEqual(['90']);
  });
  it('still stops a loop that never ends', () => {
    const forever = { type: 'controls_whileUntil', fields: { MODE: 'WHILE' }, inputs: { BOOL: { block: { type: 'logic_boolean', fields: { BOOL: 'TRUE' } } }, DO: { block: chain(one('sprite_move', 1, 'STEPS')) } } };
    expect(runSprite(program([], forever)).error).toMatch(/more than 10000 times/);
  });
});

it.each(spriteSamples)('sample $id ends where the preview says', ({ program: sample, end }) => {
  const run = runSprite(sample);
  expect(run.error).toBeUndefined();
  expect(run.sprite).toEqual(end);
});

it('the square sample draws one closed stroke', () => {
  expect(runSprite(spriteSamples[0]!.program).strokes).toEqual([[[0, 0], [100, 0], [100, -100], [0, -100], [0, 0]]]);
});

it('sprite blocks read as English lines and show the JavaScript they run', () => {
  const square = spriteSamples[0]!.program;
  expect(blockText(square)).toEqual(['pen down', 'repeat 4 times do', '  move 100 steps', '  turn right 90 degrees', 'say "done"']);
  expect(blockCode(square)).toContain('window.sprite.move(100);');
  expect(blockText(spriteSamples[1]!.program)).toContain('say x position');
});

it('the stage picture is hidden from screen readers, which get the same facts as a caption', () => {
  const run = runSprite(spriteSamples[0]!.program);
  const html = renderToStaticMarkup(<SpriteStage run={run} label="Square"/>);
  expect(html).toContain('<svg viewBox="-240 -180 480 360" aria-hidden="true" lang="en">');
  expect(html).toContain('points="0,0 100,0 100,100 0,100 0,0"');
  expect(stageText(run)).toBe('sprite at x 0, y 0, pointing in direction 90, saying "done", 1 pen stroke');
  expect(html).toContain('Square: sprite at x 0');
});

it('traceSprite shows x position, y position and direction before each block, and what the sprite has said', () => {
  const steps = traceSprite(program([], one('sprite_change_x', 10, 'DX'), one('sprite_turn_right', 90, 'DEGREES'), block('sprite_say', { MESSAGE: { block: { type: 'sprite_direction' } } })));
  expect(steps.map(step => step.line)).toEqual([1, 2, 3, 0]);
  expect(steps[1]!.vars).toEqual({ 'x position': '10', 'y position': '0', direction: '90' });
  expect(steps.at(-1)).toEqual({ line: 0, vars: { 'x position': '10', 'y position': '0', direction: '180' }, out: '180\n' });
});

it('a box named like a sprite value keeps its own value in the replay (Relief M5 fix minor 2)', () => {
  const steps = traceSprite(program(['direction', 'x position'], set('direction', num(5)), set('x position', num(7)), one('sprite_turn_right', 90, 'DEGREES')));
  expect(steps.at(-1)!.vars).toEqual({ direction: '5', 'x position': '7', 'y position': '0' });
});

it('the goal is the expected end line read back, drawn faintly and told in the caption; cheer marks the figure', () => {
  expect(spriteGoal(['hi', spriteEnd({ x: -60, y: 20.5, direction: 180 })])).toEqual({ x: -60, y: 20.5, direction: 180 });
  expect(spriteGoal(['hi'])).toBeUndefined();
  expect(spriteGoal(undefined)).toBeUndefined();
  const html = renderToStaticMarkup(<SpriteStage run={runSprite(spriteSamples[0]!.program)} label="Square" goal={{ x: -60, y: 20, direction: 180 }} cheer/>);
  expect(html).toContain('class="sprite-stage-goal" transform="translate(-60 -20)"');
  expect(html).toContain('; goal x -60, y 20, direction 180');
  expect(html).toContain('data-cheer="true"');
  expect(html).not.toContain('sprite-stage-beacon');
});

it('M5: a lesson\'s world draws its scenery; the lantern lights on a pass and the firefly count is told in words', () => {
  const run = runSprite(spriteSamples[0]!.program);
  const lantern = (cheer: boolean) => renderToStaticMarkup(<SpriteStage run={run} label="Stage" goal={{ x: -60, y: 20, direction: 90 }} cheer={cheer} world="lantern"/>);
  expect(lantern(false)).toContain('data-world="lantern"');
  expect(lantern(false)).toContain('sprite-stage-beacon');
  expect(lantern(false)).toContain('<g class="sprite-stage-lantern">');
  expect(lantern(false)).not.toContain('sprite-stage-flag');
  expect(lantern(true)).toContain('<g class="sprite-stage-lantern" data-lit="true">');
  expect(renderToStaticMarkup(<SpriteStage run={run} label="Stage" goal={{ x: -60, y: 20, direction: 90 }} done world="lantern"/>)).toContain('data-lit="true"');
  const flies = (step: string, locale: 'en' | 'th' = 'en') => renderToStaticMarkup(<SpriteStage run={{ ...run, walks: [[[-40, -20], [60, -20]]] }} label="Stage" world="fireflies" step={step} locale={locale}/>);
  expect(flies('challenge').match(/class="sprite-stage-fly" data-lit="true"/g)).toHaveLength(4);
  expect(flies('challenge')).toContain('4 / 6');
  expect(flies('challenge')).toContain('aria-live="polite">fireflies lit: 4 of 6');
  expect(flies('challenge', 'th')).toContain('หิ่งห้อยสว่างแล้ว 4 จาก 6 ตัว');
  expect(flies('fix')).not.toContain('sprite-stage-fly');
  expect(flies('fix')).not.toContain('fireflies lit');
});

it('M5: the path world draws where the sprite walked, and the caption speaks the page\'s language', () => {
  const run = { ...runSprite(spriteSamples[0]!.program), walks: [[[0, 0], [50, 0]], [[10, 10]]] as [number, number][][] };
  const html = renderToStaticMarkup(<SpriteStage run={run} label="เวที" world="path" locale="th" goal={{ x: 50, y: 0, direction: 90 }}/>);
  expect(html.match(/class="sprite-stage-walk"/g)).toHaveLength(1);
  expect(html).toContain('<figcaption class="trace-sr" lang="th">เวที: ตัวละครอยู่ที่ x 0, y 0 หันไปทิศทาง 90 พูดว่า &quot;done&quot; ลากเส้นปากกาแล้ว 1 เส้น; จุดหมายคือ x 50, y 0, ทิศทาง 90</figcaption>');
  expect(html).toContain('<svg viewBox="-240 -180 480 360" aria-hidden="true" lang="en">');
});

it('M5: the grid numbers keep about 13 px on screen at any stage width, and hide on a stage too small for them (Relief minor 1)', () => {
  // Stage widths Relief measured: phone 110 px, 1280 desktop 185 px, 1366 desktop 277 px, tablet 461 px.
  expect([110, 185, 277, 461].map(width => tickSize(width))).toEqual([0, 32, 23, 14]);
  expect([185, 277, 461].map(width => Math.round(tickSize(width) * width / 480))).toEqual([12, 13, 13]);
  const html = renderToStaticMarkup(<SpriteStage run={runSprite(spriteSamples[0]!.program)} label="Stage" world="path"/>);
  expect(html).toContain('<text class="sprite-stage-tick" style="font-size:26px" x="100" y="37.8" text-anchor="middle">100</text>');
});

it('stage mock v2: the sprite\'s mood is its face, proud on a pass; Not yet hides its line and shows the goal outline', () => {
  const run = runSprite(spriteSamples[0]!.program);
  const stage = (extra: Partial<Parameters<typeof SpriteStage>[0]> = {}) => renderToStaticMarkup(<SpriteStage run={run} label="Stage" world="path" {...extra}/>);
  expect(stage()).toContain('data-mood="ready"');
  expect(stage({ cheer: true })).toContain('data-mood="proud"');
  expect(stage({ cheer: true })).toContain('data-pass="true"');
  expect(stage({ mood: 'puzzled' })).toContain('class="sprite-stage-me sprite-stage-puzzled"');
  expect(stage({ mood: 'cheering' })).toContain('class="sprite-stage-me sprite-stage-cheering"');
  // The sample ends at (0, 0) saying "done": on its goal the outline hides, until a Check says Not yet.
  const goal = { x: 0, y: 0, direction: 90 };
  expect(stage({ goal })).not.toContain('sprite-stage-goal');
  expect(stage({ goal })).toContain('sprite-stage-bubble');
  expect(stage({ goal, notYet: true })).toContain('class="sprite-stage-goal"');
  expect(stage({ goal, notYet: true })).not.toContain('sprite-stage-bubble');
  // Owner 31 Oct c0b: the run on open says nothing; the line waits for the child's own Run.
  expect(stage({ goal, quiet: true })).not.toContain('sprite-stage-bubble');
});

it('desert C0 by source: quiet until the child runs (c0b), 44 px view buttons on tablet and phone (c0c), 3D in the small copy (c0d)', () => {
  const engine = readFileSync(new URL('./engine.tsx', import.meta.url), 'utf8');
  const task = readFileSync(new URL('../pycode/CodeTask.tsx', import.meta.url), 'utf8');
  const stage3d = readFileSync(new URL('./Stage3D.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./stage3d.css', import.meta.url), 'utf8');
  expect(task).toContain('notYet: checkedWrong, quiet: !ran && !won };');
  expect(stage3d).toContain("const bubble = notYet || quiet ? '' : sprite.saying.slice(0, 40);");
  expect(css).toContain('@media (pointer:coarse),(max-width:1023px){.stage3d-views button{min-height:44px}}');
  expect(engine).toContain('const Stage = stage3dOf(lesson) ? DesertStage : SpriteStage;');
  expect(engine).toContain('compact={compact} quiet={quiet}/>');
  // The small copy is aria-hidden and shows no view toggle.
  // (Q7 G1: nor does the lesson scene's trail.)
  expect(stage3d).toContain('{!compact && !trail && <div ref={views} className="stage3d-views"');
});

// The block editor cannot load outside a browser, so the ribbon and the over-blocks card are read from the source; what
// they do on screen is Relief's e2e on the live page.
it('stage mock v2 by source: a Scratch ribbon after a Check, the tabs\' card over the blocks, the small live stage', () => {
  const engine = readFileSync(new URL('./engine.tsx', import.meta.url), 'utf8');
  const task = readFileSync(new URL('../pycode/CodeTask.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../pysteps.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  expect(engine).toContain("stageSays: look === 'scratch' ? stageSays : undefined,");
  expect(engine).toContain("ribbonCopy[locale][verdict === 'pass' ? 'pass' : worldOf(lesson) === 'fireflies' && FIREFLIES[step] ? 'flies' : missOf(miss)]");
  // Every Not yet ribbon is in both languages (Relief 27 Oct 18:44 #5).
  for (const key of ['place', 'turn', 'say', 'notyet']) expect(engine.match(new RegExp(`^    ${key}: '`, 'gm'))).toHaveLength(2);
  // The blocks under the open card take no Tab or tap (#3); Esc on the open tab shuts it (#2).
  expect(engine).toContain('aria-describedby={describedBy} inert={inert || undefined}');
  expect(task).toContain("const ribbon = engine.stageSays && !running ? (won ? 'pass' : checkedWrong ? 'notyet' : ran && runEv?.first === null ? 'run' : undefined) : undefined;");
  expect(task).toContain('const overBlocks = !!props.rail && !!engine.stageSays;');
  expect(task).toContain('{overBlocks && railTools.length > 0 && <div className="pc-sheet" data-shut={!railOpen || undefined}>{panels}</div>}');
  expect(task).toContain('<div aria-hidden="true"><engine.Stage {...stageProps} compact/></div>');
  // Each ribbon is a mark as well as a colour, and the card covers only the workspace's grid area.
  for (const m of ['run', 'notyet', 'pass']) expect(css).toContain(`.pc-ev-line[data-m=${m}]{background:`);
  expect(css).toContain('.py-player[data-kind=code] .pc-editor>.pc-sheet{position:absolute;grid-row:2;grid-column:1/-1;inset:0;');
  expect(css).toContain('.py-player[data-kind=code] .pc-mini{display:none}');
});

it('stage mock v2 (Relief 27 Oct 18:44 #5): a Not yet names the first part of the end that differs', () => {
  const end = (x: number, y: number, direction: number) => spriteEnd({ x, y, direction });
  const want = ['hi', end(50, 0, 90)];
  expect(missOf({ got: `hi\n${end(40, 0, 90)}\n`, want })).toBe('place');
  expect(missOf({ got: `hi\n${end(50, 0, 0)}\n`, want })).toBe('turn');
  expect(missOf({ got: `hello\n${end(50, 0, 90)}\n`, want })).toBe('say');
  expect(missOf({ got: `hi\n${end(40, 0, 0)}\n`, want })).toBe('place');
  expect(missOf({ got: '', want })).toBe('notyet');
  expect(missOf({ got: `hi\n${end(40, 0, 90)}\n`, want: ['hi'] })).toBe('notyet');
  expect(missOf(undefined)).toBe('notyet');
});

it('card 7: a walk into a rock marks that rock and says so in words, in English and Thai', () => {
  const sample = runSprite(spriteSamples[0]!.program);
  const stage = (walks: [number, number][][], locale: 'en' | 'th' = 'en') =>
    renderToStaticMarkup(<SpriteStage run={{ ...sample, walks }} label="Stage" world="path" locale={locale}/>);
  const into: [number, number][][] = [[[-180, 40], [-240, 40]]];
  expect(stage(into)).toContain('<figure class="sprite-stage" translate="no" dir="ltr" data-world="path" data-mood="ready" data-bump="true">');
  expect(stage(into).match(/class="sprite-stage-rock" data-bump="true"/g)).toHaveLength(1);
  expect(stage(into).match(/class="sprite-stage-bumpmark"/g)).toHaveLength(1);
  expect(stage(into)).toContain('1 pen stroke; the sprite bumped into a rock</figcaption>');
  expect(stage(into, 'th')).toContain('ลากเส้นปากกาแล้ว 1 เส้น; ตัวละครชนก้อนหิน 1 ก้อน</figcaption>');
  expect(stage([[[-240, 40], [-180, 40], [210, 40], [210, 100]]])).toContain('; the sprite bumped into 2 rocks');
  const clear = stage([[[0, 0], [50, 0]]]);
  for (const mark of ['data-bump', 'sprite-stage-bumpmark', 'bumped']) expect(clear).not.toContain(mark);
  // No world, no rocks: nothing to bump.
  expect(renderToStaticMarkup(<SpriteStage run={{ ...sample, walks: into }} label="Stage"/>)).not.toContain('bump');
});

it('card 7: each lit firefly gets a sparkle, a dark one none', () => {
  const run = { ...runSprite(spriteSamples[0]!.program), walks: [[[-40, -20], [60, -20]]] as [number, number][][] };
  const html = renderToStaticMarkup(<SpriteStage run={run} label="Stage" world="fireflies" step="challenge"/>);
  expect(html.match(/class="sprite-stage-sparkle"/g)).toHaveLength(4);
  expect(html).toMatch(/class="sprite-stage-sparkle" d="[^"]+" fill="#ffd23f"/);
});

it('card 7: the bump, squash and pop moves are guarded, transform and opacity only, once and under 900 ms', () => {
  const css = readFileSync(new URL('./blocks.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const start = css.indexOf('@media (prefers-reduced-motion:no-preference){');
  const motion = css.slice(start, css.indexOf('\n}\n', start));
  for (const name of ['sprite-bump', 'sprite-squash', 'sprite-pop']) {
    const rules = css.split('\n').filter(line => line.includes(`animation:${name} `));
    expect(rules.length, name).toBeGreaterThan(0);
    for (const rule of rules) {
      expect(motion, name).toContain(rule);
      for (const selector of rule.slice(0, rule.indexOf('{')).split(',')) expect(selector.trim()).toMatch(/^html:not\(\[data-motion=calm\]\) /);
      // One play (no iteration count), no loop, at most 0.9 s.
      const [, seconds] = rule.match(new RegExp(`animation:${name} ([\\d.]+)s cubic-bezier\\([^)]*\\)( both)?\\}$`)) ?? [];
      expect(Number(seconds), rule).toBeLessThan(0.9);
    }
    const frames = css.match(new RegExp(`@keyframes ${name}\\{(.*)\\}$`, 'm'))?.[1] ?? '';
    expect(frames, name).not.toBe('');
    for (const [, prop] of frames.matchAll(/([a-z-]+):/g)) expect(['transform', 'opacity'], name).toContain(prop);
  }
  expect(motion).not.toMatch(/sprite-(bump|squash|pop)[^}]*infinite/);
});

it('card 7 Q-C7-1 (Owner 27 Oct 19:31): the goal dance is one hop of 0.6 s, played once', () => {
  const css = readFileSync(new URL('./blocks.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  expect(css).toContain('html:not([data-motion=calm]) .sprite-stage-proud{animation:sprite-dance .6s cubic-bezier(.16,1,.3,1)}');
  const frames = css.match(/@keyframes sprite-dance\{(.*)\}$/m)?.[1] ?? '';
  expect(frames.match(/translateY\(-/g)).toHaveLength(1);
});

it('card 2: in Lite each of the 5 moods has its own move, guarded, transform and opacity only, once and under 900 ms', () => {
  const css = readFileSync(new URL('./blocks.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const lite = css.split('\n').filter(line => line.includes('animation:sprite-lite-'));
  expect(lite).toHaveLength(6);
  for (const mood of ['ready', 'watching', 'cheering', 'puzzled', 'proud', 'winstar']) expect(lite.some(rule => rule.includes(`.sprite-stage-${mood}{`)), mood).toBe(true);
  for (const rule of lite) {
    // Inside the no-preference block, Lite only, ended by data-reduced; !important outranks the app's calm rule.
    expect(rule).toMatch(/^ {2}html\[data-lite\]:not\(\[data-reduced\]\) \.sprite-stage-[a-z]+\{animation:sprite-lite-[a-z]+ ([\d.]+)s [^}]*!important\}$/);
    expect(Number(rule.match(/ ([\d.]+)s /)![1]), rule).toBeLessThan(0.9);
    expect(rule).not.toMatch(/infinite|\d+!important\}$/);
  }
  expect(css.lastIndexOf('@media (prefers-reduced-motion:no-preference){', css.indexOf(lite[0]!))).toBeGreaterThan(css.indexOf('Card 2 (Lite plan'));
  for (const [, frames] of css.matchAll(/@keyframes sprite-lite-[a-z]+\{(.*)\}$/gm)) {
    for (const [, prop] of frames!.matchAll(/([a-z-]+):/g)) expect(['transform', 'opacity']).toContain(prop);
    // No side-to-side shake (Fix 11): a tilt goes one way only.
    expect(frames).not.toMatch(/rotate\(\d/);
  }
  expect(css).toContain('.sprite-stage-winstar{display:none;');
  expect(css).toContain('html[data-lite] .sprite-stage-winstar{display:inline}');
});

it('card 2: the star shows only once the sprite stands on its goal on a pass', () => {
  const run = runSprite(spriteSamples[0]!.program);
  const stage = (extra: Partial<Parameters<typeof SpriteStage>[0]> = {}) => renderToStaticMarkup(<SpriteStage run={run} label="Stage" world="path" {...extra}/>);
  const goal = { x: 0, y: 0, direction: 90 };
  expect(stage({ goal, cheer: true }).match(/class="sprite-stage-winstar"/g)).toHaveLength(1);
  expect(stage({ goal, done: true })).toContain('sprite-stage-winstar');
  expect(stage({ goal })).not.toContain('sprite-stage-winstar');
  expect(stage({ goal: { x: 50, y: 0, direction: 90 }, cheer: true })).not.toContain('sprite-stage-winstar');
  expect(stage({ cheer: true })).not.toContain('sprite-stage-winstar');
});

it('stage mock v2: the firefly count hides once the step is done and on the small live stage', () => {
  const run = { ...runSprite(spriteSamples[0]!.program), walks: [[[-40, -20], [60, -20]]] as [number, number][][] };
  const flies = (extra: Partial<Parameters<typeof SpriteStage>[0]> = {}) => renderToStaticMarkup(<SpriteStage run={run} label="Stage" world="fireflies" step="challenge" {...extra}/>);
  expect(flies()).toContain('class="sprite-stage-count"');
  expect(flies({ done: true })).not.toContain('class="sprite-stage-count"');
  expect(flies({ compact: true })).not.toContain('class="sprite-stage-count"');
  expect(flies({ compact: true })).toContain('data-compact="true"');
});

describe('the 2D desert (sandstorm fix, Owner 31 Oct 19:17): reduced motion, Lite and every 3D fallback', () => {
  const sample = runSprite(spriteSamples[0]!.program);
  const at = (x: number, y = 0) => ({ sprite: { ...sample.sprite, x, y, saying: '' }, strokes: [] });
  type Extra = Partial<Parameters<typeof SpriteStage>[0]>;
  const desert = (run: ReturnType<typeof at>, extra: Extra = {}) =>
    renderToStaticMarkup(<SpriteStage run={run} label="Stage" world="lantern" step="fix" goal={{ x: 50, y: 0, direction: 90 }} desert {...extra}/>);
  const rulers = (html: string) => [...html.matchAll(/data-ruler="(-?\d+)"/g)].map(m => Number(m[1]));
  type Rect = [x: number, y: number, w: number, h: number];
  const tags = (html: string) => [...html.matchAll(/data-(?:miss|ruler|nana)="[^"]+"><rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)]
    .map(m => m.slice(1).map(Number) as Rect);
  const apart = ([ax, ay, aw, ah]: Rect, [bx, by, bw, bh]: Rect) => ax + aw <= bx || bx + bw <= ax || ay + ah <= by || by + bh <= ay;
  // Pong's bubble on a labels'-size stage: its box from the path (M x+r y H x+w-r a r … V y+h-r), and the tail's tip.
  const bubbleOf = (html: string): Rect => {
    const [a, y, b, r, v] = html.match(/class="sprite-stage-bubble"><path d="M(-?[\d.]+) (-?[\d.]+)H(-?[\d.]+)a([\d.]+) [\d.]+ 0 0 1 [\d.]+ [\d.]+V(-?[\d.]+)/)!.slice(1).map(Number) as number[];
    return [a! - r!, y!, b! - a! + 2 * r!, v! + r! - y!].map(n => Math.round(n * 100) / 100) as Rect;
  };
  const tipOf = (html: string) => html.match(/class="sprite-stage-bubble"><path d="[^"]*?L(-?[\d.]+) (-?[\d.]+)L/)!.slice(1).map(Number) as number[];
  const says = (x: number, y = 0) => ({ ...at(x, y), sprite: { ...at(x, y).sprite, saying: String(x) } });

  it('opens in the storm: Nana\'s clue, the sand band and the ruler, and no oasis, coast, lantern, grid or goal outline', () => {
    const html = desert(at(-200));
    expect(html).toContain('data-oasis="storm"');
    expect(html).toContain('data-nana="The oasis is at x: 50"');
    expect(html).toContain('class="sprite-stage-storm"');
    expect(html).toContain('<g class="sprite-stage-ruler" stroke="#5a4630" stroke-linecap="round" fill="none"><path stroke-width="2.5" d="M-200 90H120"></path>');
    expect(html).toContain('<rect x="0" y="-60" width="140" height="120" rx="18"');
    for (const gone of ['sprite-stage-oasis', 'sprite-stage-lantern', 'sprite-stage-beacon', 'sprite-stage-sea', 'sprite-stage-rock', 'sprite-stage-goal',
      'sprite-stage-grid', 'sprite-stage-tick', 'sprite-stage-dusk', 'data-dusk', 'data-miss', 'sprite-stage-cross']) expect(html).not.toContain(gone);
    // The goal's number first; at the server's size 50 and 100 would touch, so 100 is left out.
    expect(rulers(html)).toEqual([50, 0, -200]);
    expect(html).toContain('; goal x 50, y 0, direction 90; The oasis is at x: 50</figcaption>');
    expect(desert(at(-200), { locale: 'th' })).toContain('data-nana="โอเอซิสอยู่ที่ x: 50"');
  });

  it('stays in the storm on the quiet first look, even after that run ended, with Pong at x 0 where every run starts (m1)', () => {
    const html = desert(at(70), { ended: true, quiet: true });
    expect(html).toContain('data-oasis="storm"');
    expect(html).toContain('class="sprite-stage-storm"');
    expect(html).not.toContain('data-miss');
    expect(html).toContain('<g transform="translate(0 0)">');
    expect(html).toContain('<figcaption class="trace-sr" lang="en">Stage: sprite at x 0, y 0, pointing in direction 90; goal x 50');
    // Once the child runs, the stage shows that run.
    expect(desert(at(70), { ended: true })).toContain('<g transform="translate(70 0)">');
  });

  it('a wrong stop keeps the storm and gets a red cross and one label under the sprite, in English and Thai', () => {
    const cases = [[70, 'en', '20 steps too far', 'Too far, Pong!'], [30, 'en', '20 steps short', 'Not far enough, Pong!'],
      [70, 'th', 'เลยไป 20 ก้าว', 'เลยไปแล้ว ป๋อง!'], [30, 'th', 'ยังไม่ถึง อีก 20 ก้าว', 'ยังไม่ถึง ป๋อง!']] as const;
    for (const [x, locale, miss, nana] of cases) {
      const html = desert(at(x), { ended: true, locale });
      expect(html).toContain('data-oasis="wrong"');
      expect(html.match(/data-miss=/g)).toHaveLength(1);
      expect(html).toContain(`data-miss="${miss}"`);
      expect(html).toContain(`data-nana="${nana}"`);
      expect(html).toContain('class="sprite-stage-cross"');
      expect(html).toContain('class="sprite-stage-storm"');
      expect(html).not.toContain('sprite-stage-oasis');
      expect(html).toContain(`; ${nana}; ${miss}</figcaption>`);
    }
    // A Check that did not pass shows the same, with or without a run that ended.
    expect(desert(at(70), { notYet: true })).toContain('data-miss="20 steps too far"');
  });

  it('keeps the miss label under the sprite, above the ruler and inside the stage', () => {
    for (const x of [-200, 30, 100, 230]) for (const locale of ['en', 'th'] as const) {
      const html = desert(at(x), { ended: true, locale });
      const [, lx, ly, lw, lh] = html.match(/data-miss="[^"]+"><rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)"/)!.map(Number);
      const ruler = Number(html.match(/<path stroke-width="2.5" d="M-200 (\d+)H/)![1]);
      expect(lx).toBeGreaterThanOrEqual(-240); expect(lx! + lw!).toBeLessThanOrEqual(240);
      expect(ly).toBeGreaterThan(32); expect(ly! + lh!).toBeLessThan(ruler);
    }
  });

  it('the oasis shows only once the sprite stops on the goal: a pond beside it, never under it, and no band', () => {
    const html = desert(at(50), { cheer: true, ended: true });
    expect(html).toContain('data-oasis="found"');
    expect(html).toContain('class="sprite-stage-oasis"');
    expect(html).toContain('<ellipse cx="110" cy="-34" rx="36" ry="20"');
    expect(html).not.toContain('sprite-stage-storm');
    expect(html).toContain('data-nana="Water! Well done!"');
    expect(html).not.toContain('data-miss');
    expect(html).not.toContain('sprite-stage-winstar');
    // Near the right edge the oasis is west of the sprite.
    expect(desert(at(150), { goal: { x: 150, y: 0, direction: 90 }, cheer: true, ended: true })).toContain('<ellipse cx="90" cy="-34" rx="36" ry="20"');
    // On the goal after a Check that did not pass: the oasis, and Nana says nothing.
    const notYet = desert(at(50), { notYet: true });
    expect(notYet).toContain('data-oasis="found"'); expect(notYet).not.toContain('data-nana');
  });

  it('the write step adds a y ruler with its numbers to the right, and a long clue wraps at x', () => {
    const html = desert(at(-200), { step: 'write', goal: { x: 40, y: 40, direction: 90 } });
    expect(html).toContain('<path stroke-width="2.5" d="M120 0V-60"></path>');
    expect(html.match(/data-ruler="40"/g)).toHaveLength(2);
    expect(html).toContain('data-nana="The oasis is at x: 40, y: 40"');
    expect(html).toContain('>The oasis is at</text>');
    expect(html).toContain('>x: 40, y: 40</text>');
  });

  it('the labels keep at least 13.5 px on screen, and nothing in the desert moves', () => {
    expect([90, 110, 128, 150, 185, 358, 461, 720].map(width => labelSize(width))).toEqual([0, 59, 51, 44, 36, 19, 15, 9]);
    for (const width of [110, 128, 150, 185, 358, 461, 720]) expect(labelSize(width) * width / 480).toBeGreaterThanOrEqual(13.5);
    const css = readFileSync(new URL('./blocks.css', import.meta.url), 'utf8');
    expect(css).not.toMatch(/sprite-stage-(storm|oasis|ruler|cross)/);
  });

  it('leaves every other world as it was', () => {
    const html = renderToStaticMarkup(<SpriteStage run={at(70)} label="Stage" world="lantern" step="fix" goal={{ x: 50, y: 0, direction: 90 }} ended/>);
    expect(html).toContain('sprite-stage-lantern');
    expect(html).toContain('class="sprite-stage-goal"');
    for (const gone of ['data-oasis', 'sprite-stage-storm', 'sprite-stage-ruler', 'data-nana', 'data-miss']) expect(html).not.toContain(gone);
  });

  describe('on the phone\'s 128 px stage (R3: Lite and reduced motion at 390 px), every label at 13 px or more', () => {
    const phone = (run: ReturnType<typeof at>, extra: Extra = {}) => desert(run, { size: 128, ...extra });
    const onScreen = (html: string) => [...html.matchAll(/font-size:([\d.]+)px/g)].map(m => Number(m[1]) * 128 / 480);
    const line = (text: string) => `<span style="display:block;height:14px;line-height:14px;white-space:nowrap">${text}</span>`;

    it('before Run: Nana\'s clue on the top left, the 50 mark on the sand and Pong at x 0, in English and Thai', () => {
      const cases = [['en', 'The oasis is at x: 50', 'The oasis is at'], ['th', 'โอเอซิสอยู่ที่ x: 50', 'โอเอซิสอยู่ที่']] as const;
      for (const [locale, clue, first] of cases) {
        const html = phone(at(100), { quiet: true, locale });
        expect(html).toContain(`<p class="sprite-stage-clue" data-clue="${clue}" aria-hidden="true" lang="${locale}" style="line-height:14px">${line(first)}${line('x: 50')}</p>`);
        expect(html).not.toContain('data-nana');
        expect(html).toContain('style="position:relative"');
        expect(html).toContain('<g transform="translate(0 0)">');
        // The goal's number first; 0 and 100 would touch it.
        expect(rulers(html)).toEqual([50, -200]);
        expect(html).toContain('style="font-size:51px" font-family="system-ui,sans-serif" font-weight="700" fill="#3a2a14">50</text>');
        for (const px of onScreen(html)) expect(px).toBeGreaterThanOrEqual(13);
      }
      expect(phone(at(100), { quiet: true })).toContain('<figcaption class="trace-sr" lang="en">Stage: sprite at x 0, y 0');
    });

    it('after a wrong Run: Pong\'s number and one miss label, apart, and the clue gives way to both', () => {
      const cases = [[70, 'en', ['20 steps', 'too far']], [0, 'en', ['50 steps', 'short']], [100, 'en', ['50 steps', 'too far']],
        [70, 'th', ['เลยไป 20 ก้าว']], [0, 'th', ['ยังไม่ถึง', 'อีก 50 ก้าว']]] as const;
      for (const [x, locale, lines] of cases) {
        const html = phone({ ...at(x), sprite: { ...at(x).sprite, saying: String(x) } }, { ended: true, locale });
        expect(html.match(/data-miss=/g)).toHaveLength(1);
        for (const line of lines) expect(html).toContain(`>${line}</text>`);
        expect(html).toContain(`style="font-size:51px">${x}</text>`);
        expect(html).not.toContain('sprite-stage-clue');
        for (const px of onScreen(html)) expect(px).toBeGreaterThanOrEqual(13);
        const all = tags(html);
        all.forEach((a, i) => all.slice(i + 1).forEach(b => expect(apart(a, b)).toBe(true)));
        // The bubble's tail ends above Pong's ears, and the miss label sits under the red cross.
        expect(Number(html.match(/class="sprite-stage-bubble"><path d="[^"]*?L-?[\d.]+ (-?[\d.]+)L/)![1])).toBeLessThanOrEqual(-35);
        expect(Number(html.match(/data-miss="[^"]+"><rect x="-?[\d.]+" y="(-?[\d.]+)"/)![1])).toBeGreaterThanOrEqual(37);
      }
    });

    it('a wrong Run with nothing said keeps the clue, clear of Pong and the miss label', () => {
      const html = phone(at(70), { ended: true });
      expect(html).toContain(`<p class="sprite-stage-clue" data-clue="Too far, Pong!" aria-hidden="true" lang="en" style="line-height:14px">${line('Too far,')}${line('Pong!')}</p>`);
      expect(html).toContain('data-miss="20 steps too far"');
    });

    it('sets the clue\'s own 14 px line, so its one or two lines and border end by 34 px down, at least 4 px above Pong (PHONE-06)', () => {
      // The player's `.trace-player p` line height (22 px a line) would win over blocks.css; the clue sets its own.
      for (const [run, extra] of [[at(100), { quiet: true }], [at(100), { quiet: true, locale: 'th' }], [at(70), { ended: true }], [at(30), { ended: true, locale: 'th' }]] as const) {
        const html = phone(run, extra);
        const lines = html.match(/<p class="sprite-stage-clue"[^>]*>(.*?)<\/p>/)![1]!.match(/<span /g)!.length;
        expect(lines).toBeLessThanOrEqual(2);
        // 2 px from the top, a 2 px border on each side, 14 px a line; Pong's horn knobs 34.2 units above Pong's middle.
        const bottom = 2 + 2 + lines * 14 + 2, pong = (180 - 34.2) * 128 / 480;
        expect(pong - bottom).toBeGreaterThanOrEqual(4);
      }
    });

    it('draws a wrong stop\'s red cross 9 px across, at Pong\'s middle away from the nose, 2 px clear of Pong and every label (FIX-U D5)', () => {
      const unit = 480 / 128;
      const crossOf = (html: string): [red: Rect, size: number, stroke: number] => {
        const [x, y, size, stroke] = html.match(/class="sprite-stage-cross" d="M(-?[\d.]+) (-?[\d.]+)l([\d.]+) \3m0 -\3l-\3 \3" stroke="#c0392b" stroke-width="([\d.]+)"/)!.slice(1).map(Number) as number[];
        return [[x! - stroke! / 2, y! - stroke! / 2, size! + stroke!, size! + stroke!], size!, stroke!];
      };
      const clear = (red: Rect, others: Rect[]) => {
        const grown: Rect = [red[0] - 2 * unit, red[1] - 2 * unit, red[2] + 4 * unit, red[3] + 4 * unit];
        for (const other of others) expect(apart(grown, other)).toBe(true);
      };
      for (const locale of ['en', 'th'] as const) for (const x of [70, 0, 100]) for (const run of [at(x), says(x)]) {
        const html = phone(run, { ended: true, locale });
        const [red, size, stroke] = crossOf(html);
        // 7 px corner to corner and a 2 px stroke: 9 px of red each way (Relief asks for 8 or more).
        expect(size / unit).toBeCloseTo(7, 1); expect(stroke / unit).toBeCloseTo(2, 1);
        expect(red[2] / unit).toBeGreaterThanOrEqual(8.9);
        // At Pong's middle, west of it (the nose points east), 2 px clear of the body's west edge (24 units and its stroke).
        expect(red[1] + red[3] / 2).toBeCloseTo(0, 0);
        expect(red[0] + red[2]).toBeLessThanOrEqual(x - 25.25 - 2 * unit);
        expect(red[0]).toBeGreaterThanOrEqual(-240 + 2 * unit);
        // 2 px clear of the miss label, the ruler numbers, Pong's bubble and the clue (2 px down, 14 px a line, 2 px border).
        const lines = html.match(/<p class="sprite-stage-clue"[^>]*>(.*?)<\/p>/)?.[1]!.match(/<span /g)!.length ?? 0;
        const clue: Rect[] = lines ? [[-240, -180, 480, (2 + 2 + lines * 14 + 2) * unit]] : [];
        clear(red, [...tags(html), ...(run.sprite.saying ? [bubbleOf(html)] : []), ...clue]);
        expect(html.match(/data-miss=/g)).toHaveLength(1);
      }
      // Facing west, the cross goes east of Pong; the nose (42 units and its stroke) is then on the west.
      const west = phone({ ...at(0), sprite: { ...at(0).sprite, direction: -90 } }, { ended: true });
      const [red] = crossOf(west);
      expect(red[0]).toBeGreaterThanOrEqual(25.25 + 2 * unit);
      clear(red, tags(west));
      // Before Run there is no cross, so the clue and the 50 stay as they were.
      expect(phone(at(100), { quiet: true })).not.toContain('sprite-stage-cross');
    });

    it('on the goal the oasis takes the top, so the clue gives way', () => {
      const html = phone(at(50), { cheer: true, ended: true });
      expect(html).toContain('class="sprite-stage-oasis"');
      expect(html).not.toContain('sprite-stage-clue');
      expect(html).not.toContain('data-nana');
    });

    it('leaves the compact stage and the stages from 150 px as they were', () => {
      const compact = phone(at(70), { ended: true, compact: true });
      expect(compact).toContain('style="font-size:44px" font-family="system-ui,sans-serif" font-weight="700" fill="#9a2a14">20 steps too far</text>');
      for (const gone of ['sprite-stage-clue', 'data-ruler', 'data-nana', 'position:relative']) expect(compact).not.toContain(gone);
      const wide = desert(at(-200), { size: 150 });
      expect(wide).toContain('data-nana="The oasis is at x: 50"');
      for (const gone of ['sprite-stage-clue', 'position:relative']) expect(wide).not.toContain(gone);
    });
  });

  describe('on the tablet\'s 277 px stage (FIX-T: Lite at 768 px EN, reduced motion TH), Pong\'s bubble at 13 px or more', () => {
    const tablet = (run: ReturnType<typeof at>, extra: Extra = {}) => desert(run, { size: 277, ...extra });

    it('after a wrong Run: Pong\'s number at the labels\' size, above Pong, apart from the miss label, Nana\'s line and the ruler', () => {
      for (const x of [70, 0, 100]) for (const locale of ['en', 'th'] as const) {
        const html = tablet(says(x), { ended: true, locale });
        expect(html).toContain(`style="font-size:24px">${x}</text>`);
        for (const px of [...html.matchAll(/font-size:([\d.]+)px/g)].map(m => Number(m[1]) * 277 / 480)) expect(px).toBeGreaterThanOrEqual(13);
        expect(html.match(/data-miss=/g)).toHaveLength(1);
        expect(html).toContain('data-nana=');
        const all = [bubbleOf(html), ...tags(html)];
        all.forEach((a, i) => all.slice(i + 1).forEach(b => expect(apart(a, b)).toBe(true)));
        const [tx, ty] = tipOf(html);
        expect(Math.abs(tx! - x)).toBeLessThanOrEqual(12); expect(ty).toBeLessThanOrEqual(-35);
      }
    });

    it('on the goal the bubble keeps to the side away from the oasis, its tail still on Pong', () => {
      // The pond east of Pong: its grass starts 10 units east of Pong, where the bubble ends.
      const fix = tablet(says(50), { cheer: true, ended: true });
      expect(fix).toContain('<ellipse cx="110" cy="-34" rx="36" ry="20"');
      const [fx, , fw] = bubbleOf(fix);
      expect(fx! + fw!).toBeLessThanOrEqual(60);
      expect(Math.abs(tipOf(fix)[0]! - 50)).toBeLessThanOrEqual(12);
      // The write step's y ruler puts the pond west, so the bubble starts 10 units east of Pong.
      const write = tablet(says(40, 40), { step: 'write', goal: { x: 40, y: 40, direction: 90 }, cheer: true, ended: true });
      expect(write).toContain('<ellipse cx="-20" cy="-74" rx="36" ry="20"');
      expect(bubbleOf(write)[0]).toBeGreaterThanOrEqual(30);
      expect(Math.abs(tipOf(write)[0]! - 40)).toBeLessThanOrEqual(12);
      const all = [bubbleOf(write), ...tags(write)];
      all.forEach((a, i) => all.slice(i + 1).forEach(b => expect(apart(a, b)).toBe(true)));
    });

    it('takes the labels\' size from 150 to 346 px only: 347 px and wider, the compact stage and the phone keep their bubbles', () => {
      expect(desert(says(70), { ended: true, size: 150 })).toContain('style="font-size:44px">70</text>');
      expect(desert(says(70), { ended: true, size: 346 })).toContain('style="font-size:19px">70</text>');
      // From 347 px the plain bubble's 18 units are 13 px or more.
      for (const size of [347, 536]) expect(desert(says(70), { ended: true, size })).toContain('text-anchor="middle">70</text>');
      expect(tablet(says(70), { ended: true, compact: true })).toContain('text-anchor="middle">70</text>');
      // The phone's bubble on the goal still leans a little east (R3): it starts 0.3 of its width west of Pong.
      const [px, , pw] = bubbleOf(desert(says(50), { cheer: true, ended: true, size: 128 }));
      expect(px).toBeCloseTo(50 - 0.3 * pw!, 0);
    });
  });

  describe('under the Scratch monitors (FIX-U: 768x1024 Lite at 277 px, 1024x768 TH Lite at 536 px), every label 4 px clear', () => {
    // CodeTask's monitors in px from the drawn stage's top left: stacked on the 768 tablet, in one row at 1024.
    const stacked = [{ x: 8, y: 8, w: 137, h: 27 }, { x: 8, y: 41, w: 137, h: 27 }, { x: 8, y: 74, w: 137, h: 27 }];
    const row = [{ x: 8, y: 8, w: 130, h: 27 }, { x: 146, y: 8, w: 130, h: 27 }, { x: 284, y: 8, w: 131, h: 27 }];
    // m0 to m5: the quiet first look, the wrong stops at 70, 100 and 0, and the goal once the run ended and on a pass.
    const moments = [[at(70), { quiet: true }], [says(70), { ended: true }], [says(100), { ended: true }], [says(0), { ended: true }],
      [says(50), { ended: true }], [says(50), { cheer: true, ended: true }]] as const;
    // Pong's bubble: the labels'-size one (bubbleOf), or the plain one from 347 px (M bx by h bw a12 …: 12 units round it, 46 high).
    const bubbles = (html: string): Rect[] => {
      if (!html.includes('class="sprite-stage-bubble"')) return [];
      const plain = html.match(/class="sprite-stage-bubble"><path d="M(-?[\d.]+) (-?[\d.]+)h([\d.]+)a12/);
      return [plain ? [Number(plain[1]) - 12, Number(plain[2]), Number(plain[3]) + 24, 46] : bubbleOf(html)];
    };
    // Each monitor in stage units, 4 px wider on every side.
    const keepOut = (size: number, monitors: readonly { x: number; y: number; w: number; h: number }[]) => monitors.map(({ x, y, w, h }): Rect => {
      const unit = 480 / size;
      return [(x - 4) * unit - 240, (y - 4) * unit - 180, (w + 8) * unit, (h + 8) * unit];
    });

    it('Nana\'s one line, Pong\'s bubble, the miss label and the ruler numbers, m0 to m5, in English and Thai', () => {
      for (const [size, monitors] of [[277, stacked], [536, row]] as const) for (const locale of ['en', 'th'] as const) for (const [run, extra] of moments) {
        const html = desert(run, { size, monitors, locale, ...extra });
        expect(html.match(/data-nana=/g)).toHaveLength(1);
        const all = [...bubbles(html), ...tags(html)];
        for (const label of all) {
          for (const monitor of keepOut(size, monitors)) expect(apart(label, monitor)).toBe(true);
          expect(label[0]).toBeGreaterThanOrEqual(-240); expect(label[0] + label[2]).toBeLessThanOrEqual(240);
          expect(label[1]).toBeGreaterThanOrEqual(-180); expect(label[1] + label[3]).toBeLessThanOrEqual(180);
        }
        all.forEach((a, i) => all.slice(i + 1).forEach(b => expect(apart(a, b)).toBe(true)));
      }
    });

    it('on the 768 tablet Nana\'s line wraps beside the stacked monitors, and Pong\'s "0" moves just east of them, its tail on Pong', () => {
      const first = desert(at(70), { size: 277, monitors: stacked, quiet: true });
      expect(first).toContain('>The oasis is</text>'); expect(first).toContain('>at x: 50</text>');
      const zero = desert(says(0), { size: 277, monitors: stacked, ended: true });
      const [bx] = bubbleOf(zero), [tx, ty] = tipOf(zero);
      expect(bx).toBeGreaterThanOrEqual(keepOut(277, stacked)[2]![0] + keepOut(277, stacked)[2]![2]);
      expect(Math.abs(tx!)).toBeLessThanOrEqual(24); expect(ty).toBeLessThanOrEqual(-35);
      // Without monitors (the phone, 1366 and 1920, where they sit elsewhere) nothing moves.
      expect(desert(at(70), { size: 277, quiet: true })).toContain('>The oasis is at x: 50</text>');
    });

    it('keeps the ruler\'s "100" on the 768 tablet at every moment: a second row under the 50, joined to its tick (D1/D2)', () => {
      for (const room of [{ monitors: stacked }, {}]) for (const locale of ['en', 'th'] as const) for (const [run, extra] of moments) {
        const html = desert(run, { size: 277, locale, ...room, ...extra });
        expect(rulers(html).sort((a, b) => a - b)).toEqual([-200, 0, 50, 100]);
        // Row one's tags start 12 units under the ruler (y 85) and are 38.4 high; the 100 starts 2 units under them.
        expect(html).toContain('<g data-ruler="100"><rect x="67.6" y="137.4" width="64.8" height="38.4"');
        expect(html).toContain('<path stroke-width="1.5" d="M100 94V137.4"></path>');
        expect(html).toContain('style="font-size:24px" font-family="system-ui,sans-serif" font-weight="700" fill="#3a2a14">100</text>');
      }
      // The 240 px stage and the phone have no room for a second row, so they leave the 100 out as before (PHONE-07 dropped).
      expect(rulers(desert(at(-200)))).toEqual([50, 0, -200]);
      expect(rulers(desert(at(100), { size: 128, quiet: true }))).toEqual([50, -200]);
    });

    it('puts the red cross beside Pong\'s feet, clear of Pong, the shadow and the miss label (D5; the phone has its own)', () => {
      for (const size of [150, 240, 277, 536]) for (const locale of ['en', 'th'] as const) for (const x of [70, 0, 100]) {
        const html = desert(says(x), { ended: true, size, locale });
        const [cx, cy] = html.match(/class="sprite-stage-cross" d="M(-?[\d.]+) (-?[\d.]+)l12 12m0 -12l-12 12"/)!.slice(1).map(Number) as [number, number];
        expect([cx - x, cy]).toEqual([-36, 20]);
        // The cross with its 4-unit stroke; Pong's shadow (cx 2, cy 27, 20 by 5 units); the miss label.
        const cross: Rect = [cx - 2, cy - 2, 16, 16];
        expect(apart(cross, [x - 18, 22, 40, 10])).toBe(true);
        const miss = html.match(/data-miss="[^"]+"><rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)"/)!.slice(1).map(Number) as Rect;
        expect(apart(cross, miss)).toBe(true);
        // Pong's round body (24 units) ends before the cross's nearest corner.
        expect(Math.hypot(cx + 12 - x, cy) - 2).toBeGreaterThan(24);
      }
    });
  });
});
